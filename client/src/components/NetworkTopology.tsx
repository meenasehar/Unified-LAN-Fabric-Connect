import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, CheckCircle, Wifi, Network, Globe, Monitor, Printer, Video, Smartphone, Cpu } from "lucide-react";

interface ClientCategory {
  type: "laptop" | "printer" | "camera" | "phone" | "iot";
  count: number;
}

interface AccessPoint {
  id: string;
  name: string;
  status: "healthy" | "degraded" | "critical";
  clients: ClientCategory[];
  totalClients: number;
  uptime: string;
}

interface Switch {
  id: string;
  name: string;
  status: "healthy" | "degraded" | "critical";
  uptime: string;
  accessPoints: AccessPoint[];
}

interface NetworkTopologyProps {
  branchName: string;
  switches: number;
  accessPoints: number;
  status: "healthy" | "degraded" | "critical";
}

export function NetworkTopology({ 
  branchName, 
  switches: switchCount, 
  accessPoints: apCount,
  status 
}: NetworkTopologyProps) {
  // Guard against invalid counts
  if (switchCount <= 0 || apCount <= 0) {
    return (
      <Card className="overflow-hidden">
        <CardContent className="p-6">
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-lg font-semibold mb-2">No network devices configured</p>
            <p className="text-sm">This branch site has no switches or access points.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getDeviceStatus = (deviceType: "wan" | "switch" | "access-point", index: number): "healthy" | "degraded" | "critical" => {
    if (status === "healthy") return "healthy";
    
    if (status === "degraded") {
      if (deviceType === "switch" && index === 0) return "degraded";
      if (deviceType === "wan") return "degraded";
      return "healthy";
    }
    
    if (status === "critical") {
      if (deviceType === "wan") return "critical";
      if (deviceType === "switch" && index === 0) return "degraded";
      if (deviceType === "access-point" && index < Math.ceil(apCount / 3)) return "critical";
      return "healthy";
    }
    
    return "healthy";
  };

  const generateClientCategories = (apStatus: "healthy" | "degraded" | "critical"): ClientCategory[] => {
    if (apStatus === "critical") {
      return [
        { type: "laptop", count: 0 },
        { type: "printer", count: 0 },
        { type: "camera", count: 0 },
        { type: "phone", count: 0 },
        { type: "iot", count: 0 },
      ];
    }
    
    const baseClients = apStatus === "degraded" ? 8 : 24;
    return [
      { type: "laptop", count: Math.floor(baseClients * 0.35) },
      { type: "phone", count: Math.floor(baseClients * 0.30) },
      { type: "printer", count: Math.floor(baseClients * 0.15) },
      { type: "camera", count: Math.floor(baseClients * 0.12) },
      { type: "iot", count: Math.floor(baseClients * 0.08) },
    ];
  };

  const apsPerSwitch = Math.floor(apCount / switchCount);
  const remainder = apCount % switchCount;

  const switches: Switch[] = Array.from({ length: switchCount }, (_, switchIndex) => {
    const apCountForSwitch = apsPerSwitch + (switchIndex < remainder ? 1 : 0);
    const startApIndex = switchIndex * apsPerSwitch + Math.min(switchIndex, remainder);
    
    const switchStatus = getDeviceStatus("switch", switchIndex);
    
    const accessPoints: AccessPoint[] = Array.from({ length: apCountForSwitch }, (_, localApIndex) => {
      const globalApIndex = startApIndex + localApIndex;
      const apStatus = getDeviceStatus("access-point", globalApIndex);
      const clients = generateClientCategories(apStatus);
      const totalClients = clients.reduce((sum, cat) => sum + cat.count, 0);
      
      return {
        id: `ap${globalApIndex + 1}`,
        name: `${branchName} AP ${globalApIndex + 1}`,
        status: apStatus,
        clients,
        totalClients,
        uptime: apStatus === "critical" ? "Disconnected" : apStatus === "degraded" ? "94.1%" : "99.5%",
      };
    });

    return {
      id: `sw${switchIndex + 1}`,
      name: `${branchName} Switch ${switchIndex + 1}`,
      status: switchStatus,
      uptime: switchStatus === "degraded" ? "95.2%" : "99.8%",
      accessPoints,
    };
  });

  const wanStatus = status === "critical" ? "critical" : status === "degraded" ? "degraded" : "healthy";
  const wanUptime = wanStatus === "critical" ? "92.3%" : wanStatus === "degraded" ? "97.5%" : "99.9%";

  const getStatusColor = (deviceStatus: string) => {
    switch (deviceStatus) {
      case "healthy": return "text-chart-1";
      case "degraded": return "text-chart-3";
      case "critical": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  const getStatusBg = (deviceStatus: string) => {
    switch (deviceStatus) {
      case "healthy": return "bg-chart-1/10 border-chart-1/20";
      case "degraded": return "bg-chart-3/10 border-chart-3/20";
      case "critical": return "bg-destructive/10 border-destructive/20";
      default: return "bg-muted";
    }
  };

  const getStatusIcon = (deviceStatus: string) => {
    return deviceStatus === "healthy" ? CheckCircle : AlertCircle;
  };

  const getCategoryIcon = (type: string) => {
    switch (type) {
      case "laptop": return Monitor;
      case "printer": return Printer;
      case "camera": return Video;
      case "phone": return Smartphone;
      case "iot": return Cpu;
      default: return Monitor;
    }
  };

  const getCategoryLabel = (type: string) => {
    switch (type) {
      case "laptop": return "Laptops";
      case "printer": return "Printers";
      case "camera": return "IP Cameras";
      case "phone": return "Phones";
      case "iot": return "IoT Devices";
      default: return type;
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        <div className="space-y-8">
          {/* WAN Edge */}
          <div className="flex justify-center">
            <div
              className={`rounded-lg border-2 p-4 backdrop-blur-sm ${getStatusBg(wanStatus)} transition-all duration-200`}
              data-testid="topology-device-wan"
            >
              <div className="flex items-center gap-3 min-w-[160px]">
                <div className="relative">
                  <Globe className={`h-8 w-8 ${getStatusColor(wanStatus)}`} />
                  {(() => {
                    const StatusIcon = getStatusIcon(wanStatus);
                    return (
                      <StatusIcon
                        className={`absolute -top-1 -right-1 h-4 w-4 ${getStatusColor(wanStatus)}`}
                      />
                    );
                  })()}
                </div>
                <div>
                  <p className="text-sm font-semibold">WAN Edge</p>
                  <p className="text-xs text-muted-foreground">{wanUptime} uptime</p>
                </div>
              </div>
            </div>
          </div>

          {/* Connection Line */}
          <div className="flex justify-center">
            <div className="h-8 w-0.5 bg-border" />
          </div>

          {/* Switches with APs */}
          <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${Math.min(switchCount, 3)}, 1fr)` }}>
            {switches.map((sw) => (
              <div key={sw.id} className="flex flex-col items-center gap-4">
                {/* Switch */}
                <div
                  className={`rounded-lg border-2 p-3 backdrop-blur-sm ${getStatusBg(sw.status)} hover-elevate transition-all duration-200 cursor-pointer w-full`}
                  data-testid={`topology-device-${sw.id}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Network className={`h-6 w-6 ${getStatusColor(sw.status)}`} />
                      {(() => {
                        const StatusIcon = getStatusIcon(sw.status);
                        return (
                          <StatusIcon
                            className={`absolute -top-1 -right-1 h-3 w-3 ${getStatusColor(sw.status)}`}
                          />
                        );
                      })()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">{sw.name}</p>
                      <p className="text-[10px] text-muted-foreground">{sw.uptime}</p>
                    </div>
                  </div>
                </div>

                {/* Connection Line */}
                {sw.accessPoints.length > 0 && (
                  <div className="h-6 w-0.5 bg-border" />
                )}

                {/* Access Points under this switch */}
                <div className="space-y-3 w-full">
                  {sw.accessPoints.map((ap) => {
                    const StatusIcon = getStatusIcon(ap.status);
                    return (
                      <div
                        key={ap.id}
                        className={`rounded-lg border-2 p-3 backdrop-blur-sm ${getStatusBg(ap.status)} hover-elevate transition-all duration-200 cursor-pointer`}
                        data-testid={`topology-device-${ap.id}`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <Wifi className={`h-5 w-5 ${getStatusColor(ap.status)}`} />
                              <StatusIcon
                                className={`absolute -top-1 -right-1 h-3 w-3 ${getStatusColor(ap.status)}`}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold truncate">{ap.name}</p>
                              <p className="text-[10px] text-muted-foreground">{ap.uptime}</p>
                            </div>
                            <div className="text-xs font-semibold text-muted-foreground">
                              {ap.totalClients} clients
                            </div>
                          </div>

                          {/* Client Categories */}
                          {ap.totalClients > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-border/50">
                              {ap.clients.filter(c => c.count > 0).map((category) => {
                                const CategoryIcon = getCategoryIcon(category.type);
                                return (
                                  <div
                                    key={category.type}
                                    className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-background/50 text-[10px]"
                                  >
                                    <CategoryIcon className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-muted-foreground">{category.count}</span>
                                    <span className="text-muted-foreground/70">{getCategoryLabel(category.type)}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 pt-4 border-t border-border text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-chart-1" />
              <span>Healthy</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-chart-3" />
              <span>Degraded</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-destructive" />
              <span>Critical</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
