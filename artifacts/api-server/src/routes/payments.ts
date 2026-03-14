import { Router } from "express";
import { db } from "@workspace/db";
import {
  paymentMethodsTable, paymentRequestsTable,
  subscriptionsTable, coursesTable, unitsTable, discountCodesTable
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";
import multer from "multer";
import path from "path";
import fs from "fs";

import { TG_TOKEN, TG_CHAT_ID } from "./telegram.js";

async function sendTelegramPayment(data: {
  studentName: string; studentPhone: string; courseName: string; unitName?: string;
  amount: number; paymentMethod: string; senderPhone: string;
  screenshotPath: string; paymentId: number;
}) {
  try {
    const caption =
      `🔔 *طلب دفع جديد!*\n\n` +
      `👤 الطالب: ${data.studentName}\n` +
      `📞 موبايل الطالب: ${data.studentPhone}\n` +
      `📚 المادة: ${data.courseName}\n` +
      (data.unitName ? `📦 الشهر: ${data.unitName}\n` : "") +
      `💰 المبلغ: ${data.amount} جنيه\n` +
      `💳 طريقة الدفع: ${data.paymentMethod}\n` +
      `📲 رقم المحوّل: ${data.senderPhone}\n` +
      `🕐 الوقت: ${new Date().toLocaleString("ar-EG")}`;

    const inlineKeyboard = {
      inline_keyboard: [[
        { text: "✅ قبول وتفعيل", callback_data: `approve_${data.paymentId}` },
        { text: "❌ رفض", callback_data: `reject_${data.paymentId}` },
      ]],
    };

    const fileBuffer = fs.readFileSync(data.screenshotPath);
    const blob = new Blob([fileBuffer], { type: "image/jpeg" });
    const formData = new FormData();
    formData.append("chat_id", TG_CHAT_ID);
    formData.append("caption", caption);
    formData.append("parse_mode", "Markdown");
    formData.append("reply_markup", JSON.stringify(inlineKeyboard));
    formData.append("photo", blob, "screenshot.jpg");

    const res = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendPhoto`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) console.error("[TG]", await res.text());
  } catch (e) {
    console.error("[TG] Failed to send:", e);
  }
}

const router = Router();

const uploadDir = "/tmp/uploads";
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

router.get("/methods", async (_req, res) => {
  const methods = await db.select().from(paymentMethodsTable).where(eq(paymentMethodsTable.isActive, true));
  return res.json(methods);
});

// Create payment request — supports both course-wide and month-level (unitId)
router.post("/request", authenticate, async (req: AuthRequest, res) => {
  const { courseId, unitId, paymentMethodId, discountCode } = req.body;
  if (!courseId || !paymentMethodId) {
    return res.status(400).json({ error: "Bad Request", message: "courseId and paymentMethodId are required" });
  }

  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, parseInt(courseId)));
  if (!course) return res.status(404).json({ error: "Not Found", message: "Course not found" });

  const [method] = await db.select().from(paymentMethodsTable).where(eq(paymentMethodsTable.id, parseInt(paymentMethodId)));
  if (!method) return res.status(404).json({ error: "Not Found", message: "Payment method not found" });

  // Determine amount: month price if unitId provided, else course price
  let amount = course.price;
  let unitName: string | undefined;
  const unitIdNum = unitId ? parseInt(unitId) : null;

  // Apply discount code if provided
  if (discountCode) {
    const [dc] = await db.select().from(discountCodesTable).where(eq(discountCodesTable.code, String(discountCode).toUpperCase().trim()));
    if (dc && dc.isActive && (dc.maxUses === null || dc.usedCount < dc.maxUses) && (!dc.expiresAt || new Date() <= new Date(dc.expiresAt))) {
      const discountMultiplier = 1 - parseFloat(dc.discountPercent) / 100;
      amount = String(Math.round(parseFloat(String(amount)) * discountMultiplier));
      // Increment usage count (non-blocking)
      db.update(discountCodesTable).set({ usedCount: dc.usedCount + 1 }).where(eq(discountCodesTable.id, dc.id)).catch(() => {});
    }
  }

  if (unitIdNum) {
    const [unit] = await db.select().from(unitsTable).where(eq(unitsTable.id, unitIdNum));
    if (!unit) return res.status(404).json({ error: "Not Found", message: "Unit not found" });
    amount = unit.price ?? course.price;
    unitName = unit.name;
  }

  // Check for existing pending request
  const pendingFilter = unitIdNum
    ? and(
        eq(paymentRequestsTable.userId, req.user!.id),
        eq(paymentRequestsTable.courseId, parseInt(courseId)),
        eq(paymentRequestsTable.unitId, unitIdNum),
        eq(paymentRequestsTable.status, "pending"),
      )
    : and(
        eq(paymentRequestsTable.userId, req.user!.id),
        eq(paymentRequestsTable.courseId, parseInt(courseId)),
        eq(paymentRequestsTable.status, "pending"),
        sql`unit_id IS NULL`,
      );

  const [existing] = await db.select().from(paymentRequestsTable).where(pendingFilter!);

  if (existing) {
    return res.json({
      id: existing.id,
      paymentMethod: method,
      amount: parseFloat(amount),
      courseName: course.name,
      unitName,
    });
  }

  const [request] = await db.insert(paymentRequestsTable).values({
    userId: req.user!.id,
    courseId: parseInt(courseId),
    unitId: unitIdNum,
    paymentMethodId: parseInt(paymentMethodId),
    amount,
    status: "pending",
  }).returning();

  return res.status(201).json({
    id: request.id,
    paymentMethod: method,
    amount: parseFloat(amount),
    courseName: course.name,
    unitName,
  });
});

router.post("/confirm", authenticate, upload.single("screenshot"), async (req: AuthRequest, res) => {
  const { paymentRequestId, senderPhone } = req.body;
  if (!paymentRequestId || !senderPhone) {
    return res.status(400).json({ error: "Bad Request", message: "paymentRequestId and senderPhone are required" });
  }

  const screenshotUrl = req.file ? `/uploads/${req.file.filename}` : null;
  if (!screenshotUrl) {
    return res.status(400).json({ error: "Bad Request", message: "Screenshot is required" });
  }

  const [payReq] = await db.select().from(paymentRequestsTable)
    .where(eq(paymentRequestsTable.id, parseInt(paymentRequestId)));

  await db.update(paymentRequestsTable)
    .set({ senderPhone, screenshotUrl, status: "awaiting_review", updatedAt: new Date() })
    .where(and(
      eq(paymentRequestsTable.id, parseInt(paymentRequestId)),
      eq(paymentRequestsTable.userId, req.user!.id)
    ));

  // Telegram notification (non-blocking)
  if (payReq && req.file) {
    const [course] = await db.select({ name: coursesTable.name }).from(coursesTable).where(eq(coursesTable.id, payReq.courseId));
    const [method] = await db.select({ name: paymentMethodsTable.name }).from(paymentMethodsTable).where(eq(paymentMethodsTable.id, payReq.paymentMethodId));
    let unitName: string | undefined;
    if (payReq.unitId) {
      const [unit] = await db.select({ name: unitsTable.name }).from(unitsTable).where(eq(unitsTable.id, payReq.unitId));
      unitName = unit?.name;
    }
    sendTelegramPayment({
      studentName: req.user!.fullName || req.user!.email || "غير معروف",
      studentPhone: req.user!.phone || "غير محدد",
      courseName: course?.name || "غير محدد",
      unitName,
      amount: parseFloat(payReq.amount),
      paymentMethod: method?.name || "غير محدد",
      senderPhone,
      screenshotPath: req.file.path,
      paymentId: payReq.id,
    }).catch(() => { });
  }

  return res.json({ success: true, message: "Payment confirmation submitted successfully" });
});

// ── Validate discount code (student-facing) ────────────────────────────────────
router.post("/validate-code", authenticate, async (req: AuthRequest, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: "Bad Request", message: "code required" });

  const [dc] = await db.select().from(discountCodesTable).where(eq(discountCodesTable.code, code.toUpperCase().trim()));
  if (!dc) return res.status(404).json({ error: "Not Found", message: "كود غير صحيح" });
  if (!dc.isActive) return res.status(400).json({ error: "Invalid", message: "الكود غير مفعّل" });
  if (dc.maxUses !== null && dc.usedCount >= dc.maxUses)
    return res.status(400).json({ error: "Exhausted", message: "انتهت استخدامات الكود" });
  if (dc.expiresAt && new Date() > new Date(dc.expiresAt))
    return res.status(400).json({ error: "Expired", message: "انتهت صلاحية الكود" });

  return res.json({
    id: dc.id,
    code: dc.code,
    name: dc.name,
    discountPercent: parseFloat(dc.discountPercent),
  });
});

export default router;
