import { Router } from "express";
import { db } from "@workspace/db";
import {
  competitionsTable,
  competitionQuestionsTable,
  competitionSubmissionsTable,
  usersTable,
} from "@workspace/db/schema";
import { eq, desc, asc, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";
import { TG } from "../lib/telegram.js";

const router = Router();

// ─── Helper: admin guard ─────────────────────────────────────────────────────
function requireAdmin(req: AuthRequest, res: any) {
  if (req.user?.role !== "admin") {
    res.status(403).json({ error: "ممنوع" });
    return false;
  }
  return true;
}

// ═══════════════════════════════════════════════════════════════════════════
// ADMIN ROUTES
// ═══════════════════════════════════════════════════════════════════════════

// List all competitions (admin)
router.get("/admin/competitions", authenticate, async (req: AuthRequest, res) => {
  if (!requireAdmin(req, res)) return;
  const comps = await db.select().from(competitionsTable).orderBy(desc(competitionsTable.createdAt));
  return res.json(comps);
});

// Create competition
router.post("/admin/competitions", authenticate, async (req: AuthRequest, res) => {
  if (!requireAdmin(req, res)) return;
  const { title, description, timeLimitMinutes, prize } = req.body;
  if (!title) return res.status(400).json({ error: "العنوان مطلوب" });
  const [comp] = await db.insert(competitionsTable).values({
    title, description: description || null,
    timeLimitMinutes: timeLimitMinutes || 30,
    prize: prize || null,
    isActive: false,
  }).returning();
  return res.json(comp);
});

// Update competition
router.put("/admin/competitions/:id", authenticate, async (req: AuthRequest, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id as string);
  const { title, description, timeLimitMinutes, prize } = req.body;
  const [comp] = await db.update(competitionsTable)
    .set({ title, description, timeLimitMinutes, prize })
    .where(eq(competitionsTable.id, id))
    .returning();
  return res.json(comp);
});

// Toggle active/inactive
router.patch("/admin/competitions/:id/toggle", authenticate, async (req: AuthRequest, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id as string);
  const [comp] = await db.select().from(competitionsTable).where(eq(competitionsTable.id, id));
  if (!comp) return res.status(404).json({ error: "المسابقة غير موجودة" });
  const [updated] = await db.update(competitionsTable)
    .set({ isActive: !comp.isActive })
    .where(eq(competitionsTable.id, id))
    .returning();
  return res.json(updated);
});

// Delete competition
router.delete("/admin/competitions/:id", authenticate, async (req: AuthRequest, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id as string);
  await db.delete(competitionsTable).where(eq(competitionsTable.id, id));
  return res.json({ success: true });
});

// Get competition with questions (admin)
router.get("/admin/competitions/:id/full", authenticate, async (req: AuthRequest, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id as string);
  const [comp] = await db.select().from(competitionsTable).where(eq(competitionsTable.id, id));
  if (!comp) return res.status(404).json({ error: "غير موجودة" });
  const questions = await db.select().from(competitionQuestionsTable)
    .where(eq(competitionQuestionsTable.competitionId, id))
    .orderBy(asc(competitionQuestionsTable.orderIndex));
  return res.json({ ...comp, questions });
});

// Save questions (replace all)
router.put("/admin/competitions/:id/questions", authenticate, async (req: AuthRequest, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id as string);
  const { questions } = req.body;
  if (!Array.isArray(questions)) return res.status(400).json({ error: "الأسئلة مطلوبة" });
  await db.delete(competitionQuestionsTable).where(eq(competitionQuestionsTable.competitionId, id));
  if (questions.length > 0) {
    await db.insert(competitionQuestionsTable).values(
      questions.map((q: any, i: number) => ({
        competitionId: id,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        orderIndex: i,
        hint: q.hint || null,
        difficulty: q.difficulty || "medium",
      }))
    );
  }
  const saved = await db.select().from(competitionQuestionsTable)
    .where(eq(competitionQuestionsTable.competitionId, id))
    .orderBy(asc(competitionQuestionsTable.orderIndex));
  return res.json(saved);
});

// Get leaderboard for a competition (admin)
router.get("/admin/competitions/:id/leaderboard", authenticate, async (req: AuthRequest, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id as string);
  const submissions = await db.select({
    id: competitionSubmissionsTable.id,
    userId: competitionSubmissionsTable.userId,
    score: competitionSubmissionsTable.score,
    correctAnswers: competitionSubmissionsTable.correctAnswers,
    totalQuestions: competitionSubmissionsTable.totalQuestions,
    timeTakenSeconds: competitionSubmissionsTable.timeTakenSeconds,
    submittedAt: competitionSubmissionsTable.submittedAt,
    fullName: usersTable.fullName,
    email: usersTable.email,
    profilePhoto: usersTable.profilePhoto,
    grade: usersTable.grade,
    governorate: usersTable.governorate,
  }).from(competitionSubmissionsTable)
    .leftJoin(usersTable, eq(competitionSubmissionsTable.userId, usersTable.id))
    .where(eq(competitionSubmissionsTable.competitionId, id))
    .orderBy(desc(competitionSubmissionsTable.score), asc(competitionSubmissionsTable.timeTakenSeconds));
  return res.json(submissions.map((s, i) => ({ ...s, rank: i + 1 })));
});

// ═══════════════════════════════════════════════════════════════════════════
// STUDENT ROUTES
// ═══════════════════════════════════════════════════════════════════════════

