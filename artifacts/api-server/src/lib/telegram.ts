const TG_TOKEN = "8701353306:AAHr6HZ7RB5D7f56fEa2hYShKigt8u82ZZI";
const TG_CHAT_ID = "6602868710";
const BASE = `https://api.telegram.org/bot${TG_TOKEN}`;

type InlineKeyboard = { inline_keyboard: { text: string; callback_data: string }[][] };

export async function tgSend(text: string): Promise<void> {
  try {
    const res = await fetch(`${BASE}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TG_CHAT_ID, text }),
    });
    if (!res.ok) console.error("[TG]", await res.text());
  } catch (e) {
    console.error("[TG] sendMessage failed:", e);
  }
}

export async function tgSendWithKeyboard(text: string, keyboard: InlineKeyboard): Promise<number | null> {
  try {
    const res = await fetch(`${BASE}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TG_CHAT_ID, text, reply_markup: keyboard }),
    });
    if (!res.ok) { console.error("[TG]", await res.text()); return null; }
    const data = await res.json() as any;
    return data?.result?.message_id ?? null;
  } catch (e) {
    console.error("[TG] sendMessageWithKeyboard failed:", e);
    return null;
  }
}

export async function tgSendPhotoWithKeyboard(caption: string, buffer: Buffer, keyboard: InlineKeyboard, filename = "screenshot.jpg"): Promise<number | null> {
  try {
    const blob = new Blob([buffer], { type: "image/jpeg" });
    const formData = new FormData();
    formData.append("chat_id", TG_CHAT_ID);
    formData.append("caption", caption);
    formData.append("photo", blob, filename);
    formData.append("reply_markup", JSON.stringify(keyboard));
    const res = await fetch(`${BASE}/sendPhoto`, { method: "POST", body: formData });
    if (!res.ok) {
      console.error("[TG] sendPhoto failed:", await res.text());
      return await tgSendWithKeyboard(caption, keyboard);
    }
    const data = await res.json() as any;
    return data?.result?.message_id ?? null;
  } catch (e) {
    console.error("[TG] sendPhotoWithKeyboard failed:", e);
    return await tgSendWithKeyboard(caption, keyboard).catch(() => null);
  }
}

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

export async function tgEditCaption(messageId: number, caption: string): Promise<void> {
  try {
    const res = await fetch(`${BASE}/editMessageCaption`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TG_CHAT_ID, message_id: messageId, caption }),
    });
    if (!res.ok) console.error("[TG] editMessageCaption:", await res.text());
  } catch (e) {
    console.error("[TG] editMessageCaption failed:", e);
  }
}

export async function tgRemoveKeyboard(messageId: number): Promise<void> {
  try {
    await fetch(`${BASE}/editMessageReplyMarkup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TG_CHAT_ID, message_id: messageId, reply_markup: { inline_keyboard: [] } }),
    });
  } catch (e) {
    console.error("[TG] removeKeyboard failed:", e);
  }
}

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

export async function tgSendPhotoBuffer(caption: string, buffer: Buffer, filename = "screenshot.jpg"): Promise<void> {
  try {
    const blob = new Blob([buffer], { type: "image/jpeg" });
    const formData = new FormData();
    formData.append("chat_id", TG_CHAT_ID);
    formData.append("caption", caption);
    formData.append("photo", blob, filename);
    const res = await fetch(`${BASE}/sendPhoto`, { method: "POST", body: formData });
    if (!res.ok) {
      console.error("[TG] sendPhoto failed:", await res.text());
      await tgSend(caption);
    }
  } catch (e) {
    console.error("[TG] sendPhotoBuffer failed:", e);
    await tgSend(caption).catch(() => {});
  }
}

export const TG = {
  newStudent(d: { fullName: string; email: string; phone: string; gender: string; governorate: string; grade: string; birthDate: string; semester?: string }) {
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
    studentName: string;
    studentEmail: string;
    studentPhone: string;
    courseName: string;
    courseGrade: string;
    amount: number;
    paymentMethod: string;
    paymentMethodNumber: string;
    senderPhone: string;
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

  competitionSubmitted(d: { studentName: string; competitionTitle: string; score: number; rank: number; totalParticipants: number }) {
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
