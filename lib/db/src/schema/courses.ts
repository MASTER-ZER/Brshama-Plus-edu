import { pgTable, serial, text, integer, numeric, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const coursesTable = pgTable("courses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  grade: text("grade").notNull(),
  teacherName: text("teacher_name"),
  thumbnailUrl: text("thumbnail_url"),
  isLocked: boolean("is_locked").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const unitsTable = pgTable("units", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").notNull().references(() => coursesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const lessonsTable = pgTable("lessons", {
  id: serial("id").primaryKey(),
  unitId: integer("unit_id").notNull().references(() => unitsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  orderIndex: integer("order_index").notNull().default(0),
  videoUrl: text("video_url"),
  videoUrls: text("video_urls"),
  videoThumbnail: text("video_thumbnail"),
  videoTitle: text("video_title"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const slidesTable = pgTable("slides", {
  id: serial("id").primaryKey(),
  lessonId: integer("lesson_id").notNull().references(() => lessonsTable.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  type: text("type").notNull().default("image"),
  orderIndex: integer("order_index").notNull().default(0),
});

export const insertCourseSchema = createInsertSchema(coursesTable).omit({ id: true, createdAt: true });
export const insertUnitSchema = createInsertSchema(unitsTable).omit({ id: true, createdAt: true });
export const insertLessonSchema = createInsertSchema(lessonsTable).omit({ id: true, createdAt: true });
export const insertSlideSchema = createInsertSchema(slidesTable).omit({ id: true });

export type Course = typeof coursesTable.$inferSelect;
export type Unit = typeof unitsTable.$inferSelect;
export type Lesson = typeof lessonsTable.$inferSelect;
export type Slide = typeof slidesTable.$inferSelect;

export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type InsertUnit = z.infer<typeof insertUnitSchema>;
export type InsertLesson = z.infer<typeof insertLessonSchema>;
export type InsertSlide = z.infer<typeof insertSlideSchema>;
