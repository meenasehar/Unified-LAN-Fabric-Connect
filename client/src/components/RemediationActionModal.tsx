import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, Bot, Code } from "lucide-react";
import { RemediationStep } from "@shared/schema";
import { ScrollArea } from "@/components/ui/scroll-area";

interface RemediationActionModalProps {
  open: boolean;
  onClose: () => void;
  step: RemediationStep;
  onConfirm: () => void;
}

export function RemediationActionModal({
  open,
  onClose,
  step,
  onConfirm,
}: RemediationActionModalProps) {
  const getRiskColor = (riskLevel?: string) => {
    switch (riskLevel) {
      case "low":
        return "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20";
      case "medium":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20";
      case "high":
        return "bg-destructive/10 text-destructive border-destructive/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getRiskLabel = (riskLevel?: string) => {
    switch (riskLevel) {
      case "low":
        return "Low";
      case "medium":
        return "Medium";
      case "high":
        return "High";
      default:
        return "Unknown";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl" data-testid="remediation-action-modal">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            <DialogTitle>Auto-Remediation Confirmation</DialogTitle>
          </div>
          <DialogDescription>{step.title}</DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[500px] pr-4">
          <div className="space-y-4">
            {/* Risk Assessment */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Risk Assessment</h4>
              <div className="flex items-center gap-3">
                <Badge
                  variant="outline"
                  className={`${getRiskColor(step.riskLevel)}`}
                  data-testid="risk-level-badge"
                >
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  {getRiskLabel(step.riskLevel)} Risk
                </Badge>
                {step.confidence !== undefined && (
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-muted-foreground">AI Confidence</span>
                      <span className="font-semibold">{step.confidence}%</span>
                    </div>
                    <Progress value={step.confidence} className="h-2" />
                  </div>
                )}
              </div>
            </div>

            {/* Scope of Changes */}
            {(step.scope || (step.affectedEntities && step.affectedEntities.length > 0)) && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Scope of Changes</h4>
                {step.scope && (
                  <p className="text-sm text-muted-foreground">{step.scope}</p>
                )}
                {step.affectedEntities && step.affectedEntities.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {step.affectedEntities.map((entity, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 text-xs bg-muted/50 px-2 py-1 rounded"
                        data-testid={`affected-entity-${index}`}
                      >
                        <span className="font-mono text-muted-foreground">{entity.type || "network"}</span>
                        <span className="font-semibold">{entity.name}</span>
                        <span className="text-muted-foreground font-mono text-[10px]">({entity.id})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Description */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">What Will Be Done</h4>
              <p className="text-sm text-muted-foreground">{step.description}</p>
            </div>

            {/* API Calls */}
            {step.apiCalls && step.apiCalls.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  API Calls to Execute ({step.apiCalls.length})
                </h4>
                <div className="space-y-2">
                  {step.apiCalls.map((apiCall, index) => (
                    <div
                      key={index}
                      className="rounded-md bg-muted/50 p-3 space-y-1.5 font-mono text-xs"
                      data-testid={`api-call-${index}`}
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="font-mono">
                          {apiCall.method}
                        </Badge>
                        <code className="text-xs">{apiCall.endpoint}</code>
                      </div>
                      <p className="text-muted-foreground pl-14">{apiCall.purpose}</p>
                      {apiCall.payload && (
                        <div className="pl-14">
                          <details className="cursor-pointer">
                            <summary className="text-muted-foreground hover:text-foreground">
                              View payload
                            </summary>
                            <pre className="mt-2 text-[10px] overflow-x-auto p-2 bg-background rounded border">
                              {JSON.stringify(apiCall.payload, null, 2)}
                            </pre>
                          </details>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="button-cancel">
            Cancel
          </Button>
          <Button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            data-testid="button-confirm-remediation"
          >
            <Bot className="h-4 w-4 mr-2" />
            Execute Remediation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
