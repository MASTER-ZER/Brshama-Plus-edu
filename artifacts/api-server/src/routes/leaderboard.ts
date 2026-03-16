import { Router } from "express";
import { authenticate } from "../middlewares/authenticate.js";
import { db } from "@workspace/db";
import { usersTable, quizAttemptsTable, competitionSubmissionsTable } from "@workspace/db/schema";
import { eq, desc, sql, and, count, sum } from "drizzle-orm";

const router = Router();

// GET /leaderboard — top students by XP (quiz scores + competition performance)
router.get("/", authenticate, async (req: any, res) => {
  try {
    const myId: number = req.user.id;

    // Aggregate XP from quiz attempts
    const quizXP = await db
      .select({
        userId: quizAttemptsTable.userId,
        xp: sql<number>`sum(${quizAttemptsTable.score} * 10)`.as("xp"),
        quizzesTaken: count(quizAttemptsTable.id).as("quizzesTaken"),
      })
      .from(quizAttemptsTable)
      .groupBy(quizAttemptsTable.userId);

    // Aggregate competition scores
    const compXP = await db
      .select({
        userId: competitionSubmissionsTable.userId,
        compXp: sql<number>`sum(${competitionSubmissionsTable.score} * 15)`.as("compXp"),
        compsEntered: count(competitionSubmissionsTable.id).as("compsEntered"),
      })
      .from(competitionSubmissionsTable)
      .groupBy(competitionSubmissionsTable.userId);

    // Merge
    const xpMap: Record<number, { xp: number; quizzesTaken: number }> = {};
    for (const row of quizXP) {
      xpMap[row.userId] = { xp: Number(row.xp) || 0, quizzesTaken: Number(row.quizzesTaken) || 0 };
    }

    const compMap: Record<number, { compXp: number; compsEntered: number }> = {};
    for (const row of compXP) {
      compMap[row.userId] = { compXp: Number(row.compXp) || 0, compsEntered: Number(row.compsEntered) || 0 };
    }

    // Get all userIds that have any activity
    const allIds = [...new Set([...Object.keys(xpMap), ...Object.keys(compMap)].map(Number))];

    if (allIds.length === 0) {
      return res.json({ leaderboard: [], myRank: null });
    }

    // Get user info
    const users = await db
      .select({
        id: usersTable.id,
        fullName: usersTable.fullName,
        profilePhoto: usersTable.profilePhoto,
        grade: usersTable.grade,
        governorate: usersTable.governorate,
      })
      .from(usersTable)
      .where(eq(usersTable.role, "student"));

    // Build leaderboard
    const leaderboard = users
      .map(u => {
        const q = xpMap[u.id] || { xp: 0, quizzesTaken: 0 };
        const c = compMap[u.id] || { compXp: 0, compsEntered: 0 };
        const totalXP = q.xp + c.compXp;
        return {
          ...u,
          totalXP,
          quizzesTaken: q.quizzesTaken,
          compsEntered: c.compsEntered,
        };
      })
      .filter(u => u.totalXP > 0)
      .sort((a, b) => b.totalXP - a.totalXP)
      .slice(0, 100)
      .map((u, i) => ({ ...u, rank: i + 1 }));

    const myRank = leaderboard.find(u => u.id === myId) || null;

    return res.json({ leaderboard, myRank });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
