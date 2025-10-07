import { MetricCard } from "../MetricCard";
import { Activity } from "lucide-react";

export default function MetricCardExample() {
  return (
    <div className="p-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <MetricCard
        title="Active Devices"
        value={42}
        icon={Activity}
        trend={{ value: "+12% from last month", isPositive: true }}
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
