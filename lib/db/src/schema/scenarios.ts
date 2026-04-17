import {
  pgTable,
  serial,
  integer,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { plansTable } from "./plans";

export const scenariosTable = pgTable("scenarios", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id")
    .notNull()
    .references(() => plansTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  scenarioType: text("scenario_type").notNull().default("base"),
  volumeMultiplier: real("volume_multiplier").notNull().default(1.0),
  shrinkageAdjustPercent: real("shrinkage_adjust_percent")
    .notNull()
    .default(0),
  additionalFte: integer("additional_fte").notNull().default(0),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertScenarioSchema = createInsertSchema(scenariosTable).omit({
  id: true,
  createdAt: true,
});
export type InsertScenario = z.infer<typeof insertScenarioSchema>;
export type Scenario = typeof scenariosTable.$inferSelect;
