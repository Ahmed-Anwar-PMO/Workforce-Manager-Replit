import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useCreatePlan, useCreateQueue, useCreateAgent, useUpsertShrinkage, useUpsertForecastIntervals, useCreateScenario } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronRight, ChevronLeft, Check, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const STEPS = [
  "Business Setup",
  "Channels & Queues",
  "Demand Inputs",
  "SLA Goals",
  "Productivity",
  "Shrinkage",
  "Staffing",
  "Scheduling",
  "Rotation",
  "Scenarios"
];

export default function PlanWizard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(0);
  
  // State for the giant wizard
  const [planData, setPlanData] = useState({
    name: "",
    companyName: "",
    planningHorizon: "weekly",
    operatingModel: "in-house",
    coverageModel: "business-hours",
    regions: ["NA"],
    languages: ["English"],
  });

  const createPlan = useCreatePlan();

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(curr => curr + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(curr => curr - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      const plan = await createPlan.mutateAsync({
        data: {
          name: planData.name || "Untitled Plan",
          companyName: planData.companyName || "Unknown Company",
          planningHorizon: planData.planningHorizon as any,
          operatingModel: planData.operatingModel as any,
          coverageModel: planData.coverageModel as any,
          regions: planData.regions,
          languages: planData.languages,
        }
      });
      
      toast({
        title: "Plan created successfully!",
        description: "Your new workforce plan has been generated.",
      });
      
      setLocation(`/plans/${plan.id}`);
    } catch (error: any) {
      toast({
        title: "Failed to create plan",
        description: error.message || "An error occurred",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-slate-900 text-white p-4 flex items-center shadow-md">
        <Link href="/" className="mr-4 text-slate-300 hover:text-white">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold">New Workforce Plan</h1>
          <p className="text-xs text-slate-400">Step {currentStep + 1} of {STEPS.length}: {STEPS[currentStep]}</p>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar steps */}
        <div className="w-64 bg-white border-r border-gray-200 hidden md:block overflow-y-auto">
          <div className="p-6">
            <nav className="space-y-1">
              {STEPS.map((step, idx) => (
                <button
                  key={step}
                  onClick={() => setCurrentStep(idx)}
                  className={`w-full flex items-center text-left px-3 py-2 text-sm rounded-md transition-colors ${
                    currentStep === idx 
                      ? "bg-primary/10 text-primary font-medium" 
                      : currentStep > idx 
                        ? "text-slate-600 hover:bg-slate-50" 
                        : "text-slate-400 cursor-not-allowed"
                  }`}
                  disabled={currentStep < idx}
                >
                  <span className={`flex items-center justify-center w-6 h-6 rounded-full mr-3 text-xs ${
                    currentStep === idx ? "bg-primary text-white" :
                    currentStep > idx ? "bg-primary/20 text-primary" :
                    "bg-slate-100 text-slate-400"
                  }`}>
                    {currentStep > idx ? <Check className="w-3 h-3" /> : idx + 1}
                  </span>
                  {step}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-3xl mx-auto">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-2xl text-slate-900">{STEPS[currentStep]}</CardTitle>
                <CardDescription>
                  Configure the {STEPS[currentStep].toLowerCase()} settings for your new plan.
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {currentStep === 0 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="companyName">Company Name</Label>
                        <Input 
                          id="companyName" 
                          value={planData.companyName}
                          onChange={(e) => setPlanData({...planData, companyName: e.target.value})}
                          placeholder="Acme Corp" 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="planName">Plan Name</Label>
                        <Input 
                          id="planName" 
                          value={planData.planName}
                          onChange={(e) => setPlanData({...planData, name: e.target.value})}
                          placeholder="Q3 Support Plan" 
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Planning Horizon</Label>
                        <Select value={planData.planningHorizon} onValueChange={(val) => setPlanData({...planData, planningHorizon: val})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="quarterly">Quarterly</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Operating Model</Label>
                        <Select value={planData.operatingModel} onValueChange={(val) => setPlanData({...planData, operatingModel: val})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="in-house">In-House</SelectItem>
                            <SelectItem value="bpo">BPO</SelectItem>
                            <SelectItem value="hybrid">Hybrid</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Coverage Model</Label>
                        <Select value={planData.coverageModel} onValueChange={(val) => setPlanData({...planData, coverageModel: val})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="business-hours">Business Hours</SelectItem>
                            <SelectItem value="24/5">24/5</SelectItem>
                            <SelectItem value="24/7">24/7</SelectItem>
                            <SelectItem value="follow-the-sun">Follow the Sun</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep > 0 && currentStep < STEPS.length - 1 && (
                  <div className="py-12 text-center text-slate-500">
                    <p className="mb-2">This is a simplified wizard for demonstration.</p>
                    <p className="text-sm">In a full implementation, you would configure {STEPS[currentStep].toLowerCase()} here.</p>
                  </div>
                )}

                {currentStep === STEPS.length - 1 && (
                  <div className="space-y-4">
                    <div className="bg-slate-50 p-4 rounded-md border border-slate-200">
                      <h3 className="font-medium text-slate-900 mb-2">Review & Generate</h3>
                      <p className="text-sm text-slate-600 mb-4">
                        You are about to generate the workforce plan <strong>{planData.name || "Untitled Plan"}</strong> for <strong>{planData.companyName || "Unknown Company"}</strong>.
                        This will calculate staffing requirements, initialize queues, and prepare scheduling rules.
                      </p>
                      <ul className="text-sm text-slate-600 space-y-1">
                        <li>• Horizon: <span className="capitalize">{planData.planningHorizon}</span></li>
                        <li>• Model: <span className="capitalize">{planData.operatingModel}</span></li>
                        <li>• Coverage: <span className="capitalize">{planData.coverageModel}</span></li>
                      </ul>
                    </div>
                  </div>
                )}
              </CardContent>

              <CardFooter className="flex justify-between border-t border-slate-100 pt-6">
                <Button 
                  variant="outline" 
                  onClick={handlePrev}
                  disabled={currentStep === 0}
                >
                  <ChevronLeft className="w-4 h-4 mr-2" /> Back
                </Button>
                
                <Button 
                  onClick={handleNext}
                  disabled={createPlan.isPending}
                >
                  {createPlan.isPending ? "Generating..." : currentStep === STEPS.length - 1 ? "Generate Plan" : "Continue"}
                  {currentStep < STEPS.length - 1 && <ChevronRight className="w-4 h-4 ml-2" />}
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
