import { PlanLayout } from "@/components/layout/plan-layout";
import { useListQueues } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Queues({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: queues, isLoading } = useListQueues(planId, {
    query: { enabled: !!planId }
  });

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Queues & Channels</h1>
            <p className="text-gray-500 mt-1">Manage channels, queues, and SLA targets for this plan.</p>
          </div>
          <Button data-testid="btn-add-queue">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Queue
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Configured Queues</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : queues && queues.length > 0 ? (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Queue Name</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>Language / Region</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">SLA Target</TableHead>
                      <TableHead className="text-right">AHT</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {queues.map((queue) => (
                      <TableRow key={queue.id}>
                        <TableCell className="font-medium">{queue.name}</TableCell>
                        <TableCell className="capitalize">{queue.channel}</TableCell>
                        <TableCell>{queue.language} / {queue.region}</TableCell>
                        <TableCell>
                          <Badge variant={queue.queueType === 'realtime' ? 'default' : 'secondary'}>
                            {queue.queueType}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{queue.slaTargetPercent}% in {queue.slaTargetSeconds}s</TableCell>
                        <TableCell className="text-right">{queue.ahtSeconds}s</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" data-testid={`btn-edit-queue-${queue.id}`}>Edit</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500 border rounded-md">
                No queues defined yet. Add your first queue to get started.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PlanLayout>
  );
}
