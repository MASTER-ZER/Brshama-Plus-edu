import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  googleId: text("google_id").unique(),
  profilePhoto: text("profile_photo"),
  role: text("role").notNull().default("student"),
  isBanned: boolean("is_banned").notNull().default(false),
  banReason: text("ban_reason"),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  fullName: text("full_name"),
  birthDate: text("birth_date"),
  gender: text("gender"),
  governorate: text("governorate"),
  grade: text("grade"),
  semester: text("semester"),
  phone: text("phone"),
  educationType: text("education_type"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });

export type User = typeof usersTable.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
