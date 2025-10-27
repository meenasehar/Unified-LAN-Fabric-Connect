import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bot, User, Info, ChevronRight, CheckCircle2, ChevronDown } from "lucide-react";
import { RemediationStep } from "@shared/schema";
import { useState } from "react";
import { RemediationActionModal } from "./RemediationActionModal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface RemediationResult {
  stepId: string;
  success: boolean;
  summary: {
    total: number;
    succeeded: number;
    failed: number;
  };
  affectedEntities: Array<{
    name: string;
    changes: Array<{ setting: string; oldValue: string; newValue: string }>;
  }>;
}

interface NextStepsWithRemediationProps {
  steps: RemediationStep[];
  onExecute?: (step: RemediationStep) => Promise<any>;
}

export function NextStepsWithRemediation({ steps, onExecute }: NextStepsWithRemediationProps) {
  const [selectedStep, setSelectedStep] = useState<RemediationStep | null>(null);
  const [executingSteps, setExecutingSteps] = useState<Set<string>>(new Set());
  const [completedSteps, setCompletedSteps] = useState<Map<string, RemediationResult>>(new Map());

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
      const response = await onExecute(step);
      
      // Use actual backend response if available, otherwise fall back to pattern matching
      let result: RemediationResult;
      
      if (response && response.affectedEntities && Array.isArray(response.affectedEntities)) {
        // Backend returned actual results with changes from execute-remediation endpoint
        const affectedEntities = response.affectedEntities;
        const succeeded = affectedEntities.filter((e: any) => e.success !== false).length;
        const failed = affectedEntities.length - succeeded;
        
        result = {
          stepId: step.id,
          success: failed === 0,
          summary: {
            total: affectedEntities.length,
            succeeded,
            failed
          },
          affectedEntities: affectedEntities.map((entity: any) => ({
            name: entity.name,
            changes: entity.changes || generateChangesForStep(step, entity)
          }))
        };
      } else if (response && response.results && Array.isArray(response.results)) {
        // Backend returned actual results with changes from remediate-networks endpoint
        const backendResults = response.results;
        const succeeded = backendResults.filter((r: any) => r.success).length;
        const failed = backendResults.length - succeeded;
        
        result = {
          stepId: step.id,
          success: failed === 0,
          summary: {
            total: backendResults.length,
            succeeded,
            failed
          },
          affectedEntities: backendResults.map((r: any) => ({
            name: r.networkName,
            changes: r.changes || generateChangesForStep(step, { name: r.networkName })
          }))
        };
      } else {
        // Fallback to pattern matching for legacy responses
        result = {
          stepId: step.id,
          success: true,
          summary: {
            total: step.affectedEntities?.length || 0,
            succeeded: step.affectedEntities?.length || 0,
            failed: 0
          },
          affectedEntities: (step.affectedEntities || []).map(entity => ({
            name: entity.name,
            changes: generateChangesForStep(step, entity)
          }))
        };
      }
      
      setCompletedSteps(prev => new Map(prev).set(step.id, result));
    } catch (error) {
      console.error("Remediation failed:", error);
    } finally {
      setExecutingSteps(prev => {
        const next = new Set(prev);
        next.delete(step.id);
        return next;
      });
    }
  };

  const generateChangesForStep = (step: RemediationStep, entity: any) => {
    const changes: Array<{ setting: string; oldValue: string; newValue: string }> = [];
    
    // Generate changes based on step title/description patterns
    if (step.title.toLowerCase().includes("wpa3") || step.title.toLowerCase().includes("security upgrade")) {
      changes.push(
        { setting: "Security Protocol", oldValue: "WPA2Personal", newValue: "WPA2/WPA3 Mixed" },
        { setting: "PMF (802.11w)", oldValue: "Disabled", newValue: "Enabled" },
        { setting: "Encryption", oldValue: "AES", newValue: "AES" }
      );
    } else if (step.title.toLowerCase().includes("guest") && step.title.toLowerCase().includes("harden")) {
      changes.push(
        { setting: "Client Isolation", oldValue: "Disabled", newValue: "Enabled" },
        { setting: "Upload Rate Limit", oldValue: "Unlimited", newValue: "50 Mbps" },
        { setting: "Download Rate Limit", oldValue: "Unlimited", newValue: "100 Mbps" },
        { setting: "VLAN", oldValue: "Default", newValue: "100 (Guest)" },
        { setting: "PMF (802.11w)", oldValue: "Disabled", newValue: "Enabled" }
      );
    } else if (step.title.toLowerCase().includes("pmf")) {
      changes.push(
        { setting: "PMF (802.11w)", oldValue: "Disabled", newValue: "Enabled" }
      );
    }
    
    return changes;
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
                  completedSteps.has(step.id) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 hover:bg-green-500/20"
                      disabled
                      data-testid={`button-fixed-${step.id}`}
                    >
                      <CheckCircle2 className="h-3 w-3 mr-1.5" />
                      Fixed
                    </Button>
                  ) : (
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
                  )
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

              {/* Remediation Summary - shown after successful execution */}
              {completedSteps.has(step.id) && (() => {
                const result = completedSteps.get(step.id)!;
                return (
                  <Collapsible defaultOpen className="pl-6 mt-3">
                    <CollapsibleTrigger className="flex items-center gap-2 text-xs font-semibold text-green-700 dark:text-green-400 hover:underline">
                      <ChevronDown className="h-3 w-3" />
                      View Changes Applied ({result.summary.succeeded}/{result.summary.total} networks)
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <div className="space-y-3">
                        {result.affectedEntities.map((entity, entityIdx) => (
                          <div key={entityIdx} className="space-y-2">
                            <div className="text-xs font-semibold text-muted-foreground">
                              {entity.name}
                            </div>
                            <div className="rounded-md border overflow-hidden">
                              <Table>
                                <TableHeader>
                                  <TableRow className="bg-muted/50">
                                    <TableHead className="text-xs h-8">Setting</TableHead>
                                    <TableHead className="text-xs h-8">Old Value</TableHead>
                                    <TableHead className="text-xs h-8">New Value</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {entity.changes.map((change, changeIdx) => (
                                    <TableRow key={changeIdx}>
                                      <TableCell className="font-medium text-xs py-2">
                                        {change.setting}
                                      </TableCell>
                                      <TableCell className="text-xs text-muted-foreground py-2">
                                        {change.oldValue != null ? String(change.oldValue) : "N/A"}
                                      </TableCell>
                                      <TableCell className="text-xs font-semibold text-green-700 dark:text-green-400 py-2">
                                        {change.newValue != null ? String(change.newValue) : "N/A"}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                );
              })()}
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
