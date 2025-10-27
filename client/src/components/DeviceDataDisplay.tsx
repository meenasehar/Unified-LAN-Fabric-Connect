import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Database, CheckCircle2, XCircle, Network, ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DataVisualization } from "./DataVisualization";
import { HealthMetricsCharts } from "./HealthMetricsCharts";

interface DeviceDataDisplayProps {
  deviceData: any;
  isCollapsible?: boolean;
}

export function DeviceDataDisplay({ deviceData, isCollapsible = false }: DeviceDataDisplayProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Helper to render card with optional collapsible wrapper
  const renderResultCard = (title: React.ReactNode, body: React.ReactNode) => {
    const cardContent = (
      <Card data-testid="device-data-display">
        {isCollapsible ? (
          <>
            <CardHeader className="pb-3">
              <CollapsibleTrigger asChild>
                <button className="flex items-center justify-between w-full text-left hover-elevate active-elevate-2 rounded-md p-2 -m-2">
                  {title}
                  <ChevronDown 
                    className={`h-4 w-4 text-muted-foreground transition-transform flex-shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </CollapsibleTrigger>
            </CardHeader>
            <CollapsibleContent>
              <CardContent className="pt-0">{body}</CardContent>
            </CollapsibleContent>
          </>
        ) : (
          <>
            <CardHeader>{title}</CardHeader>
            <CardContent>{body}</CardContent>
          </>
        )}
      </Card>
    );

    return isCollapsible ? (
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        {cardContent}
      </Collapsible>
    ) : cardContent;
  };

  if (!deviceData) {
    return null;
  }

  // Special case: Client data (switch or wireless clients)
  const isClientData = Array.isArray(deviceData) && deviceData.length > 0 && 
    (deviceData[0].clientMac || deviceData[0].switchPort || deviceData[0].apSerial);
  
  if (isClientData) {
    const isWiredClient = deviceData[0].switchPort !== undefined;
    
    const titleNode = (
      <div className="flex items-center justify-between w-full">
        <CardTitle className="text-base flex items-center gap-2">
          <Network className="h-4 w-4" />
          Raw Query Results: {isWiredClient ? "Switch Clients (Wired)" : "Wireless Clients"}
        </CardTitle>
        <Badge variant="secondary" className="font-mono">
          {deviceData.length} {deviceData.length === 1 ? "client" : "clients"}
        </Badge>
      </div>
    );

    const bodyNode = (
      <ScrollArea className="h-[450px]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[140px]">MAC Address</TableHead>
              {isWiredClient ? (
                <>
                  <TableHead>Switch</TableHead>
                  <TableHead className="w-[100px]">Port</TableHead>
                </>
              ) : (
                <>
                  <TableHead>AP</TableHead>
                  <TableHead>SSID</TableHead>
                </>
              )}
              <TableHead className="w-[120px]">IP Address</TableHead>
              <TableHead className="w-[80px]">VLAN</TableHead>
              <TableHead>Location</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deviceData.map((client: any, index: number) => (
              <TableRow key={index} data-testid={`client-row-${index}`}>
                <TableCell className="font-mono text-xs">
                  {client.clientMac || client.macAddress || "—"}
                </TableCell>
                {isWiredClient ? (
                  <>
                    <TableCell className="text-sm">
                      {client.switchName || client.switchId || "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {client.switchPort || "—"}
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell className="text-sm">
                      {client.apName || client.apSerial || "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {client.ssid || "—"}
                    </TableCell>
                  </>
                )}
                <TableCell className="font-mono text-xs">
                  {client.clientIpv4Addr || client.ipAddress || "—"}
                </TableCell>
                <TableCell className="text-sm">
                  <div className="flex flex-col gap-1">
                    <span className="font-mono">{client.clientVlan || client.vlan || "—"}</span>
                    {client.vlanName && (
                      <span className="text-xs text-muted-foreground">{client.vlanName}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-sm">
                  {client.venueName || client.venue || "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollArea>
    );

    return renderResultCard(titleNode, bodyNode);
  }

  // Handle multiple response formats for general devices
  let devices = [];
  let deviceCount = 0;
  
  if (Array.isArray(deviceData)) {
    devices = deviceData;
    deviceCount = devices.length;
  } else if (deviceData && deviceData.devices) {
    if (Array.isArray(deviceData.devices)) {
      devices = deviceData.devices;
      deviceCount = devices.length;
    } else if (deviceData.devices.data && Array.isArray(deviceData.devices.data)) {
      devices = deviceData.devices.data;
      deviceCount = deviceData.devices.totalCount || devices.length;
    }
  } else if (deviceData && deviceData.data && Array.isArray(deviceData.data)) {
    devices = deviceData.data;
    deviceCount = deviceData.totalCount || devices.length;
  } else if (deviceData && typeof deviceData === 'object') {
    devices = [deviceData];
    deviceCount = 1;
  }
  
  console.log("DeviceDataDisplay - deviceData:", deviceData);
  console.log("DeviceDataDisplay - parsed devices:", devices);

  const titleNode = (
    <div className="flex items-center justify-between w-full">
      <CardTitle className="text-base flex items-center gap-2">
        <Database className="h-4 w-4" />
        Raw Query Results
      </CardTitle>
      <Badge variant="secondary" className="font-mono">
        {deviceCount} {deviceCount === 1 ? "result" : "results"}
      </Badge>
    </div>
  );

  const bodyNode = (
    <>
      {/* Show health metrics charts if applicable */}
      <HealthMetricsCharts data={devices} />
      
      {/* Show bandwidth data visualization if applicable */}
      <DataVisualization data={devices} />
      
      {/* Raw data display */}
      <ScrollArea className="h-[400px] mt-4">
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
              {device.serial && (
                <div>
                  <div className="text-muted-foreground mb-1">Serial Number</div>
                  <div className="font-mono">{device.serial}</div>
                </div>
              )}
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
              {device.macAddress && (
                <div>
                  <div className="text-muted-foreground mb-1">MAC Address</div>
                  <div className="font-mono">{device.macAddress}</div>
                </div>
              )}
              {device.lanIp && (
                <div>
                  <div className="text-muted-foreground mb-1">IP Address</div>
                  <div className="font-mono">{device.lanIp}</div>
                </div>
              )}
              {device.ipAddress && (
                <div>
                  <div className="text-muted-foreground mb-1">IP Address</div>
                  <div className="font-mono">{device.ipAddress}</div>
                </div>
              )}
              {device.firmware && (
                <div>
                  <div className="text-muted-foreground mb-1">Firmware</div>
                  <div className="font-mono">{device.firmware}</div>
                </div>
              )}
              {device.firmwareVersion && (
                <div>
                  <div className="text-muted-foreground mb-1">Firmware</div>
                  <div className="font-mono">{device.firmwareVersion}</div>
                </div>
              )}
              {device.productType && (
                <div>
                  <div className="text-muted-foreground mb-1">Product Type</div>
                  <div className="text-xs capitalize">{device.productType}</div>
                </div>
              )}
              {device.status && (
                <div>
                  <div className="text-muted-foreground mb-1">Status</div>
                  <div className="text-xs">{device.status.replace(/_/g, ' ')}</div>
                </div>
              )}
              {device.networkId && (
                <div>
                  <div className="text-muted-foreground mb-1">Network ID</div>
                  <div className="font-mono text-xs truncate">{device.networkId}</div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
    </>
  );

  return renderResultCard(titleNode, bodyNode);
}
