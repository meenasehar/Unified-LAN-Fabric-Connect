import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface RemediationAction {
  deviceId: string;
  deviceName: string;
  currentConfig: string;
  proposedConfig: string;
  vendor: string;
}

interface RemediationConfirmationProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  incidentTitle: string;
  actions: RemediationAction[];
  riskLevel: "low" | "medium" | "high";
  confidenceScore: number;
  isExecuting?: boolean;
}

export function RemediationConfirmationModal({
  open,
  onClose,
  onConfirm,
  incidentTitle,
  actions,
  riskLevel,
  confidenceScore,
  isExecuting = false
}: RemediationConfirmationProps) {
  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "low": return "text-chart-1";
      case "medium": return "text-chart-3";
      case "high": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  const getRiskBadgeVariant = (risk: string) => {
    switch (risk) {
      case "low": return "default";
      case "medium": return "secondary";
      case "high": return "destructive";
      default: return "outline";
    }
  };

  const getConfidenceColor = () => {
    if (confidenceScore >= 90) return "text-chart-1";
    if (confidenceScore >= 70) return "text-chart-3";
    return "text-destructive";
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl" data-testid="remediation-confirmation-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Auto-Remediation Confirmation</span>
          </DialogTitle>
          <DialogDescription>
            Review the proposed changes before applying the remediation
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Incident Info */}
          <div className="rounded-md bg-muted/30 p-3">
            <h4 className="text-sm font-semibold mb-1">Incident</h4>
            <p className="text-sm text-muted-foreground">{incidentTitle}</p>
          </div>

          {/* Risk & Confidence Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-md border border-border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Risk Level</span>
                <Badge variant={getRiskBadgeVariant(riskLevel)} className="capitalize">
                  {riskLevel}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                {riskLevel === "low" ? (
                  <CheckCircle2 className="h-4 w-4 text-chart-1" />
                ) : riskLevel === "medium" ? (
                  <Info className="h-4 w-4 text-chart-3" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                )}
                <span className={`text-xs ${getRiskColor(riskLevel)}`}>
                  {riskLevel === "low" && "Minimal impact, safe to apply"}
                  {riskLevel === "medium" && "Moderate impact, review carefully"}
                  {riskLevel === "high" && "Significant impact, proceed with caution"}
                </span>
              </div>
            </div>

            <div className="rounded-md border border-border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">AI Confidence</span>
                <span className={`text-sm font-semibold ${getConfidenceColor()}`}>
                  {confidenceScore}%
                </span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full ${confidenceScore >= 90 ? 'bg-chart-1' : confidenceScore >= 70 ? 'bg-chart-3' : 'bg-destructive'}`}
                  style={{ width: `${confidenceScore}%` }}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Proposed Changes */}
          <div>
            <h4 className="text-sm font-semibold mb-3">
              Proposed Changes ({actions.length} {actions.length === 1 ? 'device' : 'devices'})
            </h4>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
              {actions.map((action, index) => (
                <div key={index} className="rounded-md border border-border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{action.deviceName}</span>
                    <Badge variant="outline" className="text-xs">
                      {action.vendor}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <span className="text-muted-foreground">Current:</span>
                      <div className="font-mono bg-muted/50 p-2 rounded">
                        {action.currentConfig}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-muted-foreground">Proposed:</span>
                      <div className="font-mono bg-chart-1/10 p-2 rounded text-chart-1">
                        {action.proposedConfig}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isExecuting}
            data-testid="button-cancel-remediation"
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isExecuting}
            data-testid="button-confirm-remediation"
          >
            {isExecuting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isExecuting ? "Applying Changes..." : "Apply Remediation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
