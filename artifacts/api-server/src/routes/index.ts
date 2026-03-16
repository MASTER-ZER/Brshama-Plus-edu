import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import studentRouter from "./student.js";
import coursesRouter from "./courses.js";
import lessonsRouter from "./lessons.js";
import quizzesRouter from "./quizzes.js";
import paymentsRouter from "./payments.js";
import adminRouter from "./admin.js";
import youtubeRouter from "./youtube.js";
import competitionsRouter from "./competitions.js";
import setupRouter from "./setup.js";
import telegramWebhookRouter from "./telegram-webhook.js";
import aiRouter from "./ai.js";
import socialRouter from "./social.js";
import leaderboardRouter from "./leaderboard.js";
import storageRouter from "./storage.js";
import { db } from "@workspace/db";
import { usersTable, coursesTable, competitionsTable, adminMessagesTable } from "@workspace/db/schema";
import { count, eq } from "drizzle-orm";

const router: IRouter = Router();

// ── Public platform stats (no auth) ──────────────────────────────────────────
router.get("/stats", async (_req, res) => {
  try {
    const [students] = await db.select({ count: count() }).from(usersTable).where(eq(usersTable.role, "student"));
    const [courses]  = await db.select({ count: count() }).from(coursesTable);
    const [comps]    = await db.select({ count: count() }).from(competitionsTable);
    return res.json({
      students: students.count,
      courses:  courses.count,
      competitions: comps.count,
    });
  } catch {
    return res.json({ students: 0, courses: 0, competitions: 0 });
  }
});

// ── Public admin messages (no auth required) ─────────────────────────────────
router.get("/platform-messages", async (_req, res) => {
  try {
    const rows = await db.select().from(adminMessagesTable).where(eq(adminMessagesTable.isActive, true));
    const map: Record<string, any> = {};
    rows.forEach(r => { map[r.key] = r; });
    return res.json({ messages: map });
  } catch {
    return res.json({ messages: {} });
  }
});

router.use(healthRouter);
router.use(setupRouter);
router.use("/auth", authRouter);
router.use("/student", studentRouter);
router.use("/courses", coursesRouter);
router.use("/lessons", lessonsRouter);
router.use("/quizzes", quizzesRouter);
router.use("/payments", paymentsRouter);
router.use("/admin", adminRouter);
router.use("/youtube", youtubeRouter);
router.use(competitionsRouter);
router.use("/telegram", telegramWebhookRouter);
router.use("/ai", aiRouter);
router.use("/social", socialRouter);
router.use("/leaderboard", leaderboardRouter);
router.use(storageRouter);

export default router;
