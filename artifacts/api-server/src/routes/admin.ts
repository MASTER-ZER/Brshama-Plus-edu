import { Router } from "express";
import { db } from "@workspace/db";
import {
  usersTable, coursesTable, unitsTable, lessonsTable, slidesTable,
  quizzesTable, questionsTable, quizAttemptsTable,
  paymentRequestsTable, paymentMethodsTable, subscriptionsTable, couponsTable,
  telegramRecipientsTable, suggestionsTable, adminMessagesTable,
  notificationsTable, platformSettingsTable,
  faqItemsTable, staticPagesTable, gradeSocialLinksTable,
  pollsTable, pollOptionsTable, pollResponsesTable,
} from "@workspace/db/schema";
import { eq, and, sql, gte, count, ne, lt, desc } from "drizzle-orm";
import { authenticate, requireAdmin, AuthRequest } from "../middlewares/authenticate.js";
import { hashPassword } from "../lib/auth.js";
import { TG, invalidateTGCache } from "../lib/telegram.js";
import multer from "multer";

const slideUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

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
  const { reason } = req.body;
  await db.update(usersTable).set({ isBanned: true, banReason: reason || null } as any).where(eq(usersTable.id, parseInt(req.params.userId as string)));
  return res.json({ success: true, message: "User banned" });
});

router.post("/users/:userId/unban", async (req, res) => {
  await db.update(usersTable).set({ isBanned: false, banReason: null } as any).where(eq(usersTable.id, parseInt(req.params.userId as string)));
  return res.json({ success: true, message: "User unbanned" });
});

router.get("/users/:userId/full", async (req, res) => {
  const userId = parseInt(req.params.userId as string);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) return res.status(404).json({ error: "Not Found" });

  const subs = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, userId));
  const courses = await db.select().from(coursesTable);
  const courseMap = new Map(courses.map(c => [c.id, c]));

  const payments = await db.select().from(paymentRequestsTable)
    .where(eq(paymentRequestsTable.userId, userId));

  return res.json({
    id: user.id,
    email: user.email,
    fullName: user.fullName || "",
    phone: user.phone || "",
    grade: user.grade || "",
    semester: user.semester || "",
    gender: user.gender || "",
    birthDate: user.birthDate || "",
    governorate: user.governorate || "",
    profilePhoto: user.profilePhoto || "",
    isBanned: user.isBanned,
    onboardingCompleted: user.onboardingCompleted,
    createdAt: user.createdAt.toISOString(),
    subscriptions: subs.map(s => ({
      courseId: s.courseId,
      courseName: courseMap.get(s.courseId)?.name || "مادة محذوفة",
      courseGrade: courseMap.get(s.courseId)?.grade || "",
      isActive: s.isActive,
      subscribedAt: s.createdAt?.toISOString() || "",
    })),
    payments: payments.map(p => ({
      id: p.id,
      amount: p.amount,
      status: p.status,
      createdAt: p.createdAt.toISOString(),
      courseName: courseMap.get(p.courseId)?.name || "",
    })),
  });
});

router.get("/users/:userId/stats", async (req, res) => {
  const userId = parseInt(req.params.userId as string);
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
  const paymentId = parseInt(req.params.paymentId as string);
  const [payment] = await db.select().from(paymentRequestsTable).where(eq(paymentRequestsTable.id, paymentId));
  if (!payment) return res.status(404).json({ error: "Not Found" });

  await db.update(paymentRequestsTable).set({ status: "approved", updatedAt: new Date() })
    .where(eq(paymentRequestsTable.id, paymentId));

  const [existingSub] = await db.select().from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.userId, payment.userId), eq(subscriptionsTable.courseId, payment.courseId)));

  if (!existingSub) {
    await db.insert(subscriptionsTable).values({ userId: payment.userId, courseId: payment.courseId, isActive: true });
  } else {
    await db.update(subscriptionsTable).set({ isActive: true })
      .where(and(eq(subscriptionsTable.userId, payment.userId), eq(subscriptionsTable.courseId, payment.courseId)));
  }

  // Telegram notification (non-blocking)
  const [student] = await db.select({ fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone }).from(usersTable).where(eq(usersTable.id, payment.userId));
  const [course] = await db.select({ name: coursesTable.name }).from(coursesTable).where(eq(coursesTable.id, payment.courseId));
  TG.paymentApproved({
    studentName: student?.fullName || student?.email || "غير معروف",
    studentPhone: student?.phone || "—",
    courseName: course?.name || "غير محدد",
    amount: parseFloat(payment.amount),
  }).catch(() => {});

  return res.json({ success: true, message: "Payment approved and subscription activated" });
});

