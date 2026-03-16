import { Router } from "express";
import { db } from "@workspace/db";
import { paymentMethodsTable, paymentRequestsTable, subscriptionsTable, coursesTable, usersTable, couponsTable } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";
import { TG } from "../lib/telegram.js";
import multer from "multer";

const router = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.get("/methods", async (_req, res) => {
  const methods = await db.select().from(paymentMethodsTable).where(eq(paymentMethodsTable.isActive, true));
  return res.json(methods);
});

// Validate coupon code (public, requires auth)
router.post("/validate-coupon", authenticate, async (req: AuthRequest, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: "الكود مطلوب" });

  const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.code, code.toUpperCase().trim()));
  if (!coupon) return res.status(404).json({ error: "كود الخصم غير صحيح" });
  if (!coupon.isActive) return res.status(400).json({ error: "كود الخصم غير فعال" });
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) return res.status(400).json({ error: "تم استنفاذ عدد استخدامات هذا الكود" });
  if (coupon.expiresAt && new Date() > new Date(coupon.expiresAt)) return res.status(400).json({ error: "انتهت صلاحية كود الخصم" });

  return res.json({ discountPercent: coupon.discountPercent, code: coupon.code });
});

router.post("/request", authenticate, async (req: AuthRequest, res) => {
  const { courseId, paymentMethodId, couponCode } = req.body;
  if (!courseId || !paymentMethodId) {
    return res.status(400).json({ error: "Bad Request", message: "courseId and paymentMethodId are required" });
  }

  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, parseInt(courseId)));
  if (!course) return res.status(404).json({ error: "Not Found", message: "Course not found" });

  const [method] = await db.select().from(paymentMethodsTable).where(eq(paymentMethodsTable.id, parseInt(paymentMethodId)));
  if (!method) return res.status(404).json({ error: "Not Found", message: "Payment method not found" });

  // Validate coupon if provided
  let discountPercent = 0;
  let validCouponCode: string | null = null;
  if (couponCode) {
    const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.code, couponCode.toUpperCase().trim()));
    if (coupon && coupon.isActive && (coupon.maxUses === null || coupon.usedCount < coupon.maxUses) && (!coupon.expiresAt || new Date() <= new Date(coupon.expiresAt))) {
      discountPercent = coupon.discountPercent;
      validCouponCode = coupon.code;
    }
  }

  const originalPrice = parseFloat(course.price);
  const finalAmount = originalPrice * (1 - discountPercent / 100);

  const [existing] = await db.select().from(paymentRequestsTable)
    .where(and(
      eq(paymentRequestsTable.userId, req.user!.id),
      eq(paymentRequestsTable.courseId, parseInt(courseId)),
      eq(paymentRequestsTable.status, "pending")
    ));

  if (existing) {
    return res.json({
      id: existing.id,
      paymentMethod: method,
      amount: finalAmount,
      originalAmount: originalPrice,
      discountPercent,
      courseName: course.name,
    });
  }

  // If course price is 0 → auto-enroll for free
  if (originalPrice === 0) {
    const [alreadySub] = await db.select().from(subscriptionsTable).where(
      and(eq(subscriptionsTable.userId, req.user!.id), eq(subscriptionsTable.courseId, parseInt(courseId)))
    );
    if (!alreadySub) {
      await db.insert(subscriptionsTable).values({ userId: req.user!.id, courseId: parseInt(courseId), isActive: true });
    }
    return res.status(201).json({ id: -1, freeEnrollment: true, courseName: course.name });
  }

  // If 100% discount → auto-approve as free
  if (discountPercent === 100 && validCouponCode) {
    await db.update(couponsTable).set({ usedCount: (await db.select().from(couponsTable).where(eq(couponsTable.code, validCouponCode)))[0].usedCount + 1 }).where(eq(couponsTable.code, validCouponCode));
    await db.insert(subscriptionsTable).values({ userId: req.user!.id, courseId: parseInt(courseId), isActive: true });
    return res.status(201).json({ id: -1, freeEnrollment: true, courseName: course.name });
  }

  const [request] = await db.insert(paymentRequestsTable).values({
    userId: req.user!.id,
    courseId: parseInt(courseId),
    paymentMethodId: parseInt(paymentMethodId),
    amount: String(Math.ceil(finalAmount)),
    status: "pending",
    couponCode: validCouponCode,
    discountPercent,
  } as any).returning();

  return res.status(201).json({
    id: request.id,
    paymentMethod: method,
    amount: finalAmount,
    originalAmount: originalPrice,
    discountPercent,
    courseName: course.name,
  });
});

