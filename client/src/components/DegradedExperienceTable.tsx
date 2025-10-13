import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle } from "lucide-react";

interface DegradedDevice {
  id: string;
  name: string;
  type: "Switch" | "Access Point";
  location: string;
  issue: string;
  severity: "high" | "medium" | "low";
  affectedUsers?: number;
}

interface DegradedExperienceTableProps {
  devices: DegradedDevice[];
}

export function DegradedExperienceTable({ devices }: DegradedExperienceTableProps) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high": return "bg-destructive text-destructive-foreground";
      case "medium": return "bg-chart-3 text-white";
      case "low": return "bg-chart-2 text-white";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="rounded-md border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]"></TableHead>
            <TableHead>Device</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Issue</TableHead>
            <TableHead>Severity</TableHead>
            <TableHead>Affected Users</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {devices.map((device) => (
            <TableRow key={device.id} data-testid={`degraded-device-${device.id}`}>
              <TableCell>
                <AlertTriangle className="h-4 w-4 text-destructive" />
              </TableCell>
              <TableCell className="font-medium">{device.name}</TableCell>
              <TableCell>{device.type}</TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {device.location}
              </TableCell>
              <TableCell className="text-sm">{device.issue}</TableCell>
              <TableCell>
                <Badge 
                  variant="secondary" 
                  className={getSeverityColor(device.severity)}
                >
                  {device.severity}
                </Badge>
              </TableCell>
              <TableCell className="text-sm">
                {device.affectedUsers ? `${device.affectedUsers} users` : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
