import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, subscriptionsTable, coursesTable, quizAttemptsTable, dailySnapsTable, suggestionsTable, savedQuestionsTable, notificationsTable, platformSettingsTable, questionsTable, savedSlidesTable, faqItemsTable, staticPagesTable, gradeSocialLinksTable, pollsTable, pollOptionsTable, pollResponsesTable } from "@workspace/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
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
  const { fullName, birthDate, gender, governorate, grade, semester, phone, educationType } = req.body;
  if (!fullName || !birthDate || !gender || !governorate || !grade || !phone) {
    return res.status(400).json({ error: "Bad Request", message: "All fields are required" });
  }

  const [user] = await db.update(usersTable)
    .set({ fullName, birthDate, gender, governorate, grade, semester: semester || null, phone, educationType: educationType || null, onboardingCompleted: true })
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

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const lastSnap = await db
    .select()
    .from(dailySnapsTable)
    .where(eq(dailySnapsTable.userId, req.user!.id))
    .orderBy(desc(dailySnapsTable.createdAt))
    .limit(1);
  let streak = 0;
  if (lastSnap.length > 0) {
    if (lastSnap[0].snapDate === today || lastSnap[0].snapDate === yesterday) {
      streak = lastSnap[0].streakDay;
    }
  }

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
    streak,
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

// ── Suggestions / Complaints ────────────────────────────────────────────────
router.post("/suggestions", authenticate, async (req: AuthRequest, res) => {
  const { type, subject, body } = req.body;
  if (!subject?.trim() || !body?.trim()) return res.status(400).json({ error: "الموضوع والمحتوى مطلوبان" });
  const validType = ["suggestion", "complaint", "question"].includes(type) ? type : "suggestion";
  const [row] = await db.insert(suggestionsTable).values({
    userId: req.user!.id,
    type: validType,
    subject: subject.trim(),
    body: body.trim(),
  }).returning();
  return res.status(201).json({ ok: true, id: row.id });
});

router.get("/suggestions", authenticate, async (req: AuthRequest, res) => {
  const rows = await db
    .select()
    .from(suggestionsTable)
    .where(eq(suggestionsTable.userId, req.user!.id))
    .orderBy(desc(suggestionsTable.createdAt));
  return res.json({ suggestions: rows });
});

// ── Saved Questions ─────────────────────────────────────────────────────────
router.get("/saved-questions", authenticate, async (req: AuthRequest, res) => {
  const rows = await db
    .select({
      id: savedQuestionsTable.id,
      questionId: savedQuestionsTable.questionId,
      createdAt: savedQuestionsTable.createdAt,
      text: questionsTable.text,
      options: questionsTable.options,
      correctIndex: questionsTable.correctIndex,
      hint: questionsTable.hint,
      correctExplanation: questionsTable.correctExplanation,
      incorrectExplanation: questionsTable.incorrectExplanation,
      difficulty: questionsTable.difficulty,
      hasImage: questionsTable.hasImage,
      imageUrl: questionsTable.imageUrl,
      optionsType: questionsTable.optionsType,
    })
    .from(savedQuestionsTable)
    .innerJoin(questionsTable, eq(savedQuestionsTable.questionId, questionsTable.id))
    .where(eq(savedQuestionsTable.userId, req.user!.id))
    .orderBy(desc(savedQuestionsTable.createdAt));
  return res.json({ questions: rows });
});

router.post("/saved-questions/:questionId", authenticate, async (req: AuthRequest, res) => {
  const questionId = Number(req.params.questionId);
  if (!questionId) return res.status(400).json({ error: "معرف السؤال مطلوب" });
  try {
    await db.insert(savedQuestionsTable).values({ userId: req.user!.id, questionId }).onConflictDoNothing();
    return res.json({ ok: true });
  } catch {
    return res.status(400).json({ error: "السؤال محفوظ بالفعل" });
  }
});

