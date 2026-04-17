import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, shrinkageTable } from "@workspace/db";
import {
  GetShrinkageParams,
  UpsertShrinkageParams,
  UpsertShrinkageBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/plans/:planId/shrinkage", async (req, res): Promise<void> => {
  const params = GetShrinkageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [shrinkage] = await db
    .select()
    .from(shrinkageTable)
    .where(eq(shrinkageTable.planId, params.data.planId));
  if (!shrinkage) {
    res.status(404).json({ error: "Shrinkage data not found" });
    return;
  }
  const total =
    shrinkage.ptoPercent +
    shrinkage.sickLeavePercent +
    shrinkage.trainingPercent +
    shrinkage.meetingsPercent +
    shrinkage.coachingPercent +
    shrinkage.qaPercent +
    shrinkage.systemIssuesPercent +
    shrinkage.breaksPercent +
    shrinkage.absencePercent +
    shrinkage.attritionPercent +
    shrinkage.otherPercent;
  res.json({
    ...shrinkage,
    totalShrinkagePercent: parseFloat(total.toFixed(2)),
    productiveTimePercent: parseFloat((100 - total).toFixed(2)),
  });
});

router.put("/plans/:planId/shrinkage", async (req, res): Promise<void> => {
  const params = UpsertShrinkageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpsertShrinkageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [existing] = await db
    .select()
    .from(shrinkageTable)
    .where(eq(shrinkageTable.planId, params.data.planId));

  let shrinkage;
  if (existing) {
    [shrinkage] = await db
      .update(shrinkageTable)
      .set(parsed.data)
      .where(eq(shrinkageTable.planId, params.data.planId))
      .returning();
  } else {
    [shrinkage] = await db
      .insert(shrinkageTable)
      .values({ ...parsed.data, planId: params.data.planId })
      .returning();
  }

  const total =
    shrinkage.ptoPercent +
    shrinkage.sickLeavePercent +
    shrinkage.trainingPercent +
    shrinkage.meetingsPercent +
    shrinkage.coachingPercent +
    shrinkage.qaPercent +
    shrinkage.systemIssuesPercent +
    shrinkage.breaksPercent +
    shrinkage.absencePercent +
    shrinkage.attritionPercent +
    shrinkage.otherPercent;

  res.json({
    ...shrinkage,
    totalShrinkagePercent: parseFloat(total.toFixed(2)),
    productiveTimePercent: parseFloat((100 - total).toFixed(2)),
  });
});

export default router;
