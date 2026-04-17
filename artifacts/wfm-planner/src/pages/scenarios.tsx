import { PlanLayout } from "@/components/layout/plan-layout";
import { useListScenarios } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Scenarios({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: scenarios, isLoading } = useListScenarios(planId, {
    query: { enabled: !!planId }
  });

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Scenarios</h1>
            <p className="text-gray-500 mt-1">Compare different what-if staffing situations.</p>
          </div>
          <Button data-testid="btn-create-scenario">
            <PlusCircle className="mr-2 h-4 w-4" /> Create Scenario
          </Button>
        </div>

        {isLoading ? (
          <div>Loading...</div>
        ) : scenarios && scenarios.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             {scenarios.map(scenario => (
               <Card key={scenario.id}>
                 <CardHeader>
                   <div className="flex justify-between items-start">
                     <CardTitle className="text-lg">{scenario.name}</CardTitle>
                     <Badge variant={scenario.scenarioType === 'base' ? 'default' : 'secondary'}>
                       {scenario.scenarioType}
                     </Badge>
                   </div>
                 </CardHeader>
                 <CardContent>
                   <div className="space-y-2 text-sm">
                     <div className="flex justify-between">
                       <span className="text-gray-500">Volume Multiplier:</span>
                       <span className="font-medium">{scenario.volumeMultiplier}x</span>
                     </div>
                     <div className="flex justify-between">
                       <span className="text-gray-500">Shrinkage Adj:</span>
                       <span className="font-medium">{scenario.shrinkageAdjustPercent > 0 ? '+' : ''}{scenario.shrinkageAdjustPercent}%</span>
                     </div>
                     <div className="flex justify-between">
                       <span className="text-gray-500">Added FTE:</span>
                       <span className="font-medium">{scenario.additionalFte}</span>
                     </div>
                   </div>
                 </CardContent>
               </Card>
             ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500 border rounded-md bg-white">
            No scenarios created yet.
          </div>
        )}
      </div>
    </PlanLayout>
  );
}
