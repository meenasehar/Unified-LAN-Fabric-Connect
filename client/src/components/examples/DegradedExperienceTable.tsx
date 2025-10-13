import { DegradedExperienceTable } from "../DegradedExperienceTable";

export default function DegradedExperienceTableExample() {
  const mockDevices = [
    {
      id: "1",
      name: "RK-AP-003-AUS",
      type: "Access Point" as const,
      location: "Austin - Floor 2",
      issue: "High packet loss detected",
      severity: "high" as const,
      affectedUsers: 45,
    },
    {
      id: "2",
      name: "RK-SW-001-TOK",
      type: "Switch" as const,
      location: "Tokyo - Data Center",
      issue: "Port failures on uplink",
      severity: "high" as const,
      affectedUsers: 120,
    },
    {
      id: "3",
      name: "RK-AP-005-SYD",
      type: "Access Point" as const,
      location: "Sydney - Floor 1",
      issue: "Intermittent connectivity",
      severity: "medium" as const,
      affectedUsers: 12,
    },
  ];

  return (
    <div className="p-6">
      <DegradedExperienceTable devices={mockDevices} />
    </div>
  );
}
