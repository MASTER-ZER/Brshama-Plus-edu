import { Router } from "express";
import { db } from "@workspace/db";
import { paymentRequestsTable, subscriptionsTable, usersTable, coursesTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { tgAnswerCallbackQuery, tgEditCaption, tgRemoveKeyboard, tgSend } from "../lib/telegram.js";

const router = Router();

// POST /telegram/webhook — receives updates from Telegram
router.post("/webhook", async (req, res) => {
  // Always respond 200 immediately so Telegram doesn't retry
  res.sendStatus(200);

  const update = req.body;
  if (!update?.callback_query) return;

  const cq = update.callback_query;
  const callbackQueryId: string = cq.id;
  const data: string = cq.data || "";
  const messageId: number | undefined = cq.message?.message_id;
  // Detect if original message is a photo (has caption) or text
  const isPhoto = !!cq.message?.caption;

  const [action, idStr] = data.split(":");
  const paymentId = parseInt(idStr);

  if (!paymentId || isNaN(paymentId)) {
    await tgAnswerCallbackQuery(callbackQueryId, "❌ معرّف الطلب غير صالح");
    return;
  }

  if (action === "approve") {
    // ── Approve payment ───────────────────────────────────────────────────────
    const [payment] = await db.select().from(paymentRequestsTable)
      .where(eq(paymentRequestsTable.id, paymentId));

    if (!payment) {
      await tgAnswerCallbackQuery(callbackQueryId, "⚠️ الطلب غير موجود");
      return;
    }
    if (payment.status === "approved") {
      await tgAnswerCallbackQuery(callbackQueryId, "✅ الطلب مقبول مسبقاً");
      return;
    }
    if (payment.status === "rejected") {
      await tgAnswerCallbackQuery(callbackQueryId, "⚠️ الطلب مرفوض مسبقاً — لا يمكن قبوله");
      return;
    }

    // Update DB
    await db.update(paymentRequestsTable)
      .set({ status: "approved", updatedAt: new Date() })
      .where(eq(paymentRequestsTable.id, paymentId));

    // Create / activate subscription
    const [existingSub] = await db.select().from(subscriptionsTable)
      .where(and(
        eq(subscriptionsTable.userId, payment.userId),
        eq(subscriptionsTable.courseId, payment.courseId)
      ));
    if (!existingSub) {
      await db.insert(subscriptionsTable).values({ userId: payment.userId, courseId: payment.courseId, isActive: true });
    } else {
      await db.update(subscriptionsTable).set({ isActive: true })
        .where(and(eq(subscriptionsTable.userId, payment.userId), eq(subscriptionsTable.courseId, payment.courseId)));
    }

    // Fetch info
    const [student] = await db.select({ fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone })
      .from(usersTable).where(eq(usersTable.id, payment.userId));
    const [course] = await db.select({ name: coursesTable.name })
      .from(coursesTable).where(eq(coursesTable.id, payment.courseId));

    const studentName = student?.fullName || student?.email || "غير معروف";
    const studentPhone = student?.phone || "—";
    const courseName = course?.name || "غير محدد";
    const amount = parseFloat(payment.amount);
    const now = new Date().toLocaleString("ar-EG");

    // Answer button click (shows toast on phone)
    await tgAnswerCallbackQuery(callbackQueryId, "✅ تم قبول الطلب بنجاح!");

    // Remove inline keyboard from original message
    if (messageId) {
      if (isPhoto) {
        // For photo messages: update caption + remove buttons
        const originalCaption = cq.message?.caption || "";
        await tgEditCaption(messageId, `✅ مقبول\n\n${originalCaption}`);
      } else {
        // For text messages: just remove buttons
        await tgRemoveKeyboard(messageId);
      }
    }

    // Send confirmation message
    await tgSend(
      `✅ تم قبول طلب الدفع #${paymentId}!\n\n` +
      `👤 الطالب: ${studentName}\n` +
      `📞 الموبايل: ${studentPhone}\n` +
      `📚 المادة: ${courseName}\n` +
      `💰 المبلغ: ${amount} جنيه\n` +
      `🕐 وقت القبول: ${now}`
    );

  } else if (action === "reject") {
    // ── Reject payment ────────────────────────────────────────────────────────
    const [payment] = await db.select().from(paymentRequestsTable)
      .where(eq(paymentRequestsTable.id, paymentId));

    if (!payment) {
      await tgAnswerCallbackQuery(callbackQueryId, "⚠️ الطلب غير موجود");
      return;
    }
    if (payment.status === "approved") {
      await tgAnswerCallbackQuery(callbackQueryId, "⚠️ الطلب مقبول مسبقاً — لا يمكن رفضه");
      return;
    }
    if (payment.status === "rejected") {
      await tgAnswerCallbackQuery(callbackQueryId, "❌ الطلب مرفوض مسبقاً");
      return;
    }

    await db.update(paymentRequestsTable)
      .set({ status: "rejected", updatedAt: new Date() })
      .where(eq(paymentRequestsTable.id, paymentId));

    const [student] = await db.select({ fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone })
      .from(usersTable).where(eq(usersTable.id, payment.userId));
    const [course] = await db.select({ name: coursesTable.name })
      .from(coursesTable).where(eq(coursesTable.id, payment.courseId));

    const studentName = student?.fullName || student?.email || "غير معروف";
    const studentPhone = student?.phone || "—";
    const courseName = course?.name || "غير محدد";
    const now = new Date().toLocaleString("ar-EG");

    await tgAnswerCallbackQuery(callbackQueryId, "❌ تم رفض الطلب");

    // Remove inline keyboard from original message
    if (messageId) {
      if (isPhoto) {
        const originalCaption = cq.message?.caption || "";
        await tgEditCaption(messageId, `❌ مرفوض\n\n${originalCaption}`);
      } else {
        await tgRemoveKeyboard(messageId);
      }
    }

    await tgSend(
      `❌ تم رفض طلب الدفع #${paymentId}\n\n` +
      `👤 الطالب: ${studentName}\n` +
      `📞 الموبايل: ${studentPhone}\n` +
      `📚 المادة: ${courseName}\n` +
      `🕐 وقت الرفض: ${now}`
    );

  } else {
    await tgAnswerCallbackQuery(callbackQueryId, "⚠️ أمر غير معروف");
  }
});

// GET /telegram/webhook — health check
router.get("/webhook", (_req, res) => {
  res.json({ ok: true, status: "Telegram webhook active" });
});

export default router;
