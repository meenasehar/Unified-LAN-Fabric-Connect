import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertTriangle, CheckCircle, Shield, Bot } from "lucide-react";
import type { SecurityGap } from "./SecurityGapTable";

interface NetworkRemediationModalProps {
  isOpen: boolean;
  onClose: () => void;
  securityGap: SecurityGap | null;
  deviceData: any;
  onRemediate: (gap: SecurityGap, selectedNetworkIds: string[]) => Promise<void>;
}

export function NetworkRemediationModal({
  isOpen,
  onClose,
  securityGap,
  deviceData,
  onRemediate
}: NetworkRemediationModalProps) {
  const [selectedNetworkIds, setSelectedNetworkIds] = useState<string[]>([]);
  const [isExecuting, setIsExecuting] = useState(false);

  if (!securityGap || !deviceData) return null;

  // Extract affected networks from device data
  const getAffectedNetworks = () => {
    const networks: any[] = [];
    
    if (deviceData.multiVendor && deviceData.vendors) {
      const vendorData = deviceData.vendors[securityGap.vendor];
      if (Array.isArray(vendorData)) {
        // Filter networks matching the same security gap criteria
        vendorData.forEach((item: any) => {
          if (Array.isArray(item)) {
            item.forEach((network: any) => {
              if (shouldIncludeNetwork(network)) {
                networks.push({
                  ...network,
                  vendor: securityGap.vendor
                });
              }
            });
          } else if (shouldIncludeNetwork(item)) {
            networks.push({
              ...item,
              vendor: securityGap.vendor
            });
          }
        });
      }
    }
    
    return networks;
  };

  const shouldIncludeNetwork = (network: any) => {
    const authMode = network.authMode || network.encryption?.method || "";
    
    // Check if network matches the security gap criteria
    if (securityGap.gap.includes("WPA2")) {
      return authMode.toLowerCase().includes("psk") && !authMode.toLowerCase().includes("wpa3");
    }
    if (securityGap.gap.includes("Open")) {
      return authMode.toLowerCase() === "open" || authMode === "open-auth";
    }
    if (securityGap.gap.includes("802.11w")) {
      return network.dot11w && !network.dot11w.enabled && authMode.toLowerCase().includes("psk");
    }
    return false;
  };

  const affectedNetworks = getAffectedNetworks();

  // Initialize selection with all networks
  useState(() => {
    if (affectedNetworks.length > 0 && selectedNetworkIds.length === 0) {
      setSelectedNetworkIds(affectedNetworks.map((n: any) => n.id || n.number?.toString()));
    }
  });

  const handleToggleNetwork = (networkId: string) => {
    setSelectedNetworkIds(prev =>
      prev.includes(networkId)
        ? prev.filter(id => id !== networkId)
        : [...prev, networkId]
    );
  };

  const handleSelectAll = () => {
    setSelectedNetworkIds(affectedNetworks.map((n: any) => n.id || n.number?.toString()));
  };

  const handleDeselectAll = () => {
    setSelectedNetworkIds([]);
  };

  const handleApplyRemediation = async () => {
    if (selectedNetworkIds.length === 0) return;

    setIsExecuting(true);
    try {
      await onRemediate(securityGap, selectedNetworkIds);
      onClose();
    } catch (error) {
      console.error("Remediation failed:", error);
    } finally {
      setIsExecuting(false);
    }
  };

  const getRiskLevelInfo = () => {
    switch (securityGap.severity) {
      case "critical":
        return { level: "High", color: "bg-destructive text-destructive-foreground", description: "Critical security vulnerability" };
      case "high":
        return { level: "Medium", color: "bg-orange-500 text-white", description: "Significant security risk" };
      case "medium":
        return { level: "Low", color: "bg-yellow-500 text-black", description: "Minor security improvement" };
      default:
        return { level: "Low", color: "bg-blue-500 text-white", description: "Preventative measure" };
    }
  };

  const riskInfo = getRiskLevelInfo();
  const aiConfidence = 95; // High confidence for automated security upgrades

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col" data-testid="network-remediation-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-ai-accent" />
            Auto-Remediation Confirmation
          </DialogTitle>
          <p className="text-sm text-muted-foreground mt-2">
            Review the proposed security configuration changes before applying
          </p>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-6">
            {/* Security Gap Info */}
            <div>
              <h3 className="text-sm font-semibold mb-2">Security Issue</h3>
              <div className="p-4 rounded-md border border-orange-500/30 bg-orange-500/5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-medium">{securityGap.gap}</p>
                    <p className="text-sm text-muted-foreground mt-1">{securityGap.recommendation}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Risk Level */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold mb-2">Risk Level</h3>
                <div className="space-y-2">
                  <Badge className={riskInfo.color}>{riskInfo.level}</Badge>
                  <p className="text-sm text-muted-foreground">
                    <CheckCircle className="h-3 w-3 inline mr-1 text-chart-1" />
                    {riskInfo.description}
                  </p>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold mb-2">AI Confidence</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-semibold text-ai-accent">{aiConfidence}%</span>
                  </div>
                  <Progress value={aiConfidence} className="h-2" />
                </div>
              </div>
            </div>

            {/* Configuration Changes */}
            <div>
              <h3 className="text-sm font-semibold mb-2">Proposed Configuration Change</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-md bg-muted/50 border">
                  <div className="text-xs text-muted-foreground mb-1">Current</div>
                  <code className="text-sm font-mono">{securityGap.currentConfig || "N/A"}</code>
                </div>
                <div className="p-3 rounded-md bg-green-500/10 border border-green-500/30">
                  <div className="text-xs text-muted-foreground mb-1">Proposed</div>
                  <code className="text-sm font-mono text-green-600 dark:text-green-400">
                    {securityGap.proposedConfig || "N/A"}
                  </code>
                </div>
              </div>
            </div>

            {/* Network Selection */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold">
                  Select Networks ({selectedNetworkIds.length} of {affectedNetworks.length})
                </h3>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                    disabled={selectedNetworkIds.length === affectedNetworks.length}
                  >
                    Select All
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeselectAll}
                    disabled={selectedNetworkIds.length === 0}
                  >
                    Deselect All
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                {affectedNetworks.map((network: any, index: number) => {
                  const networkId = network.id || network.number?.toString() || `${index}`;
                  const networkName = network.name || network.ssid || `Network ${network.number || index}`;
                  const isSelected = selectedNetworkIds.includes(networkId);

                  return (
                    <div
                      key={networkId}
                      className={`p-3 rounded-md border cursor-pointer hover-elevate ${
                        isSelected ? "border-primary bg-primary/5" : "border-border"
                      }`}
                      onClick={() => handleToggleNetwork(networkId)}
                      data-testid={`network-checkbox-${networkId}`}
                    >
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleToggleNetwork(networkId)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{networkName}</span>
                            <Badge variant="secondary" className="text-xs">
                              {network.vendor || securityGap.vendor}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            Current: {securityGap?.currentConfig || network.authMode || network.encryption?.method || "Unknown"}
                          </div>
                        </div>
                        {isSelected && (
                          <Shield className="h-4 w-4 text-primary" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="border-t pt-4">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isExecuting}
            data-testid="button-cancel-remediation"
          >
            Cancel
          </Button>
          <Button
            onClick={handleApplyRemediation}
            disabled={selectedNetworkIds.length === 0 || isExecuting}
            data-testid="button-confirm-network-remediation"
          >
            {isExecuting ? "Applying Changes..." : `Apply to ${selectedNetworkIds.length} Network${selectedNetworkIds.length !== 1 ? 's' : ''}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
