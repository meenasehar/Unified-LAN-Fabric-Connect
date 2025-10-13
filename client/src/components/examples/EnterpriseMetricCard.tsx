import { EnterpriseMetricCard } from "../EnterpriseMetricCard";
import { Network, MapPin } from "lucide-react";

export default function EnterpriseMetricCardExample() {
  return (
    <div className="p-6 grid gap-4 md:grid-cols-2">
      <EnterpriseMetricCard
        title="LAN Devices"
        subtitle="Enterprise-wide"
        value="234"
        icon={Network}
        deviceBreakdown={{
          switches: 87,
          accessPoints: 147,
        }}
        testId="metric-lan-devices"
      />
      <EnterpriseMetricCard
        title="Branch Sites"
        value={23}
        icon={MapPin}
        statusBreakdown={{
          good: 18,
          poor: 5,
        }}
        incidents={8}
        testId="metric-sites"
      />
    </div>
  );
}
