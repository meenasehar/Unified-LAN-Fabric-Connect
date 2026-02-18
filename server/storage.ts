import { type User, type InsertUser, type VendorIntegration, type InsertVendorIntegration } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getVendorIntegrations(): Promise<VendorIntegration[]>;
  getVendorIntegration(id: string): Promise<VendorIntegration | undefined>;
  createVendorIntegration(integration: InsertVendorIntegration): Promise<VendorIntegration>;
  deleteVendorIntegration(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private vendorIntegrations: Map<string, VendorIntegration>;

  constructor() {
    this.users = new Map();
    this.vendorIntegrations = new Map();
    
    // Initialize with configured vendor integrations
    const now = new Date();
    
    // Ruckus Cloud integration (from environment variables)
    if (process.env.RUCKUS_CLIENT_ID && process.env.RUCKUS_API_KEY && process.env.RUCKUS_CONTROLLER_URL) {
      const ruckusId = randomUUID();
      this.vendorIntegrations.set(ruckusId, {
        id: ruckusId,
        name: "Ruckus Cloud",
        apiKey: `Client ID: ${process.env.RUCKUS_CLIENT_ID.substring(0, 8)}...`,
        endpoint: process.env.RUCKUS_CONTROLLER_URL,
        createdAt: now,
      });
      console.log("✅ Ruckus Cloud integration configured");
    }
    
    // Cisco Meraki Wireless integration (from environment variable)
    if (process.env.MERAKI_API_KEY) {
      const merakiId = randomUUID();
      this.vendorIntegrations.set(merakiId, {
        id: merakiId,
        name: "Cisco Meraki Wireless",
        apiKey: `${process.env.MERAKI_API_KEY.substring(0, 8)}...`,
        endpoint: "https://api.meraki.com/api/v1",
        createdAt: now,
      });
      console.log("✅ Cisco Meraki Wireless integration configured");
    }
    
    // Aruba integration (placeholder for future)
    const arubaId = randomUUID();
    this.vendorIntegrations.set(arubaId, {
      id: arubaId,
      name: "Aruba Networks",
      apiKey: "Not configured",
      endpoint: "https://api.arubanetworks.com/v1",
      createdAt: now,
    });

    // Arista integration (Dummy for Switches/APs demo)
    const aristaId = randomUUID();
    this.vendorIntegrations.set(aristaId, {
      id: aristaId,
      name: "Arista Networks",
      apiKey: "Demo-Key-7788",
      endpoint: "https://api.arista.com/v1",
      createdAt: now,
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getVendorIntegrations(): Promise<VendorIntegration[]> {
    return Array.from(this.vendorIntegrations.values());
  }

  async getVendorIntegration(id: string): Promise<VendorIntegration | undefined> {
    return this.vendorIntegrations.get(id);
  }

  async createVendorIntegration(insertIntegration: InsertVendorIntegration): Promise<VendorIntegration> {
    const id = randomUUID();
    const integration: VendorIntegration = {
      ...insertIntegration,
      id,
      createdAt: new Date(),
    };
    this.vendorIntegrations.set(id, integration);
    return integration;
  }

  async deleteVendorIntegration(id: string): Promise<boolean> {
    return this.vendorIntegrations.delete(id);
  }
}

export const storage = new MemStorage();
