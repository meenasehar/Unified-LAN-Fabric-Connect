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
  // Check for direct array format
  if (Array.isArray(data)) {
    return data.some((item: any) => 
      (item.rssi !== undefined || item.snr !== undefined || item.mcs !== undefined) &&
      (item.mac || item.macAddress || item.clientMac)
    );
  }
  
  // Check for multi-vendor format: {multiVendor: true, vendors: {Ruckus: {clients: [...]}, Meraki: {...}}}
  if (data?.multiVendor && data?.vendors) {
    return Object.values(data.vendors).some((vendorData: any) => {
      // Ruckus format: {clients: [...]}
      if (vendorData?.clients && Array.isArray(vendorData.clients)) {
        return vendorData.clients.some((item: any) => 
          (item.rssi !== undefined || item.snr !== undefined || item.mcs !== undefined) &&
          (item.mac || item.macAddress || item.clientMac)
        );
      }
      return false;
    });
  }
  
  // Check for wrapped format: {clients: [...], aps: [...]}
  if (data?.clients && Array.isArray(data.clients)) {
    return data.clients.some((item: any) => 
      (item.rssi !== undefined || item.snr !== undefined || item.mcs !== undefined) &&
      (item.mac || item.macAddress || item.clientMac)
    );
  }
  
  return false;
}

// Detect if data contains device status information
function detectDeviceStatus(data: any): boolean {
  // Check for direct array format
  if (Array.isArray(data)) {
    return data.some((item: any) => 
      item.status && (item.serial || item.serialNumber || item.name)
    );
  }
  
  // Check for multi-vendor format: {multiVendor: true, vendors: {Meraki: {devices: [...]}, ...}}
  if (data?.multiVendor && data?.vendors) {
    return Object.values(data.vendors).some((vendorData: any) => {
      // Meraki format: {devices: [...]}
      if (vendorData?.devices && Array.isArray(vendorData.devices)) {
        return vendorData.devices.some((item: any) => 
          item.status && (item.serial || item.serialNumber || item.name)
        );
      }
      // Ruckus AP format: {aps: [...]}
      if (vendorData?.aps && Array.isArray(vendorData.aps)) {
        return vendorData.aps.some((item: any) => 
          item.status && (item.serial || item.serialNumber || item.name)
        );
      }
      return false;
    });
  }
  
  // Check for wrapped format: {devices: [...]} or {aps: [...]}
  if (data?.devices && Array.isArray(data.devices)) {
    return data.devices.some((item: any) => 
      item.status && (item.serial || item.serialNumber || item.name)
    );
  }
  if (data?.aps && Array.isArray(data.aps)) {
    return data.aps.some((item: any) => 
      item.status && (item.serial || item.serialNumber || item.name)
    );
  }
  
  return false;
}

