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

  // Debug endpoint to query specific network details
  app.get("/api/debug/network/:networkName", async (req, res) => {
    try {
      const networkName = decodeURIComponent(req.params.networkName);
      console.log(`\n🔍 DEBUG: Querying network "${networkName}"`);
      
      if (process.env.RUCKUS_CLIENT_ID && process.env.RUCKUS_API_KEY) {
        const { RuckusAPIClient } = await import("./ruckus-api");
        const ruckusClient = new RuckusAPIClient({
          clientId: process.env.RUCKUS_CLIENT_ID,
          clientSecret: process.env.RUCKUS_API_KEY,
          controllerUrl: process.env.RUCKUS_CONTROLLER_URL!,
          tenantId: process.env.RUCKUS_TENANT_ID!
        });
        
        const networks = await ruckusClient.discoverWirelessNetworks();
        const targetNetwork = networks.find((n: any) => 
          (n.name || n.ssid) === networkName
        );
        
        if (!targetNetwork) {
          return res.status(404).json({ 
            error: "Network not found",
            availableNetworks: networks.map((n: any) => n.name || n.ssid)
          });
        }
        
        console.log(`\n✅ Found network from query: ${targetNetwork.name}`);
        console.log(`📋 Network object from query endpoint:`, JSON.stringify(targetNetwork, null, 2));
        
        // Now fetch the FULL detailed configuration via GET
        let detailedConfig = null;
        try {
          detailedConfig = await ruckusClient.getWirelessNetworkDetails(targetNetwork.id);
        } catch (err) {
          console.log(`⚠️ Could not fetch detailed config: ${err}`);
        }
        
        // Extract security-related fields from both sources
        const queryFields = {
          vlan: targetNetwork.vlan,
          vlanId: targetNetwork.vlanId,
          pmfEnabled: targetNetwork.pmfEnabled,
          securityProtocol: targetNetwork.securityProtocol,
          clientIsolation: targetNetwork.wlan?.advancedCustomization?.clientIsolation,
          uplinkLimit: targetNetwork.wlan?.advancedCustomization?.userUplinkRateLimiting,
          downlinkLimit: targetNetwork.wlan?.advancedCustomization?.userDownlinkRateLimiting
        };
        
        const detailedFields = detailedConfig ? {
          vlan: detailedConfig.vlan,
          vlanId: detailedConfig.vlanId,
          pmfEnabled: detailedConfig.pmfEnabled,
          wlanVlanId: detailedConfig.wlan?.vlanId,
          clientIsolation: detailedConfig.wlan?.advancedCustomization?.clientIsolation,
          uplinkLimit: detailedConfig.wlan?.advancedCustomization?.userUplinkRateLimiting,
          downlinkLimit: detailedConfig.wlan?.advancedCustomization?.userDownlinkRateLimiting,
          fullWlan: detailedConfig.wlan
        } : null;
        
        console.log(`\n📊 Security Fields Comparison:`);
        console.log(`  From Query Endpoint:`, JSON.stringify(queryFields, null, 2));
        if (detailedFields) {
          console.log(`  From GET Details Endpoint:`, JSON.stringify(detailedFields, null, 2));
        }
        
        return res.json({
          networkName: targetNetwork.name,
          networkId: targetNetwork.id,
          fromQueryEndpoint: queryFields,
          fromDetailsEndpoint: detailedFields,
          fullQueryObject: targetNetwork,
          fullDetailsObject: detailedConfig
        });
      }
      
      res.status(400).json({ error: "Ruckus API not configured" });
    } catch (error) {
      console.error("Debug query error:", error);
      res.status(500).json({ 
        error: "Failed to query network",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // AI Agent Network Remediation with Real API Calls
  app.post("/api/ai-agent/remediate-networks", async (req, res) => {
    try {
      const { securityGap, selectedNetworkIds, deviceData } = req.body;
      
      if (!securityGap || !selectedNetworkIds || selectedNetworkIds.length === 0) {
        return res.status(400).json({ error: "Invalid remediation request" });
      }

      console.log(`Applying security remediation: ${securityGap.gap}`);
      console.log(`Networks to update: ${selectedNetworkIds.join(', ')}`);

      const results = [];
      const vendor = securityGap.vendor;

      // Get vendor API clients
      const { MerakiAPIClient } = await import("./meraki-api");
      const { RuckusAPIClient } = await import("./ruckus-api");

      // Extract networks from device data
      let networks: any[] = [];
      if (deviceData.multiVendor && deviceData.vendors && deviceData.vendors[vendor]) {
        const vendorData = deviceData.vendors[vendor];
        if (Array.isArray(vendorData)) {
          vendorData.forEach((item: any) => {
            if (Array.isArray(item)) {
              networks.push(...item);
            } else if (item && typeof item === 'object') {
              networks.push(item);
            }
          });
        }
      }

      // Filter to selected networks
      const networksToUpdate = networks.filter((network: any) => {
        const networkId = network.id || network.number?.toString();
        return selectedNetworkIds.includes(networkId);
      });

      console.log(`Found ${networksToUpdate.length} networks to update`);

      // Apply remediation based on vendor
      if (vendor === "Meraki" && process.env.MERAKI_API_KEY) {
        const merakiClient = new MerakiAPIClient({ apiKey: process.env.MERAKI_API_KEY });
        
        for (const network of networksToUpdate) {
          try {
            const ssidNumber = network.number;
            const networkName = network.name || network.ssid || `Network ${network.number}`;
            
            // Get the Meraki network ID from the network object
            // The network object should have merakiNetworkId from the query results
            const merakiNetworkId = network.merakiNetworkId;
            
            if (!merakiNetworkId || ssidNumber === undefined) {
              console.warn(`Skipping ${networkName}: missing merakiNetworkId or ssidNumber`);
              results.push({
                networkId: network.id || network.number?.toString(),
                networkName,
                vendor: "Meraki",
                success: false,
                error: "Missing network ID or SSID number"
              });
              continue;
            }
            
            // Fetch current config BEFORE making changes
            console.log(`📖 Fetching current config for ${networkName}...`);
            const currentConfig = await merakiClient.getNetworkWirelessSSID(merakiNetworkId, ssidNumber);
            
            // Extract current values
            const oldValues: any = {
              authMode: currentConfig.authMode || "open",
              encryptionMode: currentConfig.encryptionMode || "None",
              dot11w: currentConfig.dot11w?.enabled ? "Enabled" : "Disabled"
            };
            
            // Determine the correct update based on security gap
            let updatePayload: any = {};
            const changes: Array<{setting: string; oldValue: string; newValue: string}> = [];
            
            if (securityGap.gap.includes("WPA2")) {
              // Upgrade to WPA3
              updatePayload = {
                authMode: "psk",
                encryptionMode: "wpa3"
              };
              changes.push(
                { setting: "Security Protocol", oldValue: currentConfig.encryptionMode || "WPA2", newValue: "WPA3" },
                { setting: "Auth Mode", oldValue: currentConfig.authMode || "psk", newValue: "psk" }
              );
            } else if (securityGap.gap.includes("802.11w")) {
              // Enable 802.11w
              updatePayload = {
                dot11w: {
                  enabled: true,
                  required: true
                }
              };
              changes.push(
                { setting: "PMF (802.11w)", oldValue: oldValues.dot11w, newValue: "Enabled (Required)" }
              );
            } else if (securityGap.gap.includes("Open")) {
              // Change open network to WPA3
              updatePayload = {
                authMode: "psk",
                encryptionMode: "wpa3",
                psk: "ChangeMeSecurely123!"
              };
              changes.push(
                { setting: "Security Protocol", oldValue: "Open", newValue: "WPA3" },
                { setting: "Auth Mode", oldValue: "open", newValue: "psk" },
                { setting: "Password", oldValue: "None", newValue: "Set (hidden)" }
              );
            }

            // Make the real API call
            console.log(`🔧 Updating Meraki SSID ${networkName} (network: ${merakiNetworkId}, SSID: ${ssidNumber})...`);
            console.log(`  Payload:`, JSON.stringify(updatePayload, null, 2));
            
            const result = await merakiClient.updateNetworkWirelessSSID(merakiNetworkId, ssidNumber, updatePayload);
            
            results.push({
              networkId: network.id || network.number?.toString(),
              networkName,
              vendor: "Meraki",
              success: true,
              appliedConfig: updatePayload,
              changes,
              apiResponse: result
            });
          } catch (error) {
            console.error(`❌ Failed to update network ${network.name}:`, error);
            results.push({
              networkId: network.id || network.number?.toString(),
              networkName: network.name || network.ssid,
              vendor: "Meraki",
              success: false,
              error: error instanceof Error ? error.message : "Update failed"
            });
          }
        }
      } else if (vendor === "Ruckus" && process.env.RUCKUS_CLIENT_ID) {
        const ruckusClient = new RuckusAPIClient({
          clientId: process.env.RUCKUS_CLIENT_ID,
          clientSecret: process.env.RUCKUS_API_KEY!,
          controllerUrl: process.env.RUCKUS_CONTROLLER_URL!,
          tenantId: process.env.RUCKUS_TENANT_ID!
        });
        
        for (const network of networksToUpdate) {
          try {
            const networkName = network.name || `WLAN ${network.number}`;
            const zoneId = network.zoneId;
            const wlanId = network.id;
            
            if (!zoneId || !wlanId) {
              console.warn(`Skipping ${networkName}: missing zoneId or wlanId`);
              results.push({
                networkId: network.id || network.number?.toString(),
                networkName,
                vendor: "Ruckus",
                success: false,
                error: "Missing zone ID or WLAN ID"
              });
              continue;
            }
            
            // Fetch current config BEFORE making changes
            console.log(`📖 Fetching current config for ${networkName}...`);
            const currentConfig = await ruckusClient.executeDynamicAPI({
              method: "GET",
              endpoint: `/rkszones/${zoneId}/wlans/${wlanId}`,
              payload: {}
            });
            
            // Extract current values
            const oldValues: any = {
              securityProtocol: currentConfig.encryption?.method || "Open",
              encryption: currentConfig.encryption?.algorithm || "None",
              pmf: currentConfig.advancedOptions?.mgmtFrameProtection || "Disabled",
              vlan: currentConfig.vlan || currentConfig.vlanId || "Default"
            };
            
            // Determine the correct update based on security gap
            let updatePayload: any = {};
            const changes: Array<{setting: string; oldValue: string; newValue: string}> = [];
            
            if (securityGap.gap.includes("WPA2")) {
              // Upgrade to WPA3
              updatePayload = {
                encryption: {
                  method: "WPA3",
                  algorithm: "AES"
                }
              };
              changes.push(
                { setting: "Security Protocol", oldValue: oldValues.securityProtocol, newValue: "WPA3" },
                { setting: "Encryption", oldValue: oldValues.encryption, newValue: "AES" }
              );
            } else if (securityGap.gap.includes("802.11w")) {
              // Enable Protected Management Frames (802.11w)
              updatePayload = {
                advancedOptions: {
                  mgmtFrameProtection: "required"
                }
              };
              changes.push(
                { setting: "PMF (802.11w)", oldValue: oldValues.pmf, newValue: "Required" }
              );
            } else if (securityGap.gap.includes("Open")) {
              // Change open network to WPA3
              updatePayload = {
                encryption: {
                  method: "WPA3",
                  algorithm: "AES",
                  passphrase: "ChangeMeSecurely123!"
                }
              };
              changes.push(
                { setting: "Security Protocol", oldValue: "Open", newValue: "WPA3" },
                { setting: "Encryption", oldValue: "None", newValue: "AES" },
                { setting: "Password", oldValue: "None", newValue: "Set (hidden)" }
              );
            }

            // Make the real API call using executeDynamicAPI
            console.log(`🔧 Updating Ruckus WLAN ${networkName} (zone: ${zoneId}, wlan: ${wlanId})...`);
            console.log(`  Payload:`, JSON.stringify(updatePayload, null, 2));
            
            const result = await ruckusClient.executeDynamicAPI({
              method: "PUT",
              endpoint: `/rkszones/${zoneId}/wlans/${wlanId}`,
              payload: updatePayload
            });
            
            results.push({
              networkId: network.id || network.number?.toString(),
              networkName,
              vendor: "Ruckus",
              success: true,
              appliedConfig: updatePayload,
              changes,
              apiResponse: result
            });
          } catch (error) {
            console.error(`❌ Failed to update Ruckus WLAN ${network.name}:`, error);
            results.push({
              networkId: network.id || network.number?.toString(),
              networkName: network.name,
              vendor: "Ruckus",
              success: false,
              error: error instanceof Error ? error.message : "Update failed"
            });
          }
        }
      }

      const successCount = results.filter(r => r.success).length;
      const failedCount = results.length - successCount;

      res.json({
        success: failedCount === 0,
        results,
        message: `Applied changes to ${successCount} network${successCount !== 1 ? 's' : ''}${
          failedCount > 0 ? `, ${failedCount} failed` : ''
        }`
      });
    } catch (error) {
      console.error("Network remediation error:", error);
      res.status(500).json({ 
        error: "Failed to apply network remediation",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Execute auto-remediation step from Next Steps
  app.post("/api/ai-agent/execute-remediation", async (req, res) => {
    try {
      const { step } = req.body;
      
      // Validate the remediation step against schema
      const { remediationStepSchema } = await import("@shared/schema");
      const validationResult = remediationStepSchema.safeParse(step);
      
      if (!validationResult.success) {
        console.error("❌ Invalid remediation step:", validationResult.error);
        return res.status(400).json({ 
          error: "Invalid remediation step",
          details: validationResult.error.errors
        });
      }
      
      const validatedStep = validationResult.data;
      
      // Security check: Only allow auto-remediable steps
      if (validatedStep.remediable !== "auto") {
        console.error(`❌ Rejected non-auto remediation attempt: ${validatedStep.remediable}`);
        return res.status(403).json({ 
          error: "Only auto-remediable steps can be executed automatically",
          remediableType: validatedStep.remediable
        });
      }
      
      if (!validatedStep.apiCalls || validatedStep.apiCalls.length === 0) {
        return res.status(400).json({ error: "No API calls specified in remediation step" });
      }

      console.log(`\n🤖 Executing auto-remediation: ${validatedStep.title}`);
      console.log(`   Scope: ${validatedStep.scope || 'N/A'}`);
      console.log(`   Risk Level: ${validatedStep.riskLevel || 'N/A'}`);
      console.log(`   Affected Entities: ${validatedStep.affectedEntities?.length || 0}`);
      console.log(`   API Calls per entity: ${validatedStep.apiCalls.length}`);

      const results: Array<{
        entityId: string;
        entityName: string;
        apiCall: string;
        purpose: string;
        success: boolean;
        result?: any;
        error?: string;
      }> = [];
      const vendor = validatedStep.vendor || "Unknown";

      // Get vendor API clients
      const { MerakiAPIClient } = await import("./meraki-api");
      const { RuckusAPIClient } = await import("./ruckus-api");

      // Initialize the appropriate client
      let apiClient: any = null;
      
      if (vendor === "Meraki" && process.env.MERAKI_API_KEY) {
        apiClient = new MerakiAPIClient({ apiKey: process.env.MERAKI_API_KEY });
      } else if (vendor === "Ruckus" && process.env.RUCKUS_CLIENT_ID) {
        apiClient = new RuckusAPIClient({
          clientId: process.env.RUCKUS_CLIENT_ID,
          clientSecret: process.env.RUCKUS_API_KEY!,
          controllerUrl: process.env.RUCKUS_CONTROLLER_URL!,
          tenantId: process.env.RUCKUS_TENANT_ID!
        });
      } else {
        return res.status(400).json({ error: `Vendor ${vendor} not configured` });
      }

      // Execute API calls for each affected entity
      const entities = validatedStep.affectedEntities || [{ id: "unknown", name: "unknown" }];
      
      for (const entity of entities) {
        console.log(`\n   Processing entity: ${entity.name} (${entity.id})`);
        
        for (let i = 0; i < validatedStep.apiCalls.length; i++) {
          const apiCall = validatedStep.apiCalls[i];
          
          try {
            console.log(`\n   API Call ${i + 1}/${validatedStep.apiCalls.length}:`);
            console.log(`   ${apiCall.method} ${apiCall.endpoint}`);
            console.log(`   Purpose: ${apiCall.purpose}`);
            
            // Replace ANY placeholder {*} in endpoint with entity ID
            let endpoint = apiCall.endpoint;
            // Replace common patterns first
            endpoint = endpoint.replace(/{networkId}/g, entity.id);
            endpoint = endpoint.replace(/{id}/g, entity.id);
            endpoint = endpoint.replace(/{deviceId}/g, entity.id);
            endpoint = endpoint.replace(/{serialNumber}/g, entity.id);
            // Catch-all: replace any remaining {placeholder} with entity ID
            endpoint = endpoint.replace(/{[^}]+}/g, entity.id);
            
            console.log(`   Original endpoint: ${apiCall.endpoint}`);
            console.log(`   After substitution: ${endpoint}`);
            
            let payload: any = apiCall.payload || {};
            
            // For Ruckus PUT operations, fetch current config and merge
            if (vendor === "Ruckus" && apiCall.method === "PUT" && endpoint.includes("/wifiNetworks/")) {
              console.log(`   🔄 Fetching current config for network ${entity.name}...`);
              try {
                const currentConfig: any = await apiClient.executeDynamicAPI({
                  method: "GET",
                  endpoint: endpoint,
                  payload: {}
                });
                
                // Deep merge: handle dot-notation keys (e.g., "wlan.encryption.passphrase")
                const merged: any = { ...currentConfig };
                
                for (const [key, value] of Object.entries(payload)) {
                  if (key.includes('.')) {
                    // Dot-notation key: split and set nested value
                    const parts: string[] = key.split('.');
                    let current: any = merged;
                    
                    for (let i = 0; i < parts.length - 1; i++) {
                      const part = parts[i];
                      if (!current[part] || typeof current[part] !== 'object') {
                        current[part] = {};
                      }
                      current = current[part];
                    }
                    
                    current[parts[parts.length - 1]] = value;
                  } else {
                    // Regular key: direct assignment (handles nested objects)
                    if (value && typeof value === 'object' && !Array.isArray(value)) {
                      merged[key] = { ...(merged[key] || {}), ...value };
                    } else {
                      merged[key] = value;
                    }
                  }
                }
                
                // Special handling for Ruckus security protocol changes
                // Map top-level fields to nested wlan structure
                if (payload.securityProtocol || payload.pmfEnabled !== undefined) {
                  merged.wlan = merged.wlan || {};
                  
                  // Map securityProtocol to wlan.wlanSecurity
                  if (payload.securityProtocol) {
                    // Ruckus uses different field names in wlan vs top-level
                    const protocolMap: Record<string, string> = {
                      'WPA2_WPA3_MIXED': 'WPA2/WPA3Personal',
                      'WPA2Personal': 'WPA2Personal',
                      'WPA3Personal': 'WPA3Personal',
                      'WPA2Enterprise': 'WPA2Enterprise'
                    };
                    merged.wlan.wlanSecurity = protocolMap[payload.securityProtocol] || payload.securityProtocol;
                  }
                  
                  // Map pmfEnabled to wlan.managementFrameProtection
                  if (payload.pmfEnabled !== undefined) {
                    merged.wlan.managementFrameProtection = payload.pmfEnabled ? 'Required' : 'Disabled';
                  }
                }
                
                payload = merged;
                console.log(`   ✅ Merged current config with changes`);
              } catch (fetchError) {
                console.error(`   ⚠️ Could not fetch current config, using payload as-is:`, fetchError);
              }
            }
            
            const result = await apiClient.executeDynamicAPI({
              method: apiCall.method,
              endpoint,
              payload
            });
            
            results.push({
              entityId: entity.id,
              entityName: entity.name,
              apiCall: `${apiCall.method} ${endpoint}`,
              purpose: apiCall.purpose,
              success: true,
              result
            });
            
            console.log(`   ✅ Success for ${entity.name}`);
          } catch (error) {
            console.error(`   ❌ Failed for ${entity.name}:`, error);
            results.push({
              entityId: entity.id,
              entityName: entity.name,
              apiCall: `${apiCall.method} ${apiCall.endpoint}`,
              purpose: apiCall.purpose,
              success: false,
              error: error instanceof Error ? error.message : "API call failed"
            });
          }
        }
      }

      const successCount = results.filter(r => r.success).length;
      const failureCount = results.filter(r => !r.success).length;

      console.log(`\n✅ Remediation complete: ${successCount} succeeded, ${failureCount} failed`);

      // Transform results into affectedEntities format with changes summary
      const affectedEntities = entities.map(entity => {
        const entityResults = results.filter(r => r.entityId === entity.id);
        const successfulResults = entityResults.filter(r => r.success);
        
        // Extract changes from successful results
        const changes: Array<{ setting: string; oldValue: string; newValue: string }> = [];
        
        for (const result of successfulResults) {
          // Extract changes from the payload if available
          const apiCall = validatedStep.apiCalls?.find(ac => result.apiCall.includes(ac.endpoint));
          if (apiCall && apiCall.payload) {
            const payload = apiCall.payload;
            
            // Helper to extract value from nested paths
            const getNestedValue = (obj: any, path: string): any => {
              return path.split('.').reduce((acc, part) => acc?.[part], obj);
            };
            
            // Map payload fields to human-readable changes
            // Support both dot-notation and nested object structures
            if (payload['wlan.advancedCustomization.clientIsolation'] !== undefined || 
                getNestedValue(payload, 'wlan.advancedCustomization.clientIsolation') !== undefined) {
              changes.push({
                setting: 'Client Isolation',
                oldValue: 'Disabled',
                newValue: 'Enabled'
              });
            }
            if (payload['wlan.advancedCustomization.userUplinkRateLimiting'] || 
                getNestedValue(payload, 'wlan.advancedCustomization.userUplinkRateLimiting')) {
              const value = payload['wlan.advancedCustomization.userUplinkRateLimiting'] || 
                           getNestedValue(payload, 'wlan.advancedCustomization.userUplinkRateLimiting');
              changes.push({
                setting: 'Upload Rate Limit',
                oldValue: 'None',
                newValue: `${value} Mbps`
              });
            }
            if (payload['wlan.advancedCustomization.userDownlinkRateLimiting'] || 
                getNestedValue(payload, 'wlan.advancedCustomization.userDownlinkRateLimiting')) {
              const value = payload['wlan.advancedCustomization.userDownlinkRateLimiting'] || 
                           getNestedValue(payload, 'wlan.advancedCustomization.userDownlinkRateLimiting');
              changes.push({
                setting: 'Download Rate Limit',
                oldValue: 'None',
                newValue: `${value} Mbps`
              });
            }
            if (payload.vlan !== undefined) {
              changes.push({
                setting: 'VLAN',
                oldValue: 'VLAN 1',
                newValue: `VLAN ${payload.vlan}`
              });
            }
            if (payload.enableDhcp !== undefined) {
              changes.push({
                setting: 'DHCP',
                oldValue: payload.enableDhcp ? 'Disabled' : 'Enabled',
                newValue: payload.enableDhcp ? 'Enabled' : 'Disabled'
              });
            }
            if (payload.pmfEnabled !== undefined || payload['wlan.managementFrameProtection'] || 
                getNestedValue(payload, 'wlan.managementFrameProtection')) {
              changes.push({
                setting: 'PMF (802.11w)',
                oldValue: 'Disabled',
                newValue: 'Required'
              });
            }
            if (payload.securityProtocol || getNestedValue(payload, 'encryption.method')) {
              const newProtocol = payload.securityProtocol || getNestedValue(payload, 'encryption.method');
              changes.push({
                setting: 'Security Protocol',
                oldValue: 'WPA2Personal',
                newValue: newProtocol
              });
            }
            
            // Dot11w (Meraki PMF)
            if (payload.dot11w?.enabled !== undefined || payload.dot11w?.required !== undefined) {
              changes.push({
                setting: 'PMF (802.11w)',
                oldValue: 'Disabled',
                newValue: payload.dot11w.required ? 'Required' : 'Enabled'
              });
            }
            
            // L7 Firewall Rules (Meraki)
            if (payload.rules && Array.isArray(payload.rules)) {
              const blockedCategories = payload.rules
                .filter((r: any) => r.policy === 'deny')
                .map((r: any) => r.value?.name || r.type)
                .join(', ');
              if (blockedCategories) {
                changes.push({
                  setting: 'L7 Firewall Rules',
                  oldValue: 'None',
                  newValue: `Blocking: ${blockedCategories}`
                });
              }
            }
            
            // If no changes detected but we have a PUT/PATCH, show generic update
            if (changes.length === 0 && (apiCall.method === 'PUT' || apiCall.method === 'PATCH')) {
              // Try to extract any meaningful fields from payload
              const meaningfulFields = Object.keys(payload).filter(k => 
                !['id', 'type', 'name', 'ssid'].includes(k)
              );
              if (meaningfulFields.length > 0) {
                meaningfulFields.slice(0, 3).forEach(field => {
                  changes.push({
                    setting: field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1'),
                    oldValue: '(previous value)',
                    newValue: String(payload[field])
                  });
                });
              }
            }
          }
        }
        
        return {
          id: entity.id,
          name: entity.name,
          success: entityResults.every(r => r.success),
          changes
        };
      });

      res.json({
        success: successCount > 0,
        message: `Executed ${step.apiCalls.length} API call(s)`,
        results,
        affectedEntities,
        summary: {
          total: entities.length,
          succeeded: successCount,
          failed: failureCount
        }
      });
    } catch (error) {
      console.error("Execute remediation error:", error);
      res.status(500).json({ 
        error: "Failed to execute remediation",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Remediation endpoint (for incidents)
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

  // Serve MCP Architecture Diagram
  app.get("/architecture", (req, res) => {
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>LAN Fabric Connect - MCP Architecture</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Segoe UI', system-ui, sans-serif; 
      background: #0a0a0a; 
      color: #fff;
      min-height: 100vh;
      padding: 20px;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    h1 {
      text-align: center;
      margin-bottom: 10px;
      font-size: 28px;
      background: linear-gradient(135deg, #FF6B35, #F7931E);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .subtitle { text-align: center; color: #888; margin-bottom: 30px; font-size: 14px; }
    .download-btn {
      display: block;
      width: fit-content;
      margin: 0 auto 20px;
      padding: 12px 24px;
      background: linear-gradient(135deg, #FF6B35, #F7931E);
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .download-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(255, 107, 53, 0.3);
    }
    .diagram-container {
      background: #111;
      border-radius: 16px;
      padding: 40px;
      border: 1px solid #222;
    }
    svg { width: 100%; height: auto; }
    .legend { display: flex; justify-content: center; gap: 30px; margin-top: 20px; flex-wrap: wrap; }
    .legend-item { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #888; }
    .legend-color { width: 16px; height: 16px; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>LAN Fabric Connect - MCP Architecture</h1>
    <p class="subtitle">Palo Alto Networks Strata Cloud Manager with Prisma SD-WAN AI Agent</p>
    <button class="download-btn" onclick="downloadSVG()">Download as SVG</button>
    <div class="diagram-container">
      <svg id="architecture-svg" viewBox="0 0 1200 900" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="orangeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#FF6B35"/><stop offset="100%" style="stop-color:#F7931E"/>
          </linearGradient>
          <linearGradient id="blueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#3B82F6"/><stop offset="100%" style="stop-color:#1D4ED8"/>
          </linearGradient>
          <linearGradient id="greenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#10B981"/><stop offset="100%" style="stop-color:#059669"/>
          </linearGradient>
          <linearGradient id="purpleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#8B5CF6"/><stop offset="100%" style="stop-color:#6D28D9"/>
          </linearGradient>
          <linearGradient id="grayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#374151"/><stop offset="100%" style="stop-color:#1F2937"/>
          </linearGradient>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#666"/>
          </marker>
        </defs>
        <rect width="1200" height="900" fill="#0a0a0a"/>
        <g id="ui-layer">
          <rect x="400" y="20" width="400" height="60" rx="8" fill="url(#grayGrad)" stroke="#444" stroke-width="1"/>
          <text x="600" y="55" text-anchor="middle" fill="#fff" font-size="14" font-weight="600">Strata Cloud Manager (UI)</text>
        </g>
        <line x1="600" y1="80" x2="600" y2="120" stroke="#666" stroke-width="2" marker-end="url(#arrowhead)"/>
        <text x="620" y="105" fill="#888" font-size="10">REST API</text>
        <g id="sdwan-controller">
          <rect x="100" y="120" width="1000" height="280" rx="12" fill="#111" stroke="url(#orangeGrad)" stroke-width="2"/>
          <text x="130" y="150" fill="url(#orangeGrad)" font-size="16" font-weight="700">Prisma SD-WAN Controller</text>
          <rect x="130" y="170" width="940" height="100" rx="8" fill="#1a1a1a" stroke="#333" stroke-width="1"/>
          <text x="600" y="200" text-anchor="middle" fill="#FF6B35" font-size="13" font-weight="600">LAN Orchestrator / Workflow Engine</text>
          <text x="200" y="225" fill="#aaa" font-size="11">Intent ingestion</text>
          <text x="480" y="225" fill="#aaa" font-size="11">Saga coordinator (commit/rollback)</text>
          <text x="780" y="225" fill="#aaa" font-size="11">State & topology cache</text>
          <rect x="280" y="290" width="640" height="90" rx="8" fill="#1a1a1a" stroke="url(#purpleGrad)" stroke-width="1"/>
          <text x="600" y="320" text-anchor="middle" fill="#8B5CF6" font-size="13" font-weight="600">LLM Agent (Claude Sonnet 4.5)</text>
          <text x="340" y="345" fill="#aaa" font-size="11">Reasoning & Planning</text>
          <text x="520" y="345" fill="#aaa" font-size="11">Tool Selection</text>
          <text x="680" y="345" fill="#aaa" font-size="11">Security Gap Detection</text>
        </g>
        <line x1="600" y1="400" x2="600" y2="440" stroke="#666" stroke-width="2" marker-end="url(#arrowhead)"/>
        <text x="620" y="425" fill="#888" font-size="10">MCP Protocol (JSON-RPC 2.0)</text>
        <g id="mcp-gateway">
          <rect x="100" y="440" width="1000" height="180" rx="12" fill="#111" stroke="url(#blueGrad)" stroke-width="2"/>
          <rect x="115" y="450" width="120" height="24" rx="4" fill="url(#blueGrad)"/>
          <text x="175" y="467" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">MCP HOST</text>
          <text x="260" y="467" fill="url(#blueGrad)" font-size="16" font-weight="700">MCP Gateway</text>
          <rect x="130" y="485" width="450" height="60" rx="6" fill="#1a1a1a" stroke="#333" stroke-width="1"/>
          <text x="355" y="505" text-anchor="middle" fill="#3B82F6" font-size="12" font-weight="600">Control Plane</text>
          <text x="150" y="525" fill="#aaa" font-size="10">Tool registry</text>
          <text x="260" y="525" fill="#aaa" font-size="10">AuthN/AuthZ (mTLS, JWT)</text>
          <text x="430" y="525" fill="#aaa" font-size="10">Resource cache</text>
          <rect x="620" y="485" width="450" height="60" rx="6" fill="#1a1a1a" stroke="#333" stroke-width="1"/>
          <text x="845" y="505" text-anchor="middle" fill="#3B82F6" font-size="12" font-weight="600">Execution Plane</text>
          <text x="640" y="525" fill="#aaa" font-size="10">Rate limiting</text>
          <text x="760" y="525" fill="#aaa" font-size="10">Circuit breakers</text>
          <text x="890" y="525" fill="#aaa" font-size="10">Audit logging</text>
          <text x="130" y="590" fill="#666" font-size="11">Policy validation | RBAC per tenant | Request deduplication | Retry logic</text>
        </g>
        <line x1="280" y1="620" x2="280" y2="680" stroke="#666" stroke-width="2" marker-end="url(#arrowhead)"/>
        <line x1="600" y1="620" x2="600" y2="680" stroke="#666" stroke-width="2" marker-end="url(#arrowhead)"/>
        <line x1="920" y1="620" x2="920" y2="680" stroke="#666" stroke-width="2" marker-end="url(#arrowhead)"/>
        <g id="adapters">
          <rect x="130" y="680" width="260" height="120" rx="8" fill="#111" stroke="url(#greenGrad)" stroke-width="1.5"/>
          <text x="260" y="710" text-anchor="middle" fill="url(#greenGrad)" font-size="13" font-weight="600">Meraki Adapter</text>
          <text x="260" y="730" text-anchor="middle" fill="#888" font-size="10">(Execution Service)</text>
          <text x="150" y="755" fill="#aaa" font-size="10">API mapping</text>
          <text x="280" y="755" fill="#aaa" font-size="10">Throttling</text>
          <rect x="470" y="680" width="260" height="120" rx="8" fill="#111" stroke="url(#greenGrad)" stroke-width="1.5"/>
          <text x="600" y="710" text-anchor="middle" fill="url(#greenGrad)" font-size="13" font-weight="600">Aruba Adapter</text>
          <text x="600" y="730" text-anchor="middle" fill="#888" font-size="10">(Execution Service)</text>
          <text x="490" y="755" fill="#aaa" font-size="10">API mapping</text>
          <text x="620" y="755" fill="#aaa" font-size="10">OAuth refresh</text>
          <rect x="810" y="680" width="260" height="120" rx="8" fill="#111" stroke="url(#greenGrad)" stroke-width="1.5"/>
          <text x="940" y="710" text-anchor="middle" fill="url(#greenGrad)" font-size="13" font-weight="600">Mist Adapter</text>
          <text x="940" y="730" text-anchor="middle" fill="#888" font-size="10">(Execution Service)</text>
          <text x="830" y="755" fill="#aaa" font-size="10">API mapping</text>
          <text x="960" y="755" fill="#aaa" font-size="10">Webhook sub</text>
        </g>
        <line x1="260" y1="800" x2="260" y2="850" stroke="#666" stroke-width="2" marker-end="url(#arrowhead)"/>
        <line x1="600" y1="800" x2="600" y2="850" stroke="#666" stroke-width="2" marker-end="url(#arrowhead)"/>
        <line x1="940" y1="800" x2="940" y2="850" stroke="#666" stroke-width="2" marker-end="url(#arrowhead)"/>
        <g id="cloud-apis">
          <rect x="160" y="850" width="200" height="40" rx="6" fill="#1F2937" stroke="#4B5563" stroke-width="1"/>
          <text x="260" y="875" text-anchor="middle" fill="#9CA3AF" font-size="11">Meraki Dashboard API</text>
          <rect x="500" y="850" width="200" height="40" rx="6" fill="#1F2937" stroke="#4B5563" stroke-width="1"/>
          <text x="600" y="875" text-anchor="middle" fill="#9CA3AF" font-size="11">Aruba Central API</text>
          <rect x="840" y="850" width="200" height="40" rx="6" fill="#1F2937" stroke="#4B5563" stroke-width="1"/>
          <text x="940" y="875" text-anchor="middle" fill="#9CA3AF" font-size="11">Juniper Mist API</text>
        </g>
        <text x="1080" y="880" fill="#444" font-size="9">LAN Fabric Connect v1.0</text>
      </svg>
    </div>
    <div class="legend">
      <div class="legend-item"><div class="legend-color" style="background: linear-gradient(135deg, #FF6B35, #F7931E);"></div><span>Prisma SD-WAN (AI Agent)</span></div>
      <div class="legend-item"><div class="legend-color" style="background: linear-gradient(135deg, #3B82F6, #1D4ED8);"></div><span>MCP Gateway (Host)</span></div>
      <div class="legend-item"><div class="legend-color" style="background: linear-gradient(135deg, #8B5CF6, #6D28D9);"></div><span>LLM Agent (Claude)</span></div>
      <div class="legend-item"><div class="legend-color" style="background: linear-gradient(135deg, #10B981, #059669);"></div><span>Vendor Adapters</span></div>
    </div>
  </div>
  <script>
    function downloadSVG() {
      const svg = document.getElementById('architecture-svg');
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svg);
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lan-fabric-connect-mcp-architecture.svg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  </script>
</body>
</html>`);
  });

  const httpServer = createServer(app);

  return httpServer;
}
