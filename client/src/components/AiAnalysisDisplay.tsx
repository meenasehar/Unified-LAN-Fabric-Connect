import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, Lightbulb } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ApiExecutionTimeline } from "./ApiExecutionTimeline";

interface AiAnalysisDisplayProps {
  analysis: string;
  steps?: any[];
}

export function AiAnalysisDisplay({ analysis, steps }: AiAnalysisDisplayProps) {
  if (!analysis && (!steps || steps.length === 0)) return null;

  return (
    <div className="space-y-6">
      {steps && steps.length > 0 && (
        <ApiExecutionTimeline steps={steps} />
      )}
      
      {analysis && (
        <Card className="border-ai-accent/20" data-testid="ai-analysis-display">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-ai-accent" />
              <CardTitle className="text-base">AI Analysis & Insights</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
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
        </Card>
      )}
    </div>
  );
}
