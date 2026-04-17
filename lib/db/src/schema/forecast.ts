import {
  pgTable,
  serial,
  integer,
  real,
  text,
  timestamp,
  date,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { plansTable } from "./plans";
import { queuesTable } from "./queues";

export const forecastIntervalsTable = pgTable("forecast_intervals", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id")
    .notNull()
    .references(() => plansTable.id, { onDelete: "cascade" }),
  queueId: integer("queue_id")
    .notNull()
    .references(() => queuesTable.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  intervalStart: text("interval_start").notNull(),
  intervalMinutes: integer("interval_minutes").notNull().default(30),
  forecastVolume: real("forecast_volume").notNull().default(0),
  historicalVolume: real("historical_volume"),
  backlogCount: real("backlog_count"),
  oldestBacklogAgeHours: real("oldest_backlog_age_hours"),
  eventNote: text("event_note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertForecastIntervalSchema = createInsertSchema(
  forecastIntervalsTable
).omit({ id: true, createdAt: true });
export type InsertForecastInterval = z.infer<typeof insertForecastIntervalSchema>;
export type ForecastInterval = typeof forecastIntervalsTable.$inferSelect;
