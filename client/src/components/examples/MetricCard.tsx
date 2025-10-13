import { MetricCard } from "../MetricCard";
import { Network, Activity } from "lucide-react";

export default function MetricCardExample() {
  return (
    <div className="p-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
        value={8}
        icon={Activity}
        testId="metric-tasks"
      />
    </div>
  );
}
