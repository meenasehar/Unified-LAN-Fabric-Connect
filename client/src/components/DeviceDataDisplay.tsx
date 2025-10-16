import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Database, CheckCircle2, XCircle, Network } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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

  // Special case: Client data (switch or wireless clients)
  const isClientData = Array.isArray(deviceData) && deviceData.length > 0 && 
    (deviceData[0].clientMac || deviceData[0].switchPort || deviceData[0].apSerial);
  
  if (isClientData) {
    const isWiredClient = deviceData[0].switchPort !== undefined;
    
    return (
      <Card data-testid="device-data-display">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Network className="h-4 w-4" />
              {isWiredClient ? "Switch Clients (Wired)" : "Wireless Clients"}
            </CardTitle>
            <Badge variant="secondary" className="font-mono">
              {deviceData.length} {deviceData.length === 1 ? "client" : "clients"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>
    );
  }

  // Special case: Venues with Access Points query result
  if (deviceData && deviceData.venues && deviceData.accessPoints !== undefined) {
    const venues = deviceData.venues || [];
    const accessPoints = deviceData.accessPoints || [];
    
    return (
      <Card data-testid="device-data-display">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="h-4 w-4" />
              Venues with Access Points
            </CardTitle>
            <Badge variant="secondary" className="font-mono">
              {venues.length} {venues.length === 1 ? "venue" : "venues"} · {accessPoints.length} {accessPoints.length === 1 ? "AP" : "APs"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[450px]">
            <div className="space-y-4">
              {venues.map((venue: any, index: number) => {
                // Find APs for this venue
                const venueAPs = accessPoints.filter((ap: any) => ap.venueId === venue.id);
                
                return (
                  <div
                    key={index}
                    className="p-4 rounded-md border border-border hover-elevate"
                    data-testid={`venue-item-${index}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-chart-1" />
                        <span className="font-semibold text-sm">{venue.name}</span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {venueAPs.length} {venueAPs.length === 1 ? "AP" : "APs"}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3 text-xs mb-3">
                      {venue.address?.city && (
                        <div>
                          <div className="text-muted-foreground mb-1">Location</div>
                          <div>{venue.address.city}, {venue.address.country}</div>
                        </div>
                      )}
                      {venue.address?.addressLine && (
                        <div>
                          <div className="text-muted-foreground mb-1">Address</div>
                          <div>{venue.address.addressLine}</div>
                        </div>
                      )}
                      {venue.id && (
                        <div>
                          <div className="text-muted-foreground mb-1">Venue ID</div>
                          <div className="font-mono text-xs">{venue.id}</div>
                        </div>
                      )}
                    </div>

                    {venueAPs.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-border">
                        <div className="text-sm font-semibold mb-2">Access Points</div>
                        <div className="space-y-2">
                          {venueAPs.map((ap: any, apIndex: number) => (
                            <div
                              key={apIndex}
                              className="p-2 rounded-md bg-muted/30 text-xs"
                              data-testid={`ap-item-${index}-${apIndex}`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-semibold">{ap.name || ap.serialNumber}</span>
                                {ap.model && (
                                  <Badge variant="outline" className="text-xs">{ap.model}</Badge>
                                )}
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                {ap.serialNumber && (
                                  <div>
                                    <div className="text-muted-foreground">Serial</div>
                                    <div className="font-mono">{ap.serialNumber}</div>
                                  </div>
                                )}
                                {ap.macAddress && (
                                  <div>
                                    <div className="text-muted-foreground">MAC</div>
                                    <div className="font-mono">{ap.macAddress}</div>
                                  </div>
                                )}
                                {ap.status && (
                                  <div>
                                    <div className="text-muted-foreground">Status</div>
                                    <div>{ap.status.replace(/_/g, ' ')}</div>
                                  </div>
                                )}
                                {ap.firmwareVersion && (
                                  <div>
                                    <div className="text-muted-foreground">Firmware</div>
                                    <div className="font-mono">{ap.firmwareVersion}</div>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    );
  }

  // Special case: Filtered networks (security protocol filtering)
  if (deviceData && deviceData._filteringApplied && deviceData.networks !== undefined) {
    const networks = deviceData.networks || [];
    const summary = deviceData.summary || '';
    
    // Just display the networks array - use the normal parsing logic below
    console.log("DeviceDataDisplay - filtered networks:", networks);
    console.log("DeviceDataDisplay - using networks array for display");
    // Continue to normal parsing using the networks array
    const actualData = networks;
    
    // Parse devices from the networks array
    let parsedDevices = actualData;
    console.log("DeviceDataDisplay - parsed devices:", parsedDevices);

    if (!Array.isArray(parsedDevices)) {
      parsedDevices = [parsedDevices];
    }

    const deviceCount = parsedDevices.length;

    return (
      <Card data-testid="device-data-display">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="h-4 w-4" />
              Filtered Networks ({deviceData._filterType})
            </CardTitle>
            <Badge variant="secondary" className="font-mono">
              {deviceCount} {deviceCount === 1 ? "network" : "networks"}
            </Badge>
          </div>
          {summary && (
            <p className="text-xs text-muted-foreground mt-2">{summary}</p>
          )}
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[450px]">
            <div className="space-y-3">
              {parsedDevices.map((device: any, index: number) => {
                const isSwitch = device.model?.toLowerCase().includes("switch") || device.type === "SWITCH" || device.switchPort;
                const isAP = device.model?.toLowerCase().includes("ap") || device.type === "AP" || device.apGroupId;
                const isWirelessNetwork = device.ssid || device.securityProtocol || device.nwType === "DVCNWTYPE_WIFI";

                return (
                  <div
                    key={index}
                    className="p-4 rounded-md border border-border hover-elevate"
                    data-testid={`device-item-${index}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {isWirelessNetwork ? (
                          <Network className="h-4 w-4 text-chart-1" />
                        ) : device.status === "ONLINE" || device.status === "CONNECTED" ? (
                          <CheckCircle2 className="h-4 w-4 text-chart-1" />
                        ) : (
                          <XCircle className="h-4 w-4 text-destructive" />
                        )}
                        <span className="font-semibold text-sm">
                          {device.name || device.ssid || device.serialNumber || device.id}
                        </span>
                      </div>
                      <Badge variant={device.status === "ONLINE" || device.status === "CONNECTED" ? "default" : "secondary"}>
                        {isSwitch ? "Switch" : isAP ? "AP" : isWirelessNetwork ? "Network" : "Device"}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      {device.ssid && (
                        <div>
                          <div className="text-muted-foreground mb-1">SSID</div>
                          <div>{device.ssid}</div>
                        </div>
                      )}
                      {device.securityProtocol && (
                        <div>
                          <div className="text-muted-foreground mb-1">Security</div>
                          <div>{device.securityProtocol}</div>
                        </div>
                      )}
                      {device.vlan && (
                        <div>
                          <div className="text-muted-foreground mb-1">VLAN</div>
                          <div className="font-mono">{device.vlan}</div>
                        </div>
                      )}
                      {device.clientCount !== undefined && (
                        <div>
                          <div className="text-muted-foreground mb-1">Clients</div>
                          <div className="font-mono">{device.clientCount}</div>
                        </div>
                      )}
                      {device.model && (
                        <div>
                          <div className="text-muted-foreground mb-1">Model</div>
                          <div>{device.model}</div>
                        </div>
                      )}
                      {device.serialNumber && (
                        <div>
                          <div className="text-muted-foreground mb-1">Serial</div>
                          <div className="font-mono text-xs">{device.serialNumber}</div>
                        </div>
                      )}
                      {device.macAddress && (
                        <div>
                          <div className="text-muted-foreground mb-1">MAC Address</div>
                          <div className="font-mono text-xs">{device.macAddress}</div>
                        </div>
                      )}
                      {device.ipAddress && (
                        <div>
                          <div className="text-muted-foreground mb-1">IP Address</div>
                          <div className="font-mono text-xs">{device.ipAddress}</div>
                        </div>
                      )}
                      {device.firmwareVersion && (
                        <div>
                          <div className="text-muted-foreground mb-1">Firmware</div>
                          <div className="font-mono text-xs">{device.firmwareVersion}</div>
                        </div>
                      )}
                      {device.status && (
                        <div>
                          <div className="text-muted-foreground mb-1">Status</div>
                          <div className={device.status === "ONLINE" || device.status === "CONNECTED" ? "text-chart-1" : "text-destructive"}>
                            {device.status.replace(/_/g, ' ')}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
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
