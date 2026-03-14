import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, subscriptionsTable, coursesTable, quizAttemptsTable, quizzesTable, lessonsTable } from "@workspace/db/schema";
import { eq, and, desc, avg, count } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";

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
  });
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

// Student progress & quiz history
router.get("/progress", authenticate, async (req: AuthRequest, res) => {
  const attempts = await db
    .select({
      id: quizAttemptsTable.id,
      score: quizAttemptsTable.score,
      totalQuestions: quizAttemptsTable.totalQuestions,
      correctAnswers: quizAttemptsTable.correctAnswers,
      averageTimePerQuestion: quizAttemptsTable.averageTimePerQuestion,
      comprehensionRate: quizAttemptsTable.comprehensionRate,
      completedAt: quizAttemptsTable.completedAt,
      quizTitle: quizzesTable.title,
      lessonTitle: lessonsTable.title,
    })
    .from(quizAttemptsTable)
    .leftJoin(quizzesTable, eq(quizAttemptsTable.quizId, quizzesTable.id))
    .leftJoin(lessonsTable, eq(quizzesTable.lessonId, lessonsTable.id))
    .where(eq(quizAttemptsTable.userId, req.user!.id))
    .orderBy(desc(quizAttemptsTable.completedAt))
    .limit(20);

  const [avgRow] = await db
    .select({ avgScore: avg(quizAttemptsTable.score), total: count() })
    .from(quizAttemptsTable)
    .where(eq(quizAttemptsTable.userId, req.user!.id));

  const subs = await db
    .select({
      courseId: subscriptionsTable.courseId,
      courseName: coursesTable.name,
      teacherName: coursesTable.teacherName,
      thumbnailUrl: coursesTable.thumbnailUrl,
      expiresAt: subscriptionsTable.expiresAt,
    })
    .from(subscriptionsTable)
    .leftJoin(coursesTable, eq(subscriptionsTable.courseId, coursesTable.id))
    .where(and(eq(subscriptionsTable.userId, req.user!.id), eq(subscriptionsTable.isActive, true)));

  return res.json({
    stats: {
      totalAttempts: Number(avgRow?.total || 0),
      averageScore: Math.round(parseFloat(avgRow?.avgScore || "0") * 10) / 10,
      enrolledCourses: subs.length,
    },
    recentAttempts: attempts.map(a => ({
      id: a.id,
      quizTitle: a.quizTitle || "",
      lessonTitle: a.lessonTitle || "",
      score: Math.round(parseFloat(a.score)),
      totalQuestions: a.totalQuestions,
      correctAnswers: a.correctAnswers,
      averageTimePerQuestion: Math.round(parseFloat(a.averageTimePerQuestion)),
      comprehensionRate: Math.round(parseFloat(a.comprehensionRate)),
      completedAt: a.completedAt.toISOString(),
    })),
    enrolledCourses: subs.map(s => ({
      courseId: s.courseId,
      courseName: s.courseName || "",
      teacherName: s.teacherName || "",
      thumbnailUrl: s.thumbnailUrl || "",
      expiresAt: s.expiresAt ? s.expiresAt.toISOString() : null,
    })),
  });
});

export default router;
