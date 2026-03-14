import { Router } from "express";
import { db } from "@workspace/db";
import {
  coursesTable, unitsTable, lessonsTable,
  quizzesTable, subscriptionsTable
} from "@workspace/db/schema";
import { eq, and, or, isNull, sql } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

router.get("/", authenticate, async (req: AuthRequest, res) => {
  const { grade } = req.query as { grade?: string };

  let courses;
  if (grade) {
    courses = await db.select().from(coursesTable).where(eq(coursesTable.grade, grade));
  } else {
    courses = await db.select().from(coursesTable);
  }

  const userSubs = await db.select().from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.userId, req.user!.id), eq(subscriptionsTable.isActive, true)));
  const subscribedCourseIds = new Set(userSubs.filter(s => !s.unitId).map(s => s.courseId));

  const allUnits = await db.select().from(unitsTable);
  const allLessons = await db.select().from(lessonsTable);

  return res.json(courses.map(c => {
    const courseUnits = allUnits.filter(u => u.courseId === c.id);
    const unitIds = new Set(courseUnits.map(u => u.id));
    const lessonsCount = allLessons.filter(l => unitIds.has(l.unitId)).length;
    return {
      id: c.id,
      name: c.name,
      description: c.description,
      price: parseFloat(c.price),
      grade: c.grade,
      thumbnailUrl: c.thumbnailUrl,
      teacherName: c.teacherName,
      lessonsCount,
      isSubscribed: subscribedCourseIds.has(c.id),
    };
  }));
});

// Full course detail with hierarchical tree and per-unit subscription status
router.get("/:courseId", authenticate, async (req: AuthRequest, res) => {
  const courseId = parseInt(req.params.courseId);
  const userId = req.user!.id;

  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, courseId));
  if (!course) return res.status(404).json({ error: "Not Found", message: "Course not found" });

  // All user subscriptions for this course
  const subs = await db.select().from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.userId, userId), eq(subscriptionsTable.courseId, courseId), eq(subscriptionsTable.isActive, true)));

  // Course-wide subscription (unitId is null)
  const hasCourseWide = subs.some(s => !s.unitId);
  // Set of subscribed unit IDs (month-level)
  const subscribedUnitIds = new Set(subs.filter(s => s.unitId).map(s => s.unitId!));

  const allUnits = await db.select().from(unitsTable).where(eq(unitsTable.courseId, courseId));
  const allLessons = await db.select().from(lessonsTable);
  const allQuizzes = await db.select().from(quizzesTable);
  const quizLessonIds = new Set(allQuizzes.map(q => q.lessonId));

  function mapLesson(l: typeof allLessons[0]) {
    return {
      id: l.id,
      title: l.title,
      description: l.description,
      orderIndex: l.orderIndex,
      hasQuiz: quizLessonIds.has(l.id),
      videoUrl: l.videoUrl,
      videoThumbnail: l.videoThumbnail,
      videoTitle: l.videoTitle,
    };
  }

  // Walk up the unit tree to find the ancestor month unitId
  function findMonthAncestor(unitId: number): number | null {
    const unit = allUnits.find(u => u.id === unitId);
    if (!unit) return null;
    if (unit.unitType === "month") return unit.id;
    if (unit.parentId) return findMonthAncestor(unit.parentId);
    return null;
  }

  // Check if a unit (or its month ancestor) is accessible
  function isUnitAccessible(unitId: number): boolean {
    if (hasCourseWide) return true;
    if (subscribedUnitIds.has(unitId)) return true;
    const monthId = findMonthAncestor(unitId);
    if (monthId && subscribedUnitIds.has(monthId)) return true;
    return false;
  }

  function buildTree(parentId: number | null): object[] {
    return allUnits
      .filter(u => (u.parentId ?? null) === parentId && u.isVisible)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map(u => {
        const accessible = isUnitAccessible(u.id);
        const isSubscribedUnit = subscribedUnitIds.has(u.id);
        return {
          id: u.id,
          name: u.name,
          unitType: u.unitType,
          orderIndex: u.orderIndex,
          semester: u.semester,
          price: parseFloat(u.price ?? "0"),
          isVisible: u.isVisible,
          isSubscribed: isSubscribedUnit || hasCourseWide,
          isAccessible: accessible,
          children: buildTree(u.id),
          lessons: allLessons
            .filter(l => l.unitId === u.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
            .map(mapLesson),
        };
      });
  }

  const tree = buildTree(null);

  // Flat legacy units for backward compat
  const flatUnits = allUnits
    .filter(u => !u.parentId)
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(u => ({
      id: u.id,
      name: u.name,
      orderIndex: u.orderIndex,
      unitType: u.unitType,
      price: parseFloat(u.price ?? "0"),
      isSubscribed: subscribedUnitIds.has(u.id) || hasCourseWide,
      lessons: allLessons.filter(l => l.unitId === u.id).sort((a, b) => a.orderIndex - b.orderIndex).map(mapLesson),
    }));

  const allUnitIds = new Set(allUnits.map(u => u.id));
  const lessonsCount = allLessons.filter(l => allUnitIds.has(l.unitId)).length;

  return res.json({
    id: course.id,
    name: course.name,
    description: course.description,
    price: parseFloat(course.price),
    grade: course.grade,
    thumbnailUrl: course.thumbnailUrl,
    teacherName: course.teacherName,
    lessonsCount,
    isSubscribed: hasCourseWide,
    tree,
    units: flatUnits,
  });
});

router.get("/:courseId/units", authenticate, async (req: AuthRequest, res) => {
  const courseId = parseInt(req.params.courseId);
  const units = await db.select().from(unitsTable).where(eq(unitsTable.courseId, courseId));
  const allLessons = await db.select().from(lessonsTable);
  const allQuizzes = await db.select().from(quizzesTable);

  const result = units.map(u => ({
    id: u.id,
    name: u.name,
    orderIndex: u.orderIndex,
    lessons: allLessons
      .filter(l => l.unitId === u.id)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map(l => ({
        id: l.id,
        title: l.title,
        description: l.description,
        orderIndex: l.orderIndex,
        hasQuiz: allQuizzes.some(q => q.lessonId === l.id),
        videoUrl: l.videoUrl,
        videoThumbnail: l.videoThumbnail,
        videoTitle: l.videoTitle,
      })),
  })).sort((a, b) => a.orderIndex - b.orderIndex);

  return res.json(result);
});

export default router;
