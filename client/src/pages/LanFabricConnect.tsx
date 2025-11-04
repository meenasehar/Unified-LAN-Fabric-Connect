import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Network, MapPin, AlertTriangle, Plus, Trash2, Brain, ChevronDown, Building2 } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EnterpriseMetricCard } from "@/components/EnterpriseMetricCard";
import { WorldMap } from "@/components/WorldMap";
import { NetworkTopology } from "@/components/NetworkTopology";
import { DegradedExperienceTable } from "@/components/DegradedExperienceTable";
import { DeviceTable } from "@/components/DeviceTable";
import { DeviceFilter, type Filter } from "@/components/DeviceFilter";
import { Button } from "@/components/ui/button";
import { AiAgentPrompt } from "@/components/AiAgentPrompt";
import { AgentActivityLog } from "@/components/AgentActivityLog";
import { DeviceDataDisplay } from "@/components/DeviceDataDisplay";
import { QueryHistory } from "@/components/QueryHistory";
import { AiAnalysisDisplay } from "@/components/AiAnalysisDisplay";
import { AiResultsAccordion } from "@/components/AiResultsAccordion";
import { SecurityGapTable, type SecurityGap } from "@/components/SecurityGapTable";
import { NetworkRemediationModal } from "@/components/NetworkRemediationModal";
import { NextStepsWithRemediation } from "@/components/NextStepsWithRemediation";
import { RemediationStep } from "@shared/schema";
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
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type InsertVendorIntegration = z.infer<typeof insertVendorIntegrationSchema>;

interface BranchSite {
  id: string;
  name: string;
  switches: number;
  accessPoints: number;
  status: "healthy" | "degraded" | "critical";
  incidents: number;
}

const branchSites: BranchSite[] = [
  { id: "1", name: "Santa Clara", switches: 5, accessPoints: 12, status: "healthy", incidents: 0 },
  { id: "2", name: "New York", switches: 8, accessPoints: 18, status: "healthy", incidents: 0 },
  { id: "3", name: "Austin", switches: 4, accessPoints: 10, status: "critical", incidents: 2 },
  { id: "4", name: "Seattle", switches: 6, accessPoints: 14, status: "healthy", incidents: 0 },
  { id: "5", name: "London", switches: 7, accessPoints: 15, status: "healthy", incidents: 0 },
  { id: "6", name: "Tokyo", switches: 9, accessPoints: 20, status: "critical", incidents: 5 },
  { id: "7", name: "Singapore", switches: 5, accessPoints: 11, status: "healthy", incidents: 0 },
  { id: "8", name: "Sydney", switches: 4, accessPoints: 9, status: "degraded", incidents: 1 },
  { id: "9", name: "Mumbai", switches: 6, accessPoints: 13, status: "healthy", incidents: 0 },
  { id: "10", name: "Frankfurt", switches: 5, accessPoints: 12, status: "healthy", incidents: 0 },
];