router.post("/payments/:paymentId/reject", async (req, res) => {
  const paymentId = parseInt(req.params.paymentId as string);
  const [payment] = await db.select().from(paymentRequestsTable).where(eq(paymentRequestsTable.id, paymentId));

  await db.update(paymentRequestsTable).set({ status: "rejected", updatedAt: new Date() })
    .where(eq(paymentRequestsTable.id, paymentId));

  // Telegram notification (non-blocking)
  if (payment) {
    const [student] = await db.select({ fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone }).from(usersTable).where(eq(usersTable.id, payment.userId));
    const [course] = await db.select({ name: coursesTable.name }).from(coursesTable).where(eq(coursesTable.id, payment.courseId));
    TG.paymentRejected({
      studentName: student?.fullName || student?.email || "غير معروف",
      studentPhone: student?.phone || "—",
      courseName: course?.name || "غير محدد",
    }).catch(() => {});
  }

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
    isLocked: c.isLocked,
    lessonsCount: lessons.filter(l => unitIds.get(l.unitId) === c.id).length,
    isSubscribed: false,
  })));
});

router.post("/courses", async (req, res) => {
  const { name, description, price, grade, thumbnailUrl } = req.body;
  const [course] = await db.insert(coursesTable).values({
    name, description: description || "", price: String(price || 0), grade, thumbnailUrl,
  }).returning();
  return res.status(201).json({
    id: course.id,
    name: course.name,
    description: course.description,
    price: parseFloat(course.price),
    grade: course.grade,
    thumbnailUrl: course.thumbnailUrl,
    isLocked: course.isLocked,
    lessonsCount: 0,
    isSubscribed: false,
  });
});

router.put("/courses/:courseId", async (req, res) => {
  const { name, description, price, grade, thumbnailUrl } = req.body;
  const [course] = await db.update(coursesTable)
    .set({ name, description, price: String(price), grade, thumbnailUrl })
    .where(eq(coursesTable.id, parseInt(req.params.courseId as string)))
    .returning();
  return res.json({
    id: course.id,
    name: course.name,
    description: course.description,
    price: parseFloat(course.price),
    grade: course.grade,
    thumbnailUrl: course.thumbnailUrl,
    isLocked: course.isLocked,
    lessonsCount: 0,
    isSubscribed: false,
  });
});

router.patch("/courses/:courseId/toggle-lock", async (req, res) => {
  const courseId = parseInt(req.params.courseId as string);
  const [current] = await db.select({ isLocked: coursesTable.isLocked }).from(coursesTable).where(eq(coursesTable.id, courseId));
  if (!current) return res.status(404).json({ error: "Not Found" });
  const [updated] = await db.update(coursesTable)
    .set({ isLocked: !current.isLocked })
    .where(eq(coursesTable.id, courseId))
    .returning();
  return res.json({ id: updated.id, isLocked: updated.isLocked });
});

router.delete("/courses/:courseId", async (req, res) => {
  await db.delete(coursesTable).where(eq(coursesTable.id, parseInt(req.params.courseId as string)));
  return res.json({ success: true, message: "Course deleted" });
});

router.post("/courses/:courseId/units", async (req, res) => {
  const { name, orderIndex } = req.body;
  const [unit] = await db.insert(unitsTable).values({
    courseId: parseInt(req.params.courseId as string), name, orderIndex: orderIndex || 0,
  }).returning();
  return res.status(201).json({ id: unit.id, name: unit.name, orderIndex: unit.orderIndex, lessons: [] });
});

