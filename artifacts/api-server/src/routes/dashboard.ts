import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import {
  db,
  plansTable,
  queuesTable,
  agentsTable,
  shrinkageTable,
  forecastIntervalsTable,
  scenariosTable,
  rostersTable,
  rosterEntriesTable,
} from "@workspace/db";
import {
  GetDashboardParams,
  GetCoverageGapsParams,
  GetBacklogRecoveryParams,
} from "@workspace/api-zod";
import { slaRiskLevel } from "../lib/staffing";

const router: IRouter = Router();

router.get(
  "/plans/:planId/dashboard",
  async (req, res): Promise<void> => {
    const params = GetDashboardParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const planId = params.data.planId;

    const [plan] = await db
      .select()
      .from(plansTable)
      .where(eq(plansTable.id, planId));
    if (!plan) {
      res.status(404).json({ error: "Plan not found" });
      return;
    }

    const [
      queues,
      agents,
      shrinkages,
      intervals,
      scenarios,
      rosters,
    ] = await Promise.all([
      db.select().from(queuesTable).where(eq(queuesTable.planId, planId)),
      db.select().from(agentsTable).where(eq(agentsTable.planId, planId)),
      db.select().from(shrinkageTable).where(eq(shrinkageTable.planId, planId)),
      db
        .select()
        .from(forecastIntervalsTable)
        .where(eq(forecastIntervalsTable.planId, planId)),
      db.select().from(scenariosTable).where(eq(scenariosTable.planId, planId)),
      db.select().from(rostersTable).where(eq(rostersTable.planId, planId)),
    ]);

    const shrinkage = shrinkages[0];
    let totalShrinkage = 30; // default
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
    }
    const productiveTime = 100 - totalShrinkage;

    // Rough FTE calc: total workload minutes / productive minutes per FTE per day
    const totalWorkloadMinutes = intervals.reduce((sum, i) => {
      const queue = queues.find((q) => q.id === i.queueId);
      if (!queue) return sum;
      return sum + (i.forecastVolume || 0) * ((queue.ahtSeconds + queue.acwSeconds) / 60);
    }, 0);

    const productiveMinPerFtePerDay = 480 * (productiveTime / 100);
    const dayCount = Math.max(1, new Set(intervals.map((i) => i.date)).size);
    const requiredFte =
      productiveMinPerFtePerDay > 0
        ? totalWorkloadMinutes / dayCount / productiveMinPerFtePerDay
        : 0;
    const grossFte = requiredFte / Math.max(productiveTime / 100, 0.01);

    const availableFte = agents.length;
    const gap = availableFte - grossFte;
    const coveragePercent = grossFte > 0 ? (availableFte / grossFte) * 100 : 100;

    // Channel breakdown
    const channelMap = new Map<string, { agents: Set<number>; queues: Set<number>; fteNeeded: number }>();
    for (const queue of queues) {
      if (!channelMap.has(queue.channel)) {
        channelMap.set(queue.channel, { agents: new Set(), queues: new Set(), fteNeeded: 0 });
      }
      channelMap.get(queue.channel)!.queues.add(queue.id);
    }
    for (const agent of agents) {
      for (const ch of agent.channels as string[]) {
        if (channelMap.has(ch)) {
          channelMap.get(ch)!.agents.add(agent.id);
        }
      }
    }

    const channelBreakdown = Array.from(channelMap.entries()).map(([ch, data]) => ({
      channel: ch,
      agentCount: data.agents.size,
      queueCount: data.queues.size,
      requiredFte: parseFloat((requiredFte * (data.queues.size / Math.max(queues.length, 1))).toFixed(2)),
      gap: parseFloat(
        (
          data.agents.size -
          requiredFte * (data.queues.size / Math.max(queues.length, 1))
        ).toFixed(2)
      ),
    }));

    // Risk assessment
    const topRisks: Array<{ severity: "green" | "amber" | "red"; message: string; category: string }> = [];

    if (gap < -5) {
      topRisks.push({
        severity: "red",
        message: `Critical understaffing: ${Math.abs(gap).toFixed(1)} FTE gap`,
        category: "staffing",
      });
    } else if (gap < 0) {
      topRisks.push({
        severity: "amber",
        message: `Staffing gap of ${Math.abs(gap).toFixed(1)} FTE detected`,
        category: "staffing",
      });
    } else {
      topRisks.push({
        severity: "green",
        message: `Staffing looks sufficient with ${gap.toFixed(1)} FTE surplus`,
        category: "staffing",
      });
    }

    if (!shrinkage) {
      topRisks.push({
        severity: "amber",
        message: "Shrinkage assumptions not configured — using 30% default",
        category: "data-quality",
      });
    }
    if (queues.length === 0) {
      topRisks.push({
        severity: "red",
        message: "No queues defined — staffing model cannot run",
        category: "setup",
      });
    }
    if (intervals.length === 0) {
      topRisks.push({
        severity: "amber",
        message: "No demand data entered — forecast cannot be generated",
        category: "demand",
      });
    }
    if (agents.length === 0) {
      topRisks.push({
        severity: "red",
        message: "No agents defined — roster cannot be generated",
        category: "setup",
      });
    }

    const asyncQueuesWithBacklog = intervals.filter(
      (i) => i.backlogCount && i.backlogCount > 0
    );
    if (asyncQueuesWithBacklog.length > 0) {
      const totalBacklog = asyncQueuesWithBacklog.reduce(
        (sum, i) => sum + (i.backlogCount || 0),
        0
      );
      topRisks.push({
        severity: totalBacklog > 1000 ? "red" : "amber",
        message: `${Math.round(totalBacklog)} tickets in backlog across queues`,
        category: "backlog",
      });
    }

    res.json({
      planId,
      planName: plan.name,
      status: plan.status,
      wizardStep: plan.wizardStep,
      totalAgents: agents.length,
      totalQueues: queues.length,
      totalScenarios: scenarios.length,
      forecastIntervalCount: intervals.length,
      hasShrinkage: !!shrinkage,
      activeRosterId: rosters.length > 0 ? rosters[rosters.length - 1].id : null,
      staffingSummary: {
        requiredFte: parseFloat(grossFte.toFixed(2)),
        availableFte: availableFte,
        gap: parseFloat(gap.toFixed(2)),
        coveragePercent: parseFloat(Math.min(coveragePercent, 200).toFixed(1)),
        slaRisk: slaRiskLevel(grossFte, availableFte),
      },
      topRisks: topRisks.slice(0, 5),
      channelBreakdown,
      recentActivity: [
        {
          timestamp: new Date().toISOString(),
          action: "Dashboard loaded",
          entity: plan.name,
        },
      ],
    });
  }
);