router.delete("/saved-questions/:questionId", authenticate, async (req: AuthRequest, res) => {
  const questionId = Number(req.params.questionId);
  await db.delete(savedQuestionsTable)
    .where(and(eq(savedQuestionsTable.userId, req.user!.id), eq(savedQuestionsTable.questionId, questionId)));
  return res.json({ ok: true });
});

router.get("/saved-questions/ids", authenticate, async (req: AuthRequest, res) => {
  const rows = await db
    .select({ questionId: savedQuestionsTable.questionId })
    .from(savedQuestionsTable)
    .where(eq(savedQuestionsTable.userId, req.user!.id));
  return res.json({ ids: rows.map(r => r.questionId) });
});

// ── Notifications ────────────────────────────────────────────────────────────
router.get("/notifications", authenticate, async (req: AuthRequest, res) => {
  const rows = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, req.user!.id))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);
  const unreadCount = rows.filter(r => !r.read).length;
  return res.json({ notifications: rows, unreadCount });
});

router.patch("/notifications/read-all", authenticate, async (req: AuthRequest, res) => {
  await db.update(notificationsTable)
    .set({ read: true })
    .where(and(eq(notificationsTable.userId, req.user!.id), eq(notificationsTable.read, false)));
  return res.json({ ok: true });
});

router.patch("/notifications/:id/read", authenticate, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  await db.update(notificationsTable).set({ read: true })
    .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, req.user!.id)));
  return res.json({ ok: true });
});

// ── Platform Settings (social links etc.) ────────────────────────────────────
router.get("/platform-settings", async (_req, res) => {
  const rows = await db.select().from(platformSettingsTable);
  const settings: Record<string, string> = {};
  for (const r of rows) settings[r.key] = r.value ?? "";
  return res.json({ settings });
});

// ── Saved Slides ──────────────────────────────────────────────────────────────
router.get("/saved-slides", authenticate, async (req: AuthRequest, res) => {
  const slides = await db
    .select()
    .from(savedSlidesTable)
    .where(eq(savedSlidesTable.userId, req.user!.id))
    .orderBy(desc(savedSlidesTable.savedAt));
  return res.json({ slides });
});

router.post("/saved-slides", authenticate, async (req: AuthRequest, res) => {
  const { lessonId, slideUrl, slideIndex, lessonTitle } = req.body;
  if (!lessonId || !slideUrl) return res.status(400).json({ error: "lessonId and slideUrl required" });
  const existing = await db.select().from(savedSlidesTable)
    .where(and(eq(savedSlidesTable.userId, req.user!.id), eq(savedSlidesTable.slideUrl, slideUrl)));
  if (existing.length > 0) return res.json({ slide: existing[0], alreadySaved: true });
  const [slide] = await db.insert(savedSlidesTable).values({
    userId: req.user!.id,
    lessonId: Number(lessonId),
    slideUrl,
    slideIndex: Number(slideIndex) || 0,
    lessonTitle: lessonTitle || null,
  }).returning();
  return res.status(201).json({ slide });
});

router.delete("/saved-slides/:id", authenticate, async (req: AuthRequest, res) => {
  await db.delete(savedSlidesTable)
    .where(and(eq(savedSlidesTable.id, Number(req.params.id)), eq(savedSlidesTable.userId, req.user!.id)));
  return res.json({ ok: true });
});

