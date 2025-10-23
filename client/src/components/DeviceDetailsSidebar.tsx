import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X, AlertTriangle, CheckCircle, Clock, Wifi, Users, Activity, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { IncidentsModal, generateMockIncidents } from "@/components/IncidentsModal";
import { useState } from "react";

interface ClientCategory {
  type: "laptop" | "printer" | "camera" | "phone" | "iot";
  count: number;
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

interface DeviceDetailsSidebarProps {
  device: DeviceDetails | null;
  onClose: () => void;
}

export function DeviceDetailsSidebar({ device, onClose }: DeviceDetailsSidebarProps) {
  const [showIncidents, setShowIncidents] = useState(false);
  
  if (!device) return null;

  // Handle escape key to close
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    }
  };
  
  // Generate mock incidents based on device type and incident count
  const mockIncidents = device.incidents && device.incidents > 0 
    ? generateMockIncidents(device.type, device.name, device.incidents)
    : [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy": return "text-chart-1";
      case "degraded": return "text-chart-3";
      case "critical": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "healthy": return "default";
      case "degraded": return "secondary";
      case "critical": return "destructive";
      default: return "outline";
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
    <div 
      className="h-full w-80 bg-card border-l border-border overflow-y-auto"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      data-testid="device-details-sidebar"
    >
      <div className="sticky top-0 bg-card border-b border-border p-3 flex items-center justify-between z-10">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-base font-semibold">{device.name}</h2>
            {device.vendor && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 bg-primary/10 text-primary rounded">
                {device.vendor}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground capitalize">{device.type.replace('-', ' ')}</p>
        </div>
        <Button 
          size="icon" 
          variant="ghost" 
          onClick={onClose}
          data-testid="button-close-sidebar"
          className="h-7 w-7"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="p-3 space-y-2">
        {/* Status & Uptime - Combined */}
        <div className="bg-muted/30 rounded-md p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Status</span>
            <Badge variant={getStatusBadgeVariant(device.status)} className="capitalize h-5 text-xs">
              {device.status}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Uptime</span>
            <span className="text-sm font-semibold">{device.uptime}</span>
          </div>
          {device.incidents !== undefined && device.incidents > 0 && (
            <button
              onClick={() => setShowIncidents(true)}
              className="flex items-center justify-between w-full hover-elevate active-elevate-2 rounded px-2 py-1.5 -mx-2 -my-1"
              data-testid="button-view-incidents"
            >
              <span className="text-xs font-medium text-muted-foreground">Open Incidents</span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold">{device.incidents}</span>
                <span className="text-xs text-muted-foreground">alerts</span>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
            </button>
          )}
        </div>

        {/* Access Point Specific Metrics */}
        {device.type === "access-point" && (
          <>
            {/* Performance Metrics - Combined */}
            <div className="bg-muted/30 rounded-md p-2.5 space-y-2">
              {device.radioHealth !== undefined && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Radio Health</span>
                    <span className="text-sm font-semibold">{device.radioHealth}%</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${device.radioHealth >= 80 ? 'bg-chart-1' : device.radioHealth >= 50 ? 'bg-chart-3' : 'bg-destructive'}`}
                      style={{ width: `${device.radioHealth}%` }}
                    />
                  </div>
                </div>
              )}
              {device.connectionFailures !== undefined && (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Connection Failures</span>
                  <span className="text-sm font-semibold">{device.connectionFailures}%</span>
                </div>
              )}
              {device.avgLatency !== undefined && (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Avg Latency</span>
                  <span className="text-sm font-semibold">{device.avgLatency}ms</span>
                </div>
              )}
            </div>

            {/* Connected Clients */}
            {device.totalClients !== undefined && device.totalClients > 0 && (
              <div className="bg-muted/30 rounded-md p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Connected Clients</span>
                  <span className="text-sm font-semibold">{device.totalClients}</span>
                </div>
                <div className="space-y-1">
                  {device.clients?.filter(c => c.count > 0).map((category) => (
                    <div key={category.type} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{getCategoryLabel(category.type)}</span>
                      <span className="font-medium">{category.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
      
      {/* Incidents Modal */}
      <IncidentsModal
        open={showIncidents}
        onClose={() => setShowIncidents(false)}
        deviceName={device.name}
        deviceType={device.type}
        incidents={mockIncidents}
      />
    </div>
  );
}
