import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Shield, AlertTriangle, Bot } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface SecurityGap {
  id: string;
  vendor: string;
  networkName: string;
  networkId: string;
  severity: "critical" | "high" | "medium" | "low";
  gap: string;
  recommendation: string;
  affectedDeviceCount: number;
  remediable: boolean;
}

interface SecurityGapTableProps {
  gaps: SecurityGap[];
  onRemediate?: (gap: SecurityGap) => void;
}

export function SecurityGapTable({ gaps, onRemediate }: SecurityGapTableProps) {
  if (!gaps || gaps.length === 0) return null;

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-destructive text-destructive-foreground";
      case "high":
        return "bg-orange-500 text-white";
      case "medium":
        return "bg-yellow-500 text-black";
      case "low":
        return "bg-blue-500 text-white";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getVendorBadge = (vendor: string) => {
    const colors: Record<string, string> = {
      "Ruckus": "bg-orange-600 text-white",
      "Meraki": "bg-green-600 text-white",
      "Aruba": "bg-blue-600 text-white",
    };
    return colors[vendor] || "bg-gray-600 text-white";
  };

  return (
    <Card className="border-orange-500/30" data-testid="security-gap-table">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-orange-500" />
            <CardTitle className="text-base">Security Gaps Identified</CardTitle>
          </div>
          <Badge variant="secondary" className="font-mono">
            {gaps.length} {gaps.length === 1 ? "issue" : "issues"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">Vendor</TableHead>
                <TableHead>Network</TableHead>
                <TableHead className="w-[100px]">Severity</TableHead>
                <TableHead>Security Gap</TableHead>
                <TableHead>Recommendation</TableHead>
                <TableHead className="w-[140px] text-center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {gaps.map((gap) => (
                <TableRow key={gap.id} data-testid={`security-gap-${gap.id}`}>
                  <TableCell>
                    <Badge className={getVendorBadge(gap.vendor)}>
                      {gap.vendor}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium text-sm">{gap.networkName}</div>
                      <div className="text-xs text-muted-foreground">
                        {gap.affectedDeviceCount} {gap.affectedDeviceCount === 1 ? 'device' : 'devices'}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getSeverityColor(gap.severity)}>
                      {gap.severity.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{gap.gap}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{gap.recommendation}</TableCell>
                  <TableCell className="text-center">
                    {gap.remediable ? (
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => onRemediate?.(gap)}
                        data-testid={`button-remediate-${gap.id}`}
                        className="gap-2"
                      >
                        <Bot className="h-3 w-3" />
                        Auto-Remediate
                      </Button>
                    ) : (
                      <Badge variant="secondary" className="cursor-not-allowed">
                        Manual Fix
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
