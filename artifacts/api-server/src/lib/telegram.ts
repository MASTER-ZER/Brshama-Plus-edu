import { db } from "@workspace/db";
import { telegramRecipientsTable } from "@workspace/db/schema";

const TG_TOKEN = "8701353306:AAHr6HZ7RB5D7f56fEa2hYShKigt8u82ZZI";
const BASE = `https://api.telegram.org/bot${TG_TOKEN}`;

// ─── Dynamic recipients from DB ──────────────────────────────────────────────

let cachedRecipients: string[] | null = null;
let cacheExpiry = 0;
const CACHE_TTL = 30_000; // 30 seconds

async function getRecipients(): Promise<string[]> {
  if (cachedRecipients && Date.now() < cacheExpiry) return cachedRecipients;
  try {
    const rows = await db.select({ chatId: telegramRecipientsTable.chatId }).from(telegramRecipientsTable);
    cachedRecipients = rows.map(r => r.chatId).filter(Boolean);
    cacheExpiry = Date.now() + CACHE_TTL;
    if (cachedRecipients.length === 0) {
      // Fallback to env or hardcoded defaults if table is empty
      cachedRecipients = ["6602868710", "-5297385278"];
    }
  } catch (e) {
    console.error("[TG] Failed to load recipients from DB:", e);
    cachedRecipients = cachedRecipients ?? ["6602868710", "-5297385278"];
  }
  return cachedRecipients!;
}

/** Invalidate recipients cache (call after DB changes) */
export function invalidateTGCache() {
  cachedRecipients = null;
  cacheExpiry = 0;
}

// ─── Types ───────────────────────────────────────────────────────────────────

type InlineKeyboard = { inline_keyboard: { text: string; callback_data: string }[][] };

// ─── Core send helpers ────────────────────────────────────────────────────────

/** Send plain text to ALL recipients in parallel */
export async function tgSend(text: string): Promise<void> {
  const recipients = await getRecipients();
  await Promise.all(recipients.map(async (chatId) => {
    try {
      const res = await fetch(`${BASE}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
      });
      if (!res.ok) console.error(`[TG] sendMessage to ${chatId}:`, await res.text());
    } catch (e) {
      console.error(`[TG] sendMessage to ${chatId} failed:`, e);
    }
  }));
}

/** Send text with inline keyboard to ALL recipients; returns first successful message_id */
export async function tgSendWithKeyboard(text: string, keyboard: InlineKeyboard): Promise<number | null> {
  const recipients = await getRecipients();
  const results = await Promise.all(recipients.map(async (chatId) => {
    try {
      const res = await fetch(`${BASE}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, reply_markup: keyboard }),
      });
      if (!res.ok) { console.error(`[TG] sendWithKeyboard to ${chatId}:`, await res.text()); return null; }
      const data = await res.json() as any;
      return (data?.result?.message_id as number) ?? null;
    } catch (e) {
      console.error(`[TG] sendWithKeyboard to ${chatId} failed:`, e);
      return null;
    }
  }));
  return results.find(id => id !== null) ?? null;
}

/** Send photo with caption + inline keyboard to ALL recipients */
export async function tgSendPhotoWithKeyboard(
  caption: string,
  buffer: Buffer,
  keyboard: InlineKeyboard,
  filename = "screenshot.jpg",
): Promise<number | null> {
  const recipients = await getRecipients();
  const results = await Promise.all(recipients.map(async (chatId) => {
    try {
      const blob = new Blob([buffer], { type: "image/jpeg" });
      const formData = new FormData();
      formData.append("chat_id", chatId);
      formData.append("caption", caption);
      formData.append("photo", blob, filename);
      formData.append("reply_markup", JSON.stringify(keyboard));
      const res = await fetch(`${BASE}/sendPhoto`, { method: "POST", body: formData });
      if (!res.ok) {
        console.error(`[TG] sendPhoto to ${chatId} failed:`, await res.text());
        return await _sendWithKeyboardToOne(chatId, caption, keyboard);
      }
      const data = await res.json() as any;
      return (data?.result?.message_id as number) ?? null;
    } catch (e) {
      console.error(`[TG] sendPhotoWithKeyboard to ${chatId} failed:`, e);
      return null;
    }
  }));
  return results.find(id => id !== null) ?? null;
}

/** Internal: send text+keyboard to one specific chat */
async function _sendWithKeyboardToOne(chatId: string, text: string, keyboard: InlineKeyboard): Promise<number | null> {
  try {
    const res = await fetch(`${BASE}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, reply_markup: keyboard }),
    });
    if (!res.ok) return null;
    const data = await res.json() as any;
    return (data?.result?.message_id as number) ?? null;
  } catch {
    return null;
  }
}

// ─── Callback / edit helpers (use the specific chatId from the callback_query) ─

/** Answer a callback button click (required within 10 s) */
export async function tgAnswerCallbackQuery(callbackQueryId: string, text: string): Promise<void> {
  try {
    await fetch(`${BASE}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: callbackQueryId, text, show_alert: false }),
    });
  } catch (e) {
    console.error("[TG] answerCallbackQuery failed:", e);
  }
}

/** Edit caption of a photo message in a specific chat */
export async function tgEditCaption(chatId: string | number, messageId: number, caption: string): Promise<void> {
  try {
    const res = await fetch(`${BASE}/editMessageCaption`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: String(chatId), message_id: messageId, caption }),
    });
    if (!res.ok) console.error("[TG] editMessageCaption:", await res.text());
  } catch (e) {
    console.error("[TG] editMessageCaption failed:", e);
  }
}