router.post("/units/:unitId/lessons", async (req, res) => {
  const { title, description, orderIndex, videoUrl, videoThumbnail, videoTitle, slides } = req.body;
  const [lesson] = await db.insert(lessonsTable).values({
    unitId: parseInt(req.params.unitId as string), title, description, orderIndex: orderIndex || 0,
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
  const { title, description, orderIndex, videoUrl, videoUrls, videoThumbnail, videoTitle, slides } = req.body;
  const lessonId = parseInt(req.params.lessonId as string);

  // Determine primary videoUrl from videoUrls array or legacy field
  const urls: string[] = Array.isArray(videoUrls) ? videoUrls.filter(Boolean) : (videoUrl ? [videoUrl] : []);
  const primaryUrl = urls[0] || null;
  const urlsJson = urls.length > 0 ? JSON.stringify(urls) : null;

  const [lesson] = await db.update(lessonsTable)
    .set({ title, description, orderIndex, videoUrl: primaryUrl, videoThumbnail, videoTitle, ...(urlsJson !== null ? { videoUrls: urlsJson } as any : {}) })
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
  await db.delete(lessonsTable).where(eq(lessonsTable.id, parseInt(req.params.lessonId as string)));
  return res.json({ success: true, message: "Lesson deleted" });
});

function mapQuestion(iq: any) {
  return {
    id: iq.id, text: iq.text, options: iq.options,
    correctIndex: iq.correctIndex, difficulty: iq.difficulty,
    hint: iq.hint, correctExplanation: iq.correctExplanation,
    incorrectExplanation: iq.incorrectExplanation,
    hasImage: iq.hasImage || false,
    imageUrl: iq.imageUrl || null,
    imageDescription: iq.imageDescription || null,
    optionsType: iq.optionsType || "text",
  };
}

function buildQuestionValues(q: any, quizId: number, index: number) {
  return {
    quizId,
    text: q.text,
    options: q.options,
    correctIndex: q.correctIndex,
    orderIndex: index,
    hint: q.hint || null,
    correctExplanation: q.correctExplanation || null,
    incorrectExplanation: q.incorrectExplanation || null,
    difficulty: q.difficulty || "medium",
    hasImage: Boolean(q.hasImage || q.has_image || false),
    imageUrl: q.imageUrl || q.image_url || null,
    imageDescription: q.imageDescription || q.image_description || null,
    optionsType: q.optionsType || q.options_type || "text",
  };
}

router.post("/lessons/:lessonId/quiz", async (req, res) => {
  const lessonId = parseInt(req.params.lessonId as string);
  const { title, timeLimitMinutes, questions } = req.body;

  const [quiz] = await db.insert(quizzesTable).values({ lessonId, title, timeLimitMinutes }).returning();

  const insertedQuestions = [];
  for (let i = 0; i < questions.length; i++) {
    const [iq] = await db.insert(questionsTable).values(buildQuestionValues(questions[i], quiz.id, i)).returning();
    insertedQuestions.push(mapQuestion(iq));
  }

  return res.status(201).json({
    id: quiz.id,
    title: quiz.title,
    timeLimitMinutes: quiz.timeLimitMinutes,
    questions: insertedQuestions,
  });
});

router.put("/quizzes/:quizId", async (req, res) => {
  const quizId = parseInt(req.params.quizId as string);
  const { title, timeLimitMinutes, questions } = req.body;

  const [quiz] = await db.update(quizzesTable).set({ title, timeLimitMinutes })
    .where(eq(quizzesTable.id, quizId)).returning();
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });

  await db.delete(questionsTable).where(eq(questionsTable.quizId, quizId));

  const insertedQuestions = [];
  for (let i = 0; i < questions.length; i++) {
    const [iq] = await db.insert(questionsTable).values(buildQuestionValues(questions[i], quizId, i)).returning();
    insertedQuestions.push(mapQuestion(iq));
  }

  return res.json({ id: quiz.id, title: quiz.title, timeLimitMinutes: quiz.timeLimitMinutes, questions: insertedQuestions });
});

// Quiz image upload (admin only - server-side multer upload to object storage)
const quizImageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
router.post("/quiz-images/upload", quizImageUpload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No image uploaded" });
  try {
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    if (!bucketId) return res.status(500).json({ error: "Object storage not configured" });
    const { objectStorageClient } = await import("../lib/objectStorage.js");
    const objectId = `quiz-images/${Date.now()}-${Math.random().toString(36).slice(2)}.${req.file.originalname.split(".").pop() || "jpg"}`;
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(objectId);
    await file.save(req.file.buffer, { contentType: req.file.mimetype, resumable: false });
    await file.makePublic();
    const publicUrl = `https://storage.googleapis.com/${bucketId}/${objectId}`;
    return res.json({ url: publicUrl });
  } catch (err) {
    console.error("Quiz image upload error:", err);
    return res.status(500).json({ error: "Upload failed" });
  }
});

