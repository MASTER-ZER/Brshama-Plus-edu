import { Router } from "express";
import { db } from "@workspace/db";
import { quizzesTable, questionsTable, quizAttemptsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

router.get("/:quizId", authenticate, async (req: AuthRequest, res) => {
  const quizId = parseInt(req.params.quizId as string);
  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.id, quizId));
  if (!quiz) return res.status(404).json({ error: "Not Found" });

  const questions = await db.select().from(questionsTable).where(eq(questionsTable.quizId, quizId));
  return res.json({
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
      hasImage: q.hasImage || false,
      imageUrl: q.imageUrl || null,
      imageDescription: q.imageDescription || null,
      optionsType: q.optionsType || "text",
    })),
  });
});

router.post("/:quizId/submit", authenticate, async (req: AuthRequest, res) => {
  const quizId = parseInt(req.params.quizId as string);
  const { answers, hintsUsed = 0 } = req.body as {
    answers: { questionId: number; selectedIndex: number; timeTaken: number }[];
    hintsUsed?: number;
  };

  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.id, quizId));
  if (!quiz) return res.status(404).json({ error: "Not Found" });

  const questions = await db.select().from(questionsTable).where(eq(questionsTable.quizId, quizId));
  const questionMap = new Map(questions.map(q => [q.id, q]));

  let correct = 0;
  let totalTime = 0;
  let hardCorrect = 0;
  let hardTotal = 0;
  const answerResults: { questionId: number; isCorrect: boolean; correctIndex: number }[] = [];

  for (const ans of answers) {
    const q = questionMap.get(ans.questionId);
    if (!q) continue;
    const isCorrect = ans.selectedIndex === q.correctIndex;
    if (isCorrect) correct++;
    totalTime += ans.timeTaken || 0;
    answerResults.push({ questionId: ans.questionId, isCorrect, correctIndex: q.correctIndex });
    if (q.difficulty === "hard") {
      hardTotal++;
      if (isCorrect) hardCorrect++;
    }
  }

  const totalQuestions = questions.length;
  const score = totalQuestions > 0 ? (correct / totalQuestions) * 100 : 0;
  const avgTime = answers.length > 0 ? totalTime / answers.length : 0;
  const hintPenalty = Math.min(hintsUsed * 2, 10);
  const comprehensionRate = Math.max(0, Math.min(100, score * (avgTime < 30 ? 1.1 : 1.0) - hintPenalty));
  const hardComprehension = hardTotal > 0 ? Math.round((hardCorrect / hardTotal) * 100) : null;

  await db.insert(quizAttemptsTable).values({
    userId: req.user!.id,
    quizId,
    score: score.toFixed(2),
    totalQuestions,
    correctAnswers: correct,
    averageTimePerQuestion: avgTime.toFixed(2),
    comprehensionRate: comprehensionRate.toFixed(2),
    hintsUsed,
  });

  return res.json({
    score: Math.round(score * 10) / 10,
    totalQuestions,
    correctAnswers: correct,
    averageTimePerQuestion: Math.round(avgTime * 10) / 10,
    comprehensionRate: Math.round(comprehensionRate * 10) / 10,
    hintsUsed,
    hardComprehension,
    answers: answerResults,
  });
});

export default router;
