import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { History, ChevronRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface HistoryItem {
  id: string;
  query: string;
  timestamp: Date;
  logs: any[];
  steps: any[];
  deviceData: any;
}

interface QueryHistoryProps {
  history: HistoryItem[];
  onSelectHistory: (item: HistoryItem) => void;
}

export function QueryHistory({ history, onSelectHistory }: QueryHistoryProps) {
  if (history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4" />
            Query History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground text-center py-8">
            No query history yet. Submit a query to get started.
          </div>
        </CardContent>
      </Card>
    );
  }

  const getResultCount = (item: HistoryItem) => {
    if (Array.isArray(item.deviceData)) {
      return item.deviceData.length;
    }
    if (item.deviceData?.devices) {
      if (Array.isArray(item.deviceData.devices)) {
        return item.deviceData.devices.length;
      }
      if (item.deviceData.devices.data) {
        return item.deviceData.devices.data.length;
      }
    }
    return 0;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4" />
            Query History
          </CardTitle>
          <Badge variant="secondary" className="font-mono">
            {history.length} {history.length === 1 ? "query" : "queries"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px]">
          <div className="space-y-2">
            {history.map((item) => {
              const resultCount = getResultCount(item);
              const hasError = item.steps.some((step: any) => step.status === "error");

              return (
                <button
                  key={item.id}
                  onClick={() => onSelectHistory(item)}
                  className="w-full p-3 rounded-md border border-border hover-elevate active-elevate-2 text-left transition-colors"
                  data-testid={`history-item-${item.id}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{item.query}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {hasError ? (
                      <Badge variant="destructive" className="text-xs">Error</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        {resultCount} {resultCount === 1 ? "result" : "results"}
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      {item.steps.length} steps
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
