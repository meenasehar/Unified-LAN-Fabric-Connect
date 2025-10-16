import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Database, CheckCircle2, XCircle } from "lucide-react";

interface DeviceDataDisplayProps {
  deviceData: any;
}

export function DeviceDataDisplay({ deviceData }: DeviceDataDisplayProps) {
  if (!deviceData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="h-4 w-4" />
            Query Results
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground text-center py-8">
            No results available. Submit a query to see results.
          </div>
        </CardContent>
      </Card>
    );
  }

  // Special case: AP with networks query result
  if (deviceData && deviceData.ap && deviceData.networks !== undefined) {
    const ap = deviceData.ap;
    const networks = deviceData.networks || [];
    
    return (
      <Card data-testid="device-data-display">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="h-4 w-4" />
              Query Results
            </CardTitle>
            <Badge variant="secondary" className="font-mono">
              {networks.length} {networks.length === 1 ? "network" : "networks"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Show AP Info */}
            <div className="p-4 rounded-md border border-border bg-muted/30">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-chart-1" />
                  <span className="font-semibold text-sm">
                    {ap.name || ap.serialNumber}
                  </span>
                </div>
                <Badge variant="outline" className="text-xs">{ap.model || "AP"}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {ap.serialNumber && (
                  <div>
                    <div className="text-muted-foreground mb-1">Serial Number</div>
                    <div className="font-mono">{ap.serialNumber}</div>
                  </div>
                )}
                {ap.macAddress && (
                  <div>
                    <div className="text-muted-foreground mb-1">MAC Address</div>
                    <div className="font-mono">{ap.macAddress}</div>
                  </div>
                )}
                {ap.networkStatus?.ipAddress && (
                  <div>
                    <div className="text-muted-foreground mb-1">IP Address</div>
                    <div className="font-mono">{ap.networkStatus.ipAddress}</div>
                  </div>
                )}
                {ap.status && (
                  <div>
                    <div className="text-muted-foreground mb-1">Status</div>
                    <div className="text-xs">{ap.status.replace(/_/g, ' ')}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Show Networks */}
            <div>
              <div className="text-sm font-semibold mb-2">Attached Wireless Networks</div>
              {networks.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-md">
                  No wireless networks attached to this AP
                </div>
              ) : (
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {networks.map((network: any, index: number) => (
                      <div
                        key={index}
                        className="p-3 rounded-md border border-border hover-elevate"
                        data-testid={`network-item-${index}`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="font-semibold text-sm">{network.name || network.ssid}</div>
                          <Badge variant="outline" className="text-xs">
                            {network.securityProtocol || "Network"}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {network.ssid && (
                            <div>
                              <div className="text-muted-foreground mb-1">SSID</div>
                              <div className="font-mono">{network.ssid}</div>
                            </div>
                          )}
                          {network.vlan !== undefined && (
                            <div>
                              <div className="text-muted-foreground mb-1">VLAN</div>
                              <div className="font-mono">{network.vlan}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Handle multiple response formats
  let devices = [];
  let deviceCount = 0;
  
  if (Array.isArray(deviceData)) {
    // Direct array format
    devices = deviceData;
    deviceCount = devices.length;
  } else if (deviceData && deviceData.devices) {
    // Health check format: { devices: {...}, healthStatus: "..." }
    if (Array.isArray(deviceData.devices)) {
      devices = deviceData.devices;
      deviceCount = devices.length;
    } else if (deviceData.devices.data && Array.isArray(deviceData.devices.data)) {
      // Nested Ruckus format: { devices: { totalCount, page, data: [] }, healthStatus: "..." }
      devices = deviceData.devices.data;
      deviceCount = deviceData.devices.totalCount || devices.length;
    }
  } else if (deviceData && deviceData.data && Array.isArray(deviceData.data)) {
    // Ruckus API format: { totalCount, page, data: [] }
    devices = deviceData.data;
    deviceCount = deviceData.totalCount || devices.length;
  } else if (deviceData && typeof deviceData === 'object') {
    // Single device object
    devices = [deviceData];
    deviceCount = 1;
  }
  
  console.log("DeviceDataDisplay - deviceData:", deviceData);
  console.log("DeviceDataDisplay - parsed devices:", devices);

  return (
    <Card data-testid="device-data-display">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="h-4 w-4" />
            Query Results
          </CardTitle>
          <Badge variant="secondary" className="font-mono">
            {deviceCount} {deviceCount === 1 ? "result" : "results"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px]">
          <div className="space-y-4">
            {devices.map((device: any, index: number) => (
              <div
                key={index}
                className="p-4 rounded-md border border-border hover-elevate"
                data-testid={`device-item-${index}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {device.status?.includes("Operational") || device.healthStatus === "EXCELLENT" ? (
                      <CheckCircle2 className="h-4 w-4 text-chart-1" />
                    ) : (
                      <XCircle className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span className="font-semibold text-sm">
                      {device.name || device.deviceName || device.apName || `Device ${index + 1}`}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {device.model || device.deviceModel || device.securityProtocol || "Network"}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  {/* Wireless Network Fields */}
                  {device.ssid && (
                    <div>
                      <div className="text-muted-foreground mb-1">SSID</div>
                      <div className="font-mono">{device.ssid}</div>
                    </div>
                  )}
                  {device.vlan !== undefined && (
                    <div>
                      <div className="text-muted-foreground mb-1">VLAN</div>
                      <div className="font-mono">{device.vlan}</div>
                    </div>
                  )}
                  {device.apCount !== undefined && (
                    <div>
                      <div className="text-muted-foreground mb-1">AP Count</div>
                      <div>{device.apCount}</div>
                    </div>
                  )}
                  {device.clientCount !== undefined && (
                    <div>
                      <div className="text-muted-foreground mb-1">Client Count</div>
                      <div>{device.clientCount}</div>
                    </div>
                  )}
                  
                  {/* Physical Device Fields */}
                  {device.serialNumber && (
                    <div>
                      <div className="text-muted-foreground mb-1">Serial Number</div>
                      <div className="font-mono">{device.serialNumber}</div>
                    </div>
                  )}
                  {device.macAddress && (
                    <div>
                      <div className="text-muted-foreground mb-1">MAC Address</div>
                      <div className="font-mono">{device.macAddress}</div>
                    </div>
                  )}
                  {(device.networkStatus?.ipAddress || device.ipAddress) && (
                    <div>
                      <div className="text-muted-foreground mb-1">IP Address</div>
                      <div className="font-mono">{device.networkStatus?.ipAddress || device.ipAddress}</div>
                    </div>
                  )}
                  {device.firmwareVersion && (
                    <div>
                      <div className="text-muted-foreground mb-1">Firmware</div>
                      <div className="font-mono">{device.firmwareVersion}</div>
                    </div>
                  )}
                  {device.healthStatus && (
                    <div>
                      <div className="text-muted-foreground mb-1">Health Status</div>
                      <Badge
                        variant={device.healthStatus === "EXCELLENT" ? "default" : device.healthStatus === "POOR" ? "destructive" : "secondary"}
                        className="text-xs"
                      >
                        {device.healthStatus}
                      </Badge>
                    </div>
                  )}
                  {device.status && (
                    <div>
                      <div className="text-muted-foreground mb-1">Status</div>
                      <div className="text-xs">{device.status.replace(/_/g, ' ')}</div>
                    </div>
                  )}
                  {device.location && (
                    <div>
                      <div className="text-muted-foreground mb-1">Location</div>
                      <div>{device.location}</div>
                    </div>
                  )}
                  {device.venueName && (
                    <div>
                      <div className="text-muted-foreground mb-1">Venue</div>
                      <div>{device.venueName}</div>
                    </div>
                  )}
                </div>

                {device.alerts && device.alerts.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-border">
                    <div className="text-muted-foreground text-xs mb-2">Alerts</div>
                    <div className="flex flex-wrap gap-1">
                      {device.alerts.map((alert: string, idx: number) => (
                        <Badge key={idx} variant="destructive" className="text-xs">
                          {alert}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