// ── Profile Stats ──────────────────────────────────────────────────────────────
router.get("/my-stats", authenticate, async (req: AuthRequest, res) => {
  const uid = req.user!.id;

  const [snaps] = await db.select({ streak: sql<number>`count(*)` }).from(dailySnapsTable)
    .where(eq(dailySnapsTable.userId, uid));

  const savedQCount = await db.select({ count: sql<number>`count(*)` }).from(savedQuestionsTable)
    .where(eq(savedQuestionsTable.userId, uid));

  const savedSlideCount = await db.select({ count: sql<number>`count(*)` }).from(savedSlidesTable)
    .where(eq(savedSlidesTable.userId, uid));

  const attempts = await db.select({
    correctAnswers: quizAttemptsTable.correctAnswers,
    totalQuestions: quizAttemptsTable.totalQuestions,
  }).from(quizAttemptsTable).where(eq(quizAttemptsTable.userId, uid));

  const totalCorrect = attempts.reduce((a, r) => a + (r.correctAnswers || 0), 0);
  const totalWrong = attempts.reduce((a, r) => a + ((r.totalQuestions || 0) - (r.correctAnswers || 0)), 0);
  const totalAttempts = attempts.length;

  return res.json({
    streak: Number(snaps?.streak ?? 0),
    savedQuestions: Number(savedQCount[0]?.count ?? 0),
    savedSlides: Number(savedSlideCount[0]?.count ?? 0),
    totalCorrect,
    totalWrong,
    totalAttempts,
  });
});

// ── FAQ (public) ──────────────────────────────────────────────────────────────
router.get("/faq", async (_req, res) => {
  const items = await db.select().from(faqItemsTable)
    .where(eq(faqItemsTable.isActive, true))
    .orderBy(faqItemsTable.orderIndex);
  return res.json({ items });
});

// ── Static Pages (public) ──────────────────────────────────────────────────────
router.get("/static-pages/:key", async (req, res) => {
  const [page] = await db.select().from(staticPagesTable).where(eq(staticPagesTable.key, req.params.key));
  if (!page) return res.status(404).json({ error: "Not found" });
  return res.json(page);
});

// ── Grade Social Links (for logged-in student) ────────────────────────────────
router.get("/grade-links", authenticate, async (req: AuthRequest, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user?.grade) return res.json({ whatsappUrl: null, telegramUrl: null });
  const [link] = await db.select().from(gradeSocialLinksTable).where(eq(gradeSocialLinksTable.grade, user.grade));
  return res.json({ whatsappUrl: link?.whatsappUrl || null, telegramUrl: link?.telegramUrl || null });
});

// ── Polls ────────────────────────────────────────────────────────────────────
router.get("/polls", authenticate, async (req: AuthRequest, res) => {
  const user = req.user!;
  const polls = await db.select().from(pollsTable)
    .where(eq(pollsTable.isActive, true))
    .orderBy(desc(pollsTable.createdAt));

  const result = await Promise.all(polls.map(async poll => {
    const options = await db.select().from(pollOptionsTable)
      .where(eq(pollOptionsTable.pollId, poll.id))
      .orderBy(pollOptionsTable.orderIndex);

    const responses = await db.select().from(pollResponsesTable)
      .where(eq(pollResponsesTable.pollId, poll.id));

    const userVotes = responses.filter(r => r.userId === user.id).map(r => r.optionId);

    const optionsWithCounts = options.map(opt => ({
      ...opt,
      count: responses.filter(r => r.optionId === opt.id).length,
    }));

    return {
      ...poll,
      options: optionsWithCounts,
      totalVotes: responses.length,
      userVotes,
      hasVoted: userVotes.length > 0,
    };
  }));

  return res.json({ polls: result });
});

router.post("/polls/:id/vote", authenticate, async (req: AuthRequest, res) => {
  const user = req.user!;
  const pollId = parseInt(req.params.id);
  const { optionIds } = req.body;

  const [poll] = await db.select().from(pollsTable).where(eq(pollsTable.id, pollId));
  if (!poll || !poll.isActive) return res.status(404).json({ error: "استطلاع غير موجود" });

  const existing = await db.select().from(pollResponsesTable)
    .where(and(eq(pollResponsesTable.pollId, pollId), eq(pollResponsesTable.userId, user.id)));

  if (existing.length > 0) return res.status(400).json({ error: "لقد صوتت من قبل" });

  const ids: number[] = Array.isArray(optionIds) ? optionIds : [optionIds];
  const toInsert = poll.allowMultiple ? ids : [ids[0]];

  for (const optionId of toInsert) {
    await db.insert(pollResponsesTable).values({ pollId, optionId, userId: user.id });
  }

  return res.json({ success: true });
});

export default router;