router.get(
  "/plans/:planId/coverage-gaps",
  async (req, res): Promise<void> => {
    const params = GetCoverageGapsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const planId = params.data.planId;

    const [queues, agents, intervals, shrinkages] = await Promise.all([
      db.select().from(queuesTable).where(eq(queuesTable.planId, planId)),
      db.select().from(agentsTable).where(eq(agentsTable.planId, planId)),
      db
        .select()
        .from(forecastIntervalsTable)
        .where(eq(forecastIntervalsTable.planId, planId)),
      db.select().from(shrinkageTable).where(eq(shrinkageTable.planId, planId)),
    ]);

    const shrinkage = shrinkages[0];
    const totalShrinkage = shrinkage
      ? shrinkage.ptoPercent +
        shrinkage.sickLeavePercent +
        shrinkage.trainingPercent +
        shrinkage.meetingsPercent +
        shrinkage.coachingPercent +
        shrinkage.qaPercent +
        shrinkage.systemIssuesPercent +
        shrinkage.breaksPercent +
        shrinkage.absencePercent +
        shrinkage.attritionPercent +
        shrinkage.otherPercent
      : 30;
    const productiveTime = 100 - totalShrinkage;

    const scheduledPerInterval = agents.length;

    interface GapInt {
      date: string;
      intervalStart: string;
      requiredAgents: number;
      scheduledAgents: number;
      gap: number;
      status: "green" | "amber" | "red";
      queueName: string | null;
    }

    const understaffed: GapInt[] = [];
    const overstaffed: GapInt[] = [];
    let totalIntervals = 0;
    let redCount = 0;
    let amberCount = 0;
    let greenCount = 0;

    // Group intervals by date/time
    const groupMap = new Map<
      string,
      { required: number; queueName: string }
    >();
    for (const interval of intervals) {
      const queue = queues.find((q) => q.id === interval.queueId);
      if (!queue) continue;
      const vol = interval.forecastVolume || 0;
      const workloadMins = (vol * (queue.ahtSeconds + queue.acwSeconds)) / 60;
      const agentsNeeded =
        workloadMins /
        Math.max(
          interval.intervalMinutes * (productiveTime / 100) * (queue.occupancyTarget / 100),
          1
        );

      const key = `${interval.date}|${interval.intervalStart}`;
      const existing = groupMap.get(key);
      if (existing) {
        existing.required += agentsNeeded;
      } else {
        groupMap.set(key, { required: agentsNeeded, queueName: queue.name });
      }
    }

    for (const [key, data] of groupMap) {
      const [date, intervalStart] = key.split("|");
      const gap = scheduledPerInterval - data.required;
      const status = slaRiskLevel(data.required, scheduledPerInterval);
      totalIntervals++;
      if (status === "red") redCount++;
      else if (status === "amber") amberCount++;
      else greenCount++;

      const record: GapInt = {
        date,
        intervalStart,
        requiredAgents: parseFloat(data.required.toFixed(2)),
        scheduledAgents: scheduledPerInterval,
        gap: parseFloat(gap.toFixed(2)),
        status,
        queueName: data.queueName,
      };

      if (gap < -0.5) understaffed.push(record);
      else if (gap > 2) overstaffed.push(record);
    }

    // SLA risks by queue
    const queuesAtSlaRisk = queues
      .filter((q) => {
        const qIntervals = intervals.filter((i) => i.queueId === q.id);
        if (qIntervals.length === 0) return true;
        const totalVol = qIntervals.reduce(
          (sum, i) => sum + (i.forecastVolume || 0),
          0
        );
        const workload =
          (totalVol * (q.ahtSeconds + q.acwSeconds)) /
          60 /
          qIntervals.length;
        const needed =
          workload /
          Math.max(
            30 * (productiveTime / 100) * (q.occupancyTarget / 100),
            1
          );
        return needed > agents.length * 0.3;
      })
      .map((q) => ({
        queueId: q.id,
        queueName: q.name,
        channel: q.channel,
        riskLevel:
          (agents.length === 0 ? "red" : agents.length < 3 ? "amber" : "green") as "green" | "amber" | "red",
        reason: agents.length === 0 ? "No agents available" : "High demand relative to capacity",
      }));

    res.json({
      planId,
      rosterId: null,
      analysisDate: new Date().toISOString(),
      understaffedIntervals: understaffed.slice(0, 50),
      overstaffedIntervals: overstaffed.slice(0, 50),
      queuesAtSlaRisk,
      missingLanguageCoverage: [],
      missingEscalationCoverage: [],
      summary: {
        totalIntervalsAnalyzed: totalIntervals,
        redIntervals: redCount,
        amberIntervals: amberCount,
        greenIntervals: greenCount,
        overallStatus: redCount > 0 ? "red" : amberCount > 0 ? "amber" : "green",
      },
    });
  }
);

