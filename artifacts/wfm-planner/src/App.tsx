import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import PlanDashboard from "@/pages/plan-dashboard";
import PlanWizard from "@/pages/plan-wizard";
import Queues from "@/pages/queues";
import Agents from "@/pages/agents";
import Shrinkage from "@/pages/shrinkage";
import Demand from "@/pages/demand";
import Staffing from "@/pages/staffing";
import Rosters from "@/pages/rosters";
import Gaps from "@/pages/gaps";
import Backlog from "@/pages/backlog";
import Scenarios from "@/pages/scenarios";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/plans/new" component={PlanWizard} />
      <Route path="/plans/:planId" component={PlanDashboard} />
      <Route path="/plans/:planId/queues" component={Queues} />
      <Route path="/plans/:planId/agents" component={Agents} />
      <Route path="/plans/:planId/demand" component={Demand} />
      <Route path="/plans/:planId/shrinkage" component={Shrinkage} />
      <Route path="/plans/:planId/staffing" component={Staffing} />
      <Route path="/plans/:planId/rosters" component={Rosters} />
      <Route path="/plans/:planId/gaps" component={Gaps} />
      <Route path="/plans/:planId/backlog" component={Backlog} />
      <Route path="/plans/:planId/scenarios" component={Scenarios} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
