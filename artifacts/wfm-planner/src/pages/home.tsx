import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useListPlans } from "@workspace/api-client-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PlusCircle, Building2, Calendar, Globe } from "lucide-react";

export default function Home() {
  const { data: plans, isLoading } = useListPlans();

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">WFM Plans</h1>
          <p className="text-gray-500 mt-1">Manage your workforce planning models</p>
        </div>
        <Link href="/plans/new">
          <Button data-testid="button-create-plan">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Plan
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-32 bg-gray-100 rounded-t-xl"></CardHeader>
              <CardContent className="p-6 h-24"></CardContent>
            </Card>
          ))}
        </div>
      ) : plans?.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-200 shadow-sm">
          <Building2 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No plans yet</h3>
          <p className="text-gray-500 mb-4">Get started by creating your first workforce plan.</p>
          <Link href="/plans/new">
            <Button variant="outline" data-testid="button-create-first-plan">
              Create Plan
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans?.map((plan) => (
            <Link key={plan.id} href={`/plans/${plan.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full border-gray-200" data-testid={`card-plan-${plan.id}`}>
                <CardHeader>
                  <CardTitle className="text-xl text-primary">{plan.name}</CardTitle>
                  <CardDescription className="text-sm font-medium">{plan.companyName}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm text-gray-600">
                    <div className="flex items-center">
                      <Calendar className="mr-2 h-4 w-4 text-gray-400" />
                      <span className="capitalize">{plan.planningHorizon} Planning</span>
                    </div>
                    <div className="flex items-center">
                      <Globe className="mr-2 h-4 w-4 text-gray-400" />
                      <span className="capitalize">{plan.operatingModel} • {plan.coverageModel}</span>
                    </div>
                    <div className="pt-4 flex justify-between items-center border-t border-gray-100">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        plan.status === 'active' ? 'bg-green-100 text-green-800' :
                        plan.status === 'draft' ? 'bg-amber-100 text-amber-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {plan.status.toUpperCase()}
                      </span>
                      <span className="text-xs text-gray-400">
                        Updated {new Date(plan.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
