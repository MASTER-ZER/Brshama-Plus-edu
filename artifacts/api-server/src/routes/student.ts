import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, subscriptionsTable, coursesTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = "/tmp/uploads/profiles";
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `${Date.now()}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

const TG_TOKEN = "8701353306:AAHr6HZ7RB5D7f56fEa2hYShKigt8u82ZZI";
const TG_CHAT_ID = "-5297385278";

async function sendTelegramNewStudent(data: {
  fullName: string; email: string; phone: string;
  gender: string; governorate: string; grade: string; birthDate: string;
}) {
  try {
    const genderText = data.gender === "male" ? "ذكر 👦" : "أنثى 👧";
    const message =
      `🎓 *طالب جديد انضم للمنصة!*\n\n` +
      `👤 الاسم: ${data.fullName}\n` +
      `📧 الإيميل: ${data.email}\n` +
      `📞 الموبايل: ${data.phone}\n` +
      `${data.gender === "male" ? "👦" : "👧"} النوع: ${genderText}\n` +
      `📍 المحافظة: ${data.governorate}\n` +
      `🎒 الصف: ${data.grade}\n` +
      `🎂 تاريخ الميلاد: ${data.birthDate}\n` +
      `🕐 التوقيت: ${new Date().toLocaleString("ar-EG")}`;

    await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TG_CHAT_ID, text: message, parse_mode: "Markdown" }),
    });
  } catch (e) {
    console.error("[TG] New student notification failed:", e);
  }
}

const router = Router();

router.post("/onboarding", authenticate, async (req: AuthRequest, res) => {
  const { fullName, birthDate, gender, governorate, grade, semester, phone } = req.body;
  if (!fullName || !birthDate || !gender || !governorate || !grade || !semester || !phone) {
    return res.status(400).json({ error: "Bad Request", message: "All fields are required" });
  }

  const [user] = await db.update(usersTable)
    .set({ fullName, birthDate, gender, governorate, grade, semester, phone, onboardingCompleted: true })
    .where(eq(usersTable.id, req.user!.id))
    .returning();

  // Telegram notification (non-blocking)
  sendTelegramNewStudent({
    fullName, email: user.email, phone,
    gender, governorate, grade, birthDate,
  }).catch(() => {});

  return res.json({
    id: user.id,
    email: user.email,
    role: user.role,
    onboardingCompleted: user.onboardingCompleted,
    isBanned: user.isBanned,
    fullName: user.fullName,
    grade: user.grade,
    semester: user.semester,
    phone: user.phone,
    birthDate: user.birthDate,
    gender: user.gender,
    governorate: user.governorate,
  });
});

router.get("/profile", authenticate, async (req: AuthRequest, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) return res.status(404).json({ error: "Not Found" });
  return res.json({
    id: user.id,
    email: user.email,
    fullName: user.fullName || "",
    grade: user.grade || "",
    semester: user.semester || "",
    phone: user.phone || "",
    birthDate: user.birthDate || "",
    gender: user.gender || "",
    governorate: user.governorate || "",
    profilePhoto: user.profilePhoto || "",
  });
});

router.put("/profile", authenticate, async (req: AuthRequest, res) => {
  const { fullName, phone, gender, governorate } = req.body;
  if (!fullName || !phone || !gender || !governorate) {
    return res.status(400).json({ error: "Bad Request", message: "All fields are required" });
  }
  const [user] = await db.update(usersTable)
    .set({ fullName, phone, gender, governorate })
    .where(eq(usersTable.id, req.user!.id))
    .returning();
  return res.json({
    id: user.id,
    email: user.email,
    fullName: user.fullName || "",
    grade: user.grade || "",
    semester: user.semester || "",
    phone: user.phone || "",
    birthDate: user.birthDate || "",
    gender: user.gender || "",
    governorate: user.governorate || "",
    profilePhoto: user.profilePhoto || "",
  });
});

router.post("/profile/photo", authenticate, upload.single("photo"), async (req: AuthRequest, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Bad Request", message: "No photo provided" });
  }
  const photoUrl = `/api/uploads/profiles/${req.file.filename}`;
  const [user] = await db.update(usersTable)
    .set({ profilePhoto: photoUrl })
    .where(eq(usersTable.id, req.user!.id))
    .returning();
  return res.json({ profilePhoto: user.profilePhoto });
});

router.get("/subscriptions", authenticate, async (req: AuthRequest, res) => {
  const subs = await db
    .select({
      id: subscriptionsTable.id,
      courseId: subscriptionsTable.courseId,
      courseName: coursesTable.name,
      expiresAt: subscriptionsTable.expiresAt,
      isActive: subscriptionsTable.isActive,
    })
    .from(subscriptionsTable)
    .leftJoin(coursesTable, eq(subscriptionsTable.courseId, coursesTable.id))
    .where(and(eq(subscriptionsTable.userId, req.user!.id), eq(subscriptionsTable.isActive, true)));

  return res.json(subs.map(s => ({
    id: s.id,
    courseId: s.courseId,
    courseName: s.courseName || "",
    expiresAt: s.expiresAt ? s.expiresAt.toISOString() : null,
    isActive: s.isActive,
  })));
});

export default router;
