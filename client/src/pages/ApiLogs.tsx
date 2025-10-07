import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export default function ApiLogs() {
  const [searchQuery, setSearchQuery] = useState("");

  const mockApiCalls = [
    {
      id: "1",
      endpoint: "/api/ruckus/validate-serial",
      method: "POST",
      status: "success",
      duration: "245ms",
      timestamp: "2024-10-07 14:23:15",
    },
    {
      id: "2",
      endpoint: "/api/ruckus/venues/identify",
      method: "GET",
      status: "success",
      duration: "189ms",
      timestamp: "2024-10-07 14:23:18",
    },
    {
      id: "3",
      endpoint: "/api/ruckus/devices/assign",
      method: "POST",
      status: "success",
      duration: "312ms",
      timestamp: "2024-10-07 14:23:22",
    },
    {
      id: "4",
      endpoint: "/api/ruckus/devices/configure",
      method: "PATCH",
      status: "processing",
      duration: "—",
      timestamp: "2024-10-07 14:23:25",
    },
    {
      id: "5",
      endpoint: "/api/scm/topology/update",
      method: "PUT",
      status: "error",
      duration: "523ms",
      timestamp: "2024-10-07 14:20:10",
    },
  ];

  const filteredLogs = mockApiCalls.filter(
    (log) =>
      log.endpoint.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.method.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      success: "bg-chart-1 text-white",
      error: "bg-destructive text-destructive-foreground",
      processing: "bg-chart-3 text-white",
    };
    return variants[status] || "bg-muted text-muted-foreground";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          API Logs
        </h1>
        <p className="text-muted-foreground">
          Monitor and debug API interactions with LAN controllers
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search API logs..."
          className="pl-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-testid="input-search-logs"
        />
      </div>

      <div className="rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Endpoint</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.map((log) => (
              <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                <TableCell className="font-mono text-sm">{log.endpoint}</TableCell>
                <TableCell>
                  <Badge variant="outline">{log.method}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className={getStatusBadge(log.status)}>
                    {log.status}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-sm">{log.duration}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {log.timestamp}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
