import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, queuesTable } from "@workspace/db";
import {
  ListQueuesParams,
  CreateQueueParams,
  CreateQueueBody,
  UpdateQueueParams,
  UpdateQueueBody,
  DeleteQueueParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/plans/:planId/queues", async (req, res): Promise<void> => {
  const params = ListQueuesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const queues = await db
    .select()
    .from(queuesTable)
    .where(eq(queuesTable.planId, params.data.planId))
    .orderBy(queuesTable.priorityLevel);
  res.json(queues);
});

router.post("/plans/:planId/queues", async (req, res): Promise<void> => {
  const params = CreateQueueParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateQueueBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [queue] = await db
    .insert(queuesTable)
    .values({ ...parsed.data, planId: params.data.planId })
    .returning();
  res.status(201).json(queue);
});

router.patch(
  "/plans/:planId/queues/:id",
  async (req, res): Promise<void> => {
    const params = UpdateQueueParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const parsed = UpdateQueueBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const updates: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(parsed.data)) {
      if (v !== null && v !== undefined) updates[k] = v;
    }
    const [queue] = await db
      .update(queuesTable)
      .set(updates)
      .where(
        and(
          eq(queuesTable.id, params.data.id),
          eq(queuesTable.planId, params.data.planId)
        )
      )
      .returning();
    if (!queue) {
      res.status(404).json({ error: "Queue not found" });
      return;
    }
    res.json(queue);
  }
);

router.delete(
  "/plans/:planId/queues/:id",
  async (req, res): Promise<void> => {
    const params = DeleteQueueParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    await db
      .delete(queuesTable)
      .where(
        and(
          eq(queuesTable.id, params.data.id),
          eq(queuesTable.planId, params.data.planId)
        )
      );
    res.sendStatus(204);
  }
);

export default router;
