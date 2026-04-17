import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, agentsTable } from "@workspace/db";
import {
  ListAgentsParams,
  CreateAgentParams,
  CreateAgentBody,
  UpdateAgentParams,
  UpdateAgentBody,
  DeleteAgentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/plans/:planId/agents", async (req, res): Promise<void> => {
  const params = ListAgentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const agents = await db
    .select()
    .from(agentsTable)
    .where(eq(agentsTable.planId, params.data.planId))
    .orderBy(agentsTable.displayName);
  res.json(agents);
});

router.post("/plans/:planId/agents", async (req, res): Promise<void> => {
  const params = CreateAgentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateAgentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [agent] = await db
    .insert(agentsTable)
    .values({ ...parsed.data, planId: params.data.planId })
    .returning();
  res.status(201).json(agent);
});

router.patch(
  "/plans/:planId/agents/:id",
  async (req, res): Promise<void> => {
    const params = UpdateAgentParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const parsed = UpdateAgentBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const updates: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(parsed.data)) {
      if (v !== null && v !== undefined) updates[k] = v;
    }
    const [agent] = await db
      .update(agentsTable)
      .set(updates)
      .where(
        and(
          eq(agentsTable.id, params.data.id),
          eq(agentsTable.planId, params.data.planId)
        )
      )
      .returning();
    if (!agent) {
      res.status(404).json({ error: "Agent not found" });
      return;
    }
    res.json(agent);
  }
);

router.delete(
  "/plans/:planId/agents/:id",
  async (req, res): Promise<void> => {
    const params = DeleteAgentParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    await db
      .delete(agentsTable)
      .where(
        and(
          eq(agentsTable.id, params.data.id),
          eq(agentsTable.planId, params.data.planId)
        )
      );
    res.sendStatus(204);
  }
);

export default router;
