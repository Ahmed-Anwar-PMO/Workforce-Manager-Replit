import { useGetDashboard } from "@workspace/api-client-react";
import { PlanLayout } from "@/components/layout/plan-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Users, ListTree, CheckCircle2, TrendingUp, AlertCircle, Clock } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function PlanDashboard({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: dashboard, isLoading } = useGetDashboard(planId, {
    query: { enabled: !!planId }
  });

  if (isLoading) {
    return (
      <PlanLayout planId={planId}>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="h-96 lg:col-span-2" />
            <Skeleton className="h-96" />
          </div>
        </div>
      </PlanLayout>
    );
  }

  if (!dashboard) {
    return (
      <PlanLayout planId={planId}>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>Failed to load dashboard data.</AlertDescription>
        </Alert>
      </PlanLayout>
    );
  }

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Overview</h1>
          <p className="text-gray-500 mt-1">High-level summary of your workforce plan.</p>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Agents</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboard.totalAgents}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Queues</CardTitle>
              <ListTree className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboard.totalQueues}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">FTE Gap</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${dashboard.staffingSummary?.gap < 0 ? 'text-destructive' : 'text-green-600'}`}>
                {dashboard.staffingSummary?.gap > 0 ? '+' : ''}{dashboard.staffingSummary?.gap?.toFixed(1) || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Required: {dashboard.staffingSummary?.requiredFte?.toFixed(1) || 0} | Available: {dashboard.staffingSummary?.availableFte?.toFixed(1) || 0}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Coverage</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {dashboard.staffingSummary?.coveragePercent?.toFixed(1) || 0}%
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Chart Area */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Channel Breakdown</CardTitle>
              <CardDescription>Required FTE by channel</CardDescription>
            </CardHeader>
            <CardContent>
              {dashboard.channelBreakdown && dashboard.channelBreakdown.length > 0 ? (
                <div className="space-y-4">
                  {dashboard.channelBreakdown.map((channel) => (
                    <div key={channel.channel} className="flex items-center">
                      <div className="w-24 text-sm font-medium truncate" title={channel.channel}>
                        {channel.channel}
                      </div>
                      <div className="flex-1 mx-4">
                        <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden flex">
                          <div 
                            className="bg-primary h-full" 
                            style={{ 
                              width: `${Math.min(100, (channel.requiredFte / Math.max(1, dashboard.staffingSummary?.requiredFte || 1)) * 100)}%` 
                            }} 
                          />
                        </div>
                      </div>
                      <div className="w-16 text-right text-sm text-slate-600">
                        {channel.requiredFte.toFixed(1)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  No channel data available.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sidebar Area */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2 text-amber-500" />
                  Top Risks
                </CardTitle>
              </CardHeader>
              <CardContent>
                {dashboard.topRisks && dashboard.topRisks.length > 0 ? (
                  <ul className="space-y-3">
                    {dashboard.topRisks.map((risk, i) => (
                      <li key={i} className="flex items-start">
                        <span className={`w-2 h-2 rounded-full mt-1.5 mr-2 flex-shrink-0 ${
                          risk.severity === 'red' ? 'bg-destructive' : 
                          risk.severity === 'amber' ? 'bg-amber-500' : 'bg-green-500'
                        }`} />
                        <span className="text-sm text-slate-700">{risk.message}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-slate-500">No active risks detected.</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <Clock className="w-5 h-5 mr-2 text-slate-400" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                 {dashboard.recentActivity && dashboard.recentActivity.length > 0 ? (
                  <ul className="space-y-4">
                    {dashboard.recentActivity.map((activity, i) => (
                      <li key={i} className="flex flex-col">
                        <span className="text-sm font-medium text-slate-900">{activity.action} {activity.entity}</span>
                        <span className="text-xs text-slate-500">{new Date(activity.timestamp).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-slate-500">No recent activity.</div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PlanLayout>
  );
}
