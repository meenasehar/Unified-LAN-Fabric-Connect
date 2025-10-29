import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Brain, Lightbulb, CheckCircle, AlertCircle, Clock, Loader2, Circle, XCircle } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

interface LogEntry {
  id: string;
  action: string;
  status: "success" | "error" | "processing" | "pending";
  timestamp: string;
  details?: string;
}

interface Step {
  id: string;
  label: string;
  status: "completed" | "current" | "pending" | "error";
  errorReason?: string;
}

interface AiResultsAccordionProps {
  analysis?: string;
  steps?: Step[];
  logs?: LogEntry[];
}

export function AiResultsAccordion({ analysis, steps = [], logs = [] }: AiResultsAccordionProps) {
  if (!analysis && steps.length === 0 && logs.length === 0) return null;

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

  const getStepIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-5 w-5 text-chart-1" />;
      case "error":
        return <XCircle className="h-5 w-5 text-destructive" />;
      case "current":
        return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />;
      default:
        return <Circle className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const logsKey = logs.length > 0 ? logs[0].timestamp : 'empty';

  return (
    <Accordion type="multiple" defaultValue={[]} className="space-y-4" data-testid="ai-results-accordion">
      {/* AI Analysis & Insights */}
      {analysis && (
        <AccordionItem value="insights" className="border rounded-md">
          <Card className="border-0">
            <AccordionTrigger className="px-6 py-4 hover:no-underline" data-testid="accordion-trigger-insights">
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-ai-accent" />
                <CardTitle className="text-base">AI Analysis & Insights</CardTitle>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <CardContent className="pt-0">
                <div 
                  className="prose prose-sm dark:prose-invert max-w-none"
                  data-testid="analysis-content"
                >
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ children }) => <h1 className="text-lg font-semibold mb-2 flex items-center gap-2"><Lightbulb className="h-4 w-4 text-ai-accent" />{children}</h1>,
                      h2: ({ children }) => <h2 className="text-base font-semibold mb-2 mt-4">{children}</h2>,
                      h3: ({ children }) => <h3 className="text-sm font-semibold mb-1 mt-3">{children}</h3>,
                      p: ({ children }) => <p className="mb-3 text-sm leading-relaxed">{children}</p>,
                      ul: ({ children }) => <ul className="list-disc pl-5 mb-3 space-y-1">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal pl-5 mb-3 space-y-1">{children}</ol>,
                      li: ({ children }) => <li className="text-sm">{children}</li>,
                      strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
                      code: ({ children }) => <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>,
                      pre: ({ children }) => <pre className="bg-muted p-3 rounded-md overflow-x-auto mb-3">{children}</pre>,
                      table: ({ children }) => (
                        <div className="mb-4 overflow-x-auto">
                          <table className="min-w-full divide-y divide-border text-sm border border-border rounded-md">
                            {children}
                          </table>
                        </div>
                      ),
                      thead: ({ children }) => <thead className="bg-muted/50">{children}</thead>,
                      tbody: ({ children }) => <tbody className="divide-y divide-border">{children}</tbody>,
                      tr: ({ children }) => <tr className="hover-elevate">{children}</tr>,
                      th: ({ children }) => <th className="px-4 py-2 text-left text-xs font-semibold text-foreground">{children}</th>,
                      td: ({ children }) => <td className="px-4 py-2 text-sm text-muted-foreground">{children}</td>,
                    }}
                  >
                    {analysis}
                  </ReactMarkdown>
                </div>
              </CardContent>
            </AccordionContent>
          </Card>
        </AccordionItem>
      )}

      {/* API Execution Steps */}
      {steps.length > 0 && (
        <AccordionItem value="execution" className="border rounded-md">
          <Card className="border-0">
            <AccordionTrigger className="px-6 py-4 hover:no-underline" data-testid="accordion-trigger-execution">
              <CardTitle className="text-base">API Execution Steps</CardTitle>
            </AccordionTrigger>
            <AccordionContent>
              <CardContent className="pt-0">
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
            </AccordionContent>
          </Card>
        </AccordionItem>
      )}

      {/* Agent Activity */}
      {logs.length > 0 && (
        <AccordionItem value="activity" className="border rounded-md">
          <Card key={logsKey} className="border-0 border-2 border-primary/20">
            <AccordionTrigger className="px-6 py-4 hover:no-underline bg-primary/5" data-testid="accordion-trigger-activity">
              <CardTitle className="text-base">Agent Activity</CardTitle>
            </AccordionTrigger>
            <AccordionContent>
              <CardContent className="pt-0">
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
            </AccordionContent>
          </Card>
        </AccordionItem>
      )}
    </Accordion>
  );
}
