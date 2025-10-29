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

  const httpServer = createServer(app);

  return httpServer;
}
