import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, forecastIntervalsTable } from "@workspace/db";
import {
  ListForecastIntervalsParams,
  UpsertForecastIntervalsParams,
  UpsertForecastIntervalsBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get(
  "/plans/:planId/forecast",
  async (req, res): Promise<void> => {
    const params = ListForecastIntervalsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    let query = db
      .select()
      .from(forecastIntervalsTable)
      .where(eq(forecastIntervalsTable.planId, params.data.planId))
      .$dynamic();

    const queueId = req.query.queueId;
    if (queueId) {
      query = query.where(
        and(
          eq(forecastIntervalsTable.planId, params.data.planId),
          eq(forecastIntervalsTable.queueId, Number(queueId))
        )
      );
    }

    const intervals = await query;
    res.json(intervals);
  }
);

router.post(
  "/plans/:planId/forecast",
  async (req, res): Promise<void> => {
    const params = UpsertForecastIntervalsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const parsed = UpsertForecastIntervalsBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const values = parsed.data.intervals.map((interval) => ({
      ...interval,
      planId: params.data.planId,
    }));
    const inserted = await db
      .insert(forecastIntervalsTable)
      .values(values)
      .returning();
    res.json(inserted);
  }
);

export default router;
