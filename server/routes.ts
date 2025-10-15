import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertVendorIntegrationSchema } from "@shared/schema";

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

  const httpServer = createServer(app);

  return httpServer;
}
