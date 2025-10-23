import { useState } from "react";
import { Network, MapPin, AlertTriangle, Building2 } from "lucide-react";
import { EnterpriseMetricCard } from "@/components/EnterpriseMetricCard";
import { WorldMap } from "@/components/WorldMap";
import { NetworkTopology } from "@/components/NetworkTopology";
import { DegradedExperienceTable } from "@/components/DegradedExperienceTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

interface BranchSite {
  id: string;
  name: string;
  switches: number;
  accessPoints: number;
  status: "healthy" | "degraded" | "critical";
  incidents: number;
}

const branchSites: BranchSite[] = [
  { id: "1", name: "Santa Clara", switches: 5, accessPoints: 12, status: "healthy", incidents: 0 },
  { id: "2", name: "New York", switches: 8, accessPoints: 18, status: "healthy", incidents: 0 },
  { id: "3", name: "Austin", switches: 4, accessPoints: 10, status: "degraded", incidents: 2 },
  { id: "4", name: "Seattle", switches: 6, accessPoints: 14, status: "healthy", incidents: 0 },
  { id: "5", name: "London", switches: 7, accessPoints: 15, status: "healthy", incidents: 0 },
  { id: "6", name: "Tokyo", switches: 9, accessPoints: 20, status: "critical", incidents: 5 },
  { id: "7", name: "Singapore", switches: 5, accessPoints: 11, status: "healthy", incidents: 0 },
  { id: "8", name: "Sydney", switches: 4, accessPoints: 9, status: "degraded", incidents: 1 },
  { id: "9", name: "Mumbai", switches: 6, accessPoints: 13, status: "healthy", incidents: 0 },
  { id: "10", name: "Frankfurt", switches: 5, accessPoints: 12, status: "healthy", incidents: 0 },
];

export default function Dashboard() {
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  
  const selectedBranchData = selectedBranch 
    ? branchSites.find(b => b.id === selectedBranch)
    : null;
  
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

  const filteredDegradedDevices = selectedBranchData
    ? degradedDevices.filter(device => 
        device.location.startsWith(selectedBranchData.name)
      )
    : degradedDevices;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">
            {selectedBranchData ? `${selectedBranchData.name} Branch` : "Overview"}
          </h1>
          <p className="text-muted-foreground">
            {selectedBranchData 
              ? `Branch site infrastructure monitoring and management`
              : `Enterprise LAN infrastructure monitoring and management`
            }
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Select 
            value={selectedBranch || "enterprise"} 
            onValueChange={(value) => setSelectedBranch(value === "enterprise" ? null : value)}
          >
            <SelectTrigger className="w-[200px]" data-testid="select-branch-filter">
              <Building2 className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Select branch site" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="enterprise" data-testid="option-enterprise">
                Enterprise View
              </SelectItem>
              {branchSites.map(site => (
                <SelectItem 
                  key={site.id} 
                  value={site.id}
                  data-testid={`option-branch-${site.id}`}
                >
                  {site.name}
                  {site.incidents > 0 && ` (${site.incidents} incident${site.incidents > 1 ? 's' : ''})`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {selectedBranch && (
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setSelectedBranch(null)}
              data-testid="button-clear-filter"
            >
              Clear Filter
            </Button>
          )}
        </div>
      </div>

      <div className="max-w-md">
        <EnterpriseMetricCard
          title="LAN Devices"
          subtitle={selectedBranchData ? selectedBranchData.name : "Enterprise-wide"}
          value={selectedBranchData 
            ? (selectedBranchData.switches + selectedBranchData.accessPoints).toString()
            : "234"
          }
          icon={Network}
          deviceBreakdown={{
            switches: selectedBranchData ? selectedBranchData.switches : 87,
            accessPoints: selectedBranchData ? selectedBranchData.accessPoints : 147,
          }}
          incidents={selectedBranchData?.incidents}
          testId="metric-lan-devices"
        />
      </div>

      <Tabs defaultValue="map" className="space-y-4">
        <TabsList>
          <TabsTrigger value="map" data-testid="tab-map">
            {selectedBranchData ? "Network Topology" : "Network Map"}
          </TabsTrigger>
          <TabsTrigger value="degraded" data-testid="tab-degraded">
            Degraded Experience
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="map" className="space-y-4">
          {selectedBranchData ? (
            <NetworkTopology
              branchName={selectedBranchData.name}
              switches={selectedBranchData.switches}
              accessPoints={selectedBranchData.accessPoints}
              status={selectedBranchData.status}
            />
          ) : (
            <WorldMap />
          )}
        </TabsContent>

        <TabsContent value="degraded" className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold mb-4">
              Devices with Degraded Performance
              {selectedBranchData && ` - ${selectedBranchData.name}`}
            </h2>
            {filteredDegradedDevices.length > 0 ? (
              <DegradedExperienceTable devices={filteredDegradedDevices} />
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No degraded devices found{selectedBranchData && ` in ${selectedBranchData.name}`}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
