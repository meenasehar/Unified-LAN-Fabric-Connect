import { Badge } from "@/components/ui/badge";

interface DeviceStatusBadgeProps {
  status: "online" | "offline" | "pending" | "error";
  testId?: string;
}

export function DeviceStatusBadge({ status, testId }: DeviceStatusBadgeProps) {
  const variants: Record<string, { label: string; className: string }> = {
    online: { label: "Online", className: "bg-chart-1 text-white" },
    offline: { label: "Offline", className: "bg-muted text-muted-foreground" },
    pending: { label: "Pending", className: "bg-chart-3 text-white" },
    error: { label: "Error", className: "bg-destructive text-destructive-foreground" },
  };

  const { label, className } = variants[status] || variants.offline;

  return (
    <Badge variant="secondary" className={className} data-testid={testId}>
      {label}
    </Badge>
  );
}
