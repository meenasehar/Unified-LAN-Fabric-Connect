import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export default function Settings() {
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
        <CardHeader>
          <CardTitle className="text-base">Strata Cloud Manager</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="scm-client-id">Client ID</Label>
            <Input
              id="scm-client-id"
              placeholder="Enter SCM Client ID"
              data-testid="input-scm-client-id"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scm-client-secret">Client Secret</Label>
            <Input
              id="scm-client-secret"
              type="password"
              placeholder="Enter SCM Client Secret"
              data-testid="input-scm-client-secret"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scm-tenant">Tenant ID</Label>
            <Input
              id="scm-tenant"
              placeholder="Enter Tenant ID"
              data-testid="input-scm-tenant"
            />
          </div>
          <Button data-testid="button-save-scm">Save Configuration</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ruckus One Integration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ruckus-api-key">API Key</Label>
            <Input
              id="ruckus-api-key"
              type="password"
              placeholder="Enter Ruckus One API Key"
              data-testid="input-ruckus-api-key"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ruckus-endpoint">API Endpoint</Label>
            <Input
              id="ruckus-endpoint"
              placeholder="https://api.ruckus.one"
              data-testid="input-ruckus-endpoint"
            />
          </div>
          <Button data-testid="button-save-ruckus">Save Configuration</Button>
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
