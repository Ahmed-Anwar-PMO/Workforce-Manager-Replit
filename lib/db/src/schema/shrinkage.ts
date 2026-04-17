import {
  pgTable,
  serial,
  integer,
  real,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { plansTable } from "./plans";

export const shrinkageTable = pgTable("shrinkage", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id")
    .notNull()
    .references(() => plansTable.id, { onDelete: "cascade" }),
  ptoPercent: real("pto_percent").notNull().default(5),
  sickLeavePercent: real("sick_leave_percent").notNull().default(3),
  trainingPercent: real("training_percent").notNull().default(4),
  meetingsPercent: real("meetings_percent").notNull().default(3),
  coachingPercent: real("coaching_percent").notNull().default(2),
  qaPercent: real("qa_percent").notNull().default(2),
  systemIssuesPercent: real("system_issues_percent").notNull().default(1),
  breaksPercent: real("breaks_percent").notNull().default(10),
  absencePercent: real("absence_percent").notNull().default(2),
  attritionPercent: real("attrition_percent").notNull().default(1),
  otherPercent: real("other_percent").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertShrinkageSchema = createInsertSchema(shrinkageTable).omit({
  id: true,
  updatedAt: true,
});
export type InsertShrinkage = z.infer<typeof insertShrinkageSchema>;
export type Shrinkage = typeof shrinkageTable.$inferSelect;
