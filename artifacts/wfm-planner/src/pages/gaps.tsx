import { PlanLayout } from "@/components/layout/plan-layout";
import { useGetCoverageGaps } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle } from "lucide-react";

function riskBadge(status: string) {
  if (status === "red") return <Badge className="bg-red-500 text-white hover:bg-red-600">RED</Badge>;
  if (status === "yellow") return <Badge className="bg-yellow-400 text-yellow-900 hover:bg-yellow-500">YELLOW</Badge>;
  return <Badge variant="outline" className="text-green-700 border-green-400">OK</Badge>;
}

export default function Gaps({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: gaps, isLoading } = useGetCoverageGaps(planId, {}, {
    query: { enabled: !!planId }
  });

  const understaffed = gaps?.understaffedIntervals ?? [];
  const redCount = understaffed.filter((i: any) => i.status === "red").length;
  const yellowCount = understaffed.filter((i: any) => i.status === "yellow").length;

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Coverage Gaps</h1>
          <p className="text-gray-500 mt-1">Analysis of staffing coverage against requirements.</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : gaps ? (
          <>
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-gray-500">Critical Gaps (RED)</p>
                  <p className="text-3xl font-bold text-red-600 mt-1">{redCount}</p>
                  <p className="text-xs text-gray-400 mt-1">intervals understaffed</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-gray-500">Warnings (YELLOW)</p>
                  <p className="text-3xl font-bold text-yellow-500 mt-1">{yellowCount}</p>
                  <p className="text-xs text-gray-400 mt-1">intervals at-risk</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-gray-500">Analysis Date</p>
                  <p className="text-sm font-semibold text-gray-800 mt-2">
                    {gaps.analysisDate ? new Date(gaps.analysisDate).toLocaleString() : "—"}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {gaps.rosterId ? `Roster #${gaps.rosterId}` : "No roster assigned"}
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  Understaffed Intervals
                </CardTitle>
                <CardDescription>Intervals where available agents fall short of Erlang C requirements</CardDescription>
              </CardHeader>
              <CardContent>
                {understaffed.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">No coverage gaps detected.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-gray-50">
                          <th className="text-left px-3 py-2 font-medium text-gray-600">Date</th>
                          <th className="text-left px-3 py-2 font-medium text-gray-600">Interval</th>
                          <th className="text-left px-3 py-2 font-medium text-gray-600">Queue</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">Required</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">Scheduled</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">Gap</th>
                          <th className="text-center px-3 py-2 font-medium text-gray-600">Risk</th>
                        </tr>
                      </thead>
                      <tbody>
                        {understaffed.slice(0, 50).map((interval: any, i: number) => (
                          <tr key={i} className="border-b hover:bg-gray-50 transition-colors">
                            <td className="px-3 py-2 text-gray-700">{interval.date}</td>
                            <td className="px-3 py-2 font-mono text-gray-600">{interval.intervalStart}</td>
                            <td className="px-3 py-2 text-gray-700">{interval.queueName || `Queue ${interval.queueId}`}</td>
                            <td className="px-3 py-2 text-right text-gray-700">{interval.requiredAgents?.toFixed(1)}</td>
                            <td className="px-3 py-2 text-right text-gray-700">{interval.scheduledAgents}</td>
                            <td className="px-3 py-2 text-right font-semibold text-red-600">{interval.gap?.toFixed(1)}</td>
                            <td className="px-3 py-2 text-center">{riskBadge(interval.status)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {understaffed.length > 50 && (
                      <p className="text-xs text-gray-400 text-center py-2">Showing 50 of {understaffed.length} intervals</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="text-center py-12 text-gray-500 border rounded-md bg-white">
            <AlertTriangle className="mx-auto h-10 w-10 text-gray-300 mb-3" />
            <p className="font-medium text-gray-700">No coverage gap data available</p>
            <p className="text-sm mt-1">Generate a roster first to compute coverage gaps.</p>
          </div>
        )}
      </div>
    </PlanLayout>
  );
}