/** Remove inline keyboard from a message in a specific chat */
export async function tgRemoveKeyboard(chatId: string | number, messageId: number): Promise<void> {
  try {
    await fetch(`${BASE}/editMessageReplyMarkup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: String(chatId), message_id: messageId, reply_markup: { inline_keyboard: [] } }),
    });
  } catch (e) {
    console.error("[TG] removeKeyboard failed:", e);
  }
}

/** Register webhook URL with Telegram */
export async function tgSetWebhook(url: string): Promise<void> {
  try {
    const res = await fetch(`${BASE}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, drop_pending_updates: false }),
    });
    const data = await res.json() as any;
    if (data.ok) {
      console.log("[TG] Webhook set:", url);
    } else {
      console.error("[TG] setWebhook failed:", data.description);
    }
  } catch (e) {
    console.error("[TG] setWebhook error:", e);
  }
}

/** Legacy: send photo without keyboard */
export async function tgSendPhotoBuffer(caption: string, buffer: Buffer, filename = "screenshot.jpg"): Promise<void> {
  const recipients = await getRecipients();
  await Promise.all(recipients.map(async (chatId) => {
    try {
      const blob = new Blob([buffer], { type: "image/jpeg" });
      const formData = new FormData();
      formData.append("chat_id", chatId);
      formData.append("caption", caption);
      formData.append("photo", blob, filename);
      const res = await fetch(`${BASE}/sendPhoto`, { method: "POST", body: formData });
      if (!res.ok) {
        await fetch(`${BASE}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text: caption }),
        });
      }
    } catch (e) {
      console.error(`[TG] sendPhotoBuffer to ${chatId} failed:`, e);
    }
  }));
}

// ─── High-level TG object ────────────────────────────────────────────────────

export const TG = {
  newStudent(d: {
    fullName: string; email: string; phone: string; gender: string;
    governorate: string; grade: string; birthDate: string; semester?: string;
  }) {
    return tgSend(
      `🎓 طالب جديد انضم لـ Brshama Plus!\n\n` +
      `👤 الاسم: ${d.fullName}\n` +
      `📧 الإيميل: ${d.email}\n` +
      `📞 الموبايل: ${d.phone}\n` +
      `${d.gender === "male" ? "👦" : "👧"} النوع: ${d.gender === "male" ? "ذكر" : "أنثى"}\n` +
      `📍 المحافظة: ${d.governorate}\n` +
      `🎒 الصف: ${d.grade}\n` +
      `📅 الترم: ${d.semester === "first" ? "الأول" : d.semester === "second" ? "الثاني" : "—"}\n` +
      `🎂 الميلاد: ${d.birthDate}\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`
    );
  },

  paymentScreenshot(d: {
    paymentRequestId: number;
    studentName: string; studentEmail: string; studentPhone: string;
    courseName: string; courseGrade: string; amount: number;
    paymentMethod: string; paymentMethodNumber: string; senderPhone: string;
    buffer?: Buffer;
  }): Promise<number | null> {
    const caption =
      `🔔 طلب دفع جديد!\n\n` +
      `👤 الطالب: ${d.studentName}\n` +
      `📧 الإيميل: ${d.studentEmail}\n` +
      `📞 موبايل الطالب: ${d.studentPhone}\n` +
      `📚 المادة: ${d.courseName}\n` +
      `🎒 الصف: ${d.courseGrade}\n` +
      `💰 المبلغ: ${d.amount} جنيه\n` +
      `💳 طريقة الدفع: ${d.paymentMethod}\n` +
      `📲 رقم المحفظة: ${d.paymentMethodNumber}\n` +
      `📱 رقم المحوّل: ${d.senderPhone}\n` +
      `🕐 الوقت: ${new Date().toLocaleString("ar-EG")}`;

    const keyboard: InlineKeyboard = {
      inline_keyboard: [[
        { text: "✅ قبول", callback_data: `approve:${d.paymentRequestId}` },
        { text: "❌ رفض",  callback_data: `reject:${d.paymentRequestId}` },
      ]],
    };

    if (d.buffer) {
      return tgSendPhotoWithKeyboard(caption, d.buffer, keyboard, "payment_proof.jpg");
    }
    return tgSendWithKeyboard(caption, keyboard);
  },

  paymentApproved(d: { studentName: string; studentPhone: string; courseName: string; amount: number }) {
    return tgSend(
      `✅ تم قبول طلب الدفع!\n\n` +
      `👤 الطالب: ${d.studentName}\n` +
      `📞 الموبايل: ${d.studentPhone}\n` +
      `📚 المادة: ${d.courseName}\n` +
      `💰 المبلغ: ${d.amount} جنيه\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`
    );
  },

  paymentRejected(d: { studentName: string; studentPhone: string; courseName: string }) {
    return tgSend(
      `❌ تم رفض طلب الدفع\n\n` +
      `👤 الطالب: ${d.studentName}\n` +
      `📞 الموبايل: ${d.studentPhone}\n` +
      `📚 المادة: ${d.courseName}\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`
    );
  },

  competitionSubmitted(d: {
    studentName: string; competitionTitle: string;
    score: number; rank: number; totalParticipants: number;
  }) {
    return tgSend(
      `🏆 مشارك جديد في مسابقة!\n\n` +
      `👤 الطالب: ${d.studentName}\n` +
      `⚡ المسابقة: ${d.competitionTitle}\n` +
      `📊 النتيجة: ${d.score}%\n` +
      `🥇 الترتيب: ${d.rank} من ${d.totalParticipants}\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`
    );
  },
};
