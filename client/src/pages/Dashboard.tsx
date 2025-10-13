import { Network, Activity, Clock, CheckCircle } from "lucide-react";
import { MetricCard } from "@/components/MetricCard";
import { AiAgentPrompt } from "@/components/AiAgentPrompt";
import { AgentActivityLog } from "@/components/AgentActivityLog";
import { NetworkTopology } from "@/components/NetworkTopology";
import { DeviceTable } from "@/components/DeviceTable";

export default function Dashboard() {
  const mockDevices = [
    {
      id: "1",
      serialNumber: "RK-AP-001-SC",
      vendor: "Ruckus",
      deviceType: "Access Point",
      location: "Santa Clara - Floor 2",
      status: "online" as const,
      ipAddress: "10.0.2.15",
    },
    {
      id: "2",
      serialNumber: "RK-SW-002-SC",
      vendor: "Ruckus",
      deviceType: "Switch",
      location: "Santa Clara - Floor 1",
      status: "online" as const,
      ipAddress: "10.0.1.10",
    },
    {
      id: "3",
      serialNumber: "RK-AP-003-SC",
      vendor: "Ruckus",
      deviceType: "Access Point",
      location: "Santa Clara - Floor 3",
      status: "pending" as const,
    },
  ];

  const mockLogs = [
    {
      id: "1",
      action: "LLDP scan initiated",
      status: "success" as const,
      timestamp: "2 minutes ago",
      details: "Detected 3 Ruckus devices in Santa Clara branch",
    },
    {
      id: "2",
      action: "API call to Ruckus One",
      status: "processing" as const,
      timestamp: "1 minute ago",
      details: "Validating device serial numbers",
    },
    {
      id: "3",
      action: "Device onboarding",
      status: "success" as const,
      timestamp: "30 seconds ago",
      details: "Access Point RK-AP-001-SC successfully onboarded",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          Overview
        </h1>
        <p className="text-muted-foreground">
          Unified SD-WAN and LAN infrastructure management
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Active Devices"
          value={42}
          icon={Network}
          breakdown={[
            { label: "Switches", value: 15 },
            { label: "Access Points", value: 27 },
          ]}
          testId="metric-devices"
        />
        <MetricCard
          title="Pending Tasks"
          value={3}
          icon={Clock}
          testId="metric-tasks"
        />
        <MetricCard
          title="API Success Rate"
          value="99.2%"
          icon={CheckCircle}
          trend={{ value: "+2.1% from last week", isPositive: true }}
          testId="metric-api-success"
        />
        <MetricCard
          title="AI Agent Status"
          value="Active"
          icon={Activity}
          testId="metric-agent-status"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AiAgentPrompt />
        <AgentActivityLog logs={mockLogs} />
      </div>

      <NetworkTopology />

      <div>
        <h2 className="text-lg font-semibold mb-4">Recent Devices</h2>
        <DeviceTable devices={mockDevices} />
      </div>
    </div>
  );
}
