import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Activity, Signal, TrendingUp, Wifi, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface HealthMetricsChartsProps {
  data: any;
}

// Detect if data contains client health metrics (RSSI, SNR, MCS)
function detectClientHealthMetrics(data: any): boolean {
  if (!Array.isArray(data)) return false;
  return data.some((item: any) => 
    (item.rssi !== undefined || item.snr !== undefined || item.mcs !== undefined) &&
    (item.mac || item.macAddress || item.clientMac)
  );
}

// Detect if data contains device status information
function detectDeviceStatus(data: any): boolean {
  if (!Array.isArray(data)) return false;
  return data.some((item: any) => 
    item.status && (item.serial || item.serialNumber || item.name)
  );
}

// Detect if data contains QoS statistics
function detectQoSStatistics(data: any): boolean {
  if (!data) return false;
  // Check for QoS-like fields
  return (
    data.connectionSuccessRate !== undefined ||
    data.throughput !== undefined ||
    (Array.isArray(data) && data.some((item: any) => 
      item.connectionSuccessRate !== undefined || item.successRate !== undefined
    ))
  );
}

// Aggregate RSSI data into signal strength distribution
function aggregateRSSIDistribution(data: any[]) {
  const ranges = [
    { label: 'Excellent (>-50)', min: -50, max: 0, count: 0, color: 'hsl(var(--chart-1))' },
    { label: 'Good (-50 to -60)', min: -60, max: -50, count: 0, color: 'hsl(var(--chart-2))' },
    { label: 'Fair (-60 to -70)', min: -70, max: -60, count: 0, color: 'hsl(var(--chart-3))' },
    { label: 'Poor (-70 to -80)', min: -80, max: -70, count: 0, color: 'hsl(var(--chart-4))' },
    { label: 'Bad (<-80)', min: -100, max: -80, count: 0, color: 'hsl(var(--chart-5))' }
  ];

  data.forEach((client: any) => {
    const rssi = Number(client.rssi);
    if (!isNaN(rssi)) {
      const range = ranges.find(r => rssi > r.min && rssi <= r.max);
      if (range) range.count++;
    }
  });

  return ranges.filter(r => r.count > 0);
}

// Aggregate SNR data distribution
function aggregateSNRDistribution(data: any[]) {
  const ranges = [
    { label: 'Excellent (>40)', min: 40, max: 100, count: 0, color: 'hsl(var(--chart-1))' },
    { label: 'Good (25-40)', min: 25, max: 40, count: 0, color: 'hsl(var(--chart-2))' },
    { label: 'Fair (15-25)', min: 15, max: 25, count: 0, color: 'hsl(var(--chart-3))' },
    { label: 'Poor (10-15)', min: 10, max: 15, count: 0, color: 'hsl(var(--chart-4))' },
    { label: 'Bad (<10)', min: 0, max: 10, count: 0, color: 'hsl(var(--chart-5))' }
  ];

  data.forEach((client: any) => {
    const snr = Number(client.snr);
    if (!isNaN(snr)) {
      const range = ranges.find(r => snr >= r.min && snr < r.max);
      if (range) range.count++;
    }
  });

  return ranges.filter(r => r.count > 0);
}

// Aggregate device status distribution
function aggregateDeviceStatus(data: any[]) {
  const statusMap = new Map<string, number>();
  
  data.forEach((device: any) => {
    const status = device.status?.toLowerCase() || 'unknown';
    statusMap.set(status, (statusMap.get(status) || 0) + 1);
  });

  const statusColors: Record<string, string> = {
    online: 'hsl(var(--chart-1))',
    offline: 'hsl(var(--chart-5))',
    alerting: 'hsl(var(--chart-4))',
    dormant: 'hsl(var(--chart-3))',
    unknown: 'hsl(var(--muted))'
  };

  return Array.from(statusMap.entries()).map(([status, count]) => ({
    status: status.charAt(0).toUpperCase() + status.slice(1),
    count,
    color: statusColors[status] || 'hsl(var(--muted))'
  }));
}

// Aggregate clients by AP
function aggregateClientsByAP(data: any[]) {
  const apMap = new Map<string, number>();
  
  data.forEach((client: any) => {
    const apName = client.apName || client.deviceName || 'Unknown AP';
    apMap.set(apName, (apMap.get(apName) || 0) + 1);
  });

  return Array.from(apMap.entries())
    .map(([ap, count]) => ({ ap, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10); // Top 10 APs
}

export function HealthMetricsCharts({ data }: HealthMetricsChartsProps) {
  if (!data) return null;

  const hasClientHealth = detectClientHealthMetrics(data);
  const hasDeviceStatus = detectDeviceStatus(data);

  if (!hasClientHealth && !hasDeviceStatus) return null;

  const charts = [];

  // RSSI Distribution Chart
  if (hasClientHealth) {
    const rssiData = aggregateRSSIDistribution(data);
    if (rssiData.length > 0) {
      const totalClients = rssiData.reduce((sum, r) => sum + r.count, 0);
      
      charts.push(
        <Card key="rssi-chart" data-testid="chart-rssi-distribution">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Signal className="h-4 w-4" />
                Signal Strength Distribution (RSSI)
              </CardTitle>
              <Badge variant="secondary">
                {totalClients} clients
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={rssiData}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ label, count }) => `${label}: ${count}`}
                  >
                    {rssiData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      );
    }

    // SNR Distribution Chart
    const snrData = aggregateSNRDistribution(data);
    if (snrData.length > 0) {
      const totalClients = snrData.reduce((sum, r) => sum + r.count, 0);
      
      charts.push(
        <Card key="snr-chart" data-testid="chart-snr-distribution">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Signal Quality Distribution (SNR)
              </CardTitle>
              <Badge variant="secondary">
                {totalClients} clients
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={snrData}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ label, count }) => `${label}: ${count}`}
                  >
                    {snrData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      );
    }

    // Clients by AP Chart
    const apData = aggregateClientsByAP(data);
    if (apData.length > 0) {
      const chartConfig = {
        count: {
          label: "Clients",
          color: "hsl(var(--chart-2))",
        },
      };

      charts.push(
        <Card key="clients-ap-chart" data-testid="chart-clients-by-ap">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Wifi className="h-4 w-4" />
                Client Distribution by Access Point
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
              <BarChart data={apData} layout="vertical" margin={{ left: 120, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="ap" type="category" width={110} tick={{ fontSize: 11 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      );
    }
  }

  // Device Status Chart
  if (hasDeviceStatus) {
    const statusData = aggregateDeviceStatus(data);
    if (statusData.length > 0) {
      const totalDevices = statusData.reduce((sum, s) => sum + s.count, 0);
      
      charts.push(
        <Card key="status-chart" data-testid="chart-device-status">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                Device Status Distribution
              </CardTitle>
              <Badge variant="secondary">
                {totalDevices} devices
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ status, count }) => `${status}: ${count}`}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      );
    }
  }

  if (charts.length === 0) return null;

  return (
    <div className="space-y-4" data-testid="health-metrics-charts">
      {charts}
    </div>
  );
}
