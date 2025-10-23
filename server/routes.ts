import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertVendorIntegrationSchema } from "@shared/schema";
import { processDeviceOnboarding } from "./ai-agent";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/vendor-integrations", async (req, res) => {
    try {
      const integrations = await storage.getVendorIntegrations();
      res.json(integrations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch vendor integrations" });
    }
  });

  app.post("/api/vendor-integrations", async (req, res) => {
    try {
      const validatedData = insertVendorIntegrationSchema.parse(req.body);
      const integration = await storage.createVendorIntegration(validatedData);
      res.status(201).json(integration);
    } catch (error) {
      res.status(400).json({ error: "Invalid data" });
    }
  });

  app.delete("/api/vendor-integrations/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteVendorIntegration(req.params.id);
      if (deleted) {
        res.status(204).send();
      } else {
        res.status(404).json({ error: "Integration not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to delete integration" });
    }
  });

  // AI Agent Device Onboarding
  app.post("/api/ai-agent/onboard", async (req, res) => {
    try {
      const { prompt } = req.body;
      
      if (!prompt || typeof prompt !== "string") {
        return res.status(400).json({ error: "Prompt is required" });
      }

      // Get vendor integrations for context
      const integrations = await storage.getVendorIntegrations();
      
      // Add Ruckus if configured via secrets
      const vendorList = integrations.map(i => ({
        name: i.name,
        endpoint: i.endpoint,
      }));
      
      if (process.env.RUCKUS_CLIENT_ID && process.env.RUCKUS_API_KEY && process.env.RUCKUS_CONTROLLER_URL && process.env.RUCKUS_TENANT_ID) {
        vendorList.push({
          name: "Ruckus",
          endpoint: process.env.RUCKUS_CONTROLLER_URL,
        });
      }
      
      if (process.env.MERAKI_API_KEY) {
        vendorList.push({
          name: "Meraki",
          endpoint: "https://api.meraki.com/api/v1",
        });
      }
      
      const result = await processDeviceOnboarding({
        prompt,
        vendorIntegrations: vendorList,
      });

      res.json(result);
    } catch (error) {
      console.error("Onboarding error:", error);
      res.status(500).json({ 
        error: "Failed to process onboarding request",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Remediation endpoint
  app.post("/api/remediate", async (req, res) => {
    try {
      const { incidentId, deviceType, deviceName, action } = req.body;
      
      if (!action || !action.type || !action.actions) {
        return res.status(400).json({ error: "Invalid remediation action" });
      }

      console.log(`Applying remediation for ${deviceName} (${deviceType}):`, action.type);
      
      // Simulate API calls to vendor systems
      const results = [];
      for (const deviceAction of action.actions) {
        console.log(`  - ${deviceAction.deviceName}: ${deviceAction.currentConfig} → ${deviceAction.proposedConfig}`);
        
        // In a real implementation, this would call the vendor API
        // For now, simulate success after a brief delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        results.push({
          deviceId: deviceAction.deviceId,
          success: true,
          appliedConfig: deviceAction.proposedConfig
        });
      }

      res.json({
        success: true,
        incidentId,
        results,
        message: `Successfully applied ${results.length} configuration change(s)`
      });
    } catch (error) {
      console.error("Remediation error:", error);
      res.status(500).json({ 
        error: "Failed to apply remediation",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
