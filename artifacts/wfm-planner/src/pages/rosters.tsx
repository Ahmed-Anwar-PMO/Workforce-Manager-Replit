import { PlanLayout } from "@/components/layout/plan-layout";
import { useListRosters } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Rosters({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: rosters, isLoading } = useListRosters(planId, {
    query: { enabled: !!planId }
  });

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Rosters</h1>
            <p className="text-gray-500 mt-1">Manage and generate schedules.</p>
          </div>
          <Button data-testid="btn-generate-roster">
            <PlusCircle className="mr-2 h-4 w-4" /> Generate Roster
          </Button>
        </div>

        {isLoading ? (
          <div>Loading...</div>
        ) : rosters && rosters.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rosters.map(roster => (
              <Card key={roster.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{roster.name}</CardTitle>
                    <Badge variant={roster.status === 'locked' ? 'secondary' : roster.status === 'finalized' ? 'default' : 'outline'}>
                      {roster.status}
                    </Badge>
                  </div>
                  <CardDescription className="capitalize">{roster.rosterType} Roster</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center text-sm text-gray-500 mb-4">
                    <Calendar className="mr-2 h-4 w-4" />
                    {new Date(roster.dateFrom).toLocaleDateString()} - {new Date(roster.dateTo).toLocaleDateString()}
                  </div>
                  <div className="text-sm">
                    <strong>{roster.entryCount}</strong> schedule entries
                  </div>
                  <div className="mt-4">
                    <Button variant="outline" className="w-full" data-testid={`btn-view-roster-${roster.id}`}>
                      View Roster
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500 border rounded-md bg-white">
            <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-3" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No rosters generated</h3>
            <p className="mb-4">Generate your first roster based on demand and staffing rules.</p>
            <Button variant="outline">Generate Roster</Button>
          </div>
        )}
      </div>
    </PlanLayout>
  );
}
