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
    
    // Initialize with sample data
    const merakiId = randomUUID();
    const arubaId = randomUUID();
    const now = new Date();
    
    this.vendorIntegrations.set(merakiId, {
      id: merakiId,
      name: "Meraki",
      apiKey: "meraki_api_key_sample_***",
      endpoint: "https://api.meraki.com/api/v1",
      createdAt: now,
    });
    
    this.vendorIntegrations.set(arubaId, {
      id: arubaId,
      name: "Aruba",
      apiKey: "aruba_api_key_sample_***",
      endpoint: "https://api.arubanetworks.com/v1",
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
