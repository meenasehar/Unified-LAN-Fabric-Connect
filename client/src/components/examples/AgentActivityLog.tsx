import { AgentActivityLog } from "../AgentActivityLog";

export default function AgentActivityLogExample() {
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
    <div className="p-6 max-w-2xl">
      <AgentActivityLog logs={mockLogs} />
    </div>
  );
}
