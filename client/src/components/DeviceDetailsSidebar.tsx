import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X, AlertTriangle, CheckCircle, Clock, Wifi, Users, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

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
  if (!device) return null;

  // Handle escape key to close
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    }
  };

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
    <>
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
        onClick={onClose}
        data-testid="sidebar-overlay"
      />
      
      {/* Sidebar */}
      <div 
        className="fixed right-0 top-0 h-screen w-96 bg-background border-l border-border shadow-lg overflow-y-auto z-50"
        onKeyDown={handleKeyDown}
        tabIndex={-1}
        data-testid="device-details-sidebar"
      >
      <div className="sticky top-0 bg-background border-b border-border p-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{device.name}</h2>
          <p className="text-xs text-muted-foreground capitalize">{device.type.replace('-', ' ')}</p>
        </div>
        <Button 
          size="icon" 
          variant="ghost" 
          onClick={onClose}
          data-testid="button-close-sidebar"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="p-4 space-y-4">
        {/* Status */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {device.status === "healthy" ? (
                <CheckCircle className="h-5 w-5 text-chart-1" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-chart-3" />
              )}
              <Badge variant={getStatusBadgeVariant(device.status)} className="capitalize">
                {device.status}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Uptime */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Uptime</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <span className="text-lg font-semibold">{device.uptime}</span>
            </div>
          </CardContent>
        </Card>

        {/* Incidents */}
        {device.incidents !== undefined && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Open Incidents</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <span className="text-lg font-semibold">{device.incidents}</span>
                <span className="text-sm text-muted-foreground">active alerts</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Access Point Specific Metrics */}
        {device.type === "access-point" && (
          <>
            {/* Radio Health */}
            {device.radioHealth !== undefined && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Radio Health</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Wifi className="h-5 w-5 text-muted-foreground" />
                    <span className="text-lg font-semibold">{device.radioHealth}%</span>
                    <div className="flex-1 ml-2">
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${device.radioHealth >= 80 ? 'bg-chart-1' : device.radioHealth >= 50 ? 'bg-chart-3' : 'bg-destructive'}`}
                          style={{ width: `${device.radioHealth}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Connection Stats */}
            {device.connectionFailures !== undefined && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Connection Failures</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-muted-foreground" />
                    <span className="text-lg font-semibold">{device.connectionFailures}%</span>
                    <span className="text-sm text-muted-foreground">failure rate</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Average Latency */}
            {device.avgLatency !== undefined && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Average Latency</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-muted-foreground" />
                    <span className="text-lg font-semibold">{device.avgLatency}ms</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Connected Clients */}
            {device.totalClients !== undefined && device.totalClients > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Connected Clients</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="h-5 w-5 text-muted-foreground" />
                    <span className="text-lg font-semibold">{device.totalClients}</span>
                    <span className="text-sm text-muted-foreground">total devices</span>
                  </div>
                  
                  <Separator className="my-3" />
                  
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground mb-2">By Device Type</p>
                    {device.clients?.filter(c => c.count > 0).map((category) => (
                      <div key={category.type} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground capitalize">{getCategoryLabel(category.type)}</span>
                        <span className="font-semibold">{category.count}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
      </div>
    </>
  );
}
