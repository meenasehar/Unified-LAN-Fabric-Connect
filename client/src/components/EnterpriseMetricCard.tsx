import { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface EnterpriseMetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  statusBreakdown?: {
    good: number;
    fair?: number;
    poor: number;
  };
  deviceBreakdown?: {
    switches: number;
    accessPoints: number;
  };
  incidents?: number;
  testId?: string;
}

export function EnterpriseMetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  statusBreakdown,
  deviceBreakdown,
  incidents,
  testId,
}: EnterpriseMetricCardProps) {
  return (
    <Card data-testid={testId}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
        </div>
        {incidents !== undefined && incidents > 0 && (
          <div className="bg-destructive text-destructive-foreground px-2 py-1 rounded text-xs font-semibold">
            {incidents} Incident{incidents !== 1 ? 's' : ''}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold mb-3" data-testid={`${testId}-value`}>
          {value}
        </div>
        
        {deviceBreakdown && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Switches</span>
              <span className="font-medium">{deviceBreakdown.switches}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Access Points</span>
              <span className="font-medium">{deviceBreakdown.accessPoints}</span>
            </div>
          </div>
        )}

        {statusBreakdown && (
          <div className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-chart-1">{statusBreakdown.good} Good</span>
              {statusBreakdown.fair !== undefined && (
                <span className="text-chart-3">{statusBreakdown.fair} Fair</span>
              )}
              <span className="text-muted-foreground">{statusBreakdown.poor} Poor</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
