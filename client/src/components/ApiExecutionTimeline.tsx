import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Circle, XCircle } from "lucide-react";

interface Step {
  id: string;
  label: string;
  status: "completed" | "current" | "pending" | "error";
  errorReason?: string;
}

interface ApiExecutionTimelineProps {
  steps: Step[];
}

export function ApiExecutionTimeline({ steps }: ApiExecutionTimelineProps) {
  const getStepIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-5 w-5 text-chart-1" />;
      case "error":
        return <XCircle className="h-5 w-5 text-destructive" />;
      case "current":
        return (
          <div className="h-5 w-5 rounded-full border-2 border-primary bg-primary/20" />
        );
      default:
        return <Circle className="h-5 w-5 text-muted-foreground" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">API Execution Steps</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-start gap-3">
              <div className="relative">
                {getStepIcon(step.status)}
                {index < steps.length - 1 && (
                  <div className="absolute top-6 left-1/2 w-0.5 h-8 -translate-x-1/2 bg-border" />
                )}
              </div>
              <div className="flex-1 pt-0.5">
                <p
                  className={`text-sm ${
                    step.status === "current"
                      ? "font-semibold"
                      : step.status === "pending"
                      ? "text-muted-foreground"
                      : step.status === "error"
                      ? "text-destructive"
                      : ""
                  }`}
                  data-testid={`step-${step.id}`}
                >
                  {step.label}
                </p>
                {step.status === "error" && step.errorReason && (
                  <p className="text-xs text-muted-foreground mt-1" data-testid={`step-${step.id}-error`}>
                    {step.errorReason}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
