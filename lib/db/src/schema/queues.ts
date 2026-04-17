import {
  pgTable,
  serial,
  text,
  integer,
  real,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { plansTable } from "./plans";

export const queuesTable = pgTable("queues", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id")
    .notNull()
    .references(() => plansTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  channel: text("channel").notNull(),
  region: text("region").notNull(),
  language: text("language").notNull(),
  tier: text("tier").notNull(),
  priorityLevel: integer("priority_level").notNull().default(1),
  routingSkill: text("routing_skill").notNull(),
  queueType: text("queue_type").notNull().default("async"),
  slaTargetSeconds: integer("sla_target_seconds").notNull().default(86400),
  slaTargetPercent: real("sla_target_percent").notNull().default(95),
  ahtSeconds: integer("aht_seconds").notNull().default(600),
  acwSeconds: integer("acw_seconds").notNull().default(120),
  chatConcurrency: real("chat_concurrency"),
  occupancyTarget: real("occupancy_target").notNull().default(85),
  ticketsPerProductiveHour: real("tickets_per_productive_hour"),
  abandonmentTarget: real("abandonment_target"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertQueueSchema = createInsertSchema(queuesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertQueue = z.infer<typeof insertQueueSchema>;
export type Queue = typeof queuesTable.$inferSelect;
