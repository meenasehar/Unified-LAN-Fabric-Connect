import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { TrendingUp, Users, Wifi } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface DataVisualizationProps {
  data: any;
}

// Helper to format bytes to human-readable format
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Detect if data contains application usage information
function detectApplicationUsage(data: any): boolean {
  if (!Array.isArray(data)) return false;
  return data.some((item: any) => 
    item.applicationUsage && Array.isArray(item.applicationUsage)
  );
}

// Detect if data contains client traffic information (clients with applicationUsage)
function detectClientTraffic(data: any): boolean {
  if (!Array.isArray(data)) return false;
  // Check if data has clients with applicationUsage that we can aggregate
  return data.some((item: any) => 
    (item.clientMac || item.mac) && 
    item.applicationUsage && 
    Array.isArray(item.applicationUsage)
  );
}

// Aggregate application usage data across all clients
function aggregateApplicationData(data: any[]) {
  const appMap = new Map<string, { sent: number; recv: number; total: number }>();
  
  data.forEach((client: any) => {
    if (client.applicationUsage && Array.isArray(client.applicationUsage)) {
      client.applicationUsage.forEach((app: any) => {
        const existing = appMap.get(app.application) || { sent: 0, recv: 0, total: 0 };
        const sent = Number(app.sent) || 0;
        const recv = Number(app.recv) || 0;
        appMap.set(app.application, {
          sent: existing.sent + sent,
          recv: existing.recv + recv,
          total: existing.total + sent + recv
        });
      });
    }
  });
  
  // Convert to array and sort by total usage
  return Array.from(appMap.entries())
    .map(([application, stats]) => ({
      application,
      sent: stats.sent,
      recv: stats.recv,
      total: stats.total
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10); // Top 10 applications
}

// Aggregate client traffic data - sum applicationUsage for each client
function aggregateClientData(data: any[]) {
  return data
    .map((client: any) => {
      let sent = 0;
      let recv = 0;
      
      // If client has applicationUsage array, sum across all apps
      if (client.applicationUsage && Array.isArray(client.applicationUsage)) {
        client.applicationUsage.forEach((app: any) => {
          sent += Number(app.sent) || 0;
          recv += Number(app.recv) || 0;
        });
      }
      
      const total = sent + recv;
      return {
        client: client.description || client.clientMac || client.mac || 'Unknown',
        sent,
        recv,
        total
      };
    })
    .filter((item: any) => item.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10); // Top 10 clients
}

export function DataVisualization({ data }: DataVisualizationProps) {
  console.log('DataVisualization - received data:', data);
  console.log('DataVisualization - isArray:', Array.isArray(data));
  if (Array.isArray(data) && data.length > 0) {
    console.log('DataVisualization - first item:', data[0]);
    console.log('DataVisualization - detectApplicationUsage:', detectApplicationUsage(data));
    console.log('DataVisualization - detectClientTraffic:', detectClientTraffic(data));
  }
  
  if (!data) return null;

  const hasAppUsage = detectApplicationUsage(data);
  const hasClientTraffic = detectClientTraffic(data);

  if (!hasAppUsage && !hasClientTraffic) return null;

  // Render Top Applications Chart
  if (hasAppUsage) {
    const appData = aggregateApplicationData(data);
    
    if (appData.length === 0) return null;

    const chartConfig = {
      sent: {
        label: "Sent",
        color: "hsl(var(--chart-1))",
      },
      recv: {
        label: "Received",
        color: "hsl(var(--chart-2))",
      },
    };

    const totalBandwidth = appData.reduce((sum, app) => sum + app.total, 0);

    return (
      <Card data-testid="visualization-top-apps">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Top Applications by Bandwidth
            </CardTitle>
            <Badge variant="secondary" className="font-mono">
              {formatBytes(totalBandwidth)} total
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[400px] w-full">
            <BarChart data={appData} layout="vertical" margin={{ left: 100, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(value) => formatBytes(value)} />
              <YAxis dataKey="application" type="category" width={90} tick={{ fontSize: 12 }} />
              <ChartTooltip 
                content={
                  <ChartTooltipContent 
                    formatter={(value, name) => [formatBytes(value as number), name]}
                  />
                }
              />
              <Bar dataKey="sent" stackId="a" fill="var(--color-sent)" radius={[0, 0, 0, 0]} />
              <Bar dataKey="recv" stackId="a" fill="var(--color-recv)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ChartContainer>
          <div className="flex items-center justify-center gap-4 mt-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-sm bg-chart-1" />
              <span className="text-muted-foreground">Sent</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-sm bg-chart-2" />
              <span className="text-muted-foreground">Received</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Render Top Clients Chart
  if (hasClientTraffic) {
    const clientData = aggregateClientData(data);
    
    if (clientData.length === 0) return null;

    const chartConfig = {
      sent: {
        label: "Sent",
        color: "hsl(var(--chart-1))",
      },
      recv: {
        label: "Received",
        color: "hsl(var(--chart-2))",
      },
    };

    const totalBandwidth = clientData.reduce((sum, client) => sum + client.total, 0);

    return (
      <Card data-testid="visualization-top-clients">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" />
              Top Clients by Bandwidth
            </CardTitle>
            <Badge variant="secondary" className="font-mono">
              {formatBytes(totalBandwidth)} total
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[400px] w-full">
            <BarChart data={clientData} layout="vertical" margin={{ left: 120, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(value) => formatBytes(value)} />
              <YAxis dataKey="client" type="category" width={110} tick={{ fontSize: 11 }} />
              <ChartTooltip 
                content={
                  <ChartTooltipContent 
                    formatter={(value, name) => [formatBytes(value as number), name]}
                  />
                }
              />
              <Bar dataKey="sent" stackId="a" fill="var(--color-sent)" radius={[0, 0, 0, 0]} />
              <Bar dataKey="recv" stackId="a" fill="var(--color-recv)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ChartContainer>
          <div className="flex items-center justify-center gap-4 mt-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-sm bg-chart-1" />
              <span className="text-muted-foreground">Sent</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-sm bg-chart-2" />
              <span className="text-muted-foreground">Received</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
}
