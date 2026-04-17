import { PlanLayout } from "@/components/layout/plan-layout";
import { useListAgents } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Agents({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: agents, isLoading } = useListAgents(planId, {
    query: { enabled: !!planId }
  });

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Agent Roster</h1>
            <p className="text-gray-500 mt-1">Manage agent capabilities, skills, and working hours.</p>
          </div>
          <Button data-testid="btn-add-agent">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Agent
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Agents</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : agents && agents.length > 0 ? (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Agent Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Region/TZ</TableHead>
                      <TableHead>Skills</TableHead>
                      <TableHead>Channels</TableHead>
                      <TableHead className="text-right">Weekly Hrs</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {agents.map((agent) => (
                      <TableRow key={agent.id}>
                        <TableCell className="font-medium">{agent.displayName}</TableCell>
                        <TableCell className="capitalize">{agent.employmentType.replace('-', ' ')}</TableCell>
                        <TableCell>{agent.region} / {agent.timezone}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {agent.skills.map(skill => (
                              <Badge key={skill} variant="outline" className="text-xs">{skill}</Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                           <div className="flex flex-wrap gap-1">
                            {agent.channels.map(channel => (
                              <Badge key={channel} variant="secondary" className="text-xs">{channel}</Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{agent.weeklyHours}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" data-testid={`btn-edit-agent-${agent.id}`}>Edit</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500 border rounded-md">
                No agents added yet.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PlanLayout>
  );
}
