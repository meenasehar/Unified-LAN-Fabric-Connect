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
            Device Results
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground text-center py-8">
            No device data available. Submit a query to see results.
          </div>
        </CardContent>
      </Card>
    );
  }

  const isArray = Array.isArray(deviceData);
  const devices = isArray ? deviceData : [deviceData];
  const deviceCount = devices.length;

  return (
    <Card data-testid="device-data-display">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="h-4 w-4" />
            Device Results
          </CardTitle>
          <Badge variant="secondary" className="font-mono">
            {deviceCount} {deviceCount === 1 ? "device" : "devices"}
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
                    {device.status === "online" || device.connectionState === "CONNECT" ? (
                      <CheckCircle2 className="h-4 w-4 text-chart-1" />
                    ) : (
                      <XCircle className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span className="font-semibold text-sm">
                      {device.deviceName || device.name || device.apName || `Device ${index + 1}`}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {device.model || device.deviceModel || "Unknown Model"}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  {device.serialNumber && (
                    <div>
                      <div className="text-muted-foreground mb-1">Serial Number</div>
                      <div className="font-mono">{device.serialNumber}</div>
                    </div>
                  )}
                  {device.mac && (
                    <div>
                      <div className="text-muted-foreground mb-1">MAC Address</div>
                      <div className="font-mono">{device.mac}</div>
                    </div>
                  )}
                  {device.ipAddress && (
                    <div>
                      <div className="text-muted-foreground mb-1">IP Address</div>
                      <div className="font-mono">{device.ipAddress}</div>
                    </div>
                  )}
                  {device.firmwareVersion && (
                    <div>
                      <div className="text-muted-foreground mb-1">Firmware</div>
                      <div className="font-mono">{device.firmwareVersion}</div>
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
                  {device.connectionState && (
                    <div>
                      <div className="text-muted-foreground mb-1">Connection</div>
                      <Badge
                        variant={device.connectionState === "CONNECT" ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {device.connectionState}
                      </Badge>
                    </div>
                  )}
                  {device.configState && (
                    <div>
                      <div className="text-muted-foreground mb-1">Config State</div>
                      <Badge variant="outline" className="text-xs">
                        {device.configState}
                      </Badge>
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