// Update a single question's imageUrl after upload
router.patch("/questions/:questionId/image-url", async (req, res) => {
  const { imageUrl } = req.body;
  const qId = parseInt(req.params.questionId as string);
  await db.update(questionsTable).set({ imageUrl: imageUrl || null, hasImage: Boolean(imageUrl) }).where(eq(questionsTable.id, qId));
  return res.json({ ok: true });
});

router.delete("/quizzes/:quizId", async (req, res) => {
  const quizId = parseInt(req.params.quizId as string);
  await db.delete(questionsTable).where(eq(questionsTable.quizId, quizId));
  await db.delete(quizzesTable).where(eq(quizzesTable.id, quizId));
  return res.json({ success: true });
});

// Full course tree (for admin content editor)
router.get("/courses/:courseId/full", async (req, res) => {
  const courseId = parseInt(req.params.courseId as string);
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, courseId));
  if (!course) return res.status(404).json({ error: "Not Found" });

  const units = await db.select().from(unitsTable).where(eq(unitsTable.courseId, courseId));
  const lessons = await db.select().from(lessonsTable);
  const quizzes = await db.select().from(quizzesTable);
  const quizMap = new Map(quizzes.map(q => [q.lessonId, q]));

  return res.json({
    id: course.id,
    name: course.name,
    description: course.description,
    price: parseFloat(course.price),
    grade: course.grade,
    teacherName: course.teacherName,
    thumbnailUrl: course.thumbnailUrl,
    units: units.sort((a, b) => a.orderIndex - b.orderIndex).map(u => ({
      id: u.id,
      name: u.name,
      orderIndex: u.orderIndex,
      lessons: lessons
        .filter(l => l.unitId === u.id)
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map(l => ({
          id: l.id,
          title: l.title,
          description: l.description,
          orderIndex: l.orderIndex,
          videoUrl: l.videoUrl,
          videoThumbnail: l.videoThumbnail,
          videoTitle: l.videoTitle,
          hasQuiz: !!quizMap.get(l.id),
        })),
    })),
  });
});

