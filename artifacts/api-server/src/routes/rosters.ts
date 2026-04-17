import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import {
  db,
  rostersTable,
  rosterEntriesTable,
  agentsTable,
  queuesTable,
} from "@workspace/db";
import {
  ListRostersParams,
  GenerateRosterParams,
  GenerateRosterBody,
  GetRosterParams,
  DeleteRosterParams,
  UpdateRosterEntryParams,
  UpdateRosterEntryBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/plans/:planId/rosters", async (req, res): Promise<void> => {
  const params = ListRostersParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const rosters = await db
    .select()
    .from(rostersTable)
    .where(eq(rostersTable.planId, params.data.planId))
    .orderBy(rostersTable.createdAt);

  // Count entries for each roster
  const result = await Promise.all(
    rosters.map(async (roster) => {
      const entries = await db
        .select()
        .from(rosterEntriesTable)
        .where(eq(rosterEntriesTable.rosterId, roster.id));
      return { ...roster, entryCount: entries.length };
    })
  );
  res.json(result);
});

router.post("/plans/:planId/rosters", async (req, res): Promise<void> => {
  const params = GenerateRosterParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = GenerateRosterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Create roster
  const [roster] = await db
    .insert(rostersTable)
    .values({
      planId: params.data.planId,
      name: parsed.data.name,
      rosterType: parsed.data.rosterType,
      dateFrom: parsed.data.dateFrom,
      dateTo: parsed.data.dateTo,
      status: "draft",
    })
    .returning();

  // Generate entries: assign agents to shifts across date range
  const agents = await db
    .select()
    .from(agentsTable)
    .where(eq(agentsTable.planId, params.data.planId));

  const queues = await db
    .select()
    .from(queuesTable)
    .where(eq(queuesTable.planId, params.data.planId));

  if (agents.length > 0 && queues.length > 0) {
    const startDate = new Date(parsed.data.dateFrom);
    const endDate = new Date(parsed.data.dateTo);
    const entries: Array<typeof rosterEntriesTable.$inferInsert> = [];

    const shiftTemplates = [
      { start: "09:00", end: "18:00", type: "9h", break: "10:30-10:45", lunch: "13:00-14:00" },
      { start: "08:00", end: "17:00", type: "9h", break: "10:00-10:15", lunch: "12:00-13:00" },
      { start: "12:00", end: "21:00", type: "9h", break: "14:30-14:45", lunch: "16:00-17:00" },
      { start: "06:00", end: "14:00", type: "8h", break: "08:00-08:15", lunch: "10:00-10:30" },
    ];

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0];
      const dayOfWeek = d.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) continue; // skip weekends (simplified)

      agents.forEach((agent, idx) => {
        const template = shiftTemplates[idx % shiftTemplates.length];
        const queue = queues[idx % queues.length];
        entries.push({
          rosterId: roster.id,
          agentId: agent.id,
          agentName: agent.displayName,
          date: dateStr,
          startTime: template.start,
          endTime: template.end,
          shiftType: template.type,
          assignedQueue: queue.name,
          assignedChannel: queue.channel,
          assignedSkill: queue.routingSkill,
          region: agent.region,
          timezone: agent.timezone,
          breakSchedule: template.break,
          lunchSchedule: template.lunch,
          isOnCall: false,
          isFloater: idx === agents.length - 1,
          isLocked: false,
        });
      });
    }

    if (entries.length > 0) {
      await db.insert(rosterEntriesTable).values(entries);
    }
  }

  res.status(201).json({ ...roster, entryCount: 0 });
});

router.get(
  "/plans/:planId/rosters/:id",
  async (req, res): Promise<void> => {
    const params = GetRosterParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const [roster] = await db
      .select()
      .from(rostersTable)
      .where(
        and(
          eq(rostersTable.id, params.data.id),
          eq(rostersTable.planId, params.data.planId)
        )
      );
    if (!roster) {
      res.status(404).json({ error: "Roster not found" });
      return;
    }
    const entries = await db
      .select()
      .from(rosterEntriesTable)
      .where(eq(rosterEntriesTable.rosterId, roster.id))
      .orderBy(rosterEntriesTable.date, rosterEntriesTable.startTime);
    res.json({ ...roster, entries });
  }
);

router.delete(
  "/plans/:planId/rosters/:id",
  async (req, res): Promise<void> => {
    const params = DeleteRosterParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    await db
      .delete(rostersTable)
      .where(
        and(
          eq(rostersTable.id, params.data.id),
          eq(rostersTable.planId, params.data.planId)
        )
      );
    res.sendStatus(204);
  }
);

router.patch(
  "/plans/:planId/rosters/:id/entries/:entryId",
  async (req, res): Promise<void> => {
    const params = UpdateRosterEntryParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const parsed = UpdateRosterEntryBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const updates: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(parsed.data)) {
      if (v !== null && v !== undefined) updates[k] = v;
    }
    const [entry] = await db
      .update(rosterEntriesTable)
      .set(updates)
      .where(eq(rosterEntriesTable.id, params.data.entryId))
      .returning();
    if (!entry) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }
    res.json(entry);
  }
);

export default router;
