import { PlanLayout } from "@/components/layout/plan-layout";
import { useGetShrinkage } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Save } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Shrinkage({ params }: { params: { planId: string } }) {
  const planId = parseInt(params.planId, 10);
  const { data: shrinkage, isLoading } = useGetShrinkage(planId, {
    query: { enabled: !!planId }
  });

  return (
    <PlanLayout planId={planId}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Shrinkage Configuration</h1>
          <p className="text-gray-500 mt-1">Configure planned and unplanned offline time.</p>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Shrinkage Categories</CardTitle>
              <CardDescription>Enter percentages for each shrinkage category (0-100)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Planned Shrinkage */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-900 border-b pb-2">Planned</h3>
                  <div className="space-y-2">
                    <Label>PTO / Vacation %</Label>
                    <Input type="number" defaultValue={shrinkage?.ptoPercent || 0} />
                  </div>
                  <div className="space-y-2">
                    <Label>Training %</Label>
                    <Input type="number" defaultValue={shrinkage?.trainingPercent || 0} />
                  </div>
                  <div className="space-y-2">
                    <Label>Meetings %</Label>
                    <Input type="number" defaultValue={shrinkage?.meetingsPercent || 0} />
                  </div>
                  <div className="space-y-2">
                    <Label>Coaching %</Label>
                    <Input type="number" defaultValue={shrinkage?.coachingPercent || 0} />
                  </div>
                  <div className="space-y-2">
                    <Label>Breaks %</Label>
                    <Input type="number" defaultValue={shrinkage?.breaksPercent || 0} />
                  </div>
                </div>

                {/* Unplanned Shrinkage */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-900 border-b pb-2">Unplanned</h3>
                  <div className="space-y-2">
                    <Label>Sick Leave %</Label>
                    <Input type="number" defaultValue={shrinkage?.sickLeavePercent || 0} />
                  </div>
                  <div className="space-y-2">
                    <Label>Absence / Tardiness %</Label>
                    <Input type="number" defaultValue={shrinkage?.absencePercent || 0} />
                  </div>
                  <div className="space-y-2">
                    <Label>System Issues %</Label>
                    <Input type="number" defaultValue={shrinkage?.systemIssuesPercent || 0} />
                  </div>
                  <div className="space-y-2">
                    <Label>Attrition %</Label>
                    <Input type="number" defaultValue={shrinkage?.attritionPercent || 0} />
                  </div>
                  <div className="space-y-2">
                    <Label>Other Unplanned %</Label>
                    <Input type="number" defaultValue={shrinkage?.otherPercent || 0} />
                  </div>
                </div>

                {/* Summary */}
                <div className="space-y-4 bg-slate-50 p-4 rounded-lg border border-slate-200 h-fit">
                  <h3 className="font-semibold text-slate-900 border-b border-slate-200 pb-2">Summary</h3>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-600">Total Shrinkage</span>
                    <span className="font-bold text-slate-900">{shrinkage?.totalShrinkagePercent || 0}%</span>
                  </div>
                  <div className="flex justify-between py-2 border-t border-slate-200">
                    <span className="text-slate-600">Productive Time</span>
                    <span className="font-bold text-green-600">{shrinkage?.productiveTimePercent || 100}%</span>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end border-t border-slate-100 pt-6">
              <Button data-testid="btn-save-shrinkage">
                <Save className="mr-2 h-4 w-4" /> Save Shrinkage
              </Button>
            </CardFooter>
          </Card>
        )}
      </div>
    </PlanLayout>
  );
}
