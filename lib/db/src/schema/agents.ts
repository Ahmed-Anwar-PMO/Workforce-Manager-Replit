import {
  pgTable,
  serial,
  text,
  integer,
  real,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { plansTable } from "./plans";

export const agentsTable = pgTable("agents", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id")
    .notNull()
    .references(() => plansTable.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  employmentType: text("employment_type").notNull().default("full-time"),
  region: text("region").notNull(),
  timezone: text("timezone").notNull(),
  language: text("language").notNull(),
  skills: jsonb("skills").$type<string[]>().notNull().default([]),
  tierCapability: text("tier_capability").notNull().default("L1"),
  channels: jsonb("channels").$type<string[]>().notNull().default([]),
  weeklyHours: real("weekly_hours").notNull().default(40),
  maxHoursPerDay: real("max_hours_per_day").notNull().default(9),
  minHoursPerDay: real("min_hours_per_day").notNull().default(4),
  maxConsecutiveDays: integer("max_consecutive_days").notNull().default(5),
  overtimeEligible: boolean("overtime_eligible").notNull().default(false),
  costPerHour: real("cost_per_hour"),
  teamLead: text("team_lead"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertAgentSchema = createInsertSchema(agentsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertAgent = z.infer<typeof insertAgentSchema>;
export type Agent = typeof agentsTable.$inferSelect;
