import { useState } from "react";
import { Sparkles, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AiAgentPromptProps {
  onSubmit: (prompt: string) => Promise<void>;
  isProcessing: boolean;
  currentQuery?: string;
}

export function AiAgentPrompt({ onSubmit, isProcessing, currentQuery }: AiAgentPromptProps) {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = async () => {
    if (!prompt.trim() || isProcessing) return;
    const currentPrompt = prompt;
    await onSubmit(currentPrompt);
    setPrompt("");
  };

  const suggestions = [
    "Onboard new AP in Santa Clara",
    "Scan for Ruckus devices",
    "Check device health status",
  ];

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">AI Agent</h3>
      </div>
      <div className="space-y-4">
        {currentQuery && (
          <div className="p-4 rounded-md bg-muted" data-testid="current-query-display">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="text-xs text-muted-foreground mb-1">Current Query</div>
                <div className="text-sm">{currentQuery}</div>
              </div>
              {isProcessing && (
                <Badge variant="secondary" className="text-xs">Processing...</Badge>
              )}
            </div>
          </div>
        )}
        <div className="relative">
          <Textarea
            placeholder="Ask the AI agent to onboard devices, scan infrastructure, or check status..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="min-h-[100px] pr-12 resize-none"
            data-testid="input-ai-prompt"
          />
          <Button
            size="icon"
            className="absolute bottom-2 right-2"
            onClick={handleSubmit}
            disabled={!prompt.trim() || isProcessing}
            data-testid="button-submit-prompt"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion, index) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              onClick={() => setPrompt(suggestion)}
              data-testid={`button-suggestion-${index}`}
            >
              {suggestion}
            </Button>
          ))}
        </div>
      </div>
    </Card>
  );
}
