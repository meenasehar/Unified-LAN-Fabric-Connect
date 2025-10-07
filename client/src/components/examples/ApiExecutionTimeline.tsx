import { ApiExecutionTimeline } from "../ApiExecutionTimeline";

export default function ApiExecutionTimelineExample() {
  const mockSteps = [
    { id: "1", label: "Validate device serial number", status: "completed" as const },
    { id: "2", label: "Identify venue in Ruckus One", status: "completed" as const },
    { id: "3", label: "Assign device to venue", status: "current" as const },
    { id: "4", label: "Configure device settings", status: "pending" as const },
    { id: "5", label: "Verify device health", status: "pending" as const },
  ];

  return (
    <div className="p-6 max-w-md">
      <ApiExecutionTimeline steps={mockSteps} />
    </div>
  );
}