router.post("/confirm", authenticate, upload.single("screenshot"), async (req: AuthRequest, res) => {
  const { paymentRequestId, senderPhone } = req.body;
  if (!paymentRequestId || !senderPhone) {
    return res.status(400).json({ error: "Bad Request", message: "paymentRequestId and senderPhone are required" });
  }

  if (!req.file) {
    return res.status(400).json({ error: "Bad Request", message: "Screenshot is required" });
  }

  const mime = req.file.mimetype || "image/jpeg";
  const base64Data = `data:${mime};base64,${req.file.buffer.toString("base64")}`;

  const [payReq] = await db.select().from(paymentRequestsTable)
    .where(eq(paymentRequestsTable.id, parseInt(paymentRequestId)));

  if (!payReq) {
    return res.status(404).json({ error: "Not Found", message: "Payment request not found" });
  }

  await db.update(paymentRequestsTable)
    .set({ senderPhone, screenshotUrl: base64Data, status: "awaiting_review", updatedAt: new Date() } as any)
    .where(and(
      eq(paymentRequestsTable.id, parseInt(paymentRequestId)),
      eq(paymentRequestsTable.userId, req.user!.id)
    ));

  // Increment coupon usage
  if ((payReq as any).couponCode) {
    const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.code, (payReq as any).couponCode));
    if (coupon) await db.update(couponsTable).set({ usedCount: coupon.usedCount + 1 }).where(eq(couponsTable.id, coupon.id));
  }

  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, payReq.courseId));
  const [method] = await db.select().from(paymentMethodsTable).where(eq(paymentMethodsTable.id, payReq.paymentMethodId));
  const [student] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));

  TG.paymentScreenshot({
    paymentRequestId: parseInt(paymentRequestId),
    studentName: student?.fullName || student?.email || "غير معروف",
    studentEmail: student?.email || "—",
    studentPhone: student?.phone || "غير محدد",
    courseName: course?.name || "غير محدد",
    courseGrade: course?.grade || "—",
    amount: parseFloat(payReq.amount),
    paymentMethod: method?.name || "غير محدد",
    paymentMethodNumber: method?.number || "—",
    senderPhone,
    buffer: req.file.buffer,
  }).catch(e => console.error("[TG] paymentScreenshot error:", e));

  return res.json({ success: true, message: "Payment confirmation submitted successfully" });
});

router.get("/my-requests", authenticate, async (req: AuthRequest, res) => {
  const requests = await db
    .select({
      id: paymentRequestsTable.id,
      status: paymentRequestsTable.status,
      amount: paymentRequestsTable.amount,
      createdAt: paymentRequestsTable.createdAt,
      updatedAt: paymentRequestsTable.updatedAt,
      courseName: coursesTable.name,
      courseThumbnail: coursesTable.thumbnailUrl,
      courseGrade: coursesTable.grade,
    })
    .from(paymentRequestsTable)
    .leftJoin(coursesTable, eq(paymentRequestsTable.courseId, coursesTable.id))
    .where(eq(paymentRequestsTable.userId, req.user!.id))
    .orderBy(desc(paymentRequestsTable.createdAt));

  return res.json(requests);
});

export default router;