// Get lesson full detail for editor
router.get("/lessons/:lessonId/full", async (req, res) => {
  const lessonId = parseInt(req.params.lessonId as string);
  const [lesson] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, lessonId));
  if (!lesson) return res.status(404).json({ error: "Not Found" });

  const slides = await db.select().from(slidesTable).where(eq(slidesTable.lessonId, lessonId));
  const allQuizzes = await db.select().from(quizzesTable).where(eq(quizzesTable.lessonId, lessonId));
  const sortedQuizzes = allQuizzes.sort((a, b) => ((a as any).order_index ?? 0) - ((b as any).order_index ?? 0));

  const quizzesData = await Promise.all(sortedQuizzes.map(async (quiz) => {
    const questions = await db.select().from(questionsTable).where(eq(questionsTable.quizId, quiz.id));
    return {
      id: quiz.id,
      title: quiz.title,
      timeLimitMinutes: quiz.timeLimitMinutes,
      questions: questions.sort((a, b) => a.orderIndex - b.orderIndex).map(q => mapQuestion(q)),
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

// Upload slide image — store as base64 data URL for persistence
router.post("/slides/upload", slideUpload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const mime = req.file.mimetype || "image/jpeg";
  const base64 = `data:${mime};base64,${req.file.buffer.toString("base64")}`;
  return res.json({ url: base64 });
});

// Update unit name
router.put("/units/:unitId", async (req, res) => {
  const { name } = req.body;
  const [unit] = await db.update(unitsTable).set({ name }).where(eq(unitsTable.id, parseInt(req.params.unitId as string))).returning();
  return res.json(unit);
});

// Delete unit
router.delete("/units/:unitId", async (req, res) => {
  await db.delete(unitsTable).where(eq(unitsTable.id, parseInt(req.params.unitId as string)));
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
    .where(eq(paymentMethodsTable.id, parseInt(req.params.methodId as string)))
    .returning();
  return res.json(method);
});

// ─── Admin Management ──────────────────────────────────────────────────────
router.get("/admins", async (_req, res) => {
  const admins = await db.select({
    id: usersTable.id,
    email: usersTable.email,
    fullName: usersTable.fullName,
    createdAt: usersTable.createdAt,
  }).from(usersTable).where(eq(usersTable.role, "admin"));
  return res.json(admins);
});

router.post("/admins", async (req, res) => {
  const { email, password, fullName } = req.body;
  if (!email || !password) return res.status(400).json({ error: "البريد وكلمة المرور مطلوبان" });
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase().trim()));
  if (existing.length > 0) return res.status(409).json({ error: "البريد مستخدم بالفعل" });
  const [admin] = await db.insert(usersTable).values({
    email: email.toLowerCase().trim(),
    passwordHash: hashPassword(password),
    role: "admin",
    fullName: fullName || null,
    isBanned: false,
    onboardingCompleted: true,
  }).returning({ id: usersTable.id, email: usersTable.email, fullName: usersTable.fullName, createdAt: usersTable.createdAt });
  return res.status(201).json(admin);
});

router.delete("/admins/:adminId", async (req: AuthRequest, res) => {
  const adminId = parseInt(req.params.adminId as string);
  if (adminId === req.user!.id) return res.status(400).json({ error: "لا يمكنك حذف حسابك الخاص" });
  await db.delete(usersTable).where(and(eq(usersTable.id, adminId), eq(usersTable.role, "admin")));
  return res.json({ success: true });
});

// ── Coupons CRUD ──────────────────────────────────────────────────────────────
router.get("/coupons", async (_req, res) => {
  const coupons = await db.select().from(couponsTable).orderBy(couponsTable.createdAt);
  return res.json(coupons);
});

router.post("/coupons", async (req, res) => {
  const { code, discountPercent, maxUses, expiresAt } = req.body;
  if (!code || !discountPercent) return res.status(400).json({ error: "الكود ونسبة الخصم مطلوبان" });
  const [existing] = await db.select().from(couponsTable).where(eq(couponsTable.code, code.toUpperCase().trim()));
  if (existing) return res.status(400).json({ error: "الكود موجود بالفعل" });
  const [coupon] = await db.insert(couponsTable).values({
    code: code.toUpperCase().trim(),
    discountPercent: parseInt(discountPercent),
    maxUses: maxUses ? parseInt(maxUses) : null,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    isActive: true,
  }).returning();
  return res.status(201).json(coupon);
});

router.put("/coupons/:id", async (req, res) => {
  const id = parseInt(req.params.id as string);
  const { code, discountPercent, maxUses, expiresAt, isActive } = req.body;
  const [coupon] = await db.update(couponsTable).set({
    ...(code && { code: code.toUpperCase().trim() }),
    ...(discountPercent !== undefined && { discountPercent: parseInt(discountPercent) }),
    ...(maxUses !== undefined && { maxUses: maxUses ? parseInt(maxUses) : null }),
    ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
    ...(isActive !== undefined && { isActive }),
  }).where(eq(couponsTable.id, id)).returning();
  return res.json(coupon);
});

router.delete("/coupons/:id", async (req, res) => {
  await db.delete(couponsTable).where(eq(couponsTable.id, parseInt(req.params.id as string)));
  return res.json({ success: true });
});

// ─── Telegram Recipients ─────────────────────────────────────────────────────

router.get("/telegram-recipients", async (_req, res) => {
  const rows = await db.select().from(telegramRecipientsTable).orderBy(telegramRecipientsTable.createdAt);
  return res.json(rows);
});

router.post("/telegram-recipients", async (req, res) => {
  const { chatId, label } = req.body as { chatId: string; label?: string };
  if (!chatId?.trim()) return res.status(400).json({ error: "chat_id مطلوب" });
  const existing = await db.select().from(telegramRecipientsTable)
    .where(eq(telegramRecipientsTable.chatId, chatId.trim()));
  if (existing.length > 0) return res.status(400).json({ error: "هذا الـ ID موجود بالفعل" });
  const [row] = await db.insert(telegramRecipientsTable)
    .values({ chatId: chatId.trim(), label: label?.trim() ?? "" })
    .returning();
  invalidateTGCache();
  return res.status(201).json(row);
});

router.delete("/telegram-recipients/:id", async (req, res) => {
  const id = parseInt(req.params.id as string);
  const remaining = await db.select().from(telegramRecipientsTable);
  if (remaining.length <= 1) return res.status(400).json({ error: "يجب أن يبقى مستلم واحد على الأقل" });
  await db.delete(telegramRecipientsTable).where(eq(telegramRecipientsTable.id, id));
  invalidateTGCache();
  return res.json({ success: true });
});

// ── Admin Messages ────────────────────────────────────────────────────────────
router.get("/messages", async (_req, res) => {
  const rows = await db.select().from(adminMessagesTable);
  return res.json({ messages: rows });
});

router.put("/messages/:key", async (req, res) => {
  const key = req.params.key;
  const { title, body, isActive } = req.body;
  const [row] = await db
    .update(adminMessagesTable)
    .set({ title: title ?? "", body: body ?? "", isActive: isActive !== false, updatedAt: new Date() })
    .where(eq(adminMessagesTable.key, key))
    .returning();
  if (!row) return res.status(404).json({ error: "Message not found" });
  return res.json({ message: row });
});

// ── Suggestions / Complaints Admin ───────────────────────────────────────────
router.get("/suggestions", async (_req, res) => {
  const rows = await db
    .select({
      id: suggestionsTable.id,
      type: suggestionsTable.type,
      subject: suggestionsTable.subject,
      body: suggestionsTable.body,
      status: suggestionsTable.status,
      adminReply: suggestionsTable.adminReply,
      createdAt: suggestionsTable.createdAt,
      userId: usersTable.id,
      userName: usersTable.fullName,
      userEmail: usersTable.email,
    })
    .from(suggestionsTable)
    .leftJoin(usersTable, eq(suggestionsTable.userId, usersTable.id))
    .orderBy(desc(suggestionsTable.createdAt));
  return res.json({ suggestions: rows });
});

router.put("/suggestions/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { status, adminReply } = req.body;

  // Fetch the suggestion first to get userId and check if reply is new
  const [existing] = await db.select().from(suggestionsTable).where(eq(suggestionsTable.id, id));

  const [row] = await db
    .update(suggestionsTable)
    .set({ status: status || "open", adminReply: adminReply || null, updatedAt: new Date() })
    .where(eq(suggestionsTable.id, id))
    .returning();

  // If a new admin reply is being added and user exists, create an in-app notification
  if (adminReply && existing?.userId && (!existing.adminReply || existing.adminReply !== adminReply)) {
    await db.insert(notificationsTable).values({
      userId: existing.userId,
      title: "رد على رسالتك",
      body: `تم الرد على "${existing.subject}": ${adminReply}`,
    }).catch(() => {});
  }

  return res.json({ suggestion: row });
});

