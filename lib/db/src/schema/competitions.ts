import { pgTable, serial, text, integer, boolean, timestamp, numeric } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const competitionsTable = pgTable("competitions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  timeLimitMinutes: integer("time_limit_minutes").notNull().default(30),
  isActive: boolean("is_active").notNull().default(false),
  prize: text("prize"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const competitionQuestionsTable = pgTable("competition_questions", {
  id: serial("id").primaryKey(),
  competitionId: integer("competition_id").notNull().references(() => competitionsTable.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  options: text("options").array().notNull(),
  correctIndex: integer("correct_index").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  hint: text("hint"),
  difficulty: text("difficulty").default("medium"),
});

export const competitionSubmissionsTable = pgTable("competition_submissions", {
  id: serial("id").primaryKey(),
  competitionId: integer("competition_id").notNull().references(() => competitionsTable.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  score: numeric("score", { precision: 5, scale: 2 }).notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  timeTakenSeconds: integer("time_taken_seconds").notNull(),
  rank: integer("rank"),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
});

export type Competition = typeof competitionsTable.$inferSelect;
export type CompetitionQuestion = typeof competitionQuestionsTable.$inferSelect;
export type CompetitionSubmission = typeof competitionSubmissionsTable.$inferSelect;
