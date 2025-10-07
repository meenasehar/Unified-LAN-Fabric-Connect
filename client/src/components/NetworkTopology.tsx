import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Network, Wifi, Router, Server } from "lucide-react";

export function NetworkTopology() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Network Topology</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center p-8">
          <div className="relative w-full max-w-2xl">
            <div className="flex justify-center mb-8">
              <div className="flex flex-col items-center">
                <div className="h-16 w-16 rounded-lg bg-primary/10 border-2 border-primary flex items-center justify-center">
                  <Server className="h-8 w-8 text-primary" />
                </div>
                <span className="text-xs mt-2 font-medium">SD-WAN Controller</span>
              </div>
            </div>

            <div className="relative">
              <svg className="absolute inset-0 w-full h-full" style={{ zIndex: 0 }}>
                <line
                  x1="50%"
                  y1="0"
                  x2="25%"
                  y2="100"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-border"
                />
                <line
                  x1="50%"
                  y1="0"
                  x2="75%"
                  y2="100"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-border"
                />
              </svg>

              <div className="flex justify-around pt-24 relative" style={{ zIndex: 1 }}>
                <div className="flex flex-col items-center">
                  <div className="h-12 w-12 rounded-lg bg-chart-1/10 border-2 border-chart-1 flex items-center justify-center">
                    <Router className="h-6 w-6 text-chart-1" />
                  </div>
                  <span className="text-xs mt-2 font-medium">Ruckus Switch</span>
                  <span className="text-xs text-muted-foreground">10.0.1.10</span>
                </div>

                <div className="flex flex-col items-center">
                  <div className="h-12 w-12 rounded-lg bg-chart-2/10 border-2 border-chart-2 flex items-center justify-center">
                    <Wifi className="h-6 w-6 text-chart-2" />
                  </div>
                  <span className="text-xs mt-2 font-medium">Ruckus AP</span>
                  <span className="text-xs text-muted-foreground">10.0.2.15</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
