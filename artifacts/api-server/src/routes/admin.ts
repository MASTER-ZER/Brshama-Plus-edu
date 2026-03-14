import { Router } from "express";
import { db } from "@workspace/db";
import {
  usersTable, coursesTable, unitsTable, lessonsTable, slidesTable,
  quizzesTable, questionsTable, quizAttemptsTable,
  paymentRequestsTable, paymentMethodsTable, subscriptionsTable,
  discountCodesTable, lessonVideosTable
} from "@workspace/db/schema";
import { eq, and, sql, gte, count } from "drizzle-orm";
import { authenticate, requireAdmin, AuthRequest } from "../middlewares/authenticate.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = "/tmp/uploads";
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const slideStorage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `slide-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const slideUpload = multer({ storage: slideStorage, limits: { fileSize: 20 * 1024 * 1024 } });

const router = Router();
router.use(authenticate, requireAdmin);

const GRADES = [
  { id: "grade4_primary", name: "الصف الرابع الابتدائي", level: "primary" },
  { id: "grade5_primary", name: "الصف الخامس الابتدائي", level: "primary" },
  { id: "grade6_primary", name: "الصف السادس الابتدائي", level: "primary" },
  { id: "grade1_middle", name: "الصف الأول الإعدادي", level: "middle" },
  { id: "grade2_middle", name: "الصف الثاني الإعدادي", level: "middle" },
  { id: "grade3_middle", name: "الصف الثالث الإعدادي", level: "middle" },
  { id: "grade1_high", name: "الصف الأول الثانوي", level: "high" },
  { id: "grade2_high", name: "الصف الثاني الثانوي", level: "high" },
  { id: "grade3_high", name: "الصف الثالث الثانوي", level: "high" },
];

router.get("/stats", async (_req, res) => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [totalUsers] = await db.select({ count: count() }).from(usersTable).where(eq(usersTable.role, "student"));
  const [activeSubscribers] = await db.select({ count: count() }).from(subscriptionsTable).where(eq(subscriptionsTable.isActive, true));
  const [pendingPayments] = await db.select({ count: count() }).from(paymentRequestsTable).where(eq(paymentRequestsTable.status, "awaiting_review"));

  const approvedPayments = await db.select({ amount: paymentRequestsTable.amount, updatedAt: paymentRequestsTable.updatedAt })
    .from(paymentRequestsTable).where(eq(paymentRequestsTable.status, "approved"));

  const revenueToday = approvedPayments.filter(p => p.updatedAt >= today).reduce((a, p) => a + parseFloat(p.amount), 0);
  const revenueWeek = approvedPayments.filter(p => p.updatedAt >= weekAgo).reduce((a, p) => a + parseFloat(p.amount), 0);
  const revenueMonth = approvedPayments.filter(p => p.updatedAt >= monthAgo).reduce((a, p) => a + parseFloat(p.amount), 0);

  return res.json({
    revenueToday,
    revenueWeek,
    revenueMonth,
    totalUsers: totalUsers.count,
    activeSubscribers: activeSubscribers.count,
    inactiveUsers: (totalUsers.count as number) - (activeSubscribers.count as number),
    pendingPayments: pendingPayments.count,
  });
});

router.get("/users", async (req: AuthRequest, res) => {
  const { search, status } = req.query as { search?: string; status?: string };
  let users = await db.select().from(usersTable).where(eq(usersTable.role, "student"));

  if (search) {
    const q = search.toLowerCase();
    users = users.filter(u => u.email.includes(q) || (u.fullName || "").toLowerCase().includes(q) || (u.phone || "").includes(q));
  }
  if (status === "banned") users = users.filter(u => u.isBanned);
  else if (status === "active") users = users.filter(u => !u.isBanned);

  const subs = await db.select().from(subscriptionsTable);
  const subCounts = new Map<number, number>();
  subs.forEach(s => subCounts.set(s.userId, (subCounts.get(s.userId) || 0) + (s.isActive ? 1 : 0)));

  return res.json(users.map(u => ({
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    grade: u.grade,
    phone: u.phone,
    isBanned: u.isBanned,
    isActive: !u.isBanned,
    subscriptionsCount: subCounts.get(u.id) || 0,
    createdAt: u.createdAt.toISOString(),
  })));
});

router.post("/users/:userId/ban", async (req, res) => {
  await db.update(usersTable).set({ isBanned: true }).where(eq(usersTable.id, parseInt(req.params.userId)));
  return res.json({ success: true, message: "User banned" });
});

router.post("/users/:userId/unban", async (req, res) => {
  await db.update(usersTable).set({ isBanned: false }).where(eq(usersTable.id, parseInt(req.params.userId)));
  return res.json({ success: true, message: "User unbanned" });
});

router.get("/users/:userId/stats", async (req, res) => {
  const userId = parseInt(req.params.userId);
  const attempts = await db.select({
    score: quizAttemptsTable.score,
    completedAt: quizAttemptsTable.completedAt,
    quizId: quizAttemptsTable.quizId,
  }).from(quizAttemptsTable).where(eq(quizAttemptsTable.userId, userId));

  const quizzes = await db.select().from(quizzesTable);
  const lessons = await db.select().from(lessonsTable);
  const quizMap = new Map(quizzes.map(q => [q.id, q]));
  const lessonMap = new Map(lessons.map(l => [l.id, l]));

  const avgScore = attempts.length > 0
    ? attempts.reduce((a, at) => a + parseFloat(at.score), 0) / attempts.length
    : 0;

  return res.json({
    userId,
    totalQuizzes: attempts.length,
    averageScore: Math.round(avgScore * 10) / 10,
    quizResults: attempts.map(at => {
      const quiz = quizMap.get(at.quizId);
      const lesson = quiz ? lessonMap.get(quiz.lessonId) : null;
      return {
        quizTitle: quiz?.title || "Unknown",
        lessonTitle: lesson?.title || "Unknown",
        score: parseFloat(at.score),
        completedAt: at.completedAt.toISOString(),
      };
    }),
  });
});

router.get("/pending-payments", async (_req, res) => {
  const payments = await db.select().from(paymentRequestsTable)
    .where(eq(paymentRequestsTable.status, "awaiting_review"));

  const users = await db.select().from(usersTable);
  const courses = await db.select().from(coursesTable);
  const methods = await db.select().from(paymentMethodsTable);

  const userMap = new Map(users.map(u => [u.id, u]));
  const courseMap = new Map(courses.map(c => [c.id, c]));
  const methodMap = new Map(methods.map(m => [m.id, m]));

  return res.json(payments.map(p => ({
    id: p.id,
    studentName: userMap.get(p.userId)?.fullName || userMap.get(p.userId)?.email || "Unknown",
    studentPhone: userMap.get(p.userId)?.phone || "",
    courseName: courseMap.get(p.courseId)?.name || "Unknown",
    amount: parseFloat(p.amount),
    paymentMethod: methodMap.get(p.paymentMethodId)?.name || "Unknown",
    senderPhone: p.senderPhone || "",
    screenshotUrl: p.screenshotUrl || "",
    createdAt: p.createdAt.toISOString(),
  })));
});

router.post("/payments/:paymentId/approve", async (req, res) => {
  const paymentId = parseInt(req.params.paymentId);
  const [payment] = await db.select().from(paymentRequestsTable).where(eq(paymentRequestsTable.id, paymentId));
  if (!payment) return res.status(404).json({ error: "Not Found" });

  await db.update(paymentRequestsTable).set({ status: "approved", updatedAt: new Date() })
    .where(eq(paymentRequestsTable.id, paymentId));

  // If payment has a unitId → month-level subscription; otherwise course-wide
  const unitId = payment.unitId || null;

  const [existingSub] = await db.select().from(subscriptionsTable)
    .where(and(
      eq(subscriptionsTable.userId, payment.userId),
      eq(subscriptionsTable.courseId, payment.courseId),
      unitId ? eq(subscriptionsTable.unitId, unitId) : sql`unit_id IS NULL`,
    ));

  if (!existingSub) {
    await db.insert(subscriptionsTable).values({
      userId: payment.userId,
      courseId: payment.courseId,
      unitId,
      isActive: true,
    });
  } else {
    await db.update(subscriptionsTable).set({ isActive: true })
      .where(eq(subscriptionsTable.id, existingSub.id));
  }

  return res.json({ success: true, message: "Payment approved and subscription activated" });
});

router.post("/payments/:paymentId/reject", async (req, res) => {
  await db.update(paymentRequestsTable).set({ status: "rejected", updatedAt: new Date() })
    .where(eq(paymentRequestsTable.id, parseInt(req.params.paymentId)));
  return res.json({ success: true, message: "Payment rejected" });
});

router.get("/grades", (_req, res) => res.json(GRADES));

router.get("/courses", async (req, res) => {
  const { grade } = req.query as { grade?: string };
  let courses = await db.select().from(coursesTable);
  if (grade) courses = courses.filter(c => c.grade === grade);
  const lessons = await db.select().from(lessonsTable);
  const units = await db.select().from(unitsTable);
  const unitIds = new Map(units.map(u => [u.id, u.courseId]));

  return res.json(courses.map(c => ({
    id: c.id,
    name: c.name,
    description: c.description,
    price: parseFloat(c.price),
    grade: c.grade,
    thumbnailUrl: c.thumbnailUrl,
    teacherName: c.teacherName,
    lessonsCount: lessons.filter(l => unitIds.get(l.unitId) === c.id).length,
    isSubscribed: false,
  })));
});

router.post("/courses", async (req, res) => {
  const { name, description, price, grade, teacherName, thumbnailUrl } = req.body;
  const [course] = await db.insert(coursesTable).values({
    name, description, price: String(price), grade, teacherName, thumbnailUrl,
  }).returning();
  return res.status(201).json({
    id: course.id,
    name: course.name,
    description: course.description,
    price: parseFloat(course.price),
    grade: course.grade,
    thumbnailUrl: course.thumbnailUrl,
    teacherName: course.teacherName,
    lessonsCount: 0,
    isSubscribed: false,
  });
});

router.put("/courses/:courseId", async (req, res) => {
  const { name, description, price, grade, teacherName, thumbnailUrl } = req.body;
  const [course] = await db.update(coursesTable)
    .set({ name, description, price: String(price), grade, teacherName, thumbnailUrl })
    .where(eq(coursesTable.id, parseInt(req.params.courseId)))
    .returning();
  return res.json({
    id: course.id,
    name: course.name,
    description: course.description,
    price: parseFloat(course.price),
    grade: course.grade,
    thumbnailUrl: course.thumbnailUrl,
    teacherName: course.teacherName,
    lessonsCount: 0,
    isSubscribed: false,
  });
});

router.delete("/courses/:courseId", async (req, res) => {
  await db.delete(coursesTable).where(eq(coursesTable.id, parseInt(req.params.courseId)));
  return res.json({ success: true, message: "Course deleted" });
});

router.post("/courses/:courseId/units", async (req, res) => {
  const { name, orderIndex } = req.body;
  const [unit] = await db.insert(unitsTable).values({
    courseId: parseInt(req.params.courseId), name, orderIndex: orderIndex || 0,
  }).returning();
  return res.status(201).json({ id: unit.id, name: unit.name, orderIndex: unit.orderIndex, lessons: [] });
});

router.post("/units/:unitId/lessons", async (req, res) => {
  const { title, description, orderIndex, videoUrl, videoThumbnail, videoTitle, slides } = req.body;
  const [lesson] = await db.insert(lessonsTable).values({
    unitId: parseInt(req.params.unitId), title, description, orderIndex: orderIndex || 0,
    videoUrl, videoThumbnail, videoTitle,
  }).returning();

  if (slides && Array.isArray(slides)) {
    for (const s of slides) {
      await db.insert(slidesTable).values({
        lessonId: lesson.id,
        url: s.url,
        type: s.type || "image",
        orderIndex: s.orderIndex || 0,
      });
    }
  }

  return res.status(201).json({
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    orderIndex: lesson.orderIndex,
    hasQuiz: false,
    videoUrl: lesson.videoUrl,
    videoThumbnail: lesson.videoThumbnail,
    videoTitle: lesson.videoTitle,
  });
});

router.put("/lessons/:lessonId", async (req, res) => {
  const { title, description, orderIndex, videoUrl, videoThumbnail, videoTitle, slides } = req.body;
  const lessonId = parseInt(req.params.lessonId);

  const [lesson] = await db.update(lessonsTable)
    .set({ title, description, orderIndex, videoUrl, videoThumbnail, videoTitle })
    .where(eq(lessonsTable.id, lessonId))
    .returning();

  if (slides && Array.isArray(slides)) {
    await db.delete(slidesTable).where(eq(slidesTable.lessonId, lessonId));
    for (const s of slides) {
      await db.insert(slidesTable).values({
        lessonId, url: s.url, type: s.type || "image", orderIndex: s.orderIndex || 0,
      });
    }
  }

  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.lessonId, lessonId));
  return res.json({
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    orderIndex: lesson.orderIndex,
    hasQuiz: !!quiz,
    videoUrl: lesson.videoUrl,
    videoThumbnail: lesson.videoThumbnail,
    videoTitle: lesson.videoTitle,
  });
});

router.delete("/lessons/:lessonId", async (req, res) => {
  await db.delete(lessonsTable).where(eq(lessonsTable.id, parseInt(req.params.lessonId)));
  return res.json({ success: true, message: "Lesson deleted" });
});

router.post("/lessons/:lessonId/quiz", async (req, res) => {
  const lessonId = parseInt(req.params.lessonId);
  const { title, timeLimitMinutes, questions } = req.body;

  const [existing] = await db.select().from(quizzesTable).where(eq(quizzesTable.lessonId, lessonId));
  let quiz;

  if (existing) {
    await db.delete(questionsTable).where(eq(questionsTable.quizId, existing.id));
    [quiz] = await db.update(quizzesTable).set({ title, timeLimitMinutes })
      .where(eq(quizzesTable.id, existing.id)).returning();
  } else {
    [quiz] = await db.insert(quizzesTable).values({ lessonId, title, timeLimitMinutes }).returning();
  }

  const insertedQuestions = [];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const [iq] = await db.insert(questionsTable).values({
      quizId: quiz.id, text: q.text, options: q.options, correctIndex: q.correctIndex, orderIndex: i,
    }).returning();
    insertedQuestions.push({ id: iq.id, text: iq.text, options: iq.options, correctIndex: iq.correctIndex });
  }

  return res.status(201).json({
    id: quiz.id,
    title: quiz.title,
    timeLimitMinutes: quiz.timeLimitMinutes,
    questions: insertedQuestions,
  });
});

// Full course tree (legacy flat — kept for backward compat)
router.get("/courses/:courseId/full", async (req, res) => {
  const courseId = parseInt(req.params.courseId);
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, courseId));
  if (!course) return res.status(404).json({ error: "Not Found" });

  const units = await db.select().from(unitsTable).where(eq(unitsTable.courseId, courseId));
  const lessons = await db.select().from(lessonsTable);
  const quizzes = await db.select().from(quizzesTable);
  const quizMap = new Map(quizzes.map(q => [q.lessonId, q]));

  function mapLesson(l: typeof lessons[0]) {
    return {
      id: l.id, title: l.title, description: l.description,
      orderIndex: l.orderIndex, videoUrl: l.videoUrl,
      videoThumbnail: l.videoThumbnail, videoTitle: l.videoTitle,
      hasQuiz: !!quizMap.get(l.id),
    };
  }

  function buildTree(parentId: number | null): object[] {
    return units
      .filter(u => (u.parentId ?? null) === parentId)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map(u => ({
        id: u.id, name: u.name, orderIndex: u.orderIndex,
        unitType: u.unitType, semester: u.semester,
        price: parseFloat(u.price ?? "0"),
        isVisible: u.isVisible,
        children: buildTree(u.id),
        lessons: lessons
          .filter(l => l.unitId === u.id)
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map(mapLesson),
      }));
  }

  return res.json({
    id: course.id, name: course.name, description: course.description,
    price: parseFloat(course.price), grade: course.grade,
    teacherName: course.teacherName, thumbnailUrl: course.thumbnailUrl,
    tree: buildTree(null),
    // legacy flat units list (for old components)
    units: units
      .filter(u => !u.parentId)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map(u => ({
        id: u.id, name: u.name, orderIndex: u.orderIndex,
        unitType: u.unitType, price: parseFloat(u.price ?? "0"), isVisible: u.isVisible,
        lessons: lessons.filter(l => l.unitId === u.id).sort((a, b) => a.orderIndex - b.orderIndex).map(mapLesson),
      })),
  });
});

// Create unit with hierarchy support (semester/month/folder)
router.post("/units", async (req, res) => {
  const { courseId, parentId, unitType, name, orderIndex, semester, price, isVisible } = req.body;
  const [unit] = await db.insert(unitsTable).values({
    courseId: parseInt(courseId),
    parentId: parentId ? parseInt(parentId) : null,
    unitType: unitType || "folder",
    name,
    orderIndex: orderIndex || 0,
    semester: semester || null,
    price: price != null ? String(price) : "0",
    isVisible: isVisible !== false,
  }).returning();
  return res.status(201).json(unit);
});

// Update unit metadata (name, price, isVisible)
router.put("/units/:unitId/meta", async (req, res) => {
  const { name, price, isVisible } = req.body;
  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (price !== undefined) updates.price = String(price);
  if (isVisible !== undefined) updates.isVisible = isVisible;
  const [unit] = await db.update(unitsTable).set(updates).where(eq(unitsTable.id, parseInt(req.params.unitId))).returning();
  return res.json(unit);
});

// Get lesson full detail for editor
router.get("/lessons/:lessonId/full", async (req, res) => {
  const lessonId = parseInt(req.params.lessonId);
  const [lesson] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, lessonId));
  if (!lesson) return res.status(404).json({ error: "Not Found" });

  const slides = await db.select().from(slidesTable).where(eq(slidesTable.lessonId, lessonId));
  const videos = await db.select().from(lessonVideosTable).where(eq(lessonVideosTable.lessonId, lessonId));
  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.lessonId, lessonId));

  let quizData = null;
  if (quiz) {
    const questions = await db.select().from(questionsTable).where(eq(questionsTable.quizId, quiz.id));
    quizData = {
      id: quiz.id,
      title: quiz.title,
      timeLimitMinutes: quiz.timeLimitMinutes,
      questions: questions.sort((a, b) => a.orderIndex - b.orderIndex).map(q => ({
        id: q.id,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
      })),
    };
  }

  return res.json({
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    videos: videos.sort((a, b) => a.orderIndex - b.orderIndex).map(v => ({
      id: v.id, title: v.title, url: v.url, orderIndex: v.orderIndex,
    })),
    slides: slides.sort((a, b) => a.orderIndex - b.orderIndex).map(s => ({
      id: s.id, url: s.url, type: s.type, orderIndex: s.orderIndex,
    })),
    quiz: quizData,
  });
});

// Add a YouTube video to a lesson
router.post("/lessons/:lessonId/videos", async (req, res) => {
  const lessonId = parseInt(req.params.lessonId);
  const { title = "", url } = req.body;
  if (!url) return res.status(400).json({ error: "url required" });
  const count = (await db.select().from(lessonVideosTable).where(eq(lessonVideosTable.lessonId, lessonId))).length;
  const [video] = await db.insert(lessonVideosTable).values({
    lessonId, title, url, orderIndex: count,
  }).returning();
  return res.status(201).json(video);
});

// Delete a lesson video
router.delete("/lesson-videos/:videoId", async (req, res) => {
  await db.delete(lessonVideosTable).where(eq(lessonVideosTable.id, parseInt(req.params.videoId)));
  return res.json({ success: true });
});

// Update a lesson video (title/url)
router.put("/lesson-videos/:videoId", async (req, res) => {
  const { title, url } = req.body;
  const updates: Record<string, unknown> = {};
  if (title !== undefined) updates.title = title;
  if (url !== undefined) updates.url = url;
  const [video] = await db.update(lessonVideosTable).set(updates).where(eq(lessonVideosTable.id, parseInt(req.params.videoId))).returning();
  return res.json(video);
});

// Upload slide image
router.post("/slides/upload", slideUpload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  return res.json({ url: `/uploads/${req.file.filename}` });
});

// Update unit name
router.put("/units/:unitId", async (req, res) => {
  const { name } = req.body;
  const [unit] = await db.update(unitsTable).set({ name }).where(eq(unitsTable.id, parseInt(req.params.unitId))).returning();
  return res.json(unit);
});

// Move unit to different course (drag & drop)
router.put("/units/:unitId/move", async (req, res) => {
  const { courseId, orderIndex } = req.body;
  await db.update(unitsTable)
    .set({ courseId: parseInt(courseId), orderIndex: parseInt(orderIndex) || 0 })
    .where(eq(unitsTable.id, parseInt(req.params.unitId)));
  return res.json({ success: true });
});

// Delete unit
router.delete("/units/:unitId", async (req, res) => {
  await db.delete(unitsTable).where(eq(unitsTable.id, parseInt(req.params.unitId)));
  return res.json({ success: true });
});

// Move lesson to different unit (drag & drop)
router.put("/lessons/:lessonId/move", async (req, res) => {
  const { unitId, orderIndex } = req.body;
  await db.update(lessonsTable)
    .set({ unitId: parseInt(unitId), orderIndex: parseInt(orderIndex) || 0 })
    .where(eq(lessonsTable.id, parseInt(req.params.lessonId)));
  return res.json({ success: true });
});

router.get("/payment-methods", async (_req, res) => {
  const methods = await db.select().from(paymentMethodsTable);
  return res.json(methods);
});

router.post("/payment-methods", async (req, res) => {
  const { name, number, isActive } = req.body;
  const [method] = await db.insert(paymentMethodsTable).values({ name, number, isActive: isActive !== false })
    .returning();
  return res.status(201).json(method);
});

router.put("/payment-methods/:methodId", async (req, res) => {
  const { name, number, isActive } = req.body;
  const [method] = await db.update(paymentMethodsTable)
    .set({ name, number, isActive })
    .where(eq(paymentMethodsTable.id, parseInt(req.params.methodId)))
    .returning();
  return res.json(method);
});

// ─── Discount Codes ──────────────────────────────────────────────────────────

router.get("/discount-codes", async (_req, res) => {
  const codes = await db.select().from(discountCodesTable).orderBy(discountCodesTable.createdAt);
  return res.json(codes.map(c => ({
    ...c, discountPercent: parseFloat(c.discountPercent),
  })));
});

router.post("/discount-codes", async (req, res) => {
  const { code, name, discountPercent, maxUses, expiresAt, isActive } = req.body;
  if (!code || !name || discountPercent === undefined)
    return res.status(400).json({ error: "Bad Request", message: "code, name, discountPercent required" });

  const existing = await db.select().from(discountCodesTable).where(eq(discountCodesTable.code, code.toUpperCase().trim()));
  if (existing.length) return res.status(409).json({ error: "Conflict", message: "كود موجود بالفعل" });

  const [created] = await db.insert(discountCodesTable).values({
    code: code.toUpperCase().trim(),
    name,
    discountPercent: String(discountPercent),
    maxUses: maxUses ? parseInt(maxUses) : null,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    isActive: isActive !== false,
  }).returning();
  return res.status(201).json({ ...created, discountPercent: parseFloat(created.discountPercent) });
});

router.put("/discount-codes/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, discountPercent, maxUses, expiresAt, isActive } = req.body;
  const [updated] = await db.update(discountCodesTable).set({
    ...(name !== undefined && { name }),
    ...(discountPercent !== undefined && { discountPercent: String(discountPercent) }),
    ...(maxUses !== undefined && { maxUses: maxUses === null || maxUses === "" ? null : parseInt(maxUses) }),
    ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
    ...(isActive !== undefined && { isActive }),
  }).where(eq(discountCodesTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Not Found" });
  return res.json({ ...updated, discountPercent: parseFloat(updated.discountPercent) });
});

router.delete("/discount-codes/:id", async (req, res) => {
  await db.delete(discountCodesTable).where(eq(discountCodesTable.id, parseInt(req.params.id)));
  return res.json({ success: true });
});

// ─── Student: Validate discount code ─────────────────────────────────────────
// (public route — no admin check — only authenticate)
export default router;
