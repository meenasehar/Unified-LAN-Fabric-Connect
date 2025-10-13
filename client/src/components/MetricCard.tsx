import { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  breakdown?: Array<{
    label: string;
    value: number;
  }>;
  testId?: string;
}

export function MetricCard({ title, value, icon: Icon, trend, breakdown, testId }: MetricCardProps) {
  return (
    <Card data-testid={testId}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" data-testid={`${testId}-value`}>
          {value}
        </div>
        {breakdown && (
          <div className="mt-3 space-y-1">
            {breakdown.map((item, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{item.label}</span>
                <span className="font-medium" data-testid={`${testId}-${item.label.toLowerCase().replace(/\s+/g, '-')}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        )}
        {trend && !breakdown && (
          <p
            className={`text-xs mt-1 ${
              trend.isPositive ? "text-chart-1" : "text-destructive"
            }`}
          >
            {trend.value}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
