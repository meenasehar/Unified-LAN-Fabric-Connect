import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lightbulb, CheckCircle2, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface NextStepsRecommendationsProps {
  steps?: any[];
  summary?: string;
}

export function NextStepsRecommendations({ steps, summary }: NextStepsRecommendationsProps) {
  if (!steps || steps.length === 0) return null;

  // Extract recommendations from completed steps
  const completedSteps = steps.filter(step => step.status === "completed");
  const hasErrors = steps.some(step => step.status === "error");

  return (
    <Card data-testid="next-steps-recommendations">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-ai-accent" />
          <CardTitle className="text-base">Next Steps & Recommendations</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasErrors && (
          <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20">
            <div className="flex items-start gap-2">
              <div className="text-destructive mt-0.5">⚠️</div>
              <div className="flex-1">
                <p className="text-sm font-medium text-destructive">Action Required</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Some operations encountered errors. Review the error details above and retry or adjust your request.
                </p>
              </div>
            </div>
          </div>
        )}

        {!hasErrors && completedSteps.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-ai-accent">
              <CheckCircle2 className="h-4 w-4" />
              <span>Operation Completed Successfully</span>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Consider these next steps to optimize your network configuration:
              </p>

              <ul className="space-y-2">
                <li className="flex items-start gap-2 text-sm">
                  <ArrowRight className="h-4 w-4 text-ai-accent mt-0.5 flex-shrink-0" />
                  <span>Verify the changes are reflected in your network dashboard</span>
                </li>
                <li className="flex items-start gap-2 text-sm">
                  <ArrowRight className="h-4 w-4 text-ai-accent mt-0.5 flex-shrink-0" />
                  <span>Test connectivity from client devices to ensure proper VLAN assignment</span>
                </li>
                <li className="flex items-start gap-2 text-sm">
                  <ArrowRight className="h-4 w-4 text-ai-accent mt-0.5 flex-shrink-0" />
                  <span>Review security settings to ensure they align with your organization's policies</span>
                </li>
                <li className="flex items-start gap-2 text-sm">
                  <ArrowRight className="h-4 w-4 text-ai-accent mt-0.5 flex-shrink-0" />
                  <span>Document the configuration changes for your network inventory</span>
                </li>
              </ul>
            </div>

            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground italic">
                💡 Pro tip: Use the query history below to review past operations and track configuration changes over time.
              </p>
            </div>
          </div>
        )}

        {!hasErrors && completedSteps.length === 0 && steps.length > 0 && (
          <div className="p-3 rounded-md bg-muted">
            <p className="text-sm text-muted-foreground">
              Operation in progress. Recommendations will appear once the operation completes.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
