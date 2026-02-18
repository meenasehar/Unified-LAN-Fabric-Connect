import { useState } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AppSidebar, IconPanel } from "@/components/AppSidebar";
import LanFabricConnect from "@/pages/LanFabricConnect";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={LanFabricConnect} />
      <Route path="/lan-fabric" component={LanFabricConnect} />
      <Route path="/lan-fabric-connect" component={LanFabricConnect} />
      <Route path="/vendor-integrations" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const [isMenuPanelOpen, setIsMenuPanelOpen] = useState(false);
  
  const style = {
    "--sidebar-width": "14rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ThemeProvider>
          <div className="flex h-screen w-full">
            <IconPanel 
              isMenuPanelOpen={isMenuPanelOpen}
              onToggleMenuPanel={() => setIsMenuPanelOpen(!isMenuPanelOpen)}
            />
            <div className="flex flex-col flex-1">
              <header className="flex items-center justify-end p-4 border-b border-border">
                <ThemeToggle />
              </header>
              <main className="flex-1 overflow-auto p-6">
                <Router />
              </main>
            </div>
            {isMenuPanelOpen && (
              <div className="fixed left-16 top-0 h-screen z-40 overflow-y-auto" style={{ width: '14rem' }}>
                <SidebarProvider 
                  defaultOpen={true}
                  open={true}
                  style={style as React.CSSProperties}
                >
                  <AppSidebar onCloseMenu={() => setIsMenuPanelOpen(false)} />
                </SidebarProvider>
              </div>
            )}
          </div>
          <Toaster />
        </ThemeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
