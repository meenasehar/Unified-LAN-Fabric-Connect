import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bot, User, Info, ChevronRight } from "lucide-react";
import { RemediationStep } from "@shared/schema";
import { useState } from "react";
import { RemediationActionModal } from "./RemediationActionModal";

interface NextStepsWithRemediationProps {
  steps: RemediationStep[];
  onExecute?: (step: RemediationStep) => Promise<void>;
}

export function NextStepsWithRemediation({ steps, onExecute }: NextStepsWithRemediationProps) {
  const [selectedStep, setSelectedStep] = useState<RemediationStep | null>(null);
  const [executingSteps, setExecutingSteps] = useState<Set<string>>(new Set());

  if (!steps || steps.length === 0) return null;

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

  const getRemediableIcon = (remediable: string) => {
    switch (remediable) {
      case "auto":
        return <Bot className="h-4 w-4" />;
      case "manual":
        return <User className="h-4 w-4" />;
      case "info":
        return <Info className="h-4 w-4" />;
      default:
        return <ChevronRight className="h-4 w-4" />;
    }
  };

  const getRemediableLabel = (remediable: string) => {
    switch (remediable) {
      case "auto":
        return "Auto-Remediate";
      case "manual":
        return "Manual Action Required";
      case "info":
        return "Informational";
      default:
        return "Action";
    }
  };

  const handleExecute = async (step: RemediationStep) => {
    if (step.remediable !== "auto" || !onExecute) return;

    setExecutingSteps(prev => new Set([...Array.from(prev), step.id]));
    try {
      await onExecute(step);
    } finally {
      setExecutingSteps(prev => {
        const next = new Set(prev);
        next.delete(step.id);
        return next;
      });
    }
  };

  return (
    <>
      <Card data-testid="next-steps-remediation">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Next Steps</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className="rounded-md border bg-card p-3 space-y-2"
              data-testid={`remediation-step-${step.id}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-muted-foreground">
                      {index + 1}.
                    </span>
                    <h4 className="text-sm font-semibold">{step.title}</h4>
                  </div>
                  <p className="text-sm text-muted-foreground pl-6">
                    {step.description}
                  </p>
                </div>

                {step.remediable === "auto" ? (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => setSelectedStep(step)}
                    disabled={executingSteps.has(step.id)}
                    data-testid={`button-remediate-${step.id}`}
                  >
                    <Bot className="h-3 w-3 mr-1.5" />
                    {executingSteps.has(step.id) ? "Executing..." : "Auto-Remediate"}
                  </Button>
                ) : step.remediable === "manual" ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled
                    data-testid={`button-manual-${step.id}`}
                  >
                    <User className="h-3 w-3 mr-1.5" />
                    Manual Action Required
                  </Button>
                ) : null}
              </div>

              <div className="flex items-center gap-2 pl-6 flex-wrap">
                {step.scope && (
                  <Badge variant="secondary" className="text-xs">
                    {step.scope}
                  </Badge>
                )}
                {step.riskLevel && (
                  <Badge
                    variant="outline"
                    className={`text-xs ${getRiskColor(step.riskLevel)}`}
                  >
                    {step.riskLevel.toUpperCase()} Risk
                  </Badge>
                )}
                {step.confidence !== undefined && (
                  <Badge variant="secondary" className="text-xs">
                    {step.confidence}% Confidence
                  </Badge>
                )}
                {step.vendor && (
                  <Badge variant="outline" className="text-xs">
                    {step.vendor}
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {selectedStep && (
        <RemediationActionModal
          open={!!selectedStep}
          onClose={() => setSelectedStep(null)}
          step={selectedStep}
          onConfirm={() => handleExecute(selectedStep)}
        />
      )}
    </>
  );
}
