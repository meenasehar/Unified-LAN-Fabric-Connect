import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Network, MapPin, AlertTriangle, Plus, Trash2, Brain, ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { EnterpriseMetricCard } from "@/components/EnterpriseMetricCard";
import { WorldMap } from "@/components/WorldMap";
import { DegradedExperienceTable } from "@/components/DegradedExperienceTable";
import { DeviceTable } from "@/components/DeviceTable";
import { DeviceFilter, type Filter } from "@/components/DeviceFilter";
import { Button } from "@/components/ui/button";
import { AiAgentPrompt } from "@/components/AiAgentPrompt";
import { AgentActivityLog } from "@/components/AgentActivityLog";
import { DeviceDataDisplay } from "@/components/DeviceDataDisplay";
import { QueryHistory } from "@/components/QueryHistory";
import { AiAnalysisDisplay } from "@/components/AiAnalysisDisplay";
import { NextStepsRecommendations } from "@/components/NextStepsRecommendations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertVendorIntegrationSchema, type VendorIntegration } from "@shared/schema";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type InsertVendorIntegration = z.infer<typeof insertVendorIntegrationSchema>;

export default function LanFabricConnect() {
  const [filters, setFilters] = useState<Filter[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const degradedDevices = [
    {
      id: "1",
      name: "RK-AP-003-AUS",
      type: "Access Point" as const,
      location: "Austin - Floor 2",
      issue: "High packet loss detected",
      severity: "high" as const,
      affectedUsers: 45,
    },
    {
      id: "2",
      name: "RK-SW-001-TOK",
      type: "Switch" as const,
      location: "Tokyo - Data Center",
      issue: "Port failures on uplink",
      severity: "high" as const,
      affectedUsers: 120,
    },
    {
      id: "3",
      name: "RK-AP-005-SYD",
      type: "Access Point" as const,
      location: "Sydney - Floor 1",
      issue: "Intermittent connectivity",
      severity: "medium" as const,
      affectedUsers: 12,
    },
    {
      id: "4",
      name: "RK-AP-008-TOK",
      type: "Access Point" as const,
      location: "Tokyo - Floor 3",
      issue: "Signal degradation",
      severity: "medium" as const,
      affectedUsers: 28,
    },
    {
      id: "5",
      name: "RK-SW-002-AUS",
      type: "Switch" as const,
      location: "Austin - Floor 1",
      issue: "High CPU utilization",
      severity: "medium" as const,
      affectedUsers: 34,
    },
  ];

  const mockDevices = [
    {
      id: "1",
      serialNumber: "RK-AP-001-SC",
      vendor: "Ruckus",
      deviceType: "Access Point",
      branchSite: "Santa Clara",
      location: "Santa Clara - Floor 2",
      status: "online" as const,
      ipAddress: "10.0.2.15",
    },
    {
      id: "2",
      serialNumber: "RK-SW-002-SC",
      vendor: "Ruckus",
      deviceType: "Switch",
      branchSite: "Santa Clara",
      location: "Santa Clara - Floor 1",
      status: "online" as const,
      ipAddress: "10.0.1.10",
    },
    {
      id: "3",
      serialNumber: "RK-AP-003-SC",
      vendor: "Ruckus",
      deviceType: "Access Point",
      branchSite: "Santa Clara",
      location: "Santa Clara - Floor 3",
      status: "pending" as const,
    },
    {
      id: "4",
      serialNumber: "RK-AP-004-NY",
      vendor: "Ruckus",
      deviceType: "Access Point",
      branchSite: "New York",
      location: "New York - Floor 1",
      status: "online" as const,
      ipAddress: "10.1.2.20",
    },
    {
      id: "5",
      serialNumber: "RK-SW-005-NY",
      vendor: "Ruckus",
      deviceType: "Switch",
      branchSite: "New York",
      location: "New York - Floor 1",
      status: "offline" as const,
      ipAddress: "10.1.1.10",
    },
    {
      id: "6",
      serialNumber: "MR-AP-001-TOK",
      vendor: "Meraki",
      deviceType: "Access Point",
      branchSite: "Tokyo",
      location: "Tokyo - Floor 1",
      status: "online" as const,
      ipAddress: "10.3.1.20",
    },
    {
      id: "7",
      serialNumber: "AR-SW-001-LON",
      vendor: "Aruba",
      deviceType: "Switch",
      branchSite: "London",
      location: "London - Floor 1",
      status: "online" as const,
      ipAddress: "10.4.1.10",
    },
  ];

  const [aiLogs, setAiLogs] = useState<any[]>([]);
  const [aiSteps, setAiSteps] = useState<any[]>([]);
  const [deviceData, setDeviceData] = useState<any>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string>("");
  const [aiSummary, setAiSummary] = useState<string>("");
  const [aiNextSteps, setAiNextSteps] = useState<string>("");
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [currentQuery, setCurrentQuery] = useState<string>("");
  const [isRawDataOpen, setIsRawDataOpen] = useState(false);
  const [queryHistory, setQueryHistory] = useState<Array<{
    id: string;
    query: string;
    timestamp: Date;
    logs: any[];
    steps: any[];
    deviceData: any;
    analysis?: string;
    summary?: string;
    nextSteps?: string;
  }>>([]);

  const handleAiSubmit = async (prompt: string) => {
    setIsAiProcessing(true);
    setCurrentQuery(prompt);
    console.log("Submitting AI prompt:", prompt);
    try {
      const res = await apiRequest("POST", "/api/ai-agent/onboard", { prompt });
      const response = await res.json();
      console.log("AI response received:", response);
      
      const logs = response.logs || [];
      const steps = response.steps || [];
      const deviceData = response.deviceData || null;
      const analysis = response.analysis || "";
      const summary = response.summary || "";
      const nextSteps = response.nextSteps || "";
      
      setAiLogs(logs);
      setAiSteps(steps);
      setDeviceData(deviceData);
      setAiAnalysis(analysis);
      setAiSummary(summary);
      setAiNextSteps(nextSteps);
      
      // Add to history
      setQueryHistory(prev => [{
        id: Date.now().toString(),
        query: prompt,
        timestamp: new Date(),
        logs,
        steps,
        deviceData,
        analysis,
        summary,
        nextSteps
      }, ...prev]);
      
      // Only show toast on error
      if (!response.success) {
        toast({
          title: "Error",
          description: response.message || "Failed to process request",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("AI request error:", error);
      toast({
        title: "Error",
        description: "Failed to process AI agent request",
        variant: "destructive",
      });
    } finally {
      console.log("Setting isAiProcessing to false");
      setIsAiProcessing(false);
    }
  };

  const handleSelectHistory = (item: typeof queryHistory[0]) => {
    setCurrentQuery(item.query);
    setAiLogs(item.logs);
    setAiSteps(item.steps);
    setDeviceData(item.deviceData);
    setAiAnalysis(item.analysis || "");
    setAiSummary(item.summary || "");
    setAiNextSteps(item.nextSteps || "");
    toast({
      title: "History loaded",
      description: "Previous query results restored",
    });
  };

  const { data: integrations = [], isLoading } = useQuery<VendorIntegration[]>({
    queryKey: ["/api/vendor-integrations"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertVendorIntegration) => {
      return await apiRequest("POST", "/api/vendor-integrations", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-integrations"] });
      setIsDialogOpen(false);
      toast({
        title: "Integration added",
        description: "Vendor integration has been added successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add vendor integration.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/vendor-integrations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-integrations"] });
      toast({
        title: "Integration deleted",
        description: "Vendor integration has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete vendor integration.",
        variant: "destructive",
      });
    },
  });

  const form = useForm<InsertVendorIntegration>({
    resolver: zodResolver(insertVendorIntegrationSchema),
    defaultValues: {
      name: "",
      apiKey: "",
      endpoint: "",
    },
  });

  const handleAddFilter = (filter: Omit<Filter, "id">) => {
    const newFilter: Filter = {
      ...filter,
      id: Math.random().toString(36).substr(2, 9),
    };
    setFilters([...filters, newFilter]);
  };

  const handleRemoveFilter = (id: string) => {
    setFilters(filters.filter((f) => f.id !== id));
  };

  const filteredDevices = mockDevices.filter((device) => {
    if (filters.length === 0) return true;
    
    return filters.every((filter) => {
      const deviceValue = device[filter.field as keyof typeof device]?.toString().toLowerCase() || "";
      return deviceValue.includes(filter.value.toLowerCase());
    });
  });

  const onSubmit = (data: InsertVendorIntegration) => {
    createMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          LAN Fabric Connect
        </h1>
        <p className="text-muted-foreground">
          Agentic AI-Based Dynamic LAN Integration for SD-WAN Controllers
        </p>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview" data-testid="tab-overview">
            Overview
          </TabsTrigger>
          <TabsTrigger value="devices" data-testid="tab-devices">
            LAN Devices
          </TabsTrigger>
          <TabsTrigger value="ai-agent" data-testid="tab-ai-agent">
            AI Agent
          </TabsTrigger>
          <TabsTrigger value="settings" data-testid="tab-settings">
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="max-w-md">
            <EnterpriseMetricCard
              title="LAN Devices"
              subtitle="Enterprise-wide"
              value="234"
              icon={Network}
              deviceBreakdown={{
                switches: 87,
                accessPoints: 147,
              }}
              testId="metric-lan-devices"
            />
          </div>

          <Tabs defaultValue="map" className="space-y-4">
            <TabsList>
              <TabsTrigger value="map" data-testid="tab-map">
                Network Map
              </TabsTrigger>
              <TabsTrigger value="degraded" data-testid="tab-degraded">
                Degraded Experience
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="map" className="space-y-4">
              <WorldMap />
            </TabsContent>

            <TabsContent value="degraded" className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold mb-4">
                  Devices with Degraded Performance
                </h2>
                <DegradedExperienceTable devices={degradedDevices} />
              </div>
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="devices" className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-muted-foreground">
                Manage and monitor all LAN infrastructure devices
              </p>
            </div>
            <Button data-testid="button-add-device">
              <Plus className="h-4 w-4 mr-2" />
              Add Device
            </Button>
          </div>

          <DeviceFilter
            filters={filters}
            onAddFilter={handleAddFilter}
            onRemoveFilter={handleRemoveFilter}
          />

          <DeviceTable devices={filteredDevices} />
        </TabsContent>

        <TabsContent value="ai-agent" className="space-y-6">
          <div>
            <p className="text-muted-foreground">
              Natural language interface for LAN device management
            </p>
          </div>

          <AiAgentPrompt 
            onSubmit={handleAiSubmit} 
            isProcessing={isAiProcessing}
          />

          {currentQuery && (
            <div className="p-4 rounded-md bg-muted" data-testid="current-query-display">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground mb-1">Current Query</div>
                  <div className="text-sm">{currentQuery}</div>
                </div>
                {isAiProcessing && (
                  <Badge variant="secondary" className="text-xs">Processing...</Badge>
                )}
              </div>
            </div>
          )}

          {aiSummary && (
            <Card className="border-ai-accent" data-testid="ai-summary-display">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-full bg-ai-accent/10">
                    <Brain className="h-5 w-5 text-ai-accent" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold mb-2">AI Response</h3>
                    <p className="text-base leading-relaxed" data-testid="summary-text">{aiSummary}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <AiAnalysisDisplay analysis={aiAnalysis} steps={aiSteps} />

          <div className="grid gap-6 lg:grid-cols-2">
            <AgentActivityLog logs={aiLogs} />
            <NextStepsRecommendations steps={aiSteps} summary={aiSummary} nextSteps={aiNextSteps} />
          </div>

          {deviceData && (
            <DeviceDataDisplay deviceData={deviceData} isCollapsible={true} />
          )}

          <QueryHistory 
            history={queryHistory}
            onSelectHistory={handleSelectHistory}
          />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <div>
            <p className="text-muted-foreground">
              Configure SD-WAN controller and integration settings
            </p>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-base">Vendor Integrations</CardTitle>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" data-testid="button-add-integration">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Integration
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Vendor Integration</DialogTitle>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Integration Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g., Meraki, Aruba, Ruckus"
                                data-testid="input-integration-name"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="apiKey"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>API Key</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="Enter API key"
                                data-testid="input-integration-api-key"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endpoint"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>API Endpoint</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="https://api.example.com"
                                data-testid="input-integration-endpoint"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsDialogOpen(false)}
                          data-testid="button-cancel-integration"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={createMutation.isPending}
                          data-testid="button-save-integration"
                        >
                          {createMutation.isPending ? "Adding..." : "Add Integration"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : integrations.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No vendor integrations configured
                </p>
              ) : (
                <div className="space-y-3">
                  {integrations.map((integration) => (
                    <div
                      key={integration.id}
                      className="flex items-center justify-between p-4 border border-border rounded-lg"
                      data-testid={`integration-${integration.id}`}
                    >
                      <div className="space-y-1 flex-1">
                        <p className="font-medium" data-testid={`text-integration-name-${integration.id}`}>
                          {integration.name}
                        </p>
                        <p className="text-sm text-muted-foreground" data-testid={`text-integration-endpoint-${integration.id}`}>
                          {integration.endpoint}
                        </p>
                        <p className="text-xs text-muted-foreground font-mono">
                          API Key: {integration.apiKey}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteMutation.mutate(integration.id)}
                        disabled={deleteMutation.isPending}
                        data-testid={`button-delete-integration-${integration.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">AI Agent Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Auto-discovery</p>
                  <p className="text-sm text-muted-foreground">
                    Automatically scan for new LAN devices
                  </p>
                </div>
                <Switch data-testid="switch-auto-discovery" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Auto-onboarding</p>
                  <p className="text-sm text-muted-foreground">
                    Automatically onboard detected devices
                  </p>
                </div>
                <Switch data-testid="switch-auto-onboarding" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Learning mode</p>
                  <p className="text-sm text-muted-foreground">
                    Log API patterns to improve future executions
                  </p>
                </div>
                <Switch defaultChecked data-testid="switch-learning-mode" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
