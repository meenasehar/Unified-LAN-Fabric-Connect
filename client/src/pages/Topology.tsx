import { NetworkTopology } from "@/components/NetworkTopology";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Network, Wifi, Router, Server } from "lucide-react";

export default function Topology() {
  const devices = [
    {
      name: "SD-WAN Controller",
      type: "Controller",
      icon: Server,
      color: "primary",
      status: "online",
    },
    {
      name: "Ruckus Switch",
      type: "Switch",
      icon: Router,
      color: "chart-1",
      status: "online",
    },
    {
      name: "Ruckus AP - Floor 2",
      type: "Access Point",
      icon: Wifi,
      color: "chart-2",
      status: "online",
    },
    {
      name: "Ruckus AP - Floor 3",
      type: "Access Point",
      icon: Wifi,
      color: "chart-2",
      status: "pending",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          Network Topology
        </h1>
        <p className="text-muted-foreground">
          Visualize hybrid SD-WAN and LAN infrastructure
        </p>
      </div>

      <NetworkTopology />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Connected Devices</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            {devices.map((device, index) => (
              <div
                key={index}
                className="flex items-center gap-4 p-4 rounded-md border border-border"
                data-testid={`device-${index}`}
              >
                <div className={`h-10 w-10 rounded-md bg-${device.color}/10 border-2 border-${device.color} flex items-center justify-center`}>
                  <device.icon className={`h-5 w-5 text-${device.color}`} />
                </div>
                <div className="flex-1">
                  <p className="font-medium">{device.name}</p>
                  <p className="text-sm text-muted-foreground">{device.type}</p>
                </div>
                <div
                  className={`h-2 w-2 rounded-full ${
                    device.status === "online" ? "bg-chart-1" : "bg-chart-3"
                  }`}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