router.get(
  "/plans/:planId/backlog-recovery",
  async (req, res): Promise<void> => {
    const params = GetBacklogRecoveryParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const planId = params.data.planId;

    const [queues, agents, intervals, shrinkages] = await Promise.all([
      db.select().from(queuesTable).where(eq(queuesTable.planId, planId)),
      db.select().from(agentsTable).where(eq(agentsTable.planId, planId)),
      db
        .select()
        .from(forecastIntervalsTable)
        .where(eq(forecastIntervalsTable.planId, planId)),
      db.select().from(shrinkageTable).where(eq(shrinkageTable.planId, planId)),
    ]);

    const shrinkage = shrinkages[0];
    const totalShrinkage = shrinkage
      ? shrinkage.ptoPercent +
        shrinkage.sickLeavePercent +
        shrinkage.trainingPercent +
        shrinkage.meetingsPercent +
        shrinkage.coachingPercent +
        shrinkage.qaPercent +
        shrinkage.systemIssuesPercent +
        shrinkage.breaksPercent +
        shrinkage.absencePercent +
        shrinkage.attritionPercent +
        shrinkage.otherPercent
      : 30;
    const productiveTime = (100 - totalShrinkage) / 100;

    const asyncQueues = queues.filter((q) => q.queueType === "async");
    const agentCount = agents.length;

    const asyncQueuePlans = asyncQueues.map((queue) => {
      const qIntervals = intervals.filter((i) => i.queueId === queue.id);
      const totalBacklog = qIntervals.reduce(
        (sum, i) => sum + (i.backlogCount || 0),
        0
      );
      const maxAge = qIntervals.reduce(
        (max, i) => Math.max(max, i.oldestBacklogAgeHours || 0),
        0
      );

      // Bucket distribution: assume oldest are 72h+
      const bucket72Plus = totalBacklog * 0.15;
      const bucket48to72 = totalBacklog * 0.2;
      const bucket24to48 = totalBacklog * 0.3;
      const bucket0to24 = totalBacklog * 0.35;

      // Hours to clear backlog: backlog * AHT / (agents * productive hours per day)
      const ahtHours = (queue.ahtSeconds + queue.acwSeconds) / 3600;
      const productiveHoursPerAgent = 8 * productiveTime;
      const totalWorkHours = totalBacklog * ahtHours;
      const burndownDays =
        agentCount > 0
          ? Math.ceil(totalWorkHours / (agentCount * 0.3 * productiveHoursPerAgent))
          : 30;

      return {
        queueId: queue.id,
        queueName: queue.name,
        currentBacklog: totalBacklog,
        bucket0to24h: Math.round(bucket0to24),
        bucket24to48h: Math.round(bucket24to48),
        bucket48to72h: Math.round(bucket48to72),
        bucket72hPlus: Math.round(bucket72Plus),
        targetBurndownDays: burndownDays,
        slaRiskDuringRecovery: (
          totalBacklog > 500 ? "red" : totalBacklog > 100 ? "amber" : "green"
        ) as "green" | "amber" | "red",
      };
    });

    const totalBacklog = asyncQueuePlans.reduce(
      (sum, q) => sum + q.currentBacklog,
      0
    );
    const estimatedRecoveryDays =
      asyncQueuePlans.length > 0
        ? Math.max(...asyncQueuePlans.map((q) => q.targetBurndownDays))
        : 0;

    // Daily targets
    const dailyTargets = [];
    const startDate = new Date();
    const dailyBurn = estimatedRecoveryDays > 0 ? totalBacklog / estimatedRecoveryDays : 0;
    for (let i = 0; i < Math.min(estimatedRecoveryDays, 30); i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      dailyTargets.push({
        date: d.toISOString().split("T")[0],
        targetTicketsToClose: Math.round(dailyBurn),
        projectedBacklogEnd: Math.max(0, Math.round(totalBacklog - dailyBurn * (i + 1))),
      });
    }

    res.json({
      planId,
      asyncQueues: asyncQueuePlans,
      totalBacklogTickets: totalBacklog,
      estimatedRecoveryDays,
      requiredAdditionalFteForRecovery: parseFloat(
        Math.max(0, estimatedRecoveryDays > 14 ? 2 : 1).toFixed(1)
      ),
      overtimeHoursNeeded: parseFloat(
        Math.max(0, totalBacklog * 0.1).toFixed(1)
      ),
      bpoSurgeHoursNeeded: parseFloat(
        Math.max(0, totalBacklog * 0.05).toFixed(1)
      ),
      dailyTargets,
    });
  }
);

export default router;
