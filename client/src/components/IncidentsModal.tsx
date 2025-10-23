import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertTriangle, Clock, Wifi, Activity, Network, Bot, User } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { RemediationConfirmationModal } from "./RemediationConfirmationModal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface RemediationAction {
  deviceId: string;
  deviceName: string;
  currentConfig: string;
  proposedConfig: string;
  vendor: string;
}

interface Incident {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
  timestamp: string;
  category: string;
  remediationType: "ai" | "human" | "none";
  remediationAction?: {
    type: string;
    actions: RemediationAction[];
    riskLevel: "low" | "medium" | "high";
    confidenceScore: number;
  };
}

interface IncidentsModalProps {
  open: boolean;
  onClose: () => void;
  deviceName: string;
  deviceType: "wan" | "switch" | "access-point";
  incidents: Incident[];
}

export function IncidentsModal({ open, onClose, deviceName, deviceType, incidents }: IncidentsModalProps) {
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const { toast } = useToast();

  const getSeverityVariant = (severity: string) => {
    switch (severity) {
      case "critical": return "destructive";
      case "warning": return "secondary";
      case "info": return "default";
      default: return "outline";
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical": return <AlertTriangle className="h-4 w-4 text-destructive" />;
      case "warning": return <AlertTriangle className="h-4 w-4 text-chart-3" />;
      case "info": return <Activity className="h-4 w-4 text-chart-1" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "connectivity": return <Wifi className="h-3.5 w-3.5" />;
      case "performance": return <Activity className="h-3.5 w-3.5" />;
      case "configuration": return <Network className="h-3.5 w-3.5" />;
      default: return <AlertTriangle className="h-3.5 w-3.5" />;
    }
  };

  const handleRemediationClick = (incident: Incident) => {
    setSelectedIncident(incident);
  };

  const handleRemediationConfirm = async () => {
    if (!selectedIncident?.remediationAction) return;

    setIsExecuting(true);

    try {
      // Call remediation API
      await apiRequest("POST", "/api/remediate", {
        incidentId: selectedIncident.id,
        deviceType,
        deviceName,
        action: selectedIncident.remediationAction
      });

      toast({
        title: "Remediation Applied",
        description: `Successfully applied ${selectedIncident.remediationAction.actions.length} configuration change(s)`,
      });

      setSelectedIncident(null);
      onClose();
    } catch (error) {
      toast({
        title: "Remediation Failed",
        description: error instanceof Error ? error.message : "Failed to apply remediation",
        variant: "destructive"
      });
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl" data-testid="incidents-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Incidents for {deviceName}</span>
            <Badge variant="outline" className="ml-auto">
              {incidents.length} {incidents.length === 1 ? 'alert' : 'alerts'}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            View and manage active alerts and incidents for this device
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[60vh]">
          <div className="space-y-3 pr-4">
            {incidents.map((incident, index) => (
              <div key={incident.id}>
                <div className="rounded-md border border-border p-4 space-y-3" data-testid={`incident-${incident.id}`}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {getSeverityIcon(incident.severity)}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold leading-tight">{incident.title}</h3>
                        <Badge variant={getSeverityVariant(incident.severity)} className="shrink-0 capitalize">
                          {incident.severity}
                        </Badge>
                      </div>
                      
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {incident.description}
                      </p>
                      
                      <div className="flex items-center justify-between gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1.5">
                            {getCategoryIcon(incident.category)}
                            <span className="capitalize">{incident.category}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{incident.timestamp}</span>
                          </div>
                        </div>
                        
                        {/* Remediation Actions */}
                        {incident.remediationType === "ai" && incident.remediationAction && (
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => handleRemediationClick(incident)}
                            className="h-7 text-xs gap-1.5"
                            data-testid={`button-auto-remediate-${incident.id}`}
                          >
                            <Bot className="h-3.5 w-3.5" />
                            Auto-Remediate
                          </Button>
                        )}
                        {incident.remediationType === "human" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled
                            className="h-7 text-xs gap-1.5"
                            data-testid={`button-manual-action-${incident.id}`}
                          >
                            <User className="h-3.5 w-3.5" />
                            Manual Action Required
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                {index < incidents.length - 1 && <Separator className="my-3" />}
              </div>
            ))}
            
            {incidents.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Activity className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No incidents reported</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
      
      {/* Remediation Confirmation Modal */}
      {selectedIncident?.remediationAction && (
        <RemediationConfirmationModal
          open={!!selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onConfirm={handleRemediationConfirm}
          incidentTitle={selectedIncident.title}
          actions={selectedIncident.remediationAction.actions}
          riskLevel={selectedIncident.remediationAction.riskLevel}
          confidenceScore={selectedIncident.remediationAction.confidenceScore}
          isExecuting={isExecuting}
        />
      )}
    </Dialog>
  );
}

// Mock incident data generator
export function generateMockIncidents(deviceType: "wan" | "switch" | "access-point", deviceName: string, incidentCount: number): Incident[] {
  const now = new Date();
  
  const wirelessIncidents: Incident[] = [
    {
      id: "inc-ap-1",
      severity: "critical",
      title: "Weak Security Protocol (WPA2)",
      description: "Access point is configured with WPA2-PSK which is vulnerable to known attacks. WPA3 is recommended for enhanced security.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 12 * 60 * 1000)),
      category: "configuration",
      remediationType: "ai",
      remediationAction: {
        type: "update_security",
        actions: [{
          deviceId: deviceName.replace(/ /g, '_'),
          deviceName,
          currentConfig: "Security: WPA2-PSK",
          proposedConfig: "Security: WPA3-SAE",
          vendor: "Meraki"
        }],
        riskLevel: "low",
        confidenceScore: 95
      }
    },
    {
      id: "inc-ap-2",
      severity: "critical",
      title: "Radio Interface Offline",
      description: "The 5GHz radio interface has gone offline unexpectedly. No clients can connect to this frequency band.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 25 * 60 * 1000)),
      category: "connectivity",
      remediationType: "human",
    },
    {
      id: "inc-ap-3",
      severity: "warning",
      title: "Suboptimal Channel Configuration",
      description: "Access point is on channel 36 with high interference. Automated channel optimization can improve performance.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 45 * 60 * 1000)),
      category: "performance",
      remediationType: "ai",
      remediationAction: {
        type: "optimize_channel",
        actions: [{
          deviceId: deviceName.replace(/ /g, '_'),
          deviceName,
          currentConfig: "5GHz Channel: 36 (High Interference)",
          proposedConfig: "5GHz Channel: 149 (Clean)",
          vendor: "Ruckus"
        }],
        riskLevel: "low",
        confidenceScore: 88
      }
    },
    {
      id: "inc-ap-4",
      severity: "warning",
      title: "Channel Interference",
      description: "Detected high interference on channel 36. Performance degradation expected for clients on this channel.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 2 * 60 * 60 * 1000)),
      category: "performance",
      remediationType: "human"
    },
    {
      id: "inc-ap-5",
      severity: "info",
      title: "Firmware Update Available",
      description: "A new firmware version (v28.6.1) is available for this access point with security improvements.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 3 * 60 * 60 * 1000)),
      category: "configuration",
      remediationType: "none"
    }
  ];
  
  const switchIncidents: Incident[] = [
    {
      id: "inc-sw-1",
      severity: "critical",
      title: "Port 24 Link Down",
      description: "Uplink port 24 (10GbE) has gone down. This port connects to the distribution switch and affects connectivity for all downstream devices.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 8 * 60 * 1000)),
      category: "connectivity",
      remediationType: "human"
    },
    {
      id: "inc-sw-2",
      severity: "warning",
      title: "Spanning Tree Misconfiguration",
      description: "STP topology has suboptimal root bridge placement causing inefficient traffic paths.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 35 * 60 * 1000)),
      category: "configuration",
      remediationType: "ai",
      remediationAction: {
        type: "optimize_stp",
        actions: [{
          deviceId: deviceName.replace(/ /g, '_'),
          deviceName,
          currentConfig: "STP Priority: 32768 (Default)",
          proposedConfig: "STP Priority: 4096 (Root Bridge)",
          vendor: "HP"
        }],
        riskLevel: "medium",
        confidenceScore: 82
      }
    },
    {
      id: "inc-sw-3",
      severity: "warning",
      title: "Power Supply Redundancy Lost",
      description: "Secondary power supply is not responding. Switch is operating on single power supply only.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 90 * 60 * 1000)),
      category: "configuration",
      remediationType: "human"
    },
    {
      id: "inc-sw-4",
      severity: "info",
      title: "VLAN Configuration Change",
      description: "VLAN 100 was added to trunk ports 1-12. Configuration backup created automatically.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 4 * 60 * 60 * 1000)),
      category: "configuration",
      remediationType: "none"
    }
  ];
  
  const wanIncidents: Incident[] = [
    {
      id: "inc-wan-1",
      severity: "critical",
      title: "Primary Link Failure",
      description: "Primary WAN link to MPLS network has failed. Traffic is being routed through secondary broadband connection.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 20 * 60 * 1000)),
      category: "connectivity",
      remediationType: "human"
    },
    {
      id: "inc-wan-2",
      severity: "warning",
      title: "Suboptimal QoS Policy",
      description: "Quality of Service policy not optimized for current traffic patterns. Voice quality may be affected.",
      timestamp: formatTimeAgo(new Date(now.getTime() - 55 * 60 * 1000)),
      category: "configuration",
      remediationType: "ai",
      remediationAction: {
        type: "optimize_qos",
        actions: [{
          deviceId: deviceName.replace(/ /g, '_'),
          deviceName,
          currentConfig: "QoS: Best Effort (Default)",
          proposedConfig: "QoS: Voice Priority + Application-Aware",
          vendor: "Prisma SD-WAN"
        }],
        riskLevel: "low",
        confidenceScore: 91
      }
    }
  ];
  
  let sourceIncidents: Incident[];
  if (deviceType === "access-point") {
    sourceIncidents = wirelessIncidents;
  } else if (deviceType === "switch") {
    sourceIncidents = switchIncidents;
  } else {
    sourceIncidents = wanIncidents;
  }
  
  return sourceIncidents.slice(0, incidentCount);
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}