export default function LanFabricConnect() {
  const [filters, setFilters] = useState<Filter[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const { toast } = useToast();
  
  const selectedBranchData = selectedBranch 
    ? branchSites.find(b => b.id === selectedBranch)
    : null;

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
  const [remediationSteps, setRemediationSteps] = useState<RemediationStep[]>([]);
  const [securityGaps, setSecurityGaps] = useState<SecurityGap[]>([]);
  const [selectedGap, setSelectedGap] = useState<SecurityGap | null>(null);
  const [isRemediationModalOpen, setIsRemediationModalOpen] = useState(false);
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
      const gaps = response.securityGaps || [];
      const remediationStepsData = response.remediationSteps || [];
      
      setAiLogs(logs);
      setAiSteps(steps);
      setDeviceData(deviceData);
      setAiAnalysis(analysis);
      setAiSummary(summary);
      setAiNextSteps(nextSteps);
      setSecurityGaps(gaps);
      setRemediationSteps(remediationStepsData);
      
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

  const executeRemediationMutation = useMutation({
    mutationFn: async (step: RemediationStep) => {
      const res = await apiRequest("POST", "/api/ai-agent/execute-remediation", { step });
      return await res.json();
    },
    onSuccess: (data) => {
      const successCount = data.summary?.succeeded || 0;
      const failureCount = data.summary?.failed || 0;
      
      toast({
        title: "Remediation executed",
        description: `Successfully executed ${successCount} API call(s)${failureCount > 0 ? `, ${failureCount} failed` : ''}`,
      });
    },
    onError: (error) => {
      toast({
        title: "Remediation failed",
        description: error instanceof Error ? error.message : "Failed to execute remediation",
        variant: "destructive",
      });
    },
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
  
  const filteredDegradedDevices = selectedBranchData
    ? degradedDevices.filter(device => 
        device.location.startsWith(selectedBranchData.name)
      )
    : degradedDevices;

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
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-xl font-semibold">
                {selectedBranchData ? `${selectedBranchData.name} Branch` : "Enterprise Overview"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {selectedBranchData 
                  ? `Branch site infrastructure monitoring and management`
                  : `Enterprise-wide LAN infrastructure monitoring`
                }
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Select 
                value={selectedBranch || "enterprise"} 
                onValueChange={(value) => setSelectedBranch(value === "enterprise" ? null : value)}
              >
                <SelectTrigger className="w-[200px]" data-testid="select-branch-filter">
                  <Building2 className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Select branch site" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="enterprise" data-testid="option-enterprise">
                    Enterprise View
                  </SelectItem>
                  {branchSites.map(site => (
                    <SelectItem 
                      key={site.id} 
                      value={site.id}
                      data-testid={`option-branch-${site.id}`}
                    >
                      {site.name}
                      {site.incidents > 0 && ` (${site.incidents} incident${site.incidents > 1 ? 's' : ''})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {selectedBranch && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setSelectedBranch(null)}
                  data-testid="button-clear-filter"
                >
                  Clear Filter
                </Button>
              )}
            </div>
          </div>

          <div className="max-w-md">
            <EnterpriseMetricCard
              title="LAN Devices"
              subtitle={selectedBranchData ? selectedBranchData.name : "Enterprise-wide"}
              value={selectedBranchData 
                ? (selectedBranchData.switches + selectedBranchData.accessPoints).toString()
                : "234"
              }
              icon={Network}
              deviceBreakdown={{
                switches: selectedBranchData ? selectedBranchData.switches : 87,
                accessPoints: selectedBranchData ? selectedBranchData.accessPoints : 147,
              }}
              incidents={selectedBranchData?.incidents}
              testId="metric-lan-devices"
            />
          </div>

          <Tabs defaultValue="map" className="space-y-4">
            <TabsList>
              <TabsTrigger value="map" data-testid="tab-map">
                {selectedBranchData ? "Network Topology" : "Network Map"}
              </TabsTrigger>
              <TabsTrigger value="degraded" data-testid="tab-degraded">
                Degraded Experience
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="map" className="space-y-4">
              {selectedBranchData ? (
                <NetworkTopology
                  branchName={selectedBranchData.name}
                  switches={selectedBranchData.switches}
                  accessPoints={selectedBranchData.accessPoints}
                  status={selectedBranchData.status}
                  incidents={selectedBranchData.incidents}
                />
              ) : (
                <WorldMap />
              )}
            </TabsContent>

            <TabsContent value="degraded" className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold mb-4">
                  Devices with Degraded Performance
                  {selectedBranchData && ` - ${selectedBranchData.name}`}
                </h2>
                {filteredDegradedDevices.length > 0 ? (
                  <DegradedExperienceTable devices={filteredDegradedDevices} />
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No degraded devices found{selectedBranchData && ` in ${selectedBranchData.name}`}
                  </div>
                )}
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
                    <div className="prose prose-sm dark:prose-invert max-w-none" data-testid="summary-text">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ children }) => <h1 className="text-lg font-semibold mb-2">{children}</h1>,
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
                        {aiSummary}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {securityGaps.length > 0 && (
            <SecurityGapTable 
              gaps={securityGaps}
              onRemediate={(gap) => {
                setSelectedGap(gap);
                setIsRemediationModalOpen(true);
              }}
            />
          )}

          {remediationSteps.length > 0 && (
            <NextStepsWithRemediation
              steps={remediationSteps}
              onExecute={async (step) => {
                const result = await executeRemediationMutation.mutateAsync(step);
                return result;
              }}
            />
          )}

          <NetworkRemediationModal
            isOpen={isRemediationModalOpen}
            onClose={() => {
              setIsRemediationModalOpen(false);
              setSelectedGap(null);
            }}
            securityGap={selectedGap}
            deviceData={deviceData}
            onRemediate={async (gap, selectedNetworkIds) => {
              try {
                const res = await apiRequest("POST", "/api/ai-agent/remediate-networks", {
                  securityGap: gap,
                  selectedNetworkIds,
                  deviceData
                });
                const response = await res.json();
                
                toast({
                  title: "Remediation Complete",
                  description: response.message || `Successfully updated ${selectedNetworkIds.length} network(s)`,
                });
              } catch (error) {
                toast({
                  title: "Remediation Failed",
                  description: error instanceof Error ? error.message : "Failed to apply changes",
                  variant: "destructive"
                });
                throw error;
              }
            }}
          />

          <AiResultsAccordion 
            analysis={aiAnalysis}
            steps={aiSteps}
            logs={aiLogs}
          />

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
