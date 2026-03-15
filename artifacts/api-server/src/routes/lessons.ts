import { Router } from "express";
import { db } from "@workspace/db";
import { lessonsTable, slidesTable, quizzesTable, questionsTable, subscriptionsTable, unitsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

router.get("/:lessonId", authenticate, async (req: AuthRequest, res) => {
  const lessonId = parseInt(req.params.lessonId as string);
  const [lesson] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, lessonId));
  if (!lesson) return res.status(404).json({ error: "Not Found", message: "Lesson not found" });

  const [unit] = await db.select().from(unitsTable).where(eq(unitsTable.id, lesson.unitId));

  const [sub] = await db.select().from(subscriptionsTable)
    .where(and(
      eq(subscriptionsTable.userId, req.user!.id),
      eq(subscriptionsTable.courseId, unit.courseId),
      eq(subscriptionsTable.isActive, true)
    ));

  if (!sub && req.user!.role !== "admin") {
    return res.status(403).json({ error: "Forbidden", message: "Subscription required" });
  }

  const slides = await db.select().from(slidesTable).where(eq(slidesTable.lessonId, lessonId));
  const allQuizzes = await db.select().from(quizzesTable).where(eq(quizzesTable.lessonId, lessonId));
  const sortedQuizzes = allQuizzes.sort((a, b) => ((a as any).order_index || 0) - ((b as any).order_index || 0));

  const quizzesData = await Promise.all(sortedQuizzes.map(async (quiz) => {
    const questions = await db.select().from(questionsTable).where(eq(questionsTable.quizId, quiz.id));
    return {
      id: quiz.id,
      title: quiz.title,
      timeLimitMinutes: quiz.timeLimitMinutes,
      questions: questions.sort((a, b) => a.orderIndex - b.orderIndex).map(q => ({
        id: q.id,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        difficulty: q.difficulty || "medium",
        hint: q.hint || null,
        correctExplanation: q.correctExplanation || null,
        incorrectExplanation: q.incorrectExplanation || null,
      })),
    };
  }));

  let videoUrls: string[] = [];
  if ((lesson as any).videoUrls) {
    try { videoUrls = JSON.parse((lesson as any).videoUrls); } catch { videoUrls = []; }
  }
  if (videoUrls.length === 0 && lesson.videoUrl) videoUrls = [lesson.videoUrl];

  return res.json({
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    videoUrl: lesson.videoUrl,
    videoUrls,
    videoThumbnail: lesson.videoThumbnail,
    videoTitle: lesson.videoTitle,
    slides: slides.sort((a, b) => a.orderIndex - b.orderIndex).map(s => ({
      id: s.id,
      url: s.url,
      type: s.type,
      orderIndex: s.orderIndex,
    })),
    quizzes: quizzesData,
    quiz: quizzesData[0] || null,
  });
});

export default router;
