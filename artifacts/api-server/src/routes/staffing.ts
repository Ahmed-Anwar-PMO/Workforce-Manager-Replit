import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import {
  db,
  queuesTable,
  agentsTable,
  shrinkageTable,
  forecastIntervalsTable,
  scenariosTable,
} from "@workspace/db";
import {
  GetStaffingRequirementsParams,
} from "@workspace/api-zod";
import {
  asyncRequiredAgents,
  realtimeRequiredAgents,
  chatRequiredAgents,
  grossFteAfterShrinkage,
  slaRiskLevel,
} from "../lib/staffing";

const router: IRouter = Router();

router.get(
  "/plans/:planId/staffing-requirements",
  async (req, res): Promise<void> => {
    const params = GetStaffingRequirementsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const planId = params.data.planId;

    // Load data
    const [queues, agents, shrinkages, intervals] = await Promise.all([
      db.select().from(queuesTable).where(eq(queuesTable.planId, planId)),
      db.select().from(agentsTable).where(eq(agentsTable.planId, planId)),
      db.select().from(shrinkageTable).where(eq(shrinkageTable.planId, planId)),
      db
        .select()
        .from(forecastIntervalsTable)
        .where(eq(forecastIntervalsTable.planId, planId)),
    ]);

    // Shrinkage
    const shrinkage = shrinkages[0];
    let totalShrinkage = 0;
    if (shrinkage) {
      totalShrinkage =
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
    } else {
      totalShrinkage = 30; // default assumption
    }
    const productiveTimePercent = 100 - totalShrinkage;

    // Apply scenario if specified
    const scenarioIdStr = req.query.scenarioId;
    let volumeMultiplier = 1;
    let shrinkageAdjust = 0;
    let additionalFte = 0;
    if (scenarioIdStr) {
      const scenId = Number(scenarioIdStr);
      const [scenario] = await db
        .select()
        .from(scenariosTable)
        .where(eq(scenariosTable.id, scenId));
      if (scenario) {
        volumeMultiplier = scenario.volumeMultiplier;
        shrinkageAdjust = scenario.shrinkageAdjustPercent;
        additionalFte = scenario.additionalFte;
      }
    }
    const effectiveShrinkage = Math.max(0, totalShrinkage + shrinkageAdjust);
    const effectiveProductiveTime = 100 - effectiveShrinkage;

    // Build interval requirements
    type IntervalKey = `${string}-${string}`;
    const intervalMap = new Map<
      IntervalKey,
      { requiredAgents: number; count: number }
    >();

    // Per-queue required FTE
    const queueMap = new Map<
      number,
      {
        requiredFte: number;
        channel: string;
        name: string;
        region: string;
      }
    >();

    for (const queue of queues) {
      const qIntervals = intervals.filter((i) => i.queueId === queue.id);
      if (qIntervals.length === 0) continue;

      let totalRequired = 0;
      for (const interval of qIntervals) {
        const vol = (interval.forecastVolume || 0) * volumeMultiplier;
        let needed = 0;
        if (queue.queueType === "realtime") {
          if (queue.channel === "chat" && queue.chatConcurrency) {
            needed = chatRequiredAgents(
              vol,
              queue.ahtSeconds + queue.acwSeconds,
              interval.intervalMinutes,
              queue.chatConcurrency,
              queue.occupancyTarget
            );
          } else {
            needed = realtimeRequiredAgents(
              vol,
              queue.ahtSeconds + queue.acwSeconds,
              interval.intervalMinutes,
              queue.slaTargetPercent,
              queue.slaTargetSeconds
            );
          }
        } else {
          needed = asyncRequiredAgents(
            vol,
            queue.ahtSeconds + queue.acwSeconds,
            interval.intervalMinutes,
            effectiveProductiveTime,
            queue.occupancyTarget
          );
        }
        totalRequired += needed;

        const key: IntervalKey = `${interval.date}-${interval.intervalStart}`;
        const existing = intervalMap.get(key) || { requiredAgents: 0, count: 0 };
        intervalMap.set(key, {
          requiredAgents: existing.requiredAgents + needed,
          count: existing.count + 1,
        });
      }

      // Average over intervals for this queue
      const avgRequired = qIntervals.length > 0 ? totalRequired / qIntervals.length : 0;
      queueMap.set(queue.id, {
        requiredFte: avgRequired,
        channel: queue.channel,
        name: queue.name,
        region: queue.region,
      });
    }

    // Available FTE per queue (agents matched by skills/channels)
    const availableAgentCount = agents.length + additionalFte;

    // Compute channel-level breakdown
    const channelMap = new Map<
      string,
      { requiredFte: number; agentCount: number; queueCount: number }
    >();
    const regionMap = new Map<
      string,
      { requiredFte: number; availableFte: number }
    >();

    for (const [queueId, data] of queueMap) {
      const ch = data.channel;
      if (!channelMap.has(ch)) {
        channelMap.set(ch, { requiredFte: 0, agentCount: 0, queueCount: 0 });
      }
      const channelData = channelMap.get(ch)!;
      channelData.requiredFte += data.requiredFte;
      channelData.queueCount += 1;
    }

    // Agent count by channel
    for (const agent of agents) {
      for (const ch of agent.channels as string[]) {
        const channelData = channelMap.get(ch);
        if (channelData) channelData.agentCount += 1;
      }
    }

    // Region breakdown
    for (const agent of agents) {
      if (!regionMap.has(agent.region)) {
        regionMap.set(agent.region, { requiredFte: 0, availableFte: 0 });
      }
      regionMap.get(agent.region)!.availableFte += 1;
    }
    for (const [, data] of queueMap) {
      if (!regionMap.has(data.region)) {
        regionMap.set(data.region, { requiredFte: 0, availableFte: 0 });
      }
      regionMap.get(data.region)!.requiredFte += data.requiredFte;
    }

    const totalRequiredFte = Array.from(queueMap.values()).reduce(
      (sum, q) => sum + q.requiredFte,
      0
    );
    const grossFte = grossFteAfterShrinkage(totalRequiredFte, effectiveShrinkage);
    const gap = availableAgentCount - grossFte;

    // Build interval requirements list
    const intervalRequirements = Array.from(intervalMap.entries()).map(
      ([key, data]) => {
        const [date, intervalStart] = key.split("-").reduce(
          (acc, part, idx) => {
            if (idx < 3) acc[0] += (idx === 0 ? "" : "-") + part;
            else acc[1] += (idx === 3 ? "" : ":") + part;
            return acc;
          },
          ["", ""]
        );
        const scheduled = availableAgentCount / Math.max(intervalMap.size, 1);
        const g = scheduled - data.requiredAgents;
        return {
          date,
          intervalStart,
          requiredAgents: parseFloat(data.requiredAgents.toFixed(2)),
          scheduledAgents: parseFloat(scheduled.toFixed(2)),
          gap: parseFloat(g.toFixed(2)),
          status: slaRiskLevel(data.requiredAgents, scheduled),
        };
      }
    );

    // Fix date/intervalStart parsing
    const intervalRequirementsFixed = Array.from(intervalMap.entries()).map(
      ([key, data]) => {
        const dashIdx = key.lastIndexOf("-");
        const datePart = key.substring(0, dashIdx);
        const timePart = key.substring(dashIdx + 1);
        const scheduled = availableAgentCount / Math.max(intervalMap.size, 1);
        const g = scheduled - data.requiredAgents;
        return {
          date: datePart,
          intervalStart: timePart,
          requiredAgents: parseFloat(data.requiredAgents.toFixed(2)),
          scheduledAgents: parseFloat(scheduled.toFixed(2)),
          gap: parseFloat(g.toFixed(2)),
          status: slaRiskLevel(data.requiredAgents, scheduled),
        };
      }
    );

    const byQueue = Array.from(queueMap.entries()).map(([queueId, data]) => ({
      queueId,
      queueName: data.name,
      channel: data.channel,
      requiredFte: parseFloat(data.requiredFte.toFixed(2)),
      availableFte: parseFloat(
        (availableAgentCount * (data.requiredFte / Math.max(totalRequiredFte, 1))).toFixed(2)
      ),
      gap: parseFloat(
        (
          availableAgentCount * (data.requiredFte / Math.max(totalRequiredFte, 1)) -
          data.requiredFte
        ).toFixed(2)
      ),
      slaRisk: slaRiskLevel(
        data.requiredFte,
        availableAgentCount * (data.requiredFte / Math.max(totalRequiredFte, 1))
      ),
    }));

    const byChannel = Array.from(channelMap.entries()).map(([ch, data]) => ({
      channel: ch,
      requiredFte: parseFloat(data.requiredFte.toFixed(2)),
      availableFte: parseFloat(data.agentCount.toFixed(2)),
      gap: parseFloat((data.agentCount - data.requiredFte).toFixed(2)),
    }));

    const byRegion = Array.from(regionMap.entries()).map(([region, data]) => ({
      region,
      requiredFte: parseFloat(data.requiredFte.toFixed(2)),
      availableFte: parseFloat(data.availableFte.toFixed(2)),
      gap: parseFloat((data.availableFte - data.requiredFte).toFixed(2)),
    }));

    const occupancyEstimate = Math.min(
      98,
      (totalRequiredFte / Math.max(availableAgentCount, 1)) * 100
    );

    res.json({
      planId,
      scenarioId: scenarioIdStr ? Number(scenarioIdStr) : null,
      totalRequiredFte: parseFloat(totalRequiredFte.toFixed(2)),
      totalAvailableFte: availableAgentCount,
      grossFteAfterShrinkage: parseFloat(grossFte.toFixed(2)),
      shrinkagePercent: parseFloat(effectiveShrinkage.toFixed(2)),
      productiveTimePercent: parseFloat(effectiveProductiveTime.toFixed(2)),
      occupancyEstimate: parseFloat(occupancyEstimate.toFixed(2)),
      slaRiskPercent: parseFloat(
        Math.max(0, (grossFte - availableAgentCount) / Math.max(grossFte, 1) * 100).toFixed(2)
      ),
      hiringNeed: parseFloat(Math.max(0, grossFte - availableAgentCount).toFixed(2)),
      overtimeNeed: parseFloat(Math.max(0, (grossFte - availableAgentCount) * 0.4).toFixed(2)),
      bpoNeed: parseFloat(Math.max(0, (grossFte - availableAgentCount) * 0.3).toFixed(2)),
      byQueue,
      byChannel,
      byRegion,
      intervalRequirements: intervalRequirementsFixed,
    });
  }
);

export default router;
