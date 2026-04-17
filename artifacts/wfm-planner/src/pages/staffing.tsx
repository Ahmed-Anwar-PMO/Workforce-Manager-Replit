import { PlanLayout } from "@/components/layout/plan-layout";
import { useGetStaffingRequirements } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function Staffing({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: staffing, isLoading } = useGetStaffingRequirements(planId, {}, {
    query: { enabled: !!planId }
  });

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Staffing Requirements</h1>
          <p className="text-gray-500 mt-1">Computed FTE outputs and breakdown.</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        ) : staffing ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Required FTE</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{staffing.totalRequiredFte.toFixed(1)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Available FTE</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{staffing.totalAvailableFte.toFixed(1)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Shrinkage</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{staffing.shrinkagePercent.toFixed(1)}%</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Hiring Need</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-destructive">{staffing.hiringNeed.toFixed(1)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">BPO Need</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-amber-600">{staffing.bpoNeed.toFixed(1)}</div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>By Queue</CardTitle>
                <CardDescription>Staffing requirements broken down by queue</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Queue</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead className="text-right">Required FTE</TableHead>
                      <TableHead className="text-right">Available FTE</TableHead>
                      <TableHead className="text-right">Gap</TableHead>
                      <TableHead>SLA Risk</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {staffing.byQueue.map((q) => (
                      <TableRow key={q.queueId}>
                        <TableCell className="font-medium">{q.queueName}</TableCell>
                        <TableCell>{q.channel}</TableCell>
                        <TableCell className="text-right">{q.requiredFte.toFixed(1)}</TableCell>
                        <TableCell className="text-right">{q.availableFte.toFixed(1)}</TableCell>
                        <TableCell className={`text-right ${q.gap < 0 ? 'text-destructive' : 'text-green-600'}`}>
                          {q.gap > 0 ? '+' : ''}{q.gap.toFixed(1)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={q.slaRisk === 'red' ? 'destructive' : q.slaRisk === 'amber' ? 'secondary' : 'default'}
                            className={q.slaRisk === 'amber' ? 'bg-amber-100 text-amber-800' : q.slaRisk === 'green' ? 'bg-green-100 text-green-800' : ''}>
                            {q.slaRisk.toUpperCase()}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="text-center py-8 text-gray-500 border rounded-md bg-white">
            No staffing requirements data available.
          </div>
        )}
      </div>
    </PlanLayout>
  );
}
