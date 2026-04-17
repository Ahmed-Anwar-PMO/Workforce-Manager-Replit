import {
  pgTable,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  date,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { plansTable } from "./plans";
import { agentsTable } from "./agents";

export const rostersTable = pgTable("rosters", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id")
    .notNull()
    .references(() => plansTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  rosterType: text("roster_type").notNull().default("weekly"),
  dateFrom: date("date_from").notNull(),
  dateTo: date("date_to").notNull(),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const rosterEntriesTable = pgTable("roster_entries", {
  id: serial("id").primaryKey(),
  rosterId: integer("roster_id")
    .notNull()
    .references(() => rostersTable.id, { onDelete: "cascade" }),
  agentId: integer("agent_id")
    .notNull()
    .references(() => agentsTable.id, { onDelete: "cascade" }),
  agentName: text("agent_name").notNull(),
  date: date("date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  shiftType: text("shift_type").notNull().default("8h"),
  assignedQueue: text("assigned_queue").notNull(),
  assignedChannel: text("assigned_channel").notNull(),
  assignedSkill: text("assigned_skill").notNull(),
  region: text("region").notNull(),
  timezone: text("timezone").notNull(),
  breakSchedule: text("break_schedule"),
  lunchSchedule: text("lunch_schedule"),
  isOnCall: boolean("is_on_call").notNull().default(false),
  isFloater: boolean("is_floater").notNull().default(false),
  isLocked: boolean("is_locked").notNull().default(false),
  notes: text("notes"),
});

export const insertRosterSchema = createInsertSchema(rostersTable).omit({
  id: true,
  createdAt: true,
});
export const insertRosterEntrySchema = createInsertSchema(
  rosterEntriesTable
).omit({ id: true });
export type InsertRoster = z.infer<typeof insertRosterSchema>;
export type InsertRosterEntry = z.infer<typeof insertRosterEntrySchema>;
export type Roster = typeof rostersTable.$inferSelect;
export type RosterEntry = typeof rosterEntriesTable.$inferSelect;