// ── Platform Settings ─────────────────────────────────────────────────────────
router.get("/platform-settings", async (_req, res) => {
  const rows = await db.select().from(platformSettingsTable);
  const settings: Record<string, string> = {};
  for (const r of rows) settings[r.key] = r.value ?? "";
  return res.json({ settings });
});

router.put("/platform-settings", async (req, res) => {
  const { settings } = req.body as { settings: Record<string, string> };
  if (!settings || typeof settings !== "object") return res.status(400).json({ error: "البيانات غير صحيحة" });
  for (const [key, value] of Object.entries(settings)) {
    await db.insert(platformSettingsTable).values({ key, value })
      .onConflictDoUpdate({ target: platformSettingsTable.key, set: { value } });
  }
  return res.json({ ok: true });
});

// ── Grade Promotion ───────────────────────────────────────────────────────────
const GRADE_PROGRESSION: Record<string, string> = {
  "الصف الرابع الابتدائي": "الصف الخامس الابتدائي",
  "الصف الخامس الابتدائي": "الصف السادس الابتدائي",
  "الصف السادس الابتدائي": "الأول الإعدادي",
  "الأول الإعدادي": "الثاني الإعدادي",
  "الثاني الإعدادي": "الثالث الإعدادي",
  "الثالث الإعدادي": "الأول الثانوي",
  "الأول الثانوي": "الثاني الثانوي",
  "الثاني الثانوي": "الثالث الثانوي",
};

