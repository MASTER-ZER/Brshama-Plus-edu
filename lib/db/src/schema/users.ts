import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull().default(""),
  googleId: text("google_id").unique(),     // Google OAuth sub
  role: text("role").notNull().default("student"),
  isBanned: boolean("is_banned").notNull().default(false),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  fullName: text("full_name"),
  birthDate: text("birth_date"),
  gender: text("gender"),
  governorate: text("governorate"),
  grade: text("grade"),
  semester: text("semester"),
  phone: text("phone"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });

export type User = typeof usersTable.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
