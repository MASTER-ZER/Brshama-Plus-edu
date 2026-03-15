import fs from "fs";

const TG_TOKEN = "8701353306:AAHr6HZ7RB5D7f56fEa2hYShKigt8u82ZZI";
const TG_CHAT_ID = "-5297385278";
const BASE = `https://api.telegram.org/bot${TG_TOKEN}`;

export async function tgSend(text: string): Promise<void> {
  try {
    const res = await fetch(`${BASE}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TG_CHAT_ID, text, parse_mode: "Markdown" }),
    });
    if (!res.ok) console.error("[TG]", await res.text());
  } catch (e) {
    console.error("[TG] sendMessage failed:", e);
  }
}

export async function tgSendPhoto(caption: string, filePath: string): Promise<void> {
  try {
    const fileBuffer = fs.readFileSync(filePath);
    const blob = new Blob([fileBuffer], { type: "image/jpeg" });
    const formData = new FormData();
    formData.append("chat_id", TG_CHAT_ID);
    formData.append("caption", caption);
    formData.append("parse_mode", "Markdown");
    formData.append("photo", blob, "photo.jpg");
    const res = await fetch(`${BASE}/sendPhoto`, { method: "POST", body: formData });
    if (!res.ok) console.error("[TG]", await res.text());
  } catch (e) {
    console.error("[TG] sendPhoto failed:", e);
  }
}

export const TG = {
  newStudent(d: { fullName: string; email: string; phone: string; gender: string; governorate: string; grade: string; birthDate: string }) {
    return tgSend(
      `🎓 *طالب جديد انضم للمنصة!*\n\n` +
      `👤 الاسم: ${d.fullName}\n` +
      `📧 الإيميل: ${d.email}\n` +
      `📞 الموبايل: ${d.phone}\n` +
      `${d.gender === "male" ? "👦" : "👧"} النوع: ${d.gender === "male" ? "ذكر" : "أنثى"}\n` +
      `📍 المحافظة: ${d.governorate}\n` +
      `🎒 الصف: ${d.grade}\n` +
      `🎂 تاريخ الميلاد: ${d.birthDate}\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`
    );
  },

  paymentScreenshot(d: { studentName: string; studentPhone: string; courseName: string; amount: number; paymentMethod: string; senderPhone: string; screenshotPath: string }) {
    const caption =
      `🔔 *طلب دفع جديد!*\n\n` +
      `👤 الطالب: ${d.studentName}\n` +
      `📞 موبايل الطالب: ${d.studentPhone}\n` +
      `📚 المادة: ${d.courseName}\n` +
      `💰 المبلغ: ${d.amount} جنيه\n` +
      `💳 طريقة الدفع: ${d.paymentMethod}\n` +
      `📲 رقم المحوّل: ${d.senderPhone}\n` +
      `🕐 الوقت: ${new Date().toLocaleString("ar-EG")}`;
    return tgSendPhoto(caption, d.screenshotPath);
  },

  paymentApproved(d: { studentName: string; courseName: string; amount: number }) {
    return tgSend(
      `✅ *تم قبول طلب الدفع!*\n\n` +
      `👤 الطالب: ${d.studentName}\n` +
      `📚 المادة: ${d.courseName}\n` +
      `💰 المبلغ: ${d.amount} جنيه\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`
    );
  },

  paymentRejected(d: { studentName: string; courseName: string }) {
    return tgSend(
      `❌ *تم رفض طلب الدفع*\n\n` +
      `👤 الطالب: ${d.studentName}\n` +
      `📚 المادة: ${d.courseName}\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`
    );
  },

  competitionSubmitted(d: { studentName: string; competitionTitle: string; score: number; rank: number; totalParticipants: number }) {
    return tgSend(
      `🏆 *مشارك جديد في مسابقة!*\n\n` +
      `👤 الطالب: ${d.studentName}\n` +
      `⚡ المسابقة: ${d.competitionTitle}\n` +
      `📊 النتيجة: ${d.score}%\n` +
      `🥇 الترتيب: #${d.rank} من ${d.totalParticipants}\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`
    );
  },

  profilePhotoUploaded(d: { studentName: string; email: string }) {
    return tgSend(
      `📸 *تحديث صورة شخصية*\n\n` +
      `👤 الطالب: ${d.studentName}\n` +
      `📧 الإيميل: ${d.email}\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`
    );
  },
};
