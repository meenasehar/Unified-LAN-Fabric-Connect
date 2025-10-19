import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle, AlertCircle, Clock, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

interface LogEntry {
  id: string;
  action: string;
  status: "success" | "error" | "processing" | "pending";
  timestamp: string;
  details?: string;
}

interface AgentActivityLogProps {
  logs: LogEntry[];
}

export function AgentActivityLog({ logs }: AgentActivityLogProps) {
  const formatTimestampPST = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      const pstDate = toZonedTime(date, 'America/Los_Angeles');
      return format(pstDate, 'h:mm:ss a') + ' PST';
    } catch (error) {
      return timestamp;
    }
  };
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-chart-1" />;
      case "error":
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      case "processing":
        return <Loader2 className="h-4 w-4 text-chart-3 animate-spin" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      success: "bg-chart-1 text-white",
      error: "bg-destructive text-destructive-foreground",
      processing: "bg-chart-3 text-white",
      pending: "bg-muted text-muted-foreground",
    };
    return variants[status] || variants.pending;
  };

  // Create a unique key based on the first log's timestamp to trigger animation on new queries
  const logsKey = logs.length > 0 ? logs[0].timestamp : 'empty';

  return (
    <Card key={logsKey} className="animate-in fade-in-50 duration-300 border-2 border-primary/20">
      <CardHeader className="bg-primary/5">
        <CardTitle className="text-base">Agent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px]">
          <div className="space-y-3">
            {logs.map((log, index) => (
              <div
                key={log.id}
                className="flex items-start gap-3 p-3 rounded-md hover-elevate border border-border animate-in fade-in-50 slide-in-from-left-2"
                style={{ animationDelay: `${index * 50}ms` }}
                data-testid={`log-${log.id}`}
              >
                {getStatusIcon(log.status)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium">{log.action}</p>
                    <Badge
                      variant="secondary"
                      className={getStatusBadge(log.status)}
                    >
                      {log.status}
                    </Badge>
                  </div>
                  {log.details && (
                    <p className="text-xs text-muted-foreground">{log.details}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1 font-mono">
                    {formatTimestampPST(log.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
