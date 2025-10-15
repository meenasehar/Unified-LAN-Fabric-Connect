import { Switch, Route, Link, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Network, Cpu, Settings, LayoutDashboard } from "lucide-react";
import Dashboard from "@/pages/Dashboard";
import Devices from "@/pages/Devices";
import AiAgent from "@/pages/AiAgent";
import ApiLogs from "@/pages/ApiLogs";
import Topology from "@/pages/Topology";
import SettingsPage from "@/pages/Settings";
import NotFound from "@/pages/not-found";

const menuItems = [
  {
    title: "Overview",
    url: "/",
    icon: LayoutDashboard,
    testId: "link-overview",
  },
  {
    title: "LAN Devices",
    url: "/devices",
    icon: Network,
    testId: "link-devices",
  },
  {
    title: "AI Agent",
    url: "/ai-agent",
    icon: Cpu,
    testId: "link-ai-agent",
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
    testId: "link-settings",
  },
];

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/devices" component={Devices} />
      <Route path="/ai-agent" component={AiAgent} />
      <Route path="/api-logs" component={ApiLogs} />
      <Route path="/topology" component={Topology} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const [location] = useLocation();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ThemeProvider>
          <div className="flex flex-col h-screen w-full">
            <header className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
                    <Network className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold">
                      Strata Cloud Manager
                    </span>
                    <span className="text-xs text-muted-foreground">Palo Alto Networks</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-8">
                  {menuItems.map((item) => {
                    const isActive = location === item.url;
                    return (
                      <Link key={item.url} href={item.url}>
                        <button
                          data-testid={item.testId}
                          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                            isActive
                              ? "bg-muted text-foreground"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                          }`}
                        >
                          {item.title}
                        </button>
                      </Link>
                    );
                  })}
                </div>
              </div>
              <ThemeToggle />
            </header>
            <main className="flex-1 overflow-auto p-6">
              <Router />
            </main>
          </div>
          <Toaster />
        </ThemeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
