import { PlanLayout } from "@/components/layout/plan-layout";
import { useGetBacklogRecovery } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArchiveRestore, TrendingDown } from "lucide-react";

function urgencyBadge(risk: string) {
  if (risk === "red") return <Badge className="bg-red-500 text-white hover:bg-red-600">Critical</Badge>;
  if (risk === "amber") return <Badge className="bg-orange-500 text-white hover:bg-orange-600">High</Badge>;
  if (risk === "yellow") return <Badge className="bg-yellow-400 text-yellow-900 hover:bg-yellow-500">Medium</Badge>;
  return <Badge variant="outline">Low</Badge>;
}

export default function Backlog({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: backlog, isLoading } = useGetBacklogRecovery(planId, {
    query: { enabled: !!planId }
  });

  const asyncQueues: any[] = (backlog as any)?.asyncQueues ?? [];
  const totalBacklog = (backlog as any)?.totalBacklogTickets ?? 0;
  const criticalQueues = asyncQueues.filter((q: any) => q.slaRiskDuringRecovery === "red").length;
  const recoveryDays = (backlog as any)?.estimatedRecoveryDays;
  const additionalFte = (backlog as any)?.requiredAdditionalFteForRecovery;
  const overtimeHours = (backlog as any)?.overtimeHoursNeeded;
  const bpoSurgeHours = (backlog as any)?.bpoSurgeHoursNeeded;

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Backlog Recovery</h1>
          <p className="text-gray-500 mt-1">Plan for async queue backlog burndown.</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : backlog ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-gray-500">Total Backlog</p>
                  <p className="text-3xl font-bold text-slate-800 mt-1">{totalBacklog.toLocaleString()}</p>
                  <p className="text-xs text-gray-400 mt-1">tickets in async queues</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-gray-500">Critical Queues</p>
                  <p className="text-3xl font-bold text-red-600 mt-1">{criticalQueues}</p>
                  <p className="text-xs text-gray-400 mt-1">need immediate action</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-gray-500">Est. Recovery Days</p>
                  <p className="text-3xl font-bold text-orange-500 mt-1">{recoveryDays ?? "—"}</p>
                  <p className="text-xs text-gray-400 mt-1">at current capacity</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-gray-500">Extra FTE Needed</p>
                  <p className="text-3xl font-bold text-teal-600 mt-1">
                    {additionalFte != null ? `+${additionalFte.toFixed(1)}` : "—"}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">for 3-day recovery</p>
                </CardContent>
              </Card>
            </div>

            {(overtimeHours || bpoSurgeHours) && (
              <div className="grid grid-cols-2 gap-4">
                {overtimeHours != null && (
                  <Card className="border-yellow-200 bg-yellow-50">
                    <CardContent className="pt-4">
                      <p className="text-sm font-medium text-yellow-800">Overtime Hours Needed</p>
                      <p className="text-2xl font-bold text-yellow-700 mt-1">{Math.round(overtimeHours).toLocaleString()} hrs</p>
                      <p className="text-xs text-yellow-600 mt-1">to clear backlog in target window</p>
                    </CardContent>
                  </Card>
                )}
                {bpoSurgeHours != null && (
                  <Card className="border-blue-200 bg-blue-50">
                    <CardContent className="pt-4">
                      <p className="text-sm font-medium text-blue-800">BPO Surge Hours</p>
                      <p className="text-2xl font-bold text-blue-700 mt-1">{Math.round(bpoSurgeHours).toLocaleString()} hrs</p>
                      <p className="text-xs text-blue-600 mt-1">recommended external allocation</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-teal-600" />
                  Async Queue Breakdown
                </CardTitle>
                <CardDescription>Per-queue backlog volumes by age bucket</CardDescription>
              </CardHeader>
              <CardContent>
                {asyncQueues.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">No async queue backlog data available.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-gray-50">
                          <th className="text-left px-3 py-2 font-medium text-gray-600">Queue</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">Total</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">0-24h</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">24-48h</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">48-72h</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">72h+</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">Target Days</th>
                          <th className="text-center px-3 py-2 font-medium text-gray-600">SLA Risk</th>
                        </tr>
                      </thead>
                      <tbody>
                        {asyncQueues.map((q: any) => (
                          <tr key={q.queueId} className="border-b hover:bg-gray-50 transition-colors">
                            <td className="px-3 py-2 font-medium text-gray-800">{q.queueName}</td>
                            <td className="px-3 py-2 text-right font-semibold text-gray-900">{q.currentBacklog?.toLocaleString()}</td>
                            <td className="px-3 py-2 text-right text-gray-600">{q.bucket0to24h?.toLocaleString()}</td>
                            <td className="px-3 py-2 text-right text-gray-600">{q.bucket24to48h?.toLocaleString()}</td>
                            <td className="px-3 py-2 text-right text-orange-600 font-medium">{q.bucket48to72h?.toLocaleString()}</td>
                            <td className="px-3 py-2 text-right text-red-600 font-semibold">{q.bucket72hPlus?.toLocaleString()}</td>
                            <td className="px-3 py-2 text-right text-gray-700">{q.targetBurndownDays}</td>
                            <td className="px-3 py-2 text-center">{urgencyBadge(q.slaRiskDuringRecovery)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="text-center py-12 text-gray-500 border rounded-md bg-white">
            <ArchiveRestore className="mx-auto h-10 w-10 text-gray-300 mb-3" />
            <p className="font-medium text-gray-700">No backlog data available</p>
            <p className="text-sm mt-1">Add forecast intervals with backlog counts to see recovery plans.</p>
          </div>
        )}
      </div>
    </PlanLayout>
  );
}
