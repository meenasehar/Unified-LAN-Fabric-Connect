import { Network, MapPin, AlertTriangle } from "lucide-react";
import { EnterpriseMetricCard } from "@/components/EnterpriseMetricCard";
import { WorldMap } from "@/components/WorldMap";
import { DegradedExperienceTable } from "@/components/DegradedExperienceTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Dashboard() {
  const degradedDevices = [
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
    {
      id: "4",
      name: "RK-AP-008-TOK",
      type: "Access Point" as const,
      location: "Tokyo - Floor 3",
      issue: "Signal degradation",
      severity: "medium" as const,
      affectedUsers: 28,
    },
    {
      id: "5",
      name: "RK-SW-002-AUS",
      type: "Switch" as const,
      location: "Austin - Floor 1",
      issue: "High CPU utilization",
      severity: "medium" as const,
      affectedUsers: 34,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          Overview
        </h1>
        <p className="text-muted-foreground">
          Enterprise LAN infrastructure monitoring and management
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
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
        <EnterpriseMetricCard
          title="Degraded Experience"
          value={5}
          icon={AlertTriangle}
          statusBreakdown={{
            good: 0,
            poor: 5,
          }}
          incidents={5}
          testId="metric-degraded"
        />
      </div>

      <Tabs defaultValue="map" className="space-y-4">
        <TabsList>
          <TabsTrigger value="map" data-testid="tab-map">
            Network Map
          </TabsTrigger>
          <TabsTrigger value="degraded" data-testid="tab-degraded">
            Degraded Experience
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="map" className="space-y-4">
          <WorldMap />
        </TabsContent>

        <TabsContent value="degraded" className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold mb-4">
              Devices with Degraded Performance
            </h2>
            <DegradedExperienceTable devices={degradedDevices} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
