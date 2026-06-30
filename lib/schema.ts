import { sql } from 'drizzle-orm';
import {
  integer,
  real,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';

export const categories = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  icon: text('icon'),
  color: text('color'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});

export const subcategories = sqliteTable('subcategories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  categoryId: integer('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});

export const quizzes = sqliteTable('quizzes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  categoryId: integer('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'cascade' }),
  subcategoryId: integer('subcategory_id').references(
    () => subcategories.id,
    { onDelete: 'set null' }
  ),
  title: text('title').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  questions: text('questions').notNull(), // JSON
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});

export const quizAttempts = sqliteTable('quiz_attempts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  quizId: integer('quiz_id'), // nullable — quiz may be deleted
  quizTitle: text('quiz_title').notNull(),
  categoryName: text('category_name').notNull(),
  subcategoryName: text('subcategory_name'),
  dateTaken: integer('date_taken').notNull(),
  durationMinutesAllotted: integer('duration_minutes_allotted').notNull(),
  timeTakenSeconds: integer('time_taken_seconds').notNull(),
  autoSubmitted: integer('auto_submitted').notNull().default(0), // 0/1
  score: integer('score').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  percentage: real('percentage').notNull(),
  answers: text('answers').notNull(), // JSON snapshot
});

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Subcategory = typeof subcategories.$inferSelect;
export type NewSubcategory = typeof subcategories.$inferInsert;
export type Quiz = typeof quizzes.$inferSelect;
export type NewQuiz = typeof quizzes.$inferInsert;
export type QuizAttempt = typeof quizAttempts.$inferSelect;
export type NewQuizAttempt = typeof quizAttempts.$inferInsert;

export interface Question {
  question_text: string;
  options: string[];
  correct_index: number;
  explanation?: string;
}

export interface AnswerSnapshot {
  question_text: string;
  options: string[];
  selected_index: number | null;
  correct_index: number;
  is_correct: boolean;
  explanation?: string;
}
