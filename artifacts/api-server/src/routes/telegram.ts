import { Router } from "express";
import { db } from "@workspace/db";
import {
  paymentRequestsTable, subscriptionsTable, usersTable,
  coursesTable, quizAttemptsTable, quizzesTable
} from "@workspace/db/schema";
import { eq, desc, count, avg, sql } from "drizzle-orm";
import { authenticate, requireAdmin } from "../middlewares/authenticate.js";

export const TG_TOKEN = "8701353306:AAHr6HZ7RB5D7f56fEa2hYShKigt8u82ZZI";
export const TG_CHAT_ID = "-5297385278";

// ─── Telegram helpers ──────────────────────────────────────────────────────────

export async function tgSendMessage(text: string, extra: Record<string, unknown> = {}) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TG_CHAT_ID, text, parse_mode: "Markdown", ...extra }),
    });
    if (!res.ok) console.error("[TG] sendMessage:", await res.text());
    return await res.json();
  } catch (e) { console.error("[TG]", e); }
}

export async function tgEditCaption(chatId: number | string, messageId: number, caption: string) {
  try {
    await fetch(`https://api.telegram.org/bot${TG_TOKEN}/editMessageCaption`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId, caption, parse_mode: "Markdown" }),
    });
  } catch (e) { console.error("[TG] editCaption:", e); }
}

export async function tgAnswerCallback(callbackQueryId: string, text: string, alert = false) {
  try {
    await fetch(`https://api.telegram.org/bot${TG_TOKEN}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: callbackQueryId, text, show_alert: alert }),
    });
  } catch (e) { console.error("[TG] answerCallback:", e); }
}

export async function tgEditReplyMarkup(chatId: number | string, messageId: number) {
  try {
    await fetch(`https://api.telegram.org/bot${TG_TOKEN}/editMessageReplyMarkup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } }),
    });
  } catch { /* noop */ }
}

// ─── Stats builder ─────────────────────────────────────────────────────────────

export async function buildStatsMessage(): Promise<string> {
  const [totalUsers] = await db.select({ c: count() }).from(usersTable).where(eq(usersTable.role, "student"));
  const [totalSubs] = await db.select({ c: count() }).from(subscriptionsTable).where(eq(subscriptionsTable.isActive, true));
  const [pending] = await db.select({ c: count() }).from(paymentRequestsTable).where(eq(paymentRequestsTable.status, "awaiting_review"));
  const [approved] = await db.select({ c: count() }).from(paymentRequestsTable).where(eq(paymentRequestsTable.status, "approved"));
  const [totalAttempts] = await db.select({ c: count() }).from(quizAttemptsTable);
  const [avgScoreRow] = await db.select({ a: avg(quizAttemptsTable.score) }).from(quizAttemptsTable);

  return (
    `📊 *إحصائيات برشامة بلس*\n\n` +
    `👤 إجمالي الطلاب: *${totalUsers?.c || 0}*\n` +
    `✅ اشتراكات نشطة: *${totalSubs?.c || 0}*\n` +
    `⏳ طلبات الدفع المعلقة: *${pending?.c || 0}*\n` +
    `💰 طلبات مقبولة: *${approved?.c || 0}*\n` +
    `📝 اختبارات مكتملة: *${totalAttempts?.c || 0}*\n` +
    `🎯 متوسط الدرجات: *${Math.round(parseFloat(avgScoreRow?.a || "0"))}%*\n\n` +
    `🕐 ${new Date().toLocaleString("ar-EG")}`
  );
}

// ─── Router ────────────────────────────────────────────────────────────────────

const router = Router();

// Telegram bot webhook (receives button callbacks)
router.post("/webhook", async (req, res) => {
  res.sendStatus(200); // Always respond immediately to Telegram

  const body = req.body;
  const callbackQuery = body?.callback_query;
  if (!callbackQuery) return;

  const { id: queryId, data: callbackData, message } = callbackQuery;
  if (!callbackData || !callbackData.includes("_")) return;

  const underscoreIdx = callbackData.indexOf("_");
  const action = callbackData.substring(0, underscoreIdx);
  const paymentId = parseInt(callbackData.substring(underscoreIdx + 1));

  if (isNaN(paymentId)) return;

  try {
    const [payReq] = await db.select().from(paymentRequestsTable).where(eq(paymentRequestsTable.id, paymentId));
    if (!payReq) {
      await tgAnswerCallback(queryId, "⚠️ الطلب غير موجود أو تم معالجته مسبقاً", true);
      return;
    }
    if (payReq.status !== "awaiting_review") {
      await tgAnswerCallback(queryId, "⚠️ تم معالجة هذا الطلب مسبقاً", true);
      await tgEditReplyMarkup(message.chat.id, message.message_id);
      return;
    }

    if (action === "approve") {
      // Approve payment + activate subscription
      await db.update(paymentRequestsTable)
        .set({ status: "approved", updatedAt: new Date() })
        .where(eq(paymentRequestsTable.id, paymentId));

      const expiresAt = new Date();
      expiresAt.setFullYear(expiresAt.getFullYear() + 1);

      // Upsert subscription
      const [existingSub] = await db.select().from(subscriptionsTable)
        .where(eq(subscriptionsTable.userId, payReq.userId));
      if (!existingSub) {
        await db.insert(subscriptionsTable).values({
          userId: payReq.userId, courseId: payReq.courseId, isActive: true, expiresAt,
        });
      } else {
        await db.update(subscriptionsTable)
          .set({ isActive: true, expiresAt })
          .where(eq(subscriptionsTable.id, existingSub.id));
      }

      const [student] = await db.select({ fullName: usersTable.fullName, phone: usersTable.phone })
        .from(usersTable).where(eq(usersTable.id, payReq.userId));
      const [course] = await db.select({ name: coursesTable.name }).from(coursesTable).where(eq(coursesTable.id, payReq.courseId));

      await tgAnswerCallback(queryId, "✅ تم القبول وتفعيل الاشتراك!", true);
      await tgEditCaption(
        message.chat.id, message.message_id,
        (message.caption || "") + `\n\n✅ *تمت الموافقة*\n👤 ${student?.fullName || ""} اشترك في ${course?.name || ""}`
      );
      await tgEditReplyMarkup(message.chat.id, message.message_id);

    } else if (action === "reject") {
      await db.update(paymentRequestsTable)
        .set({ status: "rejected", updatedAt: new Date() })
        .where(eq(paymentRequestsTable.id, paymentId));

      await tgAnswerCallback(queryId, "❌ تم رفض الطلب", false);
      await tgEditCaption(
        message.chat.id, message.message_id,
        (message.caption || "") + "\n\n❌ *تم الرفض*"
      );
      await tgEditReplyMarkup(message.chat.id, message.message_id);
    }
  } catch (e) {
    console.error("[TG Webhook]", e);
    await tgAnswerCallback(queryId, "❌ خطأ في المعالجة", true);
  }
});

// Manual stats endpoint (admin only)
router.post("/send-stats", authenticate, requireAdmin, async (_req, res) => {
  const text = await buildStatsMessage();
  await tgSendMessage(text);
  return res.json({ success: true, message: "Statistics sent to Telegram" });
});

// Register webhook with Telegram
router.post("/register-webhook", authenticate, requireAdmin, async (req, res) => {
  const { webhookUrl } = req.body;
  if (!webhookUrl) return res.status(400).json({ error: "webhookUrl is required" });

  try {
    const result = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: webhookUrl, allowed_updates: ["callback_query"] }),
    });
    const data = await result.json();
    return res.json(data);
  } catch (e: unknown) {
    return res.status(500).json({ error: String(e) });
  }
});

export default router;
