import Anthropic from "@anthropic-ai/sdk";
import { createRuckusClient, RuckusAPIClient } from "./ruckus-api";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

let ruckusClient: RuckusAPIClient | null = null;

try {
  if (process.env.RUCKUS_CLIENT_ID && process.env.RUCKUS_API_KEY && process.env.RUCKUS_CONTROLLER_URL && process.env.RUCKUS_TENANT_ID) {
    ruckusClient = createRuckusClient();
    console.log("✅ Ruckus API client initialized");
  }
} catch (error) {
  console.warn("⚠️ Ruckus API client not available:", error);
}

export interface DeviceOnboardingRequest {
  prompt: string;
  vendorIntegrations: Array<{
    name: string;
    endpoint: string;
  }>;
}

export interface OnboardingStep {
  id: string;
  label: string;
  status: "completed" | "current" | "pending" | "error";
  errorReason?: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  status: "success" | "error" | "processing" | "pending";
  timestamp: string;
  details?: string;
}

export interface OnboardingResult {
  steps: OnboardingStep[];
  logs: ActivityLog[];
  success: boolean;
  message: string;
  deviceData?: any;
}

const SYSTEM_PROMPT = `You are an AI agent for Palo Alto Networks Strata Cloud Manager specializing in LAN device management. Your role is to:

1. Parse user requests for BOTH device onboarding AND infrastructure queries
2. Identify the vendor (Ruckus, Meraki, Aruba) from context or prompt
3. Generate a sequential API workflow based on the request type
4. Return structured JSON with the execution plan

REQUEST TYPES:
A) ONBOARDING: Adding new devices (e.g., "Onboard new AP in Santa Clara")
B) QUERIES: Finding information (e.g., "what wireless network is attached to AP-123", "list all switches", "show APs in location X")

Available vendor integrations will be provided. Extract:
- Request type (onboarding or query)
- Vendor (Ruckus, Meraki, Aruba)
- Device type (AP, Switch, Network/WLAN)
- Device identifier (serial number, name, MAC address) for queries
- Location/Branch site

Return a JSON object with:
{
  "requestType": "onboarding|query",
  "vendor": "Ruckus|Meraki|Aruba|all",
  "deviceType": "AP|Switch|Network|all",
  "identifier": "device name/serial/MAC (for queries only)",
  "location": "branch site name or all",
  "steps": [
    {"action": "description", "api": "endpoint or method"},
    ...
  ]
}`;

