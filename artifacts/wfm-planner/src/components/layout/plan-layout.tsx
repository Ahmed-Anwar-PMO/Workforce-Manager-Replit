import { Link, useLocation } from "wouter";
import { useGetPlan } from "@workspace/api-client-react";
import { 
  LayoutDashboard, 
  Users, 
  ListTree, 
  LineChart, 
  TimerOff, 
  Calculator, 
  CalendarDays, 
  AlertTriangle, 
  ArchiveRestore, 
  GitMerge,
  ArrowLeft
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface PlanLayoutProps {
  planId: number;
  children: React.ReactNode;
}

export function PlanLayout({ planId, children }: PlanLayoutProps) {
  const [location] = useLocation();
  const { data: plan, isLoading } = useGetPlan(planId, {
    query: { enabled: !!planId }
  });

  const navItems = [
    { href: `/plans/${planId}`, label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: `/plans/${planId}/queues`, label: "Queues", icon: ListTree },
    { href: `/plans/${planId}/agents`, label: "Agents", icon: Users },
    { href: `/plans/${planId}/demand`, label: "Demand", icon: LineChart },
    { href: `/plans/${planId}/shrinkage`, label: "Shrinkage", icon: TimerOff },
    { href: `/plans/${planId}/staffing`, label: "Staffing", icon: Calculator },
    { href: `/plans/${planId}/rosters`, label: "Rosters", icon: CalendarDays },
    { href: `/plans/${planId}/gaps`, label: "Coverage Gaps", icon: AlertTriangle },
    { href: `/plans/${planId}/backlog`, label: "Backlog", icon: ArchiveRestore },
    { href: `/plans/${planId}/scenarios`, label: "Scenarios", icon: GitMerge },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-300 flex-shrink-0 flex flex-col min-h-screen shadow-xl z-10 sticky top-0">
        <div className="p-4 border-b border-slate-800">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-slate-400 hover:text-white transition-colors mb-4">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Plans
          </Link>
          {isLoading ? (
            <Skeleton className="h-8 w-3/4 bg-slate-800" />
          ) : (
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight leading-tight truncate" title={plan?.name}>
                {plan?.name}
              </h2>
              <p className="text-xs text-slate-500 mt-1 truncate" title={plan?.companyName}>{plan?.companyName}</p>
            </div>
          )}
        </div>
        <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = item.exact 
              ? location === item.href 
              : location.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive 
                    ? "bg-slate-800 text-white shadow-sm" 
                    : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
                }`}
              >
                <item.icon className={`mr-3 flex-shrink-0 h-5 w-5 ${isActive ? "text-primary" : "text-slate-500"}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
