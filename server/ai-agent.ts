import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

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
}

const SYSTEM_PROMPT = `You are an AI agent for Palo Alto Networks Strata Cloud Manager specializing in LAN device onboarding. Your role is to:

1. Parse user requests for device onboarding (e.g., "Onboard new AP in Santa Clara")
2. Identify the vendor (Ruckus, Meraki, Aruba) from context or prompt
3. Generate a sequential API workflow to onboard the device
4. Return structured JSON with the onboarding plan

Available vendor integrations will be provided. Extract:
- Device type (AP, Switch)
- Location/Branch site
- Vendor (if mentioned)
- Any specific configuration requirements

Return a JSON object with:
{
  "vendor": "Ruckus|Meraki|Aruba",
  "deviceType": "AP|Switch",
  "location": "branch site name",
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
          content: `Available vendor integrations: ${vendorContext}\n\nUser request: ${request.prompt}\n\nGenerate the onboarding workflow plan as JSON.`,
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
        plan = JSON.parse(jsonMatch[0]);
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

    // Step 4: Simulate API execution
    logs.push({
      id: "4",
      action: "Execute: API calls in progress",
      status: "processing",
      timestamp: new Date().toISOString(),
      details: `Making REST calls to ${plan.vendor} controller`,
    });

    // Simulate device onboarding (in real implementation, call actual vendor APIs)
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Mark first few steps as completed
    if (steps.length > 0) steps[0].status = "completed";
    if (steps.length > 1) steps[1].status = "completed";
    if (steps.length > 2) steps[2].status = "current";

    logs[3].status = "success";
    logs[3].details = `${plan.vendor} API calls completed successfully`;

    // Step 5: Monitor device health
    logs.push({
      id: "5",
      action: "Monitor: Device health check",
      status: "success",
      timestamp: new Date().toISOString(),
      details: `Device is operational at ${plan.location}`,
    });

    return {
      steps,
      logs,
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
