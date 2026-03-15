import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, subscriptionsTable, coursesTable, quizAttemptsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";
import { TG } from "../lib/telegram.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = "/tmp/uploads/profiles";
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `${Date.now()}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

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
  TG.newStudent({ fullName, email: user.email, phone, gender, governorate, grade, birthDate, semester }).catch(() => {});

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
    return res.status(400).json({ error: "Bad Request", message: "لم يتم رفع صورة" });
  }
  const photoUrl = `/api/uploads/profiles/${req.file.filename}`;
  const [user] = await db.update(usersTable)
    .set({ profilePhoto: photoUrl })
    .where(eq(usersTable.id, req.user!.id))
    .returning();

  TG.profilePhotoUploaded({ studentName: user.fullName || user.email, email: user.email }).catch(() => {});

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

// ── My Stats (XP, level, streak, quiz results) ───────────────────────────────
router.get("/my-stats", authenticate, async (req: AuthRequest, res) => {
  const userId = req.user!.id;

  // All quiz attempts for this student
  const attempts = await db
    .select({ score: quizAttemptsTable.score, completedAt: quizAttemptsTable.completedAt })
    .from(quizAttemptsTable)
    .where(eq(quizAttemptsTable.userId, userId));

  const totalQuizzes   = attempts.length;
  const passingQuizzes = attempts.filter(a => parseFloat(a.score) >= 60).length;
  const starsEarned    = attempts.filter(a => parseFloat(a.score) >= 80).length;

  // XP: each attempt gives (score * 0.5) XP → max 50 XP per quiz
  const totalXP = Math.round(attempts.reduce((sum, a) => sum + parseFloat(a.score) * 0.5, 0));
  const xpPerLevel = 200;
  const level = Math.floor(totalXP / xpPerLevel) + 1;
  const xpInLevel = totalXP % xpPerLevel;

  // Streak: count consecutive days ending today where user did ≥1 quiz
  const attemptDays = new Set(
    attempts.map(a => new Date(a.completedAt).toISOString().split("T")[0])
  );
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    if (attemptDays.has(key)) streak++;
    else if (i > 0) break; // gap found
  }

  // Active subscriptions count
  const subs = await db
    .select({ id: subscriptionsTable.id })
    .from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.userId, userId), eq(subscriptionsTable.isActive, true)));

  return res.json({
    totalXP,
    level,
    xpInLevel,
    xpPerLevel,
    totalQuizzes,
    passingQuizzes,
    starsEarned,
    streak,
    activeSubscriptions: subs.length,
  });
});

export default router;