// List active competitions (student)
router.get("/competitions", authenticate, async (req: AuthRequest, res) => {
  const comps = await db.select().from(competitionsTable)
    .where(eq(competitionsTable.isActive, true))
    .orderBy(desc(competitionsTable.createdAt));

  const userId = req.user!.id;
  const result = await Promise.all(comps.map(async (comp) => {
    const [sub] = await db.select().from(competitionSubmissionsTable)
      .where(and(
        eq(competitionSubmissionsTable.competitionId, comp.id),
        eq(competitionSubmissionsTable.userId, userId)
      ));
    const questionCount = await db.select().from(competitionQuestionsTable)
      .where(eq(competitionQuestionsTable.competitionId, comp.id));
    return { ...comp, hasSubmitted: !!sub, mySubmission: sub || null, questionCount: questionCount.length };
  }));

  return res.json(result);
});

// Get competition questions to take (student — only if not submitted and active)
router.get("/competitions/:id/take", authenticate, async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id as string);
  const userId = req.user!.id;
  const [comp] = await db.select().from(competitionsTable).where(eq(competitionsTable.id, id));
  if (!comp || !comp.isActive) return res.status(404).json({ error: "المسابقة غير متاحة" });

  const [existing] = await db.select().from(competitionSubmissionsTable)
    .where(and(
      eq(competitionSubmissionsTable.competitionId, id),
      eq(competitionSubmissionsTable.userId, userId)
    ));
  if (existing) return res.status(409).json({ error: "لقد أجبت على هذه المسابقة بالفعل" });

  const questions = await db.select({
    id: competitionQuestionsTable.id,
    text: competitionQuestionsTable.text,
    options: competitionQuestionsTable.options,
    orderIndex: competitionQuestionsTable.orderIndex,
    difficulty: competitionQuestionsTable.difficulty,
    hint: competitionQuestionsTable.hint,
  }).from(competitionQuestionsTable)
    .where(eq(competitionQuestionsTable.competitionId, id))
    .orderBy(asc(competitionQuestionsTable.orderIndex));

  return res.json({
    id: comp.id,
    title: comp.title,
    description: comp.description,
    timeLimitMinutes: comp.timeLimitMinutes,
    prize: comp.prize,
    questions,
  });
});

// Submit competition answers (student)
router.post("/competitions/:id/submit", authenticate, async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id as string);
  const userId = req.user!.id;
  const { answers, timeTakenSeconds } = req.body;

  const [comp] = await db.select().from(competitionsTable).where(eq(competitionsTable.id, id));
  if (!comp || !comp.isActive) return res.status(404).json({ error: "المسابقة غير متاحة" });

  const [existing] = await db.select().from(competitionSubmissionsTable)
    .where(and(eq(competitionSubmissionsTable.competitionId, id), eq(competitionSubmissionsTable.userId, userId)));
  if (existing) return res.status(409).json({ error: "لقد أجبت مسبقاً" });

  const questions = await db.select().from(competitionQuestionsTable)
    .where(eq(competitionQuestionsTable.competitionId, id))
    .orderBy(asc(competitionQuestionsTable.orderIndex));

  let correctAnswers = 0;
  questions.forEach((q, i) => {
    if (answers[i] === q.correctIndex) correctAnswers++;
  });

  const score = questions.length > 0 ? (correctAnswers / questions.length) * 100 : 0;

  const [submission] = await db.insert(competitionSubmissionsTable).values({
    competitionId: id,
    userId,
    score: score.toFixed(2),
    correctAnswers,
    totalQuestions: questions.length,
    timeTakenSeconds: timeTakenSeconds || 0,
  }).returning();

  // Compute rank
  const allSubs = await db.select().from(competitionSubmissionsTable)
    .where(eq(competitionSubmissionsTable.competitionId, id))
    .orderBy(desc(competitionSubmissionsTable.score), asc(competitionSubmissionsTable.timeTakenSeconds));
  const rank = allSubs.findIndex(s => s.userId === userId) + 1;

  // Telegram notification (non-blocking)
  const [student] = await db.select({ fullName: usersTable.fullName, email: usersTable.email })
    .from(usersTable).where(eq(usersTable.id, userId));
  TG.competitionSubmitted({
    studentName: student?.fullName || student?.email || "غير معروف",
    competitionTitle: comp.title,
    score: Math.round(score),
    rank,
    totalParticipants: allSubs.length,
  }).catch(() => {});

  return res.json({ ...submission, rank, totalParticipants: allSubs.length });
});

// Get public leaderboard (student)
router.get("/competitions/:id/leaderboard", authenticate, async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id as string);
  const [comp] = await db.select().from(competitionsTable).where(eq(competitionsTable.id, id));
  if (!comp) return res.status(404).json({ error: "غير موجودة" });

  const submissions = await db.select({
    id: competitionSubmissionsTable.id,
    userId: competitionSubmissionsTable.userId,
    score: competitionSubmissionsTable.score,
    correctAnswers: competitionSubmissionsTable.correctAnswers,
    totalQuestions: competitionSubmissionsTable.totalQuestions,
    timeTakenSeconds: competitionSubmissionsTable.timeTakenSeconds,
    submittedAt: competitionSubmissionsTable.submittedAt,
    fullName: usersTable.fullName,
    profilePhoto: usersTable.profilePhoto,
    grade: usersTable.grade,
    governorate: usersTable.governorate,
  }).from(competitionSubmissionsTable)
    .leftJoin(usersTable, eq(competitionSubmissionsTable.userId, usersTable.id))
    .where(eq(competitionSubmissionsTable.competitionId, id))
    .orderBy(desc(competitionSubmissionsTable.score), asc(competitionSubmissionsTable.timeTakenSeconds));

  return res.json({
    competition: { id: comp.id, title: comp.title, description: comp.description, prize: comp.prize },
    leaderboard: submissions.map((s, i) => ({ ...s, rank: i + 1 })),
    totalParticipants: submissions.length,
  });
});

export default router;