router.post("/promote-grades", async (_req, res) => {
  try {
    const students = await db
      .select({ id: usersTable.id, grade: usersTable.grade })
      .from(usersTable)
      .where(eq(usersTable.role, "student"));

    let promoted = 0;
    for (const s of students) {
      const nextGrade = s.grade ? GRADE_PROGRESSION[s.grade] : null;
      if (nextGrade) {
        await db.update(usersTable).set({ grade: nextGrade }).where(eq(usersTable.id, s.id));
        promoted++;
      }
    }
    return res.json({ ok: true, promoted, total: students.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// ── Monthly Financial Reports ─────────────────────────────────────────────────
router.get("/financial-reports", async (_req, res) => {
  try {
    const rows = await db
      .select({
        month: sql<string>`TO_CHAR(${paymentRequestsTable.createdAt}, 'YYYY-MM')`,
        total: sql<string>`SUM(${paymentRequestsTable.amount}::numeric)`,
        count: count(),
        approved: sql<string>`COUNT(*) FILTER (WHERE ${paymentRequestsTable.status} = 'approved')`,
        pending: sql<string>`COUNT(*) FILTER (WHERE ${paymentRequestsTable.status} = 'pending')`,
        rejected: sql<string>`COUNT(*) FILTER (WHERE ${paymentRequestsTable.status} = 'rejected')`,
      })
      .from(paymentRequestsTable)
      .groupBy(sql`TO_CHAR(${paymentRequestsTable.createdAt}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${paymentRequestsTable.createdAt}, 'YYYY-MM') DESC`)
      .limit(24);
    return res.json({ reports: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// ── FAQ Management ────────────────────────────────────────────────────────────
router.get("/faq", authenticate, requireAdmin, async (_req, res) => {
  const items = await db.select().from(faqItemsTable).orderBy(faqItemsTable.orderIndex);
  return res.json({ items });
});

router.post("/faq", authenticate, requireAdmin, async (req, res) => {
  const { question, answer, orderIndex } = req.body;
  if (!question || !answer) return res.status(400).json({ error: "question and answer required" });
  const [item] = await db.insert(faqItemsTable).values({ question, answer, orderIndex: orderIndex ?? 0 }).returning();
  return res.status(201).json(item);
});

router.put("/faq/:id", authenticate, requireAdmin, async (req, res) => {
  const { question, answer, orderIndex, isActive } = req.body;
  const [item] = await db.update(faqItemsTable)
    .set({ question, answer, orderIndex, isActive })
    .where(eq(faqItemsTable.id, Number(req.params.id)))
    .returning();
  return res.json(item);
});

router.delete("/faq/:id", authenticate, requireAdmin, async (req, res) => {
  await db.delete(faqItemsTable).where(eq(faqItemsTable.id, Number(req.params.id)));
  return res.json({ ok: true });
});

// ── Static Pages ──────────────────────────────────────────────────────────────
router.get("/static-pages", authenticate, requireAdmin, async (_req, res) => {
  const pages = await db.select().from(staticPagesTable);
  return res.json({ pages });
});

router.put("/static-pages/:key", authenticate, requireAdmin, async (req, res) => {
  const { title, content } = req.body;
  const [page] = await db.insert(staticPagesTable)
    .values({ key: req.params.key, title: title || "", content: content || "" })
    .onConflictDoUpdate({ target: staticPagesTable.key, set: { title, content, updatedAt: new Date() } })
    .returning();
  return res.json(page);
});

// ── Grade Social Links ────────────────────────────────────────────────────────
router.get("/grade-links", authenticate, requireAdmin, async (_req, res) => {
  const links = await db.select().from(gradeSocialLinksTable).orderBy(gradeSocialLinksTable.grade);
  return res.json({ links });
});

router.put("/grade-links/:grade", authenticate, requireAdmin, async (req, res) => {
  const { whatsappUrl, telegramUrl } = req.body;
  const grade = decodeURIComponent(req.params.grade);
  const [link] = await db.insert(gradeSocialLinksTable)
    .values({ grade, whatsappUrl: whatsappUrl || null, telegramUrl: telegramUrl || null })
    .onConflictDoUpdate({ target: gradeSocialLinksTable.grade, set: { whatsappUrl: whatsappUrl || null, telegramUrl: telegramUrl || null, updatedAt: new Date() } })
    .returning();
  return res.json(link);
});

// ── Polls Admin ──────────────────────────────────────────────────────────────
router.get("/polls", authenticate, requireAdmin, async (_req, res) => {
  const polls = await db.select().from(pollsTable).orderBy(desc(pollsTable.createdAt));
  const result = await Promise.all(polls.map(async poll => {
    const options = await db.select().from(pollOptionsTable)
      .where(eq(pollOptionsTable.pollId, poll.id)).orderBy(pollOptionsTable.orderIndex);
    const responseCount = await db.select({ c: count() }).from(pollResponsesTable)
      .where(eq(pollResponsesTable.pollId, poll.id));
    return { ...poll, options, responseCount: responseCount[0]?.c ?? 0 };
  }));
  return res.json({ polls: result });
});

router.post("/polls", authenticate, requireAdmin, async (req, res) => {
  const { title, description, allowMultiple, targetGrade, options } = req.body;
  const [poll] = await db.insert(pollsTable)
    .values({ title, description: description || "", allowMultiple: !!allowMultiple, targetGrade: targetGrade || null })
    .returning();
  if (Array.isArray(options)) {
    for (let i = 0; i < options.length; i++) {
      await db.insert(pollOptionsTable).values({ pollId: poll.id, text: options[i], orderIndex: i });
    }
  }
  return res.status(201).json(poll);
});

router.put("/polls/:id", authenticate, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const { title, description, isActive, allowMultiple, targetGrade, closedAt } = req.body;
  const updates: any = {};
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (isActive !== undefined) updates.isActive = isActive;
  if (allowMultiple !== undefined) updates.allowMultiple = allowMultiple;
  if (targetGrade !== undefined) updates.targetGrade = targetGrade || null;
  if (closedAt !== undefined) updates.closedAt = closedAt ? new Date(closedAt) : null;
  const [updated] = await db.update(pollsTable).set(updates).where(eq(pollsTable.id, id)).returning();
  return res.json(updated);
});

router.delete("/polls/:id", authenticate, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(pollsTable).where(eq(pollsTable.id, id));
  return res.json({ success: true });
});

router.get("/polls/:id/results", authenticate, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const [poll] = await db.select().from(pollsTable).where(eq(pollsTable.id, id));
  if (!poll) return res.status(404).json({ error: "not found" });
  const options = await db.select().from(pollOptionsTable)
    .where(eq(pollOptionsTable.pollId, id)).orderBy(pollOptionsTable.orderIndex);
  const responses = await db.select().from(pollResponsesTable).where(eq(pollResponsesTable.pollId, id));
  const optionsWithCounts = options.map(opt => ({
    ...opt,
    count: responses.filter(r => r.optionId === opt.id).length,
  }));
  return res.json({ poll, options: optionsWithCounts, totalVotes: responses.length });
});

// Auto-grade promotion (manual trigger for admin)
router.post("/promote-grades", authenticate, requireAdmin, async (_req, res) => {
  const gradeProgression: Record<string, string> = {
    grade4_primary: "grade5_primary",
    grade5_primary: "grade6_primary",
    grade6_primary: "grade1_middle",
    grade1_middle: "grade2_middle",
    grade2_middle: "grade3_middle",
    grade3_middle: "grade1_high",
    grade1_high: "grade2_high",
    grade2_high: "grade3_high",
    grade3_high: "grade3_high",
    grade1_high_science: "grade2_high_science",
    grade2_high_science: "grade3_high_science",
    grade1_high_arts: "grade2_high_arts",
    grade2_high_arts: "grade3_high_arts",
  };
  let promoted = 0;
  for (const [from, to] of Object.entries(gradeProgression)) {
    const result = await db.update(usersTable)
      .set({ grade: to })
      .where(eq(usersTable.grade, from));
    promoted += (result as any).rowCount || 0;
  }
  return res.json({ success: true, promoted });
});

export default router;
