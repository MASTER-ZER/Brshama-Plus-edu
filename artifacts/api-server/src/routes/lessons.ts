import { Router } from "express";
import { db } from "@workspace/db";
import {
  lessonsTable, slidesTable, quizzesTable, questionsTable,
  subscriptionsTable, unitsTable
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

// Walk up the unit tree to find all ancestor unit IDs (for month-level subscription check)
async function getUnitAncestorIds(unitId: number): Promise<number[]> {
  const allUnits = await db.select().from(unitsTable);
  const ids: number[] = [];
  let current: typeof allUnits[0] | undefined = allUnits.find(u => u.id === unitId);
  while (current) {
    ids.push(current.id);
    if (!current.parentId) break;
    current = allUnits.find(u => u.id === current!.parentId);
  }
  return ids;
}

router.get("/:lessonId", authenticate, async (req: AuthRequest, res) => {
  const lessonId = parseInt(req.params.lessonId);
  const userId = req.user!.id;

  const [lesson] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, lessonId));
  if (!lesson) return res.status(404).json({ error: "Not Found", message: "Lesson not found" });

  const [unit] = await db.select().from(unitsTable).where(eq(unitsTable.id, lesson.unitId));
  if (!unit) return res.status(404).json({ error: "Not Found" });

  if (req.user!.role !== "admin") {
    // Get all user subscriptions for this course
    const subs = await db.select().from(subscriptionsTable)
      .where(and(eq(subscriptionsTable.userId, userId), eq(subscriptionsTable.courseId, unit.courseId), eq(subscriptionsTable.isActive, true)));

    const hasCourseWide = subs.some(s => !s.unitId);
    if (!hasCourseWide) {
      // Check month-level subscriptions — walk up the unit tree
      const ancestorIds = await getUnitAncestorIds(lesson.unitId);
      const subscribedUnitIds = new Set(subs.filter(s => s.unitId).map(s => s.unitId!));
      const hasUnitAccess = ancestorIds.some(id => subscribedUnitIds.has(id));
      if (!hasUnitAccess) {
        return res.status(403).json({ error: "Forbidden", message: "Subscription required for this lesson" });
      }
    }
  }

  const slides = await db.select().from(slidesTable).where(eq(slidesTable.lessonId, lessonId));
  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.lessonId, lessonId));

  let quizData = null;
  if (quiz) {
    const questions = await db.select().from(questionsTable).where(eq(questionsTable.quizId, quiz.id));
    quizData = {
      id: quiz.id,
      title: quiz.title,
      timeLimitMinutes: quiz.timeLimitMinutes,
      // correctIndex intentionally omitted — only sent post-submission
      questions: questions.sort((a, b) => a.orderIndex - b.orderIndex).map(q => ({
        id: q.id,
        text: q.text,
        options: q.options,
      })),
    };
  }

  return res.json({
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    videoUrl: lesson.videoUrl,
    videoThumbnail: lesson.videoThumbnail,
    videoTitle: lesson.videoTitle,
    slides: slides.sort((a, b) => a.orderIndex - b.orderIndex).map(s => ({
      id: s.id,
      url: s.url,
      type: s.type,
      orderIndex: s.orderIndex,
    })),
    quiz: quizData,
  });
});

export default router;
