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

const router: IRouter = Router();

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

export default router;
