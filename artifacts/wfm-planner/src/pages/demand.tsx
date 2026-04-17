import { PlanLayout } from "@/components/layout/plan-layout";
import { useListForecastIntervals } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export default function Demand({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: intervals, isLoading } = useListForecastIntervals(planId, {}, {
    query: { enabled: !!planId }
  });

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Demand & Forecast</h1>
          <p className="text-gray-500 mt-1">Manage forecast volumes and historical data.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Forecast Intervals</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : intervals && intervals.length > 0 ? (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Interval Start</TableHead>
                      <TableHead>Queue ID</TableHead>
                      <TableHead className="text-right">Forecast Volume</TableHead>
                      <TableHead className="text-right">Historical Volume</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {intervals.map((interval) => (
                      <TableRow key={interval.id}>
                        <TableCell>{interval.date}</TableCell>
                        <TableCell>{interval.intervalStart}</TableCell>
                        <TableCell>{interval.queueId}</TableCell>
                        <TableCell className="text-right">{interval.forecastVolume}</TableCell>
                        <TableCell className="text-right">{interval.historicalVolume || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500 border rounded-md">
                No forecast intervals data available.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PlanLayout>
  );
}
