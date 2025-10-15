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
import { Plus, Trash2 } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type InsertVendorIntegration = z.infer<typeof insertVendorIntegrationSchema>;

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          Settings
        </h1>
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
    </div>
  );
}
