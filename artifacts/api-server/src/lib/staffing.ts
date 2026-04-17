/**
 * WFM staffing calculation utilities
 */

/**
 * Erlang C calculation for real-time queues (voice/chat)
 * Returns probability that a call has to wait (P(wait))
 * Uses: agents, traffic intensity (A = volume * aht / interval)
 */
export function erlangC(agents: number, trafficIntensity: number): number {
  if (agents <= trafficIntensity) return 1; // overloaded
  if (agents === 0) return 1;

  const A = trafficIntensity;
  const N = agents;

  // Calculate (A^N / N!) * (N / (N - A))
  let poisson = 0;
  let power = 1;
  let factorial = 1;
  for (let i = 1; i <= N; i++) {
    power *= A;
    factorial *= i;
    poisson += power / factorial;
  }

  const erlangBNum = (Math.pow(A, N) / factorial) * (N / (N - A));
  const erlangBDen = poisson + erlangBNum;
  return erlangBNum / erlangBDen;
}

/**
 * Calculate required agents for async queues using workload-based staffing
 * @param volumePerInterval - contacts/tickets in interval
 * @param ahtSeconds - average handle time in seconds
 * @param intervalMinutes - interval length in minutes
 * @param productiveTimePercent - 0-100 productive time %
 * @param occupancyTarget - 0-100 target occupancy %
 */
export function asyncRequiredAgents(
  volumePerInterval: number,
  ahtSeconds: number,
  intervalMinutes: number,
  productiveTimePercent: number,
  occupancyTarget: number
): number {
  const workloadMinutes = (volumePerInterval * ahtSeconds) / 60;
  const availableMinutesPerAgent =
    intervalMinutes * (productiveTimePercent / 100) * (occupancyTarget / 100);
  if (availableMinutesPerAgent <= 0) return 0;
  return workloadMinutes / availableMinutesPerAgent;
}

/**
 * Calculate required agents for realtime queues using Erlang C
 * @param volumePerInterval - contacts in interval
 * @param ahtSeconds - average handle time in seconds
 * @param intervalMinutes - interval length in minutes
 * @param slaTargetPercent - 0-100 SLA target %
 * @param slaTargetSeconds - SLA threshold in seconds
 */
export function realtimeRequiredAgents(
  volumePerInterval: number,
  ahtSeconds: number,
  intervalMinutes: number,
  slaTargetPercent: number,
  slaTargetSeconds: number
): number {
  const A = (volumePerInterval * ahtSeconds) / (intervalMinutes * 60); // Erlang traffic intensity
  let agents = Math.ceil(A) + 1;

  for (let n = Math.max(1, Math.ceil(A)); n <= Math.ceil(A) + 30; n++) {
    const pWait = erlangC(n, A);
    // SLA = (1 - pWait * e^(-(n-A)*slaTargetSeconds/aht))
    const sla =
      1 -
      pWait *
        Math.exp(
          (-(n - A) * slaTargetSeconds) / Math.max(ahtSeconds, 1)
        );
    if (sla * 100 >= slaTargetPercent) {
      agents = n;
      break;
    }
    agents = n;
  }

  return agents;
}

/**
 * Chat concurrency adjusted agents
 */
export function chatRequiredAgents(
  volumePerInterval: number,
  ahtSeconds: number,
  intervalMinutes: number,
  chatConcurrency: number,
  occupancyTarget: number
): number {
  const workloadMinutes = (volumePerInterval * ahtSeconds) / 60;
  const availableMinutesPerAgent =
    intervalMinutes * chatConcurrency * (occupancyTarget / 100);
  if (availableMinutesPerAgent <= 0) return 0;
  return workloadMinutes / availableMinutesPerAgent;
}

/**
 * Calculate gross FTE needed after applying shrinkage
 */
export function grossFteAfterShrinkage(
  netFte: number,
  totalShrinkagePercent: number
): number {
  const productive = (100 - totalShrinkagePercent) / 100;
  if (productive <= 0) return netFte * 3;
  return netFte / productive;
}

/**
 * Calculate SLA risk level
 */
export function slaRiskLevel(
  requiredFte: number,
  availableFte: number
): "green" | "amber" | "red" {
  const coverage = availableFte / Math.max(requiredFte, 0.01);
  if (coverage >= 0.95) return "green";
  if (coverage >= 0.8) return "amber";
  return "red";
}