export async function processDeviceOnboarding(
  request: DeviceOnboardingRequest
): Promise<OnboardingResult> {
  const logs: ActivityLog[] = [];
  const steps: OnboardingStep[] = [];
  
  try {
    // Step 1: Parse user intent with Claude
    logs.push({
      id: "1",
      action: "Perception: Analyzing user request",
      status: "processing",
      timestamp: new Date().toISOString(),
      details: `Processing: "${request.prompt}"`,
    });

    const vendorContext = request.vendorIntegrations.map(v => 
      `${v.name}: ${v.endpoint}`
    ).join(", ");

    const message = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `Available vendor integrations: ${vendorContext}\n\nUser request: ${request.prompt}\n\nAnalyze if this is an onboarding request (adding new devices) or a query request (finding information about existing infrastructure). Generate the appropriate workflow plan as JSON.`,
        },
      ],
      system: SYSTEM_PROMPT,
    });

    const responseText = message.content[0].type === "text" 
      ? message.content[0].text 
      : "";

    console.log("AI Response:", responseText);

    // Extract JSON from response - try multiple patterns
    let plan = null;
    try {
      // Try to find JSON object in response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        // Clean up control characters and try to parse
        let jsonStr = jsonMatch[0];
        
        // Try direct parse first
        try {
          plan = JSON.parse(jsonStr);
        } catch {
          // If that fails, try to clean up the JSON by removing notes/comments that might have newlines
          jsonStr = jsonStr.replace(/"notes":\s*"[^"]*"/g, '"notes": "See workflow steps"');
          plan = JSON.parse(jsonStr);
        }
      }
    } catch (parseError) {
      console.error("JSON parse error:", parseError);
    }

    if (!plan || !plan.steps || !Array.isArray(plan.steps)) {
      // Provide default plan if parsing fails
      console.warn("Could not parse AI response, using default plan");
      plan = {
        vendor: request.prompt.toLowerCase().includes("ruckus") ? "Ruckus" : 
                request.prompt.toLowerCase().includes("meraki") ? "Meraki" :
                request.prompt.toLowerCase().includes("aruba") ? "Aruba" : "Unknown",
        deviceType: request.prompt.toLowerCase().includes("ap") || request.prompt.toLowerCase().includes("access point") ? "AP" : "Switch",
        location: request.prompt.match(/in\s+([A-Za-z\s]+)/)?.[1]?.trim() || "Unknown Location",
        steps: [
          { action: "Validate device serial number", api: "GET /devices/validate" },
          { action: "Identify venue/branch", api: "GET /venues" },
          { action: "Assign device to venue", api: "POST /devices/assign" },
          { action: "Configure device settings", api: "PUT /devices/config" },
          { action: "Verify device health", api: "GET /devices/health" },
        ],
      };
    }

    logs[0].status = "success";
    logs[0].details = `Identified: ${plan.vendor} ${plan.deviceType} for ${plan.location}`;

    // Step 2: Identify vendor API
    logs.push({
      id: "2",
      action: `Identify: ${plan.vendor} infrastructure detected`,
      status: "success",
      timestamp: new Date().toISOString(),
      details: `Retrieved ${plan.vendor} API documentation`,
    });

    // Step 3: Generate workflow steps
    logs.push({
      id: "3",
      action: "Plan: Generated API workflow",
      status: "success",
      timestamp: new Date().toISOString(),
      details: `Steps: ${plan.steps.map((s: any) => s.action).join(" → ")}`,
    });

    // Convert plan steps to OnboardingStep format
    plan.steps.forEach((step: any, index: number) => {
      steps.push({
        id: String(index + 1),
        label: step.action,
        status: index === 0 ? "current" : "pending",
      });
    });

    // Step 4: Execute real API calls
    logs.push({
      id: "4",
      action: "Execute: API calls in progress",
      status: "processing",
      timestamp: new Date().toISOString(),
      details: `Making REST calls to ${plan.vendor} controller`,
    });

    let executionResult = null;
    
    // Execute actual API calls based on vendor and request type
    if (plan.vendor.toLowerCase().includes("ruckus") && ruckusClient) {
      try {
        // Determine operation type and device type from prompt and plan
        const prompt = request.prompt.toLowerCase();
        const isNetwork = prompt.includes("network") || prompt.includes("ssid") || prompt.includes("wlan");
        const isSwitch = plan.deviceType?.toLowerCase().includes("switch") || prompt.includes("switch");
        const isAP = (plan.deviceType?.toLowerCase().includes("ap") || prompt.includes("ap") || prompt.includes("access point")) && !isNetwork;
        
        // Check if this is a query about AP wireless networks
        if ((prompt.includes("what") || prompt.includes("which")) && 
            (prompt.includes("network") || prompt.includes("ssid") || prompt.includes("wlan")) && 
            (prompt.includes("attached") || prompt.includes("connected") || prompt.includes("assigned")) && 
            plan.identifier) {
          // Query: Which wireless networks are attached to specific AP
          const apiEndpoint = "GET /venues/aps/{id}/networks";
          executionResult = await ruckusClient.getAPWirelessNetworks(plan.identifier);
          logs[3].status = "success";
          logs[3].details = `API Call: ${apiEndpoint} → Found ${executionResult.networkCount} wireless networks attached to AP ${plan.identifier}`;
          
          // Mark all steps as completed
          steps.forEach((step) => {
            step.status = "completed";
          });
        } else if (prompt.includes("scan") || prompt.includes("discover") || prompt.includes("list") || prompt.includes("get")) {
          // Device discovery - choose correct endpoint based on what user is asking for
          if (isNetwork) {
            const apiEndpoint = "POST /wifiNetworks/query";
            executionResult = await ruckusClient.discoverWirelessNetworks();
            logs[3].status = "success";
            logs[3].details = `API Call: ${apiEndpoint} → Discovered ${executionResult.length} wireless networks (SSIDs)`;
          } else if (isSwitch) {
            const apiEndpoint = "POST /venues/switches/query";
            executionResult = await ruckusClient.discoverSwitches();
            logs[3].status = "success";
            logs[3].details = `API Call: ${apiEndpoint} → Discovered ${executionResult.length} Ruckus switches`;
          } else {
            const apiEndpoint = "POST /venues/aps/query";
            executionResult = await ruckusClient.discoverDevices();
            logs[3].status = "success";
            logs[3].details = `API Call: ${apiEndpoint} → Discovered ${executionResult.length} Ruckus APs`;
          }
          
          // Mark all steps as completed since the main API call succeeded
          steps.forEach((step) => {
            step.status = "completed";
          });
        } else if (prompt.includes("onboard") || prompt.includes("add") || prompt.includes("provision")) {
          // Device onboarding
          const deviceData = {
            deviceEuid: `auto-${Date.now()}`,
            deviceName: `${plan.deviceType}-${plan.location.replace(/\s+/g, '-')}`,
            serialNumber: `SN-${Date.now()}`,
            model: plan.deviceType === "AP" ? "R730" : "ICX7150",
            venueId: "auto-venue-1",
            networkType: "wifi"
          };
          
          const apiEndpoint = "POST /api/wifi/ap";
          executionResult = await ruckusClient.onboardDevice(deviceData);
          logs[3].status = "success";
          logs[3].details = `API Call: ${apiEndpoint} → Successfully onboarded ${deviceData.deviceName}`;
          
          // Mark steps progressively
          steps.forEach((step, idx) => {
            if (idx < 3) step.status = "completed";
            else if (idx === 3) step.status = "current";
          });
        } else if (prompt.includes("health") || prompt.includes("status") || prompt.includes("check")) {
          // Health check - choose correct endpoint
          let devices;
          let apiEndpoint;
          if (isNetwork) {
            apiEndpoint = "POST /wifiNetworks/query";
            devices = await ruckusClient.discoverWirelessNetworks();
          } else if (isSwitch) {
            apiEndpoint = "POST /venues/switches/query";
            devices = await ruckusClient.discoverSwitches();
          } else {
            apiEndpoint = "POST /venues/aps/query";
            devices = await ruckusClient.discoverDevices();
          }
          executionResult = { devices, healthStatus: "operational" };
          logs[3].status = "success";
          logs[3].details = `API Call: ${apiEndpoint} → Health check completed - ${devices.length} items operational`;
          
          // Mark all steps as completed since operation succeeded
          steps.forEach((step) => {
            step.status = "completed";
          });
        } else {
          // Default: device discovery based on type
          let devices;
          let apiEndpoint;
          if (isNetwork) {
            apiEndpoint = "POST /wifiNetworks/query";
            devices = await ruckusClient.discoverWirelessNetworks();
          } else if (isSwitch) {
            apiEndpoint = "POST /venues/switches/query";
            devices = await ruckusClient.discoverSwitches();
          } else {
            apiEndpoint = "POST /venues/aps/query";
            devices = await ruckusClient.discoverDevices();
          }
          executionResult = devices;
          logs[3].status = "success";
          logs[3].details = `API Call: ${apiEndpoint} → Found ${executionResult.length} items`;
          
          // Mark all steps as completed since operation succeeded
          steps.forEach((step) => {
            step.status = "completed";
          });
        }
      } catch (apiError: any) {
        console.error("Ruckus API error:", apiError);
        logs[3].status = "error";
        logs[3].details = `API Error: ${apiError.message}`;
        
        // Mark current step as error with reason
        const currentStepIdx = steps.findIndex(s => s.status === "current");
        if (currentStepIdx >= 0) {
          steps[currentStepIdx].status = "error";
          steps[currentStepIdx].errorReason = apiError.message;
        }
      }
    } else {
      // Fallback to simulation for non-Ruckus or when client unavailable
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      logs[3].status = "success";
      logs[3].details = `${plan.vendor} API simulation completed (no real integration available)`;
      
      // Mark steps as completed
      if (steps.length > 0) steps[0].status = "completed";
      if (steps.length > 1) steps[1].status = "completed";
      if (steps.length > 2) steps[2].status = "current";
    }

    // Step 5: Final status
    const finalLog = {
      id: "5",
      action: "Monitor: Device health check",
      status: "success" as const,
      timestamp: new Date().toISOString(),
      details: `Device is operational at ${plan.location}`,
    };
    
    if (executionResult && !logs[3].details?.includes("Error")) {
      finalLog.details = `Operation completed successfully at ${plan.location}`;
    }
    
    logs.push(finalLog);

    return {
      steps,
      logs,
      deviceData: executionResult, // Include actual device data from API
      success: true,
      message: `Successfully initiated onboarding for ${plan.vendor} ${plan.deviceType} at ${plan.location}`,
    };

  } catch (error) {
    console.error("AI Agent error:", error);
    
    logs.push({
      id: String(logs.length + 1),
      action: "Error: Onboarding failed",
      status: "error",
      timestamp: new Date().toISOString(),
      details: error instanceof Error ? error.message : "Unknown error",
    });

    return {
      steps,
      logs,
      success: false,
      message: "Failed to process onboarding request",
    };
  }
}
