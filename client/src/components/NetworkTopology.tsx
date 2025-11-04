import { useState, useRef, useEffect, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Wifi, Network, Laptop, Smartphone, Printer, Video, Cpu } from "lucide-react";
import { DeviceDetailsSidebar } from "./DeviceDetailsSidebar";
import { ClientDetailsSidebar } from "./ClientDetailsSidebar";
import prismaLogo from "@assets/prisma-sdwan-logo.png";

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
  radioHealth: number;
  connectionFailures: number;
  avgLatency: number;
  incidents: number;
}

interface Switch {
  id: string;
  name: string;
  status: "healthy" | "degraded" | "critical";
  uptime: string;
  incidents: number;
  accessPoints: AccessPoint[];
}

interface DeviceDetails {
  id: string;
  name: string;
  type: "wan" | "switch" | "access-point";
  status: "healthy" | "degraded" | "critical";
  uptime: string;
  vendor?: string;
  clients?: ClientCategory[];
  totalClients?: number;
  incidents?: number;
  radioHealth?: number;
  connectionFailures?: number;
  avgLatency?: number;
}

interface NetworkTopologyProps {
  branchName: string;
  switches: number;
  accessPoints: number;
  status: "healthy" | "degraded" | "critical";
  incidents?: number;
}

export function NetworkTopology({ 
  branchName, 
  switches: switchCount, 
  accessPoints: apCount,
  status,
  incidents: totalIncidents = 0
}: NetworkTopologyProps) {
  const [selectedDevice, setSelectedDevice] = useState<DeviceDetails | null>(null);
  const [selectedClientType, setSelectedClientType] = useState<{ type: string; apId: string; apName: string; clientCount: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [connections, setConnections] = useState<Array<{ from: DOMRect; to: DOMRect; status: string }>>([]);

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
    // Randomize total client count based on AP status
    const getRandomCount = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
    
    let totalClients: number;
    if (apStatus === "critical") {
      totalClients = getRandomCount(8, 18);
    } else if (apStatus === "degraded") {
      totalClients = getRandomCount(15, 28);
    } else {
      totalClients = getRandomCount(25, 45);
    }
    
    // Randomize device type distribution (some APs may have more phones, others more laptops, etc.)
    const distributions = [
      // Office-heavy distribution
      { laptop: 0.40, phone: 0.35, printer: 0.10, camera: 0.08, iot: 0.07 },
      // Guest/BYOD distribution
      { laptop: 0.20, phone: 0.55, printer: 0.05, camera: 0.10, iot: 0.10 },
      // Conference room distribution
      { laptop: 0.50, phone: 0.30, printer: 0.08, camera: 0.05, iot: 0.07 },
      // Security-heavy distribution
      { laptop: 0.15, phone: 0.20, printer: 0.10, camera: 0.40, iot: 0.15 },
      // Balanced distribution
      { laptop: 0.30, phone: 0.35, printer: 0.12, camera: 0.13, iot: 0.10 },
    ];
    
    const dist = distributions[Math.floor(Math.random() * distributions.length)];
    
    // Calculate base counts
    const categories: ClientCategory[] = [
      { type: "laptop", count: Math.floor(totalClients * dist.laptop) },
      { type: "phone", count: Math.floor(totalClients * dist.phone) },
      { type: "printer", count: Math.floor(totalClients * dist.printer) },
      { type: "camera", count: Math.floor(totalClients * dist.camera) },
      { type: "iot", count: Math.floor(totalClients * dist.iot) },
    ];
    
    // Distribute remainder to maintain exact total
    const currentTotal = categories.reduce((sum, cat) => sum + cat.count, 0);
    let remainder = totalClients - currentTotal;
    
    // Add remainder to categories in order of their fractional parts (most deserving first)
    // Cycle through categories if remainder > number of categories
    const fractionalParts = [
      { type: "laptop", frac: (totalClients * dist.laptop) % 1 },
      { type: "phone", frac: (totalClients * dist.phone) % 1 },
      { type: "printer", frac: (totalClients * dist.printer) % 1 },
      { type: "camera", frac: (totalClients * dist.camera) % 1 },
      { type: "iot", frac: (totalClients * dist.iot) % 1 },
    ].sort((a, b) => b.frac - a.frac);
    
    let idx = 0;
    while (remainder > 0) {
      const cat = categories.find(c => c.type === fractionalParts[idx].type);
      if (cat) cat.count++;
      remainder--;
      idx = (idx + 1) % fractionalParts.length;
    }
    
    return categories;
  };

  const apsPerSwitch = Math.floor(apCount / switchCount);
  const remainder = apCount % switchCount;

  // Assign vendors to APs based on their parent switch
  const getApVendor = (switchIndex: number) => switchIndex % 2 === 0 ? "Ruckus" : "Meraki";
  
  // Distribute incidents across devices based on their status
  const distributeIncidents = () => {
    const incidentMap = {
      wan: 0,
      switches: new Map<number, number>(),
      aps: new Map<number, number>(),
    };
    
    if (totalIncidents === 0) return incidentMap;
    
    // Count devices by status
    const wanStatusValue = status === "critical" ? "critical" : status === "degraded" ? "degraded" : "healthy";
    const criticalAps = Math.ceil(apCount / 3); // Number of critical APs when status is critical
    
    // Priority distribution: assign incidents to devices with problems
    let remainingIncidents = totalIncidents;
    
    // 1. Assign to WAN if degraded or critical
    if (wanStatusValue === "critical" && remainingIncidents > 0) {
      incidentMap.wan = Math.min(remainingIncidents, 2);
      remainingIncidents -= incidentMap.wan;
    } else if (wanStatusValue === "degraded" && remainingIncidents > 0) {
      incidentMap.wan = 1;
      remainingIncidents -= 1;
    }
    
    // 2. Assign to critical APs first (if branch is critical)
    if (status === "critical" && remainingIncidents > 0) {
      const incidentsPerCriticalAp = Math.min(Math.ceil(remainingIncidents / criticalAps), 3);
      for (let i = 0; i < criticalAps && remainingIncidents > 0; i++) {
        const apIncidents = Math.min(incidentsPerCriticalAp, remainingIncidents);
        incidentMap.aps.set(i, apIncidents);
        remainingIncidents -= apIncidents;
      }
    }
    
    // 3. Assign to degraded switch (if any)
    if (status === "degraded" && remainingIncidents > 0) {
      incidentMap.switches.set(0, 1);
      remainingIncidents -= 1;
    } else if (status === "critical" && remainingIncidents > 0) {
      incidentMap.switches.set(0, Math.min(remainingIncidents, 1));
      remainingIncidents -= incidentMap.switches.get(0) || 0;
    }
    
    // 4. Distribute any remaining incidents to other APs
    let apIndex = criticalAps;
    while (remainingIncidents > 0 && apIndex < apCount) {
      incidentMap.aps.set(apIndex, 1);
      remainingIncidents -= 1;
      apIndex++;
    }
    
    return incidentMap;
  };
  
  const incidentDistribution = useMemo(() => distributeIncidents(), [totalIncidents, status, apCount, branchName]);
  
  const switches: Switch[] = useMemo(() => Array.from({ length: switchCount }, (_, switchIndex) => {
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
        radioHealth: apStatus === "critical" ? 0 : apStatus === "degraded" ? 65 : 98,
        connectionFailures: apStatus === "critical" ? 85 : apStatus === "degraded" ? 12 : 2,
        avgLatency: apStatus === "critical" ? 450 : apStatus === "degraded" ? 125 : 28,
        incidents: incidentDistribution.aps.get(globalApIndex) || 0,
      };
    });

    return {
      id: `sw${switchIndex + 1}`,
      name: `${branchName} Switch ${switchIndex + 1}`,
      status: switchStatus,
      uptime: switchStatus === "degraded" ? "95.2%" : "99.8%",
      incidents: incidentDistribution.switches.get(switchIndex) || 0,
      accessPoints,
    };
  }), [branchName, switchCount, apCount, status, incidentDistribution]);

  const wanStatus = status === "critical" ? "critical" : status === "degraded" ? "degraded" : "healthy";
  const wanUptime = wanStatus === "critical" ? "92.3%" : wanStatus === "degraded" ? "97.5%" : "99.9%";
  const wanIncidents = incidentDistribution.wan;

  // Calculate connection lines after render and when layout changes (horizontal layout)
  useEffect(() => {
    if (!containerRef.current) return;

    // Wait for CSS transition to complete (duration-300 = 300ms) before recalculating
    const updateConnections = () => {
      const newConnections: Array<{ from: DOMRect; to: DOMRect; status: string }> = [];

      switches.forEach((sw) => {
        const switchEl = containerRef.current?.querySelector(`[data-device-id="${sw.id}"]`);
        if (!switchEl) return;

        const switchRect = switchEl.getBoundingClientRect();
        const containerRect = containerRef.current!.getBoundingClientRect();

        sw.accessPoints.forEach((ap) => {
          const apEl = containerRef.current?.querySelector(`[data-device-id="${ap.id}"]`);
          if (!apEl) return;

          const apRect = apEl.getBoundingClientRect();

          // Horizontal layout: from switch right edge to AP left edge
          newConnections.push({
            from: {
              x: switchRect.x - containerRect.x + switchRect.width,
              y: switchRect.y - containerRect.y + switchRect.height / 2,
              width: switchRect.width,
              height: switchRect.height,
              top: switchRect.top,
              right: switchRect.right,
              bottom: switchRect.bottom,
              left: switchRect.left,
              toJSON: switchRect.toJSON,
            } as DOMRect,
            to: {
              x: apRect.x - containerRect.x,
              y: apRect.y - containerRect.y + apRect.height / 2,
              width: apRect.width,
              height: apRect.height,
              top: apRect.top,
              right: apRect.right,
              bottom: apRect.bottom,
              left: apRect.left,
              toJSON: apRect.toJSON,
            } as DOMRect,
            status: ap.status,
          });
        });
      });

      setConnections(newConnections);
    };

    // Use timeout to wait for transition completion
    const timeoutId = setTimeout(updateConnections, 350);
    
    return () => clearTimeout(timeoutId);
  }, [switches, selectedDevice]);

  const getStatusColor = (deviceStatus: string) => {
    switch (deviceStatus) {
      case "healthy": return "text-chart-1";
      case "degraded": return "text-chart-3";
      case "critical": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  const getLineColor = (deviceStatus: string) => {
    switch (deviceStatus) {
      case "healthy": return "hsl(var(--chart-1))";
      case "degraded": return "hsl(var(--chart-3))";
      case "critical": return "hsl(var(--destructive))";
      default: return "hsl(var(--border))";
    }
  };

  const getStatusBg = (deviceStatus: string) => {
    switch (deviceStatus) {
      case "healthy": return "bg-chart-1/10 border-chart-1";
      case "degraded": return "bg-chart-3/10 border-chart-3";
      case "critical": return "bg-destructive/10 border-destructive";
      default: return "bg-muted";
    }
  };

  // Get vibrant color for glowing nodes
  const getNodeGlowColor = (deviceStatus: string) => {
    switch (deviceStatus) {
      case "healthy": return "drop-shadow-[0_0_10px_rgba(34,197,94,0.9)]"; // green glow
      case "degraded": return "drop-shadow-[0_0_10px_rgba(234,179,8,0.9)]"; // yellow glow
      case "critical": return "drop-shadow-[0_0_10px_rgba(239,68,68,0.9)]"; // red glow
      default: return "drop-shadow-[0_0_8px_rgba(100,116,139,0.6)]";
    }
  };

  const getClientTypeColor = (type: string) => {
    switch (type) {
      case "laptop": return "drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]"; // blue
      case "phone": return "drop-shadow-[0_0_8px_rgba(168,85,247,0.8)]"; // purple
      case "printer": return "drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]"; // pink
      case "camera": return "drop-shadow-[0_0_8px_rgba(234,179,8,0.8)]"; // yellow
      case "iot": return "drop-shadow-[0_0_8px_rgba(14,165,233,0.8)]"; // cyan
      default: return "drop-shadow-[0_0_6px_rgba(100,116,139,0.5)]";
    }
  };

  const handleDeviceClick = (device: DeviceDetails) => {
    setSelectedDevice(device);
  };

  const handleClientTypeClick = (clientType: string, apId: string, apName: string, clientCount: number) => {
    setSelectedClientType({ type: clientType, apId, apName, clientCount });
    setSelectedDevice(null); // Close device sidebar when opening client sidebar
  };

  const getClientIcon = (type: string) => {
    switch (type) {
      case "laptop": return Laptop;
      case "phone": return Smartphone;
      case "printer": return Printer;
      case "camera": return Video;
      case "iot": return Cpu;
      default: return Laptop;
    }
  };

  return (
    <div className="flex gap-4">
      <Card className={`overflow-hidden transition-all duration-300 ${(selectedDevice || selectedClientType) ? 'flex-1' : 'w-full'}`}>
        <CardContent className="p-6">
          {/* Branch Name Header */}
          <div className="mb-6 text-center">
            <h3 className="text-lg font-semibold text-foreground" data-testid="topology-branch-name">
              {branchName} Branch
            </h3>
          </div>
          
          <div className="relative" ref={containerRef}>
            {/* SVG Layer for Connection Lines - Horizontal */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ zIndex: 0 }}
            >
              {connections.map((conn, idx) => {
                const startX = conn.from.x;
                const startY = conn.from.y;
                const endX = conn.to.x;
                const endY = conn.to.y;

                // Control point for smooth horizontal curve
                const controlX = startX + (endX - startX) * 0.5;

                return (
                  <path
                    key={idx}
                    d={`M ${startX} ${startY} Q ${controlX} ${startY}, ${endX} ${endY}`}
                    stroke={getLineColor(conn.status)}
                    strokeWidth="1.5"
                    fill="none"
                    opacity="0.4"
                  />
                );
              })}
            </svg>

            {/* Content Layer - Horizontal Layout */}
            <div className="relative flex items-center gap-12 min-h-[500px]" style={{ zIndex: 1 }}>
              {/* WAN Edge - Left Side */}
              <div className="flex flex-col items-center justify-center gap-2">
                <button
                  onClick={() => handleDeviceClick({
                    id: "wan",
                    name: "WAN Edge",
                    type: "wan",
                    status: wanStatus,
                    uptime: wanUptime,
                    incidents: wanIncidents,
                    vendor: "Prisma SD-WAN",
                  })}
                  className={`p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer`}
                  data-testid="topology-device-wan"
                  data-device-id="wan"
                >
                  <img src={prismaLogo} alt="Prisma SD-WAN" className={`h-10 w-auto ${getNodeGlowColor(wanStatus)}`} />
                </button>
                <span className="text-[9px] font-medium text-muted-foreground">Prisma SD-WAN</span>
              </div>

              {/* Switches - Middle Column (Vertical Stack) */}
              <div className="flex flex-col gap-8 flex-1">
                {switches.map((sw, switchIndex) => (
                  <div key={sw.id} className="flex items-center gap-8">
                    {/* Switch */}
                    <div className="flex flex-col items-center gap-2">
                      <button
                        onClick={() => handleDeviceClick({
                          id: sw.id,
                          name: sw.name,
                          type: "switch",
                          status: sw.status,
                          uptime: sw.uptime,
                          incidents: sw.incidents,
                          vendor: "HP",
                        })}
                        className={`p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer`}
                        data-testid={`topology-device-${sw.id}`}
                        data-device-id={sw.id}
                      >
                        <Network className={`h-8 w-8 ${getStatusColor(sw.status)} ${getNodeGlowColor(sw.status)}`} />
                      </button>
                      <span className="text-[9px] font-medium text-muted-foreground">HP</span>
                    </div>

                    {/* Access Points and Clients - Right of each switch */}
                    <div className="flex flex-col gap-6 flex-1">
                      {sw.accessPoints.map((ap) => {
                        const vendor = getApVendor(switchIndex);
                        
                        return (
                          <div key={ap.id} className="flex items-center gap-6">
                            {/* AP Device */}
                            <div className="flex flex-col items-center gap-2">
                              <button
                                onClick={() => handleDeviceClick({
                                  id: ap.id,
                                  name: ap.name,
                                  type: "access-point",
                                  status: ap.status,
                                  uptime: ap.uptime,
                                  vendor,
                                  clients: ap.clients,
                                  totalClients: ap.totalClients,
                                  incidents: ap.incidents,
                                  radioHealth: ap.radioHealth,
                                  connectionFailures: ap.connectionFailures,
                                  avgLatency: ap.avgLatency,
                                })}
                                className={`p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer`}
                                data-testid={`topology-device-${ap.id}`}
                                data-device-id={ap.id}
                              >
                                <Wifi className={`h-6 w-6 ${getStatusColor(ap.status)} ${getNodeGlowColor(ap.status)}`} />
                              </button>
                              <span className="text-[9px] font-medium text-muted-foreground">{vendor}</span>
                            </div>
                            
                            {/* Grouped Client Device Icons with Counts */}
                            <div className="flex items-center gap-3">
                              {ap.clients.filter(c => c.count > 0).map((clientCat) => {
                                const Icon = getClientIcon(clientCat.type);
                                return (
                                  <button
                                    key={clientCat.type}
                                    onClick={() => handleClientTypeClick(clientCat.type, ap.id, ap.name, clientCat.count)}
                                    className={`p-2 min-w-[44px] min-h-[44px] hover:scale-105 active:scale-95 cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-1`}
                                    data-testid={`client-icon-${ap.id}-${clientCat.type}`}
                                    title={`${clientCat.count} ${clientCat.type}${clientCat.count > 1 ? 's' : ''}`}
                                  >
                                    <Icon className={`h-6 w-6 text-foreground ${getClientTypeColor(clientCat.type)}`} />
                                    <span className="text-[10px] font-bold text-foreground">{clientCat.count}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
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
              <div className="text-muted-foreground/60">
                Click any device for details
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedDevice && (
        <DeviceDetailsSidebar 
          device={selectedDevice} 
          onClose={() => setSelectedDevice(null)} 
        />
      )}

      {selectedClientType && (
        <ClientDetailsSidebar 
          clientType={selectedClientType.type}
          apId={selectedClientType.apId}
          apName={selectedClientType.apName}
          clientCount={selectedClientType.clientCount}
          onClose={() => setSelectedClientType(null)} 
        />
      )}
    </div>
  );
}
