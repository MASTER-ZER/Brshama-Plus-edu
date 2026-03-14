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
import telegramRouter from "./telegram.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/student", studentRouter);
router.use("/courses", coursesRouter);
router.use("/lessons", lessonsRouter);
router.use("/quizzes", quizzesRouter);
router.use("/payments", paymentsRouter);
router.use("/admin", adminRouter);
router.use("/youtube", youtubeRouter);
router.use("/telegram", telegramRouter);

export default router;
