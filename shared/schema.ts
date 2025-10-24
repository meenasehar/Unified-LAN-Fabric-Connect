import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const lanDevices = pgTable("lan_devices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  serialNumber: text("serial_number").notNull().unique(),
  macAddress: text("mac_address").notNull(),
  vendor: text("vendor").notNull(),
  deviceType: text("device_type").notNull(),
  location: text("location").notNull(),
  status: text("status").notNull(),
  ipAddress: text("ip_address"),
  model: text("model"),
  firmwareVersion: text("firmware_version"),
  onboardedAt: timestamp("onboarded_at").defaultNow(),
});

export const aiAgentLogs = pgTable("ai_agent_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  action: text("action").notNull(),
  status: text("status").notNull(),
  vendor: text("vendor"),
  details: jsonb("details"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const apiCalls = pgTable("api_calls", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  endpoint: text("endpoint").notNull(),
  method: text("method").notNull(),
  status: text("status").notNull(),
  requestBody: jsonb("request_body"),
  responseBody: jsonb("response_body"),
  duration: text("duration"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const vendorIntegrations = pgTable("vendor_integrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  apiKey: text("api_key").notNull(),
  endpoint: text("endpoint").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertLanDeviceSchema = createInsertSchema(lanDevices).omit({
  id: true,
  onboardedAt: true,
});

export const insertAiAgentLogSchema = createInsertSchema(aiAgentLogs).omit({
  id: true,
  createdAt: true,
});

export const insertApiCallSchema = createInsertSchema(apiCalls).omit({
  id: true,
  createdAt: true,
});

export const insertVendorIntegrationSchema = createInsertSchema(vendorIntegrations).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertLanDevice = z.infer<typeof insertLanDeviceSchema>;
export type LanDevice = typeof lanDevices.$inferSelect;

export type InsertAiAgentLog = z.infer<typeof insertAiAgentLogSchema>;
export type AiAgentLog = typeof aiAgentLogs.$inferSelect;

export type InsertApiCall = z.infer<typeof insertApiCallSchema>;
export type ApiCall = typeof apiCalls.$inferSelect;

export type InsertVendorIntegration = z.infer<typeof insertVendorIntegrationSchema>;
export type VendorIntegration = typeof vendorIntegrations.$inferSelect;

// AI Agent Remediation Types
export const remediationApiCallSchema = z.object({
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  endpoint: z.string(),
  payload: z.any().optional(),
  purpose: z.string(),
});

export const remediationStepSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  remediable: z.enum(["auto", "manual", "info"]),
  riskLevel: z.enum(["low", "medium", "high"]).optional(),
  confidence: z.number().min(0).max(100).optional(), // 0-100
  scope: z.string().optional(), // e.g., "3 networks across 2 vendors"
  affectedEntities: z.array(z.object({
    id: z.string(),
    name: z.string(),
    type: z.string().optional(), // e.g., "network", "device", "AP"
  })).optional(), // List of specific entities (networks, devices) that will be affected
  apiCalls: z.array(remediationApiCallSchema).optional(),
  vendor: z.string().optional(),
}).refine(
  (data) => {
    // Auto-remediable steps MUST have non-empty apiCalls array
    if (data.remediable === "auto") {
      return data.apiCalls && data.apiCalls.length > 0;
    }
    return true;
  },
  {
    message: "Auto-remediable steps must have at least one API call",
    path: ["apiCalls"],
  }
);

export type RemediationStep = z.infer<typeof remediationStepSchema>;
export type RemediationApiCall = z.infer<typeof remediationApiCallSchema>;