// Detect if data contains QoS statistics
function detectQoSStatistics(data: any): boolean {
  if (!data) return false;
  
  // Direct QoS fields (Ruckus format)
  if (data.connectionSuccessRate !== undefined || data.successRate !== undefined || data.throughput !== undefined) {
    return true;
  }
  
  // Meraki connectionStats format (direct or nested)
  if (data.assoc !== undefined || data.connectionStats) {
    return true;
  }
  
  // Array of QoS objects
  if (Array.isArray(data)) {
    return data.some((item: any) => 
      item.connectionSuccessRate !== undefined || 
      item.successRate !== undefined ||
      item.assoc !== undefined ||
      item.connectionStats !== undefined
    );
  }
  
  // Multi-vendor format: {multiVendor: true, vendors: {Meraki: {connectionStats: [...]}, Ruckus: {qosStatistics: ...}}}
  if (data?.multiVendor && data?.vendors) {
    return Object.values(data.vendors).some((vendorData: any) => {
      // Meraki format: {connectionStats: [...]}
      if (vendorData?.connectionStats && Array.isArray(vendorData.connectionStats)) {
        return vendorData.connectionStats.some((item: any) =>
          item.connectionSuccessRate !== undefined ||
          item.successRate !== undefined ||
          item.assoc !== undefined ||
          item.connectionStats !== undefined
        );
      }
      // Meraki format: {latencyStats: [...]}
      if (vendorData?.latencyStats && Array.isArray(vendorData.latencyStats)) {
        return true;
      }
      // Ruckus format: {qosStatistics: {...}} or {qosStatistics: [...]}
      if (vendorData?.qosStatistics) {
        // Check if it's an array of QoS objects
        if (Array.isArray(vendorData.qosStatistics)) {
          return vendorData.qosStatistics.some((item: any) =>
            item.connectionSuccessRate !== undefined ||
            item.successRate !== undefined ||
            item.throughput !== undefined
          );
        }
        // Check if it's a single QoS object
        return vendorData.qosStatistics.connectionSuccessRate !== undefined ||
               vendorData.qosStatistics.successRate !== undefined ||
               vendorData.qosStatistics.throughput !== undefined;
      }
      return false;
    });
  }
  
  return false;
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
      const range = ranges.find(r => rssi >= r.min && rssi < r.max);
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

// Extract client data from various data structures
function extractClientData(data: any): any[] {
  // Direct array
  if (Array.isArray(data)) {
    return data;
  }
  
  // Multi-vendor format
  if (data?.multiVendor && data?.vendors) {
    const allClients: any[] = [];
    Object.values(data.vendors).forEach((vendorData: any) => {
      if (vendorData?.clients && Array.isArray(vendorData.clients)) {
        allClients.push(...vendorData.clients);
      }
    });
    return allClients;
  }
  
  // Wrapped format
  if (data?.clients && Array.isArray(data.clients)) {
    return data.clients;
  }
  
  return [];
}

// Extract device data from various data structures
function extractDeviceData(data: any): any[] {
  // Direct array
  if (Array.isArray(data)) {
    return data;
  }
  
  // Multi-vendor format
  if (data?.multiVendor && data?.vendors) {
    const allDevices: any[] = [];
    Object.values(data.vendors).forEach((vendorData: any) => {
      if (vendorData?.devices && Array.isArray(vendorData.devices)) {
        allDevices.push(...vendorData.devices);
      }
      if (vendorData?.aps && Array.isArray(vendorData.aps)) {
        allDevices.push(...vendorData.aps);
      }
    });
    return allDevices;
  }
  
  // Wrapped format
  if (data?.devices && Array.isArray(data.devices)) {
    return data.devices;
  }
  if (data?.aps && Array.isArray(data.aps)) {
    return data.aps;
  }
  
  return [];
}

// Extract QoS data from various data structures
function extractQoSData(data: any): any[] {
  // Direct array
  if (Array.isArray(data)) {
    return data;
  }
  
  // Direct single object with QoS stats
  if (data?.connectionSuccessRate !== undefined || data?.successRate !== undefined || 
      data?.assoc !== undefined || data?.connectionStats !== undefined) {
    return [data];
  }
  
  // Multi-vendor format
  if (data?.multiVendor && data?.vendors) {
    const allQoSData: any[] = [];
    Object.values(data.vendors).forEach((vendorData: any) => {
      // Meraki connectionStats
      if (vendorData?.connectionStats && Array.isArray(vendorData.connectionStats)) {
        allQoSData.push(...vendorData.connectionStats);
      }
      // Meraki latencyStats
      if (vendorData?.latencyStats && Array.isArray(vendorData.latencyStats)) {
        allQoSData.push(...vendorData.latencyStats);
      }
      // Ruckus QoS format (if present)
      if (vendorData?.qosStatistics) {
        if (Array.isArray(vendorData.qosStatistics)) {
          allQoSData.push(...vendorData.qosStatistics);
        } else {
          allQoSData.push(vendorData.qosStatistics);
        }
      }
    });
    return allQoSData;
  }
  
  // Wrapped format: {connectionStats: [...]}
  if (data?.connectionStats && Array.isArray(data.connectionStats)) {
    return data.connectionStats;
  }
  
  return [];
}

export function HealthMetricsCharts({ data }: HealthMetricsChartsProps) {
  if (!data) return null;

  const hasClientHealth = detectClientHealthMetrics(data);
  const hasDeviceStatus = detectDeviceStatus(data);
  const hasQoSStats = detectQoSStatistics(data);

  if (!hasClientHealth && !hasDeviceStatus && !hasQoSStats) return null;

  const charts = [];
  
  // Extract client, device, and QoS arrays from data structure
  const clientData = extractClientData(data);
  const deviceData = extractDeviceData(data);
  const qosData = extractQoSData(data);

  // QoS Statistics Chart
  if (hasQoSStats && qosData.length > 0) {
    const qosArray = qosData;
    
    // Look for QoS metrics in the data
    qosArray.forEach((item: any, index: number) => {
      let successRate: number | null = null;
      let breakdown: { assoc?: number; auth?: number; dhcp?: number; dns?: number; success?: number } = {};
      
      // Direct success rate field (Ruckus format)
      if (item.connectionSuccessRate !== undefined || item.successRate !== undefined) {
        let rawRate = item.connectionSuccessRate ?? item.successRate ?? 0;
        // Normalize to percentage if value is between 0-1 (ratio format)
        successRate = rawRate <= 1 ? rawRate * 100 : rawRate;
      }
      // Meraki connection stats format - calculate success rate from counts
      else if (item.connectionStats) {
        const stats = item.connectionStats;
        if (stats.success !== undefined) {
          // Use assoc as denominator, fallback to other stages if assoc is 0 or missing
          const denominator = stats.assoc || stats.auth || stats.dhcp || stats.dns || stats.success || 1;
          successRate = (stats.success / denominator) * 100;
          breakdown = { assoc: stats.assoc, auth: stats.auth, dhcp: stats.dhcp, dns: stats.dns, success: stats.success };
        }
      }
      // Direct connection stats format (Meraki aggregate)
      else if (item.success !== undefined) {
        // Use assoc as denominator, fallback to other stages if assoc is 0 or missing
        const denominator = item.assoc || item.auth || item.dhcp || item.dns || item.success || 1;
        successRate = (item.success / denominator) * 100;
        breakdown = { assoc: item.assoc, auth: item.auth, dhcp: item.dhcp, dns: item.dns, success: item.success };
      }
      
      if (successRate !== null) {
        charts.push(
          <Card key={`qos-${index}`} data-testid="chart-qos-stats">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Connection Success Rate
                </CardTitle>
                <Badge variant={successRate > 90 ? "default" : successRate > 70 ? "secondary" : "destructive"}>
                  {successRate.toFixed(1)}%
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{successRate.toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground mt-1">
                {successRate > 90 ? "Excellent connection quality" : 
                 successRate > 70 ? "Good connection quality" : 
                 "Poor connection quality - investigation needed"}
              </p>
              {Object.keys(breakdown).length > 0 && (
                <div className="mt-4 grid grid-cols-5 gap-2 text-xs">
                  {breakdown.assoc && (
                    <div className="text-center">
                      <div className="font-semibold">{breakdown.assoc}</div>
                      <div className="text-muted-foreground">Assoc</div>
                    </div>
                  )}
                  {breakdown.auth !== undefined && (
                    <div className="text-center">
                      <div className="font-semibold">{breakdown.auth}</div>
                      <div className="text-muted-foreground">Auth</div>
                    </div>
                  )}
                  {breakdown.dhcp !== undefined && (
                    <div className="text-center">
                      <div className="font-semibold">{breakdown.dhcp}</div>
                      <div className="text-muted-foreground">DHCP</div>
                    </div>
                  )}
                  {breakdown.dns !== undefined && (
                    <div className="text-center">
                      <div className="font-semibold">{breakdown.dns}</div>
                      <div className="text-muted-foreground">DNS</div>
                    </div>
                  )}
                  {breakdown.success !== undefined && (
                    <div className="text-center">
                      <div className="font-semibold">{breakdown.success}</div>
                      <div className="text-muted-foreground">Success</div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      }
    });
  }

  // RSSI Distribution Chart
  if (hasClientHealth && clientData.length > 0) {
    const rssiData = aggregateRSSIDistribution(clientData);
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
    const snrData = aggregateSNRDistribution(clientData);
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
    const apData = aggregateClientsByAP(clientData);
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
  if (hasDeviceStatus && deviceData.length > 0) {
    const statusData = aggregateDeviceStatus(deviceData);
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
