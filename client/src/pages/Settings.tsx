import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { Plus, Trash2, Globe, Wifi, Shield, Server, Zap } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SiCisco } from "react-icons/si";

type InsertVendorIntegration = z.infer<typeof insertVendorIntegrationSchema>;

const VENDOR_LOGOS: Record<string, any> = {
  Meraki: SiCisco,
  Aruba: Wifi,
  Mist: Wifi,
  Juniper: Wifi,
  Ruckus: Wifi,
  Arista: Server,
  Default: Server
};

export default function Settings() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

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
      form.reset();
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

  const onSubmit = (data: InsertVendorIntegration) => {
    createMutation.mutate(data);
  };

  const getVendorIcon = (name: string) => {
    const key = Object.keys(VENDOR_LOGOS).find(k => name.toLowerCase().includes(k.toLowerCase()));
    const Icon = key ? VENDOR_LOGOS[key] : VENDOR_LOGOS.Default;
    return <Icon className="h-6 w-6 text-primary" />;
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-page-title">
          Vendor Integrations
        </h1>
        <p className="text-muted-foreground text-lg">
          Connect and manage multi-vendor LAN infrastructure through Agentic AI.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div className="space-y-1">
              <CardTitle className="text-xl">Active Integrations</CardTitle>
              <p className="text-sm text-muted-foreground">Manage your connected network vendors</p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="bg-primary hover:bg-primary/90" data-testid="button-add-integration">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Integration
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle className="text-2xl">Add Vendor Integration</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vendor Name</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., Meraki, Aruba, Mist, Ruckus"
                              data-testid="input-integration-name"
                              className="bg-background"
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
                          <FormLabel>API Key / Token</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="Enter API credentials"
                              data-testid="input-integration-api-key"
                              className="bg-background"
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
                          <FormLabel>API Endpoint URL</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="https://api.vendor.com/v1"
                              data-testid="input-integration-endpoint"
                              className="bg-background"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end gap-3 pt-4">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setIsDialogOpen(false)}
                        data-testid="button-cancel-integration"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createMutation.isPending}
                        data-testid="button-save-integration"
                        className="min-w-[120px]"
                      >
                        {createMutation.isPending ? "Connecting..." : "Connect Vendor"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Zap className="h-8 w-8 text-primary animate-pulse" />
              </div>
            ) : integrations.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed rounded-xl border-muted">
                <Globe className="h-12 w-12 text-muted mx-auto mb-4" />
                <h3 className="text-lg font-medium">No Integrations Yet</h3>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto mt-1">
                  Connect your first network vendor to start managing your LAN fabric through AI.
                </p>
              </div>
            ) : (
              <div className="grid gap-4">
                {integrations.map((integration) => (
                  <div
                    key={integration.id}
                    className="flex items-center justify-between p-5 bg-card/50 border border-border rounded-xl hover:border-primary/50 transition-colors group"
                    data-testid={`integration-${integration.id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                        {getVendorIcon(integration.name)}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-lg" data-testid={`text-integration-name-${integration.id}`}>
                            {integration.name}
                          </p>
                          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        </div>
                        <p className="text-sm text-muted-foreground font-mono" data-testid={`text-integration-endpoint-${integration.id}`}>
                          {integration.endpoint}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right mr-4 hidden sm:block">
                        <p className="text-xs font-medium uppercase text-muted-foreground">Status</p>
                        <p className="text-sm text-emerald-500 font-semibold">Connected</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => deleteMutation.mutate(integration.id)}
                        disabled={deleteMutation.isPending}
                        data-testid={`button-delete-integration-${integration.id}`}
                      >
                        <Trash2 className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                AI Orchestration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="font-medium">Auto-discovery</p>
                  <p className="text-xs text-muted-foreground">
                    Continuous LAN scanning
                  </p>
                </div>
                <Switch data-testid="switch-auto-discovery" />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="font-medium">Auto-onboarding</p>
                  <p className="text-xs text-muted-foreground">
                    Zero-touch integration
                  </p>
                </div>
                <Switch data-testid="switch-auto-onboarding" />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="font-medium">Learning mode</p>
                  <p className="text-xs text-muted-foreground">
                    Pattern optimization
                  </p>
                </div>
                <Switch defaultChecked data-testid="switch-learning-mode" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Zap className="h-6 w-6 text-primary" />
                </div>
                <h4 className="font-semibold text-primary">Pro Tip</h4>
                <p className="text-xs text-muted-foreground">
                  The AI Agent can automatically detect vendor-specific capabilities like L7 visibility and WPA3 support once integrated.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
