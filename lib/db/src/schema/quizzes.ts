import { pgTable, serial, text, integer, numeric, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { lessonsTable } from "./courses";
import { usersTable } from "./users";

export const quizzesTable = pgTable("quizzes", {
  id: serial("id").primaryKey(),
  lessonId: integer("lesson_id").notNull().references(() => lessonsTable.id, { onDelete: "cascade" }).unique(),
  title: text("title").notNull(),
  timeLimitMinutes: integer("time_limit_minutes").notNull().default(30),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const questionsTable = pgTable("questions", {
  id: serial("id").primaryKey(),
  quizId: integer("quiz_id").notNull().references(() => quizzesTable.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  options: text("options").array().notNull(),
  correctIndex: integer("correct_index").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  hint: text("hint"),
  correctExplanation: text("correct_explanation"),
  incorrectExplanation: text("incorrect_explanation"),
  difficulty: text("difficulty").default("medium"),
  hasImage: boolean("has_image").notNull().default(false),
  imageUrl: text("image_url"),
  imageDescription: text("image_description"),
  optionsType: text("options_type").notNull().default("text"),
});

export const quizAttemptsTable = pgTable("quiz_attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  quizId: integer("quiz_id").notNull().references(() => quizzesTable.id, { onDelete: "cascade" }),
  score: numeric("score", { precision: 5, scale: 2 }).notNull(),
  totalQuestions: integer("total_questions").notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  averageTimePerQuestion: numeric("avg_time_per_question", { precision: 8, scale: 2 }).notNull(),
  comprehensionRate: numeric("comprehension_rate", { precision: 5, scale: 2 }).notNull(),
  hintsUsed: integer("hints_used").notNull().default(0),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});

export const insertQuizSchema = createInsertSchema(quizzesTable).omit({ id: true, createdAt: true });
export const insertQuestionSchema = createInsertSchema(questionsTable).omit({ id: true });
export const insertQuizAttemptSchema = createInsertSchema(quizAttemptsTable).omit({ id: true, completedAt: true });

export type Quiz = typeof quizzesTable.$inferSelect;
export type Question = typeof questionsTable.$inferSelect;
export type QuizAttempt = typeof quizAttemptsTable.$inferSelect;

export type InsertQuiz = z.infer<typeof insertQuizSchema>;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type InsertQuizAttempt = z.infer<typeof insertQuizAttemptSchema>;

export const savedQuestionsTable = pgTable("saved_questions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  questionId: integer("question_id").notNull().references(() => questionsTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const savedSlidesTable = pgTable("saved_slides", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  lessonId: integer("lesson_id").notNull().references(() => lessonsTable.id, { onDelete: "cascade" }),
  slideUrl: text("slide_url").notNull(),
  slideIndex: integer("slide_index").notNull().default(0),
  lessonTitle: text("lesson_title"),
  savedAt: timestamp("saved_at").defaultNow().notNull(),
});
