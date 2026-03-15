import { Router } from "express";
import { db } from "@workspace/db";
import { paymentMethodsTable, paymentRequestsTable, subscriptionsTable, coursesTable, usersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";
import { TG } from "../lib/telegram.js";
import multer from "multer";

const router = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.get("/methods", async (_req, res) => {
  const methods = await db.select().from(paymentMethodsTable).where(eq(paymentMethodsTable.isActive, true));
  return res.json(methods);
});

router.post("/request", authenticate, async (req: AuthRequest, res) => {
  const { courseId, paymentMethodId } = req.body;
  if (!courseId || !paymentMethodId) {
    return res.status(400).json({ error: "Bad Request", message: "courseId and paymentMethodId are required" });
  }

  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, parseInt(courseId)));
  if (!course) return res.status(404).json({ error: "Not Found", message: "Course not found" });

  const [method] = await db.select().from(paymentMethodsTable).where(eq(paymentMethodsTable.id, parseInt(paymentMethodId)));
  if (!method) return res.status(404).json({ error: "Not Found", message: "Payment method not found" });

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
      amount: parseFloat(course.price),
      courseName: course.name,
    });
  }

  const [request] = await db.insert(paymentRequestsTable).values({
    userId: req.user!.id,
    courseId: parseInt(courseId),
    paymentMethodId: parseInt(paymentMethodId),
    amount: course.price,
    status: "pending",
  }).returning();

  return res.status(201).json({
    id: request.id,
    paymentMethod: method,
    amount: parseFloat(course.price),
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
    .set({ senderPhone, screenshotUrl: base64Data, status: "awaiting_review", updatedAt: new Date() })
    .where(and(
      eq(paymentRequestsTable.id, parseInt(paymentRequestId)),
      eq(paymentRequestsTable.userId, req.user!.id)
    ));

  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, payReq.courseId));
  const [method] = await db.select().from(paymentMethodsTable).where(eq(paymentMethodsTable.id, payReq.paymentMethodId));
  const [student] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));

  TG.paymentScreenshot({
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

export default router;
