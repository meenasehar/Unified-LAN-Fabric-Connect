import { AiAgentPrompt } from "@/components/AiAgentPrompt";
import { AgentActivityLog } from "@/components/AgentActivityLog";
import { ApiExecutionTimeline } from "@/components/ApiExecutionTimeline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AiAgent() {
  const mockLogs = [
    {
      id: "1",
      action: "Perception: LLDP scan initiated",
      status: "success" as const,
      timestamp: "5 minutes ago",
      details: "Parsed LLDP and MAC table data",
    },
    {
      id: "2",
      action: "Identify: Ruckus infrastructure detected",
      status: "success" as const,
      timestamp: "4 minutes ago",
      details: "Retrieved Ruckus One API documentation from vector DB",
    },
    {
      id: "3",
      action: "Plan: Generated API workflow",
      status: "success" as const,
      timestamp: "3 minutes ago",
      details: "Steps: Validate SN → Identify venue → Assign device",
    },
    {
      id: "4",
      action: "Execute: API calls in progress",
      status: "processing" as const,
      timestamp: "2 minutes ago",
      details: "Making REST calls to Ruckus One controller",
    },
    {
      id: "5",
      action: "Monitor: Device health check",
      status: "success" as const,
      timestamp: "1 minute ago",
      details: "Device RK-AP-001-SC is operational",
    },
  ];

  const mockSteps = [
    { id: "1", label: "Validate device serial number", status: "completed" as const },
    { id: "2", label: "Identify venue in Ruckus One", status: "completed" as const },
    { id: "3", label: "Assign device to venue", status: "completed" as const },
    { id: "4", label: "Configure device settings", status: "current" as const },
    { id: "5", label: "Verify device health", status: "pending" as const },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          AI Agent
        </h1>
        <p className="text-muted-foreground">
          Natural language interface for LAN device management
        </p>
      </div>

      <AiAgentPrompt />

      <div className="grid gap-6 lg:grid-cols-2">
        <AgentActivityLog logs={mockLogs} />
        <ApiExecutionTimeline steps={mockSteps} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Agent Capabilities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              { title: "Perceive", desc: "Parse LLDP + MAC tables to detect devices" },
              { title: "Identify API", desc: "Retrieve vendor API docs from vector DB" },
              { title: "Generate Plan", desc: "Map sequential API workflow steps" },
              { title: "Execute Tasks", desc: "REST/GraphQL calls with retry logic" },
              { title: "Monitor", desc: "Poll device health and update dashboard" },
              { title: "Learn", desc: "Log API results to improve future routing" },
            ].map((capability, index) => (
              <div
                key={index}
                className="p-4 rounded-md border border-border"
                data-testid={`capability-${index}`}
              >
                <h3 className="font-semibold mb-1">{capability.title}</h3>
                <p className="text-sm text-muted-foreground">{capability.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
