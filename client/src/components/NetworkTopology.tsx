import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, CheckCircle, Wifi, Network, Globe } from "lucide-react";

interface NetworkDevice {
  id: string;
  name: string;
  type: "wan" | "switch" | "access-point";
  status: "healthy" | "degraded" | "critical";
  connections: string[];
  metrics?: {
    clients?: number;
    uptime?: string;
  };
}

interface NetworkTopologyProps {
  branchName: string;
  switches: number;
  accessPoints: number;
  status: "healthy" | "degraded" | "critical";
}

export function NetworkTopology({ 
  branchName, 
  switches, 
  accessPoints,
  status 
}: NetworkTopologyProps) {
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
      if (deviceType === "access-point" && index < Math.ceil(accessPoints / 3)) return "critical";
      return "healthy";
    }
    
    return "healthy";
  };

  const getMetrics = (deviceType: "wan" | "switch" | "access-point", deviceStatus: "healthy" | "degraded" | "critical") => {
    if (deviceType === "wan") {
      if (deviceStatus === "critical") return { uptime: "92.3%" };
      return { uptime: deviceStatus === "healthy" ? "99.9%" : "97.5%" };
    }
    if (deviceType === "switch") {
      return { uptime: deviceStatus === "degraded" ? "95.2%" : "99.8%" };
    }
    return {
      clients: deviceStatus === "critical" ? 0 : deviceStatus === "degraded" ? 8 : 24,
      uptime: deviceStatus === "critical" ? "Disconnected" : deviceStatus === "degraded" ? "94.1%" : "99.5%"
    };
  };

  const switchConnections = Array.from({ length: switches }, (_, i) => {
    const apsPerSwitch = Math.floor(accessPoints / switches);
    const remainder = accessPoints % switches;
    const extraAp = i < remainder ? 1 : 0;
    const startAp = i * apsPerSwitch + Math.min(i, remainder) + 1;
    const endAp = startAp + apsPerSwitch + extraAp;
    return Array.from({ length: endAp - startAp }, (_, j) => `ap${startAp + j}`);
  });

  const devices: NetworkDevice[] = [
    {
      id: "wan",
      name: "WAN Edge",
      type: "wan",
      status: getDeviceStatus("wan", 0),
      connections: Array.from({ length: switches }, (_, i) => `sw${i + 1}`),
      metrics: getMetrics("wan", getDeviceStatus("wan", 0)),
    },
    ...Array.from({ length: switches }, (_, i) => {
      const deviceStatus = getDeviceStatus("switch", i);
      return {
        id: `sw${i + 1}`,
        name: `${branchName} Switch ${i + 1}`,
        type: "switch" as const,
        status: deviceStatus,
        connections: switchConnections[i],
        metrics: getMetrics("switch", deviceStatus),
      };
    }),
    ...Array.from({ length: accessPoints }, (_, i) => {
      const deviceStatus = getDeviceStatus("access-point", i);
      return {
        id: `ap${i + 1}`,
        name: `${branchName} AP ${i + 1}`,
        type: "access-point" as const,
        status: deviceStatus,
        connections: [],
        metrics: getMetrics("access-point", deviceStatus),
      };
    }),
  ];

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
    switch (deviceStatus) {
      case "healthy": return CheckCircle;
      case "degraded": return AlertCircle;
      case "critical": return AlertCircle;
      default: return CheckCircle;
    }
  };

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case "wan": return Globe;
      case "switch": return Network;
      case "access-point": return Wifi;
      default: return Network;
    }
  };

  const wanDevices = devices.filter(d => d.type === "wan");
  const switchDevices = devices.filter(d => d.type === "switch");
  const apDevices = devices.filter(d => d.type === "access-point");

  const getDevicePosition = (device: NetworkDevice, index: number, total: number) => {
    if (device.type === "wan") {
      return { x: 50, y: 10 };
    }
    if (device.type === "switch") {
      const spacing = 80 / (total + 1);
      return { x: 10 + spacing * (index + 1), y: 35 };
    }
    const spacing = 90 / (total + 1);
    return { x: 5 + spacing * (index + 1), y: 75 };
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="relative w-full h-[600px] bg-gradient-to-b from-black via-slate-950 to-black p-8">
          <svg className="absolute inset-0 w-full h-full" style={{ zIndex: 0 }}>
            {devices.map((device) => {
              const devicePos = getDevicePosition(
                device,
                device.type === "switch" 
                  ? switchDevices.indexOf(device) 
                  : device.type === "access-point"
                  ? apDevices.indexOf(device)
                  : 0,
                device.type === "switch"
                  ? switchDevices.length
                  : device.type === "access-point"
                  ? apDevices.length
                  : 1
              );

              return device.connections.map((connId) => {
                const connDevice = devices.find(d => d.id === connId);
                if (!connDevice) return null;

                const connPos = getDevicePosition(
                  connDevice,
                  connDevice.type === "switch"
                    ? switchDevices.indexOf(connDevice)
                    : apDevices.indexOf(connDevice),
                  connDevice.type === "switch"
                    ? switchDevices.length
                    : apDevices.length
                );

                const isHighlighted = device.status !== "healthy" || connDevice.status !== "healthy";

                return (
                  <line
                    key={`${device.id}-${connId}`}
                    x1={`${devicePos.x}%`}
                    y1={`${devicePos.y}%`}
                    x2={`${connPos.x}%`}
                    y2={`${connPos.y}%`}
                    stroke={isHighlighted ? "rgb(245, 158, 11)" : "rgb(71, 85, 105)"}
                    strokeWidth={isHighlighted ? "2" : "1.5"}
                    strokeDasharray={isHighlighted ? "5,5" : "none"}
                    opacity={isHighlighted ? "0.8" : "0.4"}
                    data-testid={`connection-${device.id}-${connId}`}
                  />
                );
              });
            })}
          </svg>

          {devices.map((device, idx) => {
            const position = getDevicePosition(
              device,
              device.type === "switch"
                ? switchDevices.indexOf(device)
                : device.type === "access-point"
                ? apDevices.indexOf(device)
                : 0,
              device.type === "switch"
                ? switchDevices.length
                : device.type === "access-point"
                ? apDevices.length
                : 1
            );

            const StatusIcon = getStatusIcon(device.status);
            const DeviceIcon = getDeviceIcon(device.type);

            return (
              <div
                key={device.id}
                className="absolute transform -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${position.x}%`,
                  top: `${position.y}%`,
                  zIndex: 10,
                }}
                data-testid={`topology-device-${device.id}`}
              >
                <div className="flex flex-col items-center gap-2">
                  <div
                    className={`relative rounded-lg border-2 p-4 backdrop-blur-sm ${getStatusBg(
                      device.status
                    )} hover-elevate transition-all duration-200 cursor-pointer`}
                  >
                    <div className="flex flex-col items-center gap-2 min-w-[120px]">
                      <div className="relative">
                        <DeviceIcon className={`h-8 w-8 ${getStatusColor(device.status)}`} />
                        <StatusIcon
                          className={`absolute -top-1 -right-1 h-4 w-4 ${getStatusColor(
                            device.status
                          )}`}
                        />
                      </div>
                      <div className="text-center">
                        <p className="text-xs font-semibold text-white">
                          {device.name}
                        </p>
                        {device.metrics && (
                          <div className="mt-1 space-y-0.5">
                            {device.metrics.clients !== undefined && (
                              <p className="text-[10px] text-muted-foreground">
                                {device.metrics.clients} clients
                              </p>
                            )}
                            {device.metrics.uptime && (
                              <p className="text-[10px] text-muted-foreground">
                                {device.metrics.uptime}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="absolute bottom-4 left-4 flex items-center gap-4 text-xs text-muted-foreground">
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
