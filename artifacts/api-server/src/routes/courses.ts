import { Router } from "express";
import { db } from "@workspace/db";
import { coursesTable, unitsTable, lessonsTable, slidesTable, quizzesTable, subscriptionsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

const ARABIC_TO_GRADE_ID: Record<string, string> = {
  "الصف الرابع الابتدائي": "grade4_primary",
  "الصف الخامس الابتدائي": "grade5_primary",
  "الصف السادس الابتدائي": "grade6_primary",
  "الأول الإعدادي": "grade1_middle",
  "الثاني الإعدادي": "grade2_middle",
  "الثالث الإعدادي": "grade3_middle",
  "الأول الثانوي": "grade1_high",
  "الثاني الثانوي": "grade2_high",
  "الثاني الثانوي علمي": "grade2_high",
  "الثاني الثانوي أدبي": "grade2_high",
  "الثالث الثانوي": "grade3_high",
  "الثالث الثانوي علمي رياضة": "grade3_high",
  "الثالث الثانوي علمي علوم": "grade3_high",
  "الثالث الثانوي أدبي": "grade3_high",
};

function resolveGradeId(grade: string): string {
  return ARABIC_TO_GRADE_ID[grade] || grade;
}

router.get("/", authenticate, async (req: AuthRequest, res) => {
  const { grade } = req.query as { grade?: string };

  let courses;
  if (grade) {
    const gradeId = resolveGradeId(grade);
    courses = await db.select().from(coursesTable).where(and(eq(coursesTable.grade, gradeId), eq(coursesTable.isLocked, false)));
  } else {
    courses = await db.select().from(coursesTable).where(eq(coursesTable.isLocked, false));
  }

  const userSubs = await db.select().from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.userId, req.user!.id), eq(subscriptionsTable.isActive, true)));

  const subscribedIds = new Set(userSubs.map(s => s.courseId));

  const allLessons = await db.select().from(lessonsTable);

  return res.json(courses.map(c => {
    const count = allLessons.filter(async () => {
      const units = await db.select().from(unitsTable).where(eq(unitsTable.courseId, c.id));
      return units.some(u => allLessons.some(l => l.unitId === u.id));
    });
    return {
      id: c.id,
      name: c.name,
      description: c.description,
      price: parseFloat(c.price),
      grade: c.grade,
      thumbnailUrl: c.thumbnailUrl,
      teacherName: c.teacherName,
      lessonsCount: 0,
      isSubscribed: subscribedIds.has(c.id),
    };
  }));
});

router.get("/:courseId", authenticate, async (req: AuthRequest, res) => {
  const courseId = parseInt(req.params.courseId as string);
  const [course] = await db.select().from(coursesTable).where(and(eq(coursesTable.id, courseId), eq(coursesTable.isLocked, false)));
  if (!course) return res.status(404).json({ error: "Not Found", message: "Course not found" });

  const [sub] = await db.select().from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.userId, req.user!.id), eq(subscriptionsTable.courseId, courseId), eq(subscriptionsTable.isActive, true)));

  const units = await db.select().from(unitsTable).where(eq(unitsTable.courseId, courseId));
  const allLessons = await db.select().from(lessonsTable);
  const allQuizzes = await db.select().from(quizzesTable);

  const unitsWithLessons = units.map(u => ({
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

  return res.json({
    id: course.id,
    name: course.name,
    description: course.description,
    price: parseFloat(course.price),
    grade: course.grade,
    thumbnailUrl: course.thumbnailUrl,
    teacherName: course.teacherName,
    lessonsCount: unitsWithLessons.reduce((acc, u) => acc + u.lessons.length, 0),
    isSubscribed: !!sub,
    units: unitsWithLessons,
  });
});

router.get("/:courseId/units", authenticate, async (req: AuthRequest, res) => {
  const courseId = parseInt(req.params.courseId as string);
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
