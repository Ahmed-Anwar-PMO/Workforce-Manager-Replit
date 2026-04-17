import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, scenariosTable } from "@workspace/db";
import {
  ListScenariosParams,
  CreateScenarioParams,
  CreateScenarioBody,
  UpdateScenarioParams,
  UpdateScenarioBody,
  DeleteScenarioParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/plans/:planId/scenarios", async (req, res): Promise<void> => {
  const params = ListScenariosParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const scenarios = await db
    .select()
    .from(scenariosTable)
    .where(eq(scenariosTable.planId, params.data.planId))
    .orderBy(scenariosTable.createdAt);
  res.json(scenarios);
});

router.post("/plans/:planId/scenarios", async (req, res): Promise<void> => {
  const params = CreateScenarioParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateScenarioBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [scenario] = await db
    .insert(scenariosTable)
    .values({ ...parsed.data, planId: params.data.planId })
    .returning();
  res.status(201).json(scenario);
});

router.patch(
  "/plans/:planId/scenarios/:id",
  async (req, res): Promise<void> => {
    const params = UpdateScenarioParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const parsed = UpdateScenarioBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const updates: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(parsed.data)) {
      if (v !== null && v !== undefined) updates[k] = v;
    }
    const [scenario] = await db
      .update(scenariosTable)
      .set(updates)
      .where(
        and(
          eq(scenariosTable.id, params.data.id),
          eq(scenariosTable.planId, params.data.planId)
        )
      )
      .returning();
    if (!scenario) {
      res.status(404).json({ error: "Scenario not found" });
      return;
    }
    res.json(scenario);
  }
);

router.delete(
  "/plans/:planId/scenarios/:id",
  async (req, res): Promise<void> => {
    const params = DeleteScenarioParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    await db
      .delete(scenariosTable)
      .where(
        and(
          eq(scenariosTable.id, params.data.id),
          eq(scenariosTable.planId, params.data.planId)
        )
      );
    res.sendStatus(204);
  }
);

export default router;
