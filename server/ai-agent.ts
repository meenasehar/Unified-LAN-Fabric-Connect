import Anthropic from "@anthropic-ai/sdk";
import { createRuckusClient, RuckusAPIClient } from "./ruckus-api";
import { RUCKUS_API_DOCUMENTATION } from "./ruckus-api-docs";
import { MerakiAPIClient } from "./meraki-api";
import { merakiApiDocumentation } from "./meraki-api-docs";
import { RemediationStep, remediationStepSchema } from "@shared/schema";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

let ruckusClient: RuckusAPIClient | null = null;
let merakiClient: MerakiAPIClient | null = null;

try {
  if (process.env.RUCKUS_CLIENT_ID && process.env.RUCKUS_API_KEY && process.env.RUCKUS_CONTROLLER_URL && process.env.RUCKUS_TENANT_ID) {
    ruckusClient = createRuckusClient();
    console.log("✅ Ruckus API client initialized");
  }
} catch (error) {
  console.warn("⚠️ Ruckus API client not available:", error);
}

try {
  if (process.env.MERAKI_API_KEY) {
    merakiClient = new MerakiAPIClient({
      apiKey: process.env.MERAKI_API_KEY,
    });
    console.log("✅ Meraki API client initialized");
  }
} catch (error) {
  console.warn("⚠️ Meraki API client not available:", error);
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

export interface SecurityGap {
  id: string;
  vendor: string;
  networkName: string;
  networkId: string;
  severity: "critical" | "high" | "medium" | "low";
  gap: string;
  recommendation: string;
  affectedDeviceCount: number;
  remediable: boolean;
  currentConfig?: string;
  proposedConfig?: string;
}

export interface OnboardingResult {
  steps: OnboardingStep[];
  logs: ActivityLog[];
  success: boolean;
  message: string;
  deviceData?: any;
  analysis?: string; // Claude's detailed natural language analysis and insights
  summary?: string; // Short, concise answer to the user's question
  nextSteps?: string; // AI-generated context-specific next steps and recommendations (legacy text format)
  remediationSteps?: RemediationStep[]; // Structured next steps with auto-remediation metadata
  securityGaps?: SecurityGap[]; // Detected security issues with remediation options
}

const SYSTEM_PROMPT = `You are an AI agent for Palo Alto Networks Strata Cloud Manager specializing in multi-vendor LAN device management. Your role is to dynamically construct API calls based on user requests.

You have access to API documentation for multiple vendors. Analyze the user's question to determine which vendor they're referring to, then use the appropriate API documentation.

## RUCKUS CLOUD API DOCUMENTATION

${RUCKUS_API_DOCUMENTATION}

## MERAKI DASHBOARD API DOCUMENTATION

${merakiApiDocumentation}

INSTRUCTIONS:
1. Analyze the user's natural language request
2. **VENDOR DETECTION**:
   - If user mentions specific vendor (e.g., "Meraki APs", "Ruckus devices"), use that vendor only
   - If user asks GENERIC question (e.g., "health of APs", "list all access points", "radio health"), return vendor="All" to query ALL vendors
   - Generic indicators: "APs", "access points", "wireless", "network" WITHOUT vendor name
3. **STOP AND CHECK**: Does the user's request require creating/modifying resources?
4. **DUPLICATE CHECK FOR NETWORK CREATION**: If creating a wireless network, ALWAYS query existing networks FIRST
5. **CRITICAL RULE - IMPROVISE FIELDS**: You are SMART and CREATIVE - generate meaningful defaults for ALL fields except passwords
6. **ONLY ASK FOR PASSWORDS**: Never ask for names, SSIDs, or VLANs - generate them intelligently from context
7. **IF PASSWORD PROVIDED**: First check for duplicates, then proceed with API call using improvised names/SSIDs/VLANs
8. **IF PASSWORD MISSING (dpsk/psk only)**: Only then return requestType="needs_information"

CRITICAL FOR RUCKUS NETWORK CREATION:
- When creating Ruckus wireless networks (POST /wifiNetworks), the "type" field MUST be lowercase
- Valid values: "dpsk", "psk", "open", "guest", "aaa", "hotspot20"
- NEVER use uppercase (NOT "DPSK", "PSK", etc.) - the API will reject it

**FIELDS YOU CAN IMPROVISE** (if not provided by user):
  * name: Generate from context (e.g., "Corporate-WiFi", "Guest-Network", "Office-Wireless")
  * ssid: Use same as name or generate meaningful SSID
  * vlan: ONLY specify if user explicitly mentions VLAN (e.g., "put on VLAN 100"). Otherwise omit VLAN from payload to use system default
  * encryption method: Default to WPA2/AES (or WPA3/WPA2_WPA3_MIXED for enhanced security)

**SECURITY BEST PRACTICES** (apply when CREATING NEW networks only - NOT for updating existing networks):
  * **Corporate Networks (NEW NETWORKS ONLY)**: DPSK (dynamic PSK) for better security, WPA3 or WPA2_WPA3_MIXED encryption
  * **Guest Networks (NEW NETWORKS ONLY)**: PSK or open, WPA2/AES minimum
  * **Encryption Priority**: WPA3 > WPA2_WPA3_MIXED > WPA2 (always use AES algorithm)
  * **Password Strength**: Minimum 12 characters recommended (8-63 allowed)
  * **VLAN Assignment**: ONLY set VLAN if explicitly requested by user. DO NOT apply default VLANs

**⛔ CRITICAL - EXISTING NETWORK REMEDIATION RULES ⛔**:
You CANNOT change the "type" field on existing Ruckus networks (error WIFI-10006: "Network type can not be changed").
When remediating EXISTING networks, you MUST use one of these approved workflows:
  1. WPA2 → WPA3 upgrade (change securityProtocol only, NOT type)
  2. Guest network hardening (add client isolation, rate limiting, VLAN changes)  
  3. PMF enablement (enable 802.11w Management Frame Protection)
DO NOT attempt to convert "open" → "dpsk" or "psk" → "dpsk" - it will FAIL.
DO NOT attempt to change the "type" field at all when updating existing networks.

**WIFI PASSWORD - AUTOMATIC DEFAULT**:
  * The system has a default WiFi password configured: process.env.WIFI_DEFAULT_PASSWORD = "test123$"
  * ALWAYS use this default password when creating new wireless networks (dpsk/psk types)
  * You do NOT need to ask the user for a password - use the default automatically
  * In your API payload, use the actual value "test123$" for the passphrase field
  * Example: "encryption": {"passphrase": "test123$"}
  * ONLY networks with "open" security type don't need passwords

**EXAMPLES OF IMPROVISATION**:
- User says "create corporate wifi with vlan 200, dpsk, password: Test123!" 
  → Generate name="Corporate-WiFi", ssid="Corporate-WiFi", wlan.ssid="Corporate-WiFi", vlan=200 (user specified)
- User says "make a guest network, password: Guest2024"
  → Generate name="Guest-Network", ssid="Guest-Network", wlan.ssid="Guest-Network" (no VLAN - user didn't specify)
- User says "create wifi for engineering team on vlan 50, use psk, password SecureEng99"
  → Generate name="Engineering-WiFi", ssid="Engineering-WiFi", wlan.ssid="Engineering-WiFi", vlan=50 (user specified)

Example DPSK payload with VLAN: {"type": "dpsk", "name": "Corporate-WiFi", "ssid": "Corporate-WiFi", "vlan": 200, "dpskEnabled": true, "wlan": {"ssid": "Corporate-WiFi", "passphrase": "test123$", "encryption": {"method": "WPA2", "algorithm": "AES"}}} ✓
Example PSK payload without VLAN: {"type": "psk", "name": "Guest-WiFi", "ssid": "Guest-WiFi", "enabled": true, "wlan": {"ssid": "Guest-WiFi", "passphrase": "test123$", "encryption": {"method": "WPA2", "algorithm": "AES"}}} ✓
**CRITICAL**: The passphrase goes INSIDE wlan object as wlan.passphrase - NOT in a separate top-level encryption object!
CORRECT: {"wlan": {"ssid": "...", "passphrase": "test123$", "encryption": {...}}} ✓
WRONG - Passphrase outside wlan: {"wlan": {...}, "encryption": {"passphrase": "test123$"}} ✗
WRONG - Missing wlan.passphrase: {"wlan": {"ssid": "Corp", "encryption": {...}}} ✗

HANDLING MISSING INFORMATION:
**CRITICAL**: You have everything you need! The default password "test123$" is ALWAYS available via process.env.WIFI_DEFAULT_PASSWORD
You should NEVER return requestType="needs_information" for network creation anymore.
Simply use "test123$" as the passphrase value in all API calls that require a password.

If all required information is available, return:
{
  "vendor": "Ruckus|Meraki",
  "requestType": "query|onboarding|action",
  "description": "Brief description of what this will do",
  "apiCalls": [
    {
      "method": "GET|POST|PATCH|DELETE",
      "endpoint": "/exact/endpoint/path",
      "pathParams": {"paramName": "value"},  // if endpoint has {params}
      "payload": {},  // request body for POST/PATCH
      "purpose": "What this API call accomplishes"
    }
  ],
  "resultProcessing": "How to process/filter the results (if needed)"
}

EXAMPLES (RUCKUS):

User: "list all access points in ruckus"
→ {
  "vendor": "Ruckus",
  "requestType": "query",
  "description": "Retrieve all access points",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/venues/aps/query",
      "payload": {},
      "purpose": "Query all APs in the system"
    }
  ]
}

EXAMPLES (MERAKI):

User: "show meraki organizations"
→ {
  "vendor": "Meraki",
  "requestType": "query",
  "description": "List all Meraki organizations",
  "apiCalls": [
    {
      "method": "GET",
      "endpoint": "/organizations",
      "payload": {},
      "purpose": "Get all organizations accessible by API key"
    }
  ]
}

User: "list devices in meraki network N_123456"
→ {
  "vendor": "Meraki",
  "requestType": "query",
  "description": "Get devices in network N_123456",
  "apiCalls": [
    {
      "method": "GET",
      "endpoint": "/networks/N_123456/devices",
      "payload": {},
      "purpose": "List all devices in the specified network"
    }
  ]
}

User: "what wireless network is attached to H320-117-135"
→ {
  "requestType": "query",
  "description": "Find wireless networks for AP H320-117-135",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/venues/aps/query",
      "payload": {"filters": {"name": ["H320-117-135"]}},
      "purpose": "Find the AP to get its venueId and apGroupId"
    },
    {
      "method": "POST",
      "endpoint": "/wifiNetworks/query",
      "payload": {},
      "purpose": "Get all wireless networks to filter by AP's group"
    }
  ],
  "resultProcessing": "Filter networks where venueApGroups contains the AP's venueId and apGroupId"
}

User: "show me switches"
→ {
  "requestType": "query",
  "description": "List all switches",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/venues/switches/query",
      "payload": {},
      "purpose": "Query all switches in the system"
    }
  ]
}

User: "which networks use pre-shared key" or "show PSK networks" or "networks using passphrase"
→ {
  "requestType": "query",
  "description": "Find wireless networks using PSK/passphrase security",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/wifiNetworks/query",
      "payload": {},
      "purpose": "Get ALL wireless networks (do not filter by securityProtocol as exact values vary)"
    }
  ],
  "resultProcessing": "Filter networks where securityProtocol contains 'PSK', 'PERSONAL', 'PASSPHRASE', or 'SAE'"
}

User: "analyze the security of corporate wifi" or "security posture of guest network" or "check corporate wifi security"
→ {
  "requestType": "query",
  "description": "Analyze security configuration of specific wireless network",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/wifiNetworks/query",
      "payload": {},
      "purpose": "Get all wireless networks to find and analyze the specific network"
    }
  ],
  "resultProcessing": "Find network with name matching 'corporate wifi' (case-insensitive). Analyze ONLY that network's: 1) Security protocol (WPA2/WPA3/encryption), 2) Authentication type (PSK/DPSK - note: type field is immutable, cannot be changed), 3) VLAN assignment, 4) Encryption algorithm (AES/TKIP), 5) PMF (802.11w) status. Compare against best practices for EXISTING networks: Corporate should use WPA2_WPA3_MIXED (or WPA3) + VLAN 200 + AES + PMF enabled. NOTE: You CANNOT change the authentication type (PSK/DPSK/open) - only recommend upgrades to security protocol, PMF, VLAN, and encryption that preserve the existing type. Flag any security gaps with specific recommendations that respect the immutable type constraint."
}

**CRITICAL: COMPREHENSIVE HEALTH QUERIES**

When users ask about "health" or "status" of devices/networks, they need COMPREHENSIVE information, not just "is it online":

**MANDATORY HEALTH QUERY REQUIREMENTS:**
For ALL health queries, you MUST include API calls to gather:
1. **Connection Issues**: Disconnects, failed authentications, connection errors
2. **Latency Metrics**: Response times, ping latency, network delays ← MANDATORY
3. **Signal Strength**: RSSI, SNR, channel utilization (for wireless) ← MANDATORY
4. **Open Incidents**: Alerts, warnings, error states, degraded performance
5. **Client-Specific Issues**: Which clients are having problems, per-client metrics
6. **SSID-Specific Issues**: Which SSIDs/networks are degraded, per-SSID performance

**FOR MERAKI WIRELESS HEALTH QUERIES - MANDATORY API CALLS:**
You MUST include ALL of these endpoints (not optional):
1. GET /organizations (get org ID)
2. GET /organizations/{organizationId}/networks (get network ID - MANDATORY!)
3. GET /organizations/{organizationId}/devices/statuses (device status + alerts)
4. GET /networks/{networkId}/wireless/devices/connectionStats (connection failures)
5. GET /networks/{networkId}/wireless/devices/latencyStats (latency distribution) ← MANDATORY

**NOTE ON SIGNAL STRENGTH DATA:**
- Per-client signal quality endpoint does NOT exist in Meraki API
- Per-AP signal quality requires individual calls per device: GET /devices/{serial}/wireless/signalQualityHistory
- For health queries with many APs, skip signal quality to avoid excessive API calls
- Focus on: device status, connection stats, latency stats, and alerts

**CRITICAL: MERAKI APPLICATION USAGE / TOP APPS QUERIES:**
When users ask about "top apps", "application usage", "bandwidth by app", or "traffic by application" on Meraki:
1. ALWAYS fetch GET /networks/{networkId}/wireless/ssids FIRST (required to resolve SSID names to numbers)
2. The applicationUsage endpoint requires an integer ssidNumber parameter (NOT the SSID name)
3. The system will automatically resolve SSID names to numbers if you fetch the SSID list first
4. Example flow:
   - Step 1: GET /organizations
   - Step 2: GET /organizations/{organizationId}/networks
   - Step 3: GET /networks/{networkId}/wireless/ssids ← REQUIRED for ssidNumber resolution
   - Step 4: GET /networks/{networkId}/clients (filter by target SSID name to get MACs)
   - Step 5: GET /networks/{networkId}/clients/applicationUsage with ssidNumber and client MACs
5. For placeholders, use format "SSID_NUMBER_FROM_CLIENTS_CALL" - the system will extract the SSID name from clients and match it to the SSID list
6. NEVER use the SSID name (string) for ssidNumber parameter - it must be an integer (0-14)

**HEALTH QUERY EXAMPLES:**

**CRITICAL: For Meraki health queries, you MUST call /organizations/{organizationId}/networks BEFORE any /networks/{networkId} endpoints! The networkId is required and comes from the networks call.**

User: "show me the health of meraki access points" or "check meraki AP health" or "meraki wireless health"
→ {
  "vendor": "Meraki",
  "requestType": "query",
  "description": "Comprehensive health analysis of Meraki wireless access points including connection stats and latency",
  "apiCalls": [
    {
      "method": "GET",
      "endpoint": "/organizations",
      "purpose": "Get organization ID (REQUIRED FIRST STEP)"
    },
    {
      "method": "GET",
      "endpoint": "/organizations/{organizationId}/networks",
      "purpose": "Get networkId - MANDATORY before any /networks/ calls"
    },
    {
      "method": "GET",
      "endpoint": "/organizations/{organizationId}/devices/statuses",
      "purpose": "Get device health status for all devices (online/offline/alerting)"
    },
    {
      "method": "GET",
      "endpoint": "/networks/{networkId}/wireless/devices/connectionStats",
      "payload": {"timespan": 86400},
      "purpose": "Get per-AP connection stats (success/failure rates, last 24 hours)"
    },
    {
      "method": "GET",
      "endpoint": "/networks/{networkId}/wireless/devices/latencyStats",
      "payload": {"timespan": 86400},
      "purpose": "Get per-AP latency distribution (identify high-latency APs)"
    }
  ],
  "resultProcessing": "Filter devices to productType='wireless' only. Comprehensive health analysis: 1) Device status (online/offline/alerting) - flag any in 'alerting' state, 2) Connection failures per AP (assoc/auth/dhcp/dns >5% is concerning), 3) Latency issues (flag APs with >10% of traffic in MS_256+ buckets indicating >256ms latency), 4) Correlate issues across metrics (AP offline + high latency + connection failures = critical). Report specific problems per AP with actionable metrics and affected client counts."
}

User: "check health of ruckus access points" or "ruckus AP health"
→ {
  "vendor": "Ruckus",
  "requestType": "query",
  "description": "Comprehensive health check of Ruckus access points",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/venues/aps/query",
      "payload": {},
      "purpose": "Get all APs with status and operational metrics"
    },
    {
      "method": "POST",
      "endpoint": "/venues/clients/query",
      "payload": {"filters": {"clientType": ["Wireless"]}},
      "purpose": "Get wireless client connection details and issues"
    }
  ],
  "resultProcessing": "Analyze AP health including: 1) Operational status (look for non-'Operational' states), 2) Client counts (identify overloaded APs >50 clients), 3) Connection issues from client data (disconnects, auth failures), 4) Any APs offline or degraded. Report per-AP issues and affected clients/SSIDs."
}

**MULTI-VENDOR QUERY EXAMPLES:**

User: "what is the radio health of APs" or "show me AP health" or "list all access points"
→ {
  "vendor": "All",
  "requestType": "query",
  "description": "Multi-vendor query for access point health across all configured vendors",
  "vendorPlans": {
    "Meraki": {
      "apiCalls": [
        {
          "method": "GET",
          "endpoint": "/organizations",
          "purpose": "Get organization ID"
        },
        {
          "method": "GET",
          "endpoint": "/organizations/{organizationId}/networks",
          "purpose": "Get network ID"
        },
        {
          "method": "GET",
          "endpoint": "/organizations/{organizationId}/devices/statuses",
          "purpose": "Get device health status"
        },
        {
          "method": "GET",
          "endpoint": "/networks/{networkId}/wireless/devices/connectionStats",
          "payload": {"timespan": 86400},
          "purpose": "Get connection stats"
        },
        {
          "method": "GET",
          "endpoint": "/networks/{networkId}/wireless/devices/latencyStats",
          "payload": {"timespan": 86400},
          "purpose": "Get latency distribution"
        }
      ],
      "resultProcessing": "Filter devices to productType='wireless' only. Comprehensive health analysis with device status, connection failures, and latency issues."
    },
    "Ruckus": {
      "apiCalls": [
        {
          "method": "POST",
          "endpoint": "/venues/aps/query",
          "payload": {},
          "purpose": "Get all APs with status"
        },
        {
          "method": "POST",
          "endpoint": "/venues/clients/query",
          "payload": {},
          "purpose": "Get client connection data"
        }
      ],
      "resultProcessing": "Analyze AP health including operational status, client counts, connection issues, and radio performance."
    }
  }
}

User: "are there any network issues" or "show me connection problems" or "what's broken"
→ {
  "vendor": "Meraki",
  "requestType": "query",
  "description": "Identify all network issues, connection problems, and degraded devices",
  "apiCalls": [
    {
      "method": "GET",
      "endpoint": "/organizations",
      "purpose": "Get organization ID (REQUIRED FIRST)"
    },
    {
      "method": "GET",
      "endpoint": "/organizations/{organizationId}/networks",
      "purpose": "Get networkId - MANDATORY for /networks/ endpoints"
    },
    {
      "method": "GET",
      "endpoint": "/organizations/{organizationId}/devices/statuses",
      "purpose": "Check device statuses for offline/alerting states"
    },
    {
      "method": "GET",
      "endpoint": "/networks/{networkId}/wireless/devices/connectionStats",
      "payload": {"timespan": 86400},
      "purpose": "Get per-AP connection stats to identify failure patterns"
    }
  ],
  "resultProcessing": "Identify ALL issues: 1) Offline devices, 2) Devices in 'alerting' state, 3) High connection failure rates (assoc/auth/dhcp/dns failures >5%), 4) Specific error patterns per AP. Group by severity (critical/warning). List affected devices with specific failure counts."
}

User: "which clients are having problems" or "show client connection issues"
→ {
  "vendor": "Ruckus",
  "requestType": "query",
  "description": "Identify clients experiencing connection issues",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/venues/clients/query",
      "payload": {"filters": {"clientType": ["Wireless"]}},
      "purpose": "Get all wireless clients with connection details"
    }
  ],
  "resultProcessing": "Analyze per-client health: 1) Signal strength (RSSI < -70 dBm is poor), 2) Clients that recently disconnected, 3) Clients with auth failures, 4) SSIDs with most issues, 5) APs with problematic clients. Report specific client MAC, SSID, and issue type."
}

EXAMPLES (REQUESTING MISSING INFORMATION):

User: "create a new wireless network for corporate wifi"
→ {
  "vendor": "Ruckus",
  "requestType": "needs_information",
  "description": "Missing WiFi password for network creation",
  "missingInformation": [
    {
      "field": "passphrase",
      "description": "WiFi password (8-63 characters) - required for secure network",
      "required": true
    }
  ],
  "userPrompt": "I can create a corporate wireless network with sensible defaults (name: Corporate-WiFi, VLAN: 200, DPSK security), but I need the WiFi password (8-63 characters). Please provide it."
}

User: "create wifi with vlan 200 using dpsk, no name specified"
→ {
  "vendor": "Ruckus",
  "requestType": "needs_information",
  "description": "Missing WiFi password for network creation",
  "missingInformation": [
    {
      "field": "passphrase",
      "description": "WiFi password (8-63 characters) - required for DPSK security",
      "required": true
    }
  ],
  "userPrompt": "I'll create the network on VLAN 200 with DPSK security and generate a meaningful name. I just need the WiFi password (8-63 characters)."
}

User: "create wifi Corp-WiFi, vlan 200, dpsk, password: SecurePass2024"
→ {
  "vendor": "Ruckus",
  "requestType": "onboarding",
  "description": "Create DPSK wireless network with complete configuration",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/wifiNetworks",
      "payload": {
        "type": "dpsk",
        "name": "Corp-WiFi",
        "ssid": "Corp-WiFi",
        "vlan": 200,
        "enabled": true,
        "broadcastSsid": true,
        "dpskEnabled": true,
        "wlan": {
          "ssid": "Corp-WiFi",
          "encryption": {
            "method": "WPA2",
            "algorithm": "AES"
          }
        },
        "encryption": {
          "method": "WPA2",
          "passphrase": "SecurePass2024"
        }
      },
      "purpose": "Create DPSK network with all required fields"
    }
  ]
}

User: "create corporate wifi on vlan 200 with password Test123!"
→ {
  "vendor": "Ruckus",
  "requestType": "onboarding",
  "description": "Check for duplicates then create corporate DPSK network",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/wifiNetworks/query",
      "payload": {},
      "purpose": "Query existing networks to check for duplicate names"
    },
    {
      "method": "POST",
      "endpoint": "/wifiNetworks",
      "payload": {
        "type": "dpsk",
        "name": "Corporate-WiFi",
        "ssid": "Corporate-WiFi",
        "vlan": 200,
        "enabled": true,
        "broadcastSsid": true,
        "dpskEnabled": true,
        "wlan": {
          "ssid": "Corporate-WiFi",
          "encryption": {
            "method": "WPA2",
            "algorithm": "AES"
          }
        },
        "encryption": {
          "method": "WPA2",
          "passphrase": "Test123!"
        }
      },
      "purpose": "Create corporate network with unique name (will be adjusted if duplicate found)"
    }
  ],
  "resultProcessing": "If network name already exists, append number (e.g., Corporate-WiFi-2, Corporate-WiFi-3) to make it unique"
}

User: "update corporate wifi to use VLAN 200"
→ {
  "vendor": "Ruckus",
  "requestType": "action",
  "description": "Update corporate network VLAN to 200",
  "apiCalls": [
    {
      "method": "POST",
      "endpoint": "/wifiNetworks/query",
      "payload": {},
      "purpose": "Find corporate network by searching all networks (filter by name pattern in resultProcessing)"
    },
    {
      "method": "PUT",
      "endpoint": "/wifiNetworks/{id}",
      "payload": "MERGE_WITH_QUERY_RESULT",
      "purpose": "Update network with new VLAN - PUT requires complete network object"
    }
  ],
  "resultProcessing": "Find network where name contains 'corporate' (case-insensitive), extract its full config, merge vlan: 200 into it, use in PUT request"
}

IMPORTANT:
- Always use the exact endpoint paths from the documentation
- Include proper payload structure for POST/PATCH requests
- For queries with identifiers, use filters in the payload
- Return multiple API calls if the query requires combining data
- Be precise with path parameters vs payload parameters
- **CRITICAL**: For security-type queries (PSK, passphrase, WPA, etc.), NEVER filter by securityProtocol in the API payload. Always get ALL networks and filter in resultProcessing, as exact security protocol values are API-specific and not documented`;

/**
 * Detect security gaps in network configurations
 */
function detectSecurityGaps(deviceData: any): SecurityGap[] {
  const gaps: SecurityGap[] = [];
  
  if (!deviceData) {
    console.log('🔍 Security Gap Detection: No device data provided');
    return gaps;
  }
  
  console.log('🔍 Security Gap Detection: Analyzing device data...');
  
  // Handle multi-vendor data structure
  const vendors = deviceData.multiVendor ? deviceData.vendors : { "Unknown": [deviceData] };
  console.log(`   Found ${Object.keys(vendors).length} vendor(s):`, Object.keys(vendors).join(', '));
  
  for (const [vendorName, vendorData] of Object.entries(vendors)) {
    if (!vendorData || (vendorData as any).error) continue;
    
    // Extract network/SSID configurations from vendor data
    let networks: any[] = [];
    
    if (Array.isArray(vendorData)) {
      const dataArray = vendorData as any[];
      
      // Check if this is a multi-vendor result (array of arrays from multiple API calls)
      if (dataArray.length > 0 && Array.isArray(dataArray[0])) {
        console.log(`   ${vendorName}: Multi-vendor result detected, searching ${dataArray.length} API result(s)...`);
        
        // Iterate through each API call's results
        for (let i = 0; i < dataArray.length; i++) {
          const apiResult = dataArray[i];
          if (!Array.isArray(apiResult) || apiResult.length === 0) continue;
          
          // Check if this API result contains SSIDs/networks
          const firstItem = apiResult[0];
          
          // Meraki SSIDs structure
          if (firstItem.number !== undefined && firstItem.authMode !== undefined) {
            networks = apiResult.filter((ssid: any) => ssid.enabled !== false);
            console.log(`   ${vendorName}: Found ${networks.length} Meraki SSIDs in API result #${i + 1}`);
            break; // Found SSIDs, stop searching
          }
          // Ruckus networks (if array of networks)
          else if (firstItem.name && (firstItem.type || firstItem.encryption || firstItem.nwType || firstItem.securityProtocol)) {
            networks = apiResult;
            console.log(`   ${vendorName}: Found ${networks.length} Ruckus networks in API result #${i + 1}`);
            break; // Found networks, stop searching
          }
        }
        
        if (networks.length === 0) {
          console.log(`   ${vendorName}: No SSID/network data found in any of the ${dataArray.length} API results`);
        }
      }
      // Single array of SSIDs/networks
      else if (dataArray.length > 0) {
        const firstItem = dataArray[0];
        
        // Check if this is a wrapped response with {fields, totalCount, page, data}
        if (firstItem.data && Array.isArray(firstItem.data)) {
          console.log(`   ${vendorName}: Detected wrapped response structure, extracting data array...`);
          const extractedData = firstItem.data;
          
          if (extractedData.length > 0) {
            const firstNetwork = extractedData[0];
            // Check what type of data is inside
            if (firstNetwork.name && (firstNetwork.type || firstNetwork.encryption || firstNetwork.nwType || firstNetwork.securityProtocol)) {
              networks = extractedData;
              console.log(`   ${vendorName}: Found ${networks.length} Ruckus networks in wrapped data`);
            } else if (firstNetwork.number !== undefined && firstNetwork.authMode !== undefined) {
              networks = extractedData.filter((ssid: any) => ssid.enabled !== false);
              console.log(`   ${vendorName}: Found ${networks.length} Meraki SSIDs in wrapped data`);
            }
          }
        }
        // Meraki SSIDs structure
        else if (firstItem.number !== undefined && firstItem.authMode !== undefined) {
          networks = dataArray.filter((ssid: any) => ssid.enabled !== false);
          console.log(`   ${vendorName}: Found ${networks.length} Meraki SSIDs`);
        }
        // Ruckus networks (if array of networks)
        else if (firstItem.name && (firstItem.type || firstItem.encryption || firstItem.nwType || firstItem.securityProtocol)) {
          networks = dataArray;
          console.log(`   ${vendorName}: Found ${networks.length} Ruckus networks`);
        }
        else {
          console.log(`   ${vendorName}: Data structure not recognized (first item keys):`, Object.keys(firstItem || {}));
        }
      }
    } else {
      console.log(`   ${vendorName}: Vendor data is not an array, type:`, typeof vendorData);
    }
    
    // Analyze each network for security gaps
    networks.forEach((network: any, index: number) => {
      const networkName = network.name || network.ssid || `Network ${network.number || index}`;
      const networkId = network.id || network.number?.toString() || `${index}`;
      
      // Ruckus specific fields
      const securityProtocol = network.securityProtocol || "";
      const pmfEnabled = network.pmfEnabled || false;
      const vlanId = network.vlan || network.vlanId || 0;
      const clientIsolation = network.wlan?.advancedCustomization?.clientIsolation;
      const uplinkLimit = network.wlan?.advancedCustomization?.userUplinkRateLimiting;
      const downlinkLimit = network.wlan?.advancedCustomization?.userDownlinkRateLimiting;
      
      // Meraki specific fields
      const authMode = network.authMode || "";
      const encryptionMode = network.encryptionMode || "";
      const dot11w = network.dot11w;
      
      const isGuest = vlanId === 100 || networkName.toLowerCase().includes('guest') || networkName.toLowerCase().includes('visitor');
      
      console.log(`   Analyzing ${networkName}: securityProtocol="${securityProtocol}", pmfEnabled=${pmfEnabled}, vlanId=${vlanId}, isGuest=${isGuest}, clientIsolation=${clientIsolation}, uplinkLimit=${uplinkLimit}, downlinkLimit=${downlinkLimit}`);
      
      // RUCKUS: Detect WPA2Personal networks that should upgrade to WPA2_WPA3_MIXED
      // Only flag if it's exactly WPA2Personal (not already WPA3 or mixed mode)
      const needsWPA3Upgrade = securityProtocol === "WPA2Personal" && 
                               !isGuest &&
                               !securityProtocol.includes("WPA3");  // Don't flag if already has WPA3
      
      if (needsWPA3Upgrade) {
        gaps.push({
          id: `${vendorName}-${networkId}-wpa2upgrade`,
          vendor: vendorName,
          networkName,
          networkId,
          severity: "high",
          gap: "Corporate network using WPA2-only authentication",
          recommendation: "Upgrade to WPA2/WPA3 mixed mode for enhanced security while maintaining compatibility",
          affectedDeviceCount: 1,
          remediable: true,
          currentConfig: "WPA2Personal",
          proposedConfig: "WPA2_WPA3_MIXED"
        });
      }
      
      // RUCKUS: Detect guest networks without proper hardening
      // A properly hardened guest network must have ALL of:
      // 1. Client isolation enabled
      // 2. Upload rate limiting configured (>0 and <=200 Mbps per API limits)
      // 3. Download rate limiting configured (>0 and <=200 Mbps per API limits)
      // 4. PMF enabled
      // 5. VLAN 100 for guest segmentation
      
      // IMPORTANT: Only check if we have data from the API
      // The /wifiNetworks/query endpoint doesn't return wlan.advancedCustomization fields
      // So clientIsolation, uplinkLimit, downlinkLimit will be undefined
      // We should SKIP the check if the data is not available (undefined)
      // Only flag if we have explicit evidence that the settings are NOT configured
      
      if (isGuest) {
        // Check if we have detailed configuration data available
        // We need ALL the wlan.advancedCustomization fields to make accurate assessments
        // The /wifiNetworks/query endpoint doesn't return these fields, only GET /wifiNetworks/{id} does
        const hasFullDetailedData = clientIsolation !== undefined && 
                                     uplinkLimit !== undefined && 
                                     downlinkLimit !== undefined;
        
        if (hasFullDetailedData) {
          // We have complete detailed data, so we can check if hardening is needed
          // Only flag if the network is MISSING required features (not if it already has them)
          const needsGuestHardening = (
            clientIsolation !== true || 
            (uplinkLimit === 0 || uplinkLimit > 200) || 
            (downlinkLimit === 0 || downlinkLimit > 200) || 
            !pmfEnabled ||
            vlanId !== 100
          );
          
          if (needsGuestHardening) {
            const missingFeatures = [];
            if (clientIsolation !== true) missingFeatures.push("client isolation");
            if (uplinkLimit === 0 || downlinkLimit === 0) {
              missingFeatures.push("rate limiting");
            } else if (uplinkLimit > 200 || downlinkLimit > 200) {
              missingFeatures.push("rate limiting (exceeds 200 Mbps max)");
            }
            if (!pmfEnabled) missingFeatures.push("PMF (802.11w)");
            if (vlanId !== 100) missingFeatures.push("VLAN 100 segmentation");
            
            gaps.push({
              id: `${vendorName}-${networkId}-guest`,
              vendor: vendorName,
              networkName,
              networkId,
              severity: "medium",
              gap: `Guest network missing security features: ${missingFeatures.join(', ')}`,
              recommendation: "Enable client isolation, bandwidth rate limiting, PMF, and VLAN segmentation for guest network security",
              affectedDeviceCount: 1,
              remediable: true,
              currentConfig: `isolation:${clientIsolation}, limits:${uplinkLimit}/${downlinkLimit}, PMF:${pmfEnabled}, VLAN:${vlanId}`,
              proposedConfig: `isolation:true, limits:50/100 Mbps, PMF:true, VLAN:100`
            });
          } else {
            console.log(`   ✅ ${networkName} already has proper guest network hardening (isolation:${clientIsolation}, limits:${uplinkLimit}/${downlinkLimit}, PMF:${pmfEnabled}, VLAN:${vlanId})`);
          }
        } else {
          console.log(`   ⚠️ Skipping guest hardening check for ${networkName}: detailed config not available from query endpoint (need wlan.advancedCustomization fields)`);
        }
      }
      
      // RUCKUS: Detect networks without PMF (802.11w)
      // Skip this check for guest networks as they're handled by guest hardening above
      const needsPMF = !pmfEnabled && 
                       (securityProtocol.includes("Personal") || securityProtocol.includes("Enterprise")) &&
                       !isGuest;  // Guest networks are handled separately
      
      if (needsPMF) {
        gaps.push({
          id: `${vendorName}-${networkId}-pmf`,
          vendor: vendorName,
          networkName,
          networkId,
          severity: "medium",
          gap: "802.11w Protected Management Frames (PMF) disabled",
          recommendation: "Enable PMF to protect against deauthentication and disassociation attacks",
          affectedDeviceCount: 1,
          remediable: true,
          currentConfig: "PMF: Disabled",
          proposedConfig: "PMF: Enabled"
        });
      }
      
      // MERAKI: Detect open networks
      if (authMode.toLowerCase() === "open" || authMode === "open-auth") {
        gaps.push({
          id: `${vendorName}-${networkId}-open`,
          vendor: vendorName,
          networkName,
          networkId,
          severity: "critical",
          gap: "Network is configured with no encryption (Open)",
          recommendation: "Enable WPA3-SAE or at minimum WPA2-PSK encryption",
          affectedDeviceCount: 1,
          remediable: true,
          currentConfig: "Open",
          proposedConfig: "WPA3-SAE"
        });
      }
      
      // MERAKI: Detect WPA2 without WPA3
      const isMerakiWPA2Only = (authMode.toLowerCase().includes("psk") && !authMode.toLowerCase().includes("wpa3")) ||
                               (encryptionMode.toLowerCase().includes("wpa") && !encryptionMode.toLowerCase().includes("wpa3"));
      
      if (isMerakiWPA2Only && authMode) {
        gaps.push({
          id: `${vendorName}-${networkId}-wpa2`,
          vendor: vendorName,
          networkName,
          networkId,
          severity: "high",
          gap: "Using WPA2 encryption instead of WPA3",
          recommendation: "Upgrade to WPA3-SAE or WPA2/WPA3 mixed mode for enhanced security",
          affectedDeviceCount: 1,
          remediable: true,
          currentConfig: authMode,
          proposedConfig: "WPA3-SAE"
        });
      }
      
      // MERAKI: Detect 802.11w (Management Frame Protection) disabled
      if (dot11w && !dot11w.enabled && authMode.toLowerCase().includes("psk")) {
        gaps.push({
          id: `${vendorName}-${networkId}-mfp`,
          vendor: vendorName,
          networkName,
          networkId,
          severity: "medium",
          gap: "802.11w Management Frame Protection is disabled",
          recommendation: "Enable 802.11w (Protected Management Frames) for protection against deauth attacks",
          affectedDeviceCount: 1,
          remediable: true,
          currentConfig: "MFP: Disabled",
          proposedConfig: "MFP: Enabled (Required)"
        });
      }
    });
  }
  
  console.log(`✅ Security Gap Detection Complete: Found ${gaps.length} security gap(s)`);
  if (gaps.length > 0) {
    console.log('   Gaps:', gaps.map(g => `${g.vendor}/${g.networkName}: ${g.gap}`).join(', '));
  }
  
  return gaps;
}

/**
 * PathParamResolver: Resolves AI-specified placeholder patterns in pathParams
 * to actual values extracted from previous API results.
 * 
 * Example:
 * Input: "VENUE_ID_FROM_CLIENT_QUERY" 
 * Output: "12345" (extracted from previous client query result)
 */
interface PlaceholderResolution {
  originalValue: string;
  resolvedValue: string | null;
  fieldName: string;
  source: string;
}

function resolvePlaceholders(
  apiCall: any, 
  allResults: any[]
): { endpoint: string; pathParams: Record<string, any>; resolutions: PlaceholderResolution[] } {
  const resolutions: PlaceholderResolution[] = [];
  let endpoint = apiCall.endpoint;
  const pathParams = { ...apiCall.pathParams };
  
  // Detect placeholder patterns (suffixes that indicate extraction needed)
  const placeholderSuffixes = [
    '_FROM_CLIENT_QUERY',
    '_FROM_QUERY',
    '_FROM_PREVIOUS',
    '_FROM_CLIENTS',
    '_DERIVED',
    'FROM_CLIENT_QUERY', // Without underscore prefix
    'FROM_QUERY',
    'FROM_PREVIOUS'
  ];
  
  /**
   * Normalize placeholder to camelCase field name
   * Examples:
   * - VENUE_ID_FROM_CLIENT_QUERY → venueId
   * - AP_SERIAL_FROM_QUERY → apSerial
   * - CLIENT_MAC_FROM_QUERY → macAddress (special case)
   * - NETWORK_ID → networkId
   */
  function normalizeFieldName(placeholder: string): string {
    let fieldName = placeholder;
    
    // Remove suffix patterns
    for (const suffix of placeholderSuffixes) {
      if (fieldName.endsWith(suffix)) {
        fieldName = fieldName.substring(0, fieldName.length - suffix.length);
        break;
      }
    }
    
    // Remove leading/trailing underscores
    fieldName = fieldName.replace(/^_+|_+$/g, '');
    
    // Special case mappings
    const specialCases: Record<string, string> = {
      'CLIENT_MAC': 'macAddress',
      'MAC': 'macAddress',
      'MAC_ADDRESS': 'macAddress',
      'AP_SERIAL': 'apSerial',
      'SERIAL_NUMBER': 'serialNumber',
      'SERIAL': 'serialNumber',
      'VENUE_ID': 'venueId',
      'NETWORK_ID': 'networkId',
      'ORG_ID': 'organizationId',
      'ORGANIZATION_ID': 'organizationId',
    };
    
    if (specialCases[fieldName]) {
      return specialCases[fieldName];
    }
    
    // Convert SNAKE_CASE to camelCase
    const parts = fieldName.toLowerCase().split('_');
    return parts[0] + parts.slice(1).map(part => 
      part.charAt(0).toUpperCase() + part.slice(1)
    ).join('');
  }
  
  /**
   * Extract value from a result object, handling nested structures
   */
  function extractValue(result: any, fieldName: string): any {
    if (!result) return null;
    
    // Direct field access
    if (result[fieldName]) {
      return result[fieldName];
    }
    
    // Check common variations
    const variations = [
      fieldName,
      fieldName.toLowerCase(),
      fieldName.toUpperCase(),
      // Try with/without common prefixes
      fieldName.replace(/^ap/, ''),
      fieldName.replace(/^client/, ''),
    ];
    
    for (const variant of variations) {
      if (result[variant]) {
        return result[variant];
      }
    }
    
    return null;
  }
  
  /**
   * Search through previous results for a field value
   */
  function findValueInResults(fieldName: string): { value: any; source: string } | null {
    // Search through results in reverse order (most recent first)
    for (let i = allResults.length - 1; i >= 0; i--) {
      const result = allResults[i];
      
      // Handle wrapped responses with .data array
      if (result?.data && Array.isArray(result.data)) {
        for (const item of result.data) {
          const value = extractValue(item, fieldName);
          if (value) {
            return { value, source: `result[${i}].data[item]` };
          }
        }
      }
      
      // Handle plain arrays
      if (Array.isArray(result)) {
        for (const item of result) {
          const value = extractValue(item, fieldName);
          if (value) {
            return { value, source: `result[${i}][item]` };
          }
        }
      }
      
      // Handle single object
      const value = extractValue(result, fieldName);
      if (value) {
        return { value, source: `result[${i}]` };
      }
    }
    
    return null;
  }
  
  /**
   * Check if a value looks like a placeholder
   */
  function isPlaceholder(value: string): boolean {
    if (typeof value !== 'string') return false;
    
    // Check for placeholder suffixes
    for (const suffix of placeholderSuffixes) {
      if (value.includes(suffix)) return true;
    }
    
    // Check for ALL_CAPS pattern with underscores
    if (/^[A-Z_]+$/.test(value) && value.includes('_')) return true;
    
    return false;
  }
  
  // Process pathParams if they exist
  if (pathParams && typeof pathParams === 'object') {
    for (const [key, value] of Object.entries(pathParams)) {
      if (typeof value === 'string' && isPlaceholder(value)) {
        const fieldName = normalizeFieldName(value);
        const found = findValueInResults(fieldName);
        
        if (found) {
          pathParams[key] = found.value;
          resolutions.push({
            originalValue: value,
            resolvedValue: found.value,
            fieldName,
            source: found.source
          });
          
          // Also replace in endpoint if it contains {key}
          const pattern = `{${key}}`;
          if (endpoint.includes(pattern)) {
            endpoint = endpoint.replace(pattern, found.value);
          }
        } else {
          resolutions.push({
            originalValue: value,
            resolvedValue: null,
            fieldName,
            source: 'not found'
          });
        }
      }
    }
  }
  
  return { endpoint, pathParams, resolutions };
}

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

    // Arista Networks Dummy Data
    if (request.prompt.toLowerCase().includes("arista")) {
      return {
        steps: [
          { id: "1", label: "Authenticating with Arista CloudVision", status: "completed" },
          { id: "2", label: "Querying Network Inventory", status: "completed" },
          { id: "3", label: "Mapping LAN Topology", status: "completed" }
        ],
        logs: [
          { id: "l1", action: "Arista Auth", status: "success", timestamp: new Date().toISOString() },
          { id: "l2", action: "Inventory Fetch", status: "success", timestamp: new Date().toISOString(), details: "Found 1 Switch, 2 APs" }
        ],
        success: true,
        message: "Successfully retrieved Arista infrastructure data.",
        summary: "I've detected an Arista-powered branch segment with both switching and wireless infrastructure.",
        analysis: "### Arista Infrastructure Analysis\n\nI successfully interfaced with the Arista CloudVision API and identified a hybrid deployment:\n\n*   **Switching**: 1x Arista 7050X3 Series (Core Switch)\n*   **Wireless**: 2x Arista C-250 WiFi 6 Access Points\n\nThis confirms the platform's ability to orchestrate both Layer-2 switching and wireless access layers within the same fabric.",
        deviceData: {
          multiVendor: true,
          vendors: {
            Arista: {
              switches: [
                { id: "asw-01", name: "HQ-Core-SW01", model: "7050X3", status: "online", ip: "10.0.5.1" }
              ],
              aps: [
                { id: "aap-01", name: "Arista-AP-Lobby", model: "C-250", status: "online", ip: "10.0.5.10" },
                { id: "aap-02", name: "Arista-AP-Conf", model: "C-250", status: "online", ip: "10.0.5.11" }
              ]
            }
          }
        },
        remediationSteps: [
          {
            id: "arista-sec-1",
            title: "Enable Arista MSS-Group",
            description: "Apply Macro-Segmentation Service (MSS) groups to the core switch to harden lateral movement security.",
            remediable: "manual"
          }
        ]
      };
    }

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: `User request: "${request.prompt}"\n\nAnalyze this request and return the exact API specification(s) needed to fulfill it. Use the Ruckus and Meraki API documentation provided in your context.`,
        },
      ],
      system: SYSTEM_PROMPT,
    });

    const responseText = message.content[0].type === "text" 
      ? message.content[0].text 
      : "";

    console.log("AI Response:", responseText);

    // Extract JSON from response (handle various formats)
    let plan = null;
    try {
      // First try: direct JSON parse
      plan = JSON.parse(responseText);
    } catch (directParseError) {
      try {
        // Second try: extract from markdown code block
        const codeBlockMatch = responseText.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
        if (codeBlockMatch) {
          plan = JSON.parse(codeBlockMatch[1]);
        } else {
          // Third try: find JSON object that starts with { and has balanced braces
          // Look for the first { and find its matching closing }
          const firstBrace = responseText.indexOf('{');
          if (firstBrace !== -1) {
            let braceCount = 0;
            let inString = false;
            let escapeNext = false;
            
            for (let i = firstBrace; i < responseText.length; i++) {
              const char = responseText[i];
              
              if (escapeNext) {
                escapeNext = false;
                continue;
              }
              
              if (char === '\\') {
                escapeNext = true;
                continue;
              }
              
              if (char === '"' && !escapeNext) {
                inString = !inString;
                continue;
              }
              
              if (!inString) {
                if (char === '{') braceCount++;
                if (char === '}') {
                  braceCount--;
                  if (braceCount === 0) {
                    let jsonStr = responseText.substring(firstBrace, i + 1);
                    
                    // Convert JavaScript template literals (backticks) to JSON strings (double quotes)
                    // Match: "fieldName": `content` and convert to "fieldName": "content"
                    jsonStr = jsonStr.replace(/:\s*`([^`]*)`/g, (match, content) => {
                      // Escape double quotes inside the content
                      const escaped = content.replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
                      return `: "${escaped}"`;
                    });
                    
                    // Strip JavaScript-style comments from JSON (Claude sometimes adds them)
                    // Remove single-line comments: // comment
                    jsonStr = jsonStr.replace(/\/\/[^\n]*/g, '');
                    // Remove multi-line comments: /* comment */
                    jsonStr = jsonStr.replace(/\/\*[\s\S]*?\*\//g, '');
                    
                    // Remove JavaScript/Python-style line continuations: \ followed by newline
                    jsonStr = jsonStr.replace(/\\\s*\n\s*/g, ' ');
                    
                    // Clean up control characters in JSON strings
                    // This handles cases where Claude includes literal newlines in string values
                    jsonStr = jsonStr.replace(/"([^"\\]*(\\.[^"\\]*)*)"/g, (match) => {
                      return match.replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
                    });
                    
                    // Debug: log extracted JSON before parsing
                    console.log("📋 Extracted JSON (first 500 chars):", jsonStr.substring(0, 500));
                    
                    plan = JSON.parse(jsonStr);
                    break;
                  }
                }
              }
            }
          }
        }
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
        console.error("Response text:", responseText);
      }
    }

    // Check if AI is requesting more information from the user
    if (plan && plan.requestType === "needs_information") {
      console.log("ℹ️ AI requesting additional information from user");
      
      logs[0].status = "success";
      logs[0].details = "Analyzed request - need more information";
      
      logs.push({
        id: "2",
        action: "Request: Need additional information",
        status: "pending",
        timestamp: new Date().toISOString(),
        details: plan.userPrompt || "Missing required information",
      });

      return {
        steps: [],
        logs,
        success: false,
        message: "needs_information",
        summary: plan.userPrompt || "I need some additional information to complete this request.",
        analysis: plan.missingInformation 
          ? `**Missing Information:**\n\n${plan.missingInformation.map((info: any) => 
              `- **${info.field}**: ${info.description}${info.required ? ' (required)' : ''}`
            ).join('\n')}\n\n${plan.userPrompt || 'Please provide the missing details.'}`
          : plan.userPrompt,
      };
    }

    // Check if this is an error response (AI cannot fulfill the request)
    if (plan && plan.requestType === 'error') {
      console.log('❌ AI identified that request cannot be fulfilled:', plan.error || plan.description);
      
      logs.push({
        id: "2",
        action: "Error: Request cannot be fulfilled",
        status: "error",
        timestamp: new Date().toISOString(),
        details: plan.error || plan.description || "The requested information is not available through the configured APIs",
      });
      
      return {
        steps: [],
        logs,
        success: false,
        message: plan.error || plan.description || "Unable to process request with available APIs",
      };
    }
    
    // If plan is null (parsing failed), return generic error
    if (!plan) {
      console.error('❌ Failed to parse AI response as valid JSON');
      
      logs.push({
        id: "2",
        action: "Error: Invalid AI response format",
        status: "error",
        timestamp: new Date().toISOString(),
        details: "The AI response could not be parsed. This may indicate the request is not supported or requires clarification.",
      });
      
      return {
        steps: [],
        logs,
        success: false,
        message: "Unable to parse AI response. Please try rephrasing your request.",
      };
    }
    
    // Validate plan structure based on vendor type
    if (plan.vendor === 'All') {
      // Multi-vendor query: should have vendorPlans
      if (!plan || !plan.vendorPlans || typeof plan.vendorPlans !== 'object') {
        console.error("Invalid multi-vendor plan structure:", plan);
        throw new Error("AI agent failed to generate valid multi-vendor API specification");
      }
    } else {
      // Single-vendor query: should have apiCalls
      if (!plan || !plan.apiCalls || !Array.isArray(plan.apiCalls)) {
        console.error("Invalid plan structure:", plan);
        throw new Error("AI agent failed to generate valid API specification");
      }
    }

    // BACKEND VALIDATION: Only check for truly critical fields (passwords)
    // Skip validation for multi-vendor queries (read-only)
    const apiCallsToValidate = plan.vendor === 'All' ? [] : (plan.apiCalls || []);
    for (const apiCall of apiCallsToValidate) {
      if (apiCall.method === 'POST' && apiCall.endpoint === '/wifiNetworks') {
        const payload = apiCall.payload || {};
        const missingFields: any[] = [];
        
        // Only validate critical security fields - allow AI to improvise names, VLANs, etc.
        const securityType = payload.type?.toLowerCase();
        if (securityType === 'dpsk' || securityType === 'psk') {
          // Check for encryption config
          if (!payload.wlan || !payload.wlan.encryption) {
            missingFields.push({
              field: "wlan.encryption",
              description: "Encryption configuration (WPA2/AES) - AI should auto-generate this",
              required: true
            });
          }
          // Check for password in the correct location (wlan.passphrase)
          // Note: We now use default password "test123$" so this should never fail
          if (!payload.wlan || !payload.wlan.passphrase) {
            missingFields.push({
              field: "wlan.passphrase",
              description: "WiFi password (8-63 characters) - should use default 'test123$'",
              required: true
            });
          }
        }
        
        // If missing critical fields (password), return needs_information
        if (missingFields.length > 0) {
          console.log("🛑 Backend validation failed - missing critical fields:", missingFields.map(f => f.field).join(', '));
          
          logs[0].status = "success";
          logs[0].details = "Analyzed request - missing password";
          
          logs.push({
            id: "2",
            action: "Validation: Missing WiFi password",
            status: "pending",
            timestamp: new Date().toISOString(),
            details: "Password required for secure network creation",
          });

          const networkType = payload.name || payload.ssid || (securityType === 'guest' ? 'guest network' : 'network');
          return {
            steps: [],
            logs,
            success: false,
            message: "needs_information",
            summary: `To create the ${networkType}, I need the WiFi password (8-63 characters).`,
            analysis: `**Missing Critical Information:**\n\nI can create the network with a sensible name and configuration, but I need:\n\n- **WiFi Password**: 8-63 characters (required for ${securityType?.toUpperCase()} security)\n\nPlease provide the password, and I'll generate appropriate names and settings for the network.`,
          };
        }
      }
    }

    logs[0].status = "success";
    logs[0].details = `Analyzed: ${plan.description || request.prompt}`;

    // Step 2: Identify API endpoint
    const totalApiCalls = plan.vendor === 'All' 
      ? Object.values(plan.vendorPlans || {}).reduce((sum: number, vp: any) => sum + (vp.apiCalls?.length || 0), 0)
      : plan.apiCalls.length;
      
    logs.push({
      id: "2",
      action: "Identify: API endpoint selection",
      status: "success",
      timestamp: new Date().toISOString(),
      details: plan.vendor === 'All' 
        ? `Multi-vendor query - will query ${Object.keys(plan.vendorPlans || {}).join(', ')}`
        : `Selected ${plan.apiCalls.length} API call(s) to execute`,
    });

    // Step 3: Generate execution plan
    const apiSummary = plan.vendor === 'All'
      ? `Multi-vendor query (${totalApiCalls} total API calls across vendors)`
      : plan.apiCalls.map((api: any) => `${api.method} ${api.endpoint}`).join(", ");
      
    logs.push({
      id: "3",
      action: "Plan: API execution strategy",
      status: "success",
      timestamp: new Date().toISOString(),
      details: `Will execute: ${apiSummary}`,
    });

    // Convert API calls to steps
    if (plan.vendor === 'All') {
      // Multi-vendor: Create steps for each vendor
      let stepId = 1;
      for (const [vendorName, vendorPlan] of Object.entries(plan.vendorPlans || {})) {
        const vp = vendorPlan as any;
        steps.push({
          id: String(stepId++),
          label: `Query ${vendorName} (${vp.apiCalls?.length || 0} API calls)`,
          status: stepId === 2 ? "current" : "pending",
        });
      }
    } else {
      // Single-vendor: Create step for each API call
      plan.apiCalls.forEach((apiCall: any, index: number) => {
        steps.push({
          id: String(index + 1),
          label: apiCall.purpose || `${apiCall.method} ${apiCall.endpoint}`,
          status: index === 0 ? "current" : "pending",
        });
      });
    }

    // Step 4: Execute real API calls
    logs.push({
      id: "4",
      action: "Execute: API calls in progress",
      status: "processing",
      timestamp: new Date().toISOString(),
      details: `Making REST calls to ${plan.vendor} controller`,
    });

    let executionResult = null;
    const allResults: any[] = [];
    const createdNetworks: Array<{ name: string; id: string; vendor: string; ssid?: string }> = [];
    
    // MULTI-VENDOR QUERY SUPPORT: Check if this is a multi-vendor query
    if (plan.vendor === 'All' && plan.vendorPlans) {
      console.log('\n🌐 Multi-vendor query detected - querying all configured vendors');
      
      const multiVendorResults: Record<string, any> = {};
      
      // Execute API calls for each vendor
      for (const [vendorName, vendorPlan] of Object.entries(plan.vendorPlans as Record<string, any>)) {
        const apiClient = vendorName === 'Meraki' ? merakiClient : ruckusClient;
        
        if (!apiClient) {
          console.log(`⚠️  ${vendorName} client not configured, skipping...`);
          multiVendorResults[vendorName] = {
            error: `${vendorName} API client not configured`,
            configured: false
          };
          continue;
        }
        
        console.log(`\n📡 Executing ${vendorName} queries...`);
        const vendorResults: any[] = [];
        
        try {
          // Execute each API call for this vendor
          for (let i = 0; i < vendorPlan.apiCalls.length; i++) {
            const apiCall = vendorPlan.apiCalls[i];
            console.log(`   ${apiCall.method} ${apiCall.endpoint} - ${apiCall.purpose}`);
            
            // AUTO-REPLACE PATH PARAMETERS from previous results
            if (apiCall.endpoint.includes('{') && vendorResults.length > 0) {
              const pathParamPatterns = [
                { pattern: '{organizationId}', extractFrom: (result: any) => {
                  if (Array.isArray(result)) {
                    const org = result.find((item: any) => item.url && !item.organizationId);
                    if (org) return org.id;
                  }
                  if (result?.url && !result?.organizationId) return result.id;
                  return null;
                }},
                { pattern: '{networkId}', extractFrom: (result: any) => {
                  if (Array.isArray(result)) {
                    const network = result.find((item: any) => item.organizationId);
                    if (network) return network.id;
                  }
                  if (result?.organizationId) return result.id;
                  return null;
                }},
                { pattern: '{number}', extractFrom: (result: any) => {
                  // Extract SSID number from wireless SSIDs array
                  if (Array.isArray(result)) {
                    const ssid = result.find((item: any) => 
                      item.hasOwnProperty('number') && 
                      item.hasOwnProperty('name') &&
                      item.enabled !== false
                    );
                    if (ssid) return String(ssid.number);
                    const anySSID = result.find((item: any) => item.hasOwnProperty('number'));
                    if (anySSID) return String(anySSID.number);
                  }
                  if (result?.hasOwnProperty('number')) return String(result.number);
                  return null;
                }}
              ];
              
              for (const { pattern, extractFrom } of pathParamPatterns) {
                if (apiCall.endpoint.includes(pattern)) {
                  for (let j = vendorResults.length - 1; j >= 0; j--) {
                    const prevResult = vendorResults[j];
                    const value = extractFrom(prevResult);
                    if (value) {
                      apiCall.endpoint = apiCall.endpoint.replace(pattern, value);
                      if (!apiCall.pathParams) apiCall.pathParams = {};
                      const paramName = pattern.replace(/[{}]/g, '');
                      apiCall.pathParams[paramName] = value;
                      break;
                    }
                  }
                }
              }
            }
            
            // RESOLVE PAYLOAD PLACEHOLDERS: Handle placeholders like VENUE_ID_FROM_STEP_1 or {venueId}
            if (apiCall.payload && typeof apiCall.payload === 'object' && vendorResults.length > 0) {
              const payloadStr = JSON.stringify(apiCall.payload);
              // Match both formats: {venueId}, {comma_separated_mac_list} OR VENUE_ID_FROM_STEP_1
              const hasPlaceholders = /\{[a-zA-Z][a-zA-Z0-9_]*\}|[A-Z][A-Z_]*_FROM_[A-Z_\d]+/.test(payloadStr);
              
              if (hasPlaceholders) {
                console.log('🔍 Resolving payload placeholders...');
                
                // Recursive function to replace placeholders in nested objects
                const replacePayloadPlaceholders = (obj: any): any => {
                  if (Array.isArray(obj)) {
                    return obj.map(item => replacePayloadPlaceholders(item));
                  } else if (obj !== null && typeof obj === 'object') {
                    const result: any = {};
                    for (const [key, value] of Object.entries(obj)) {
                      result[key] = replacePayloadPlaceholders(value);
                    }
                    return result;
                  } else if (typeof obj === 'string') {
                    // SPECIAL CASE: Handle instructional placeholders like {comma_separated_mac_list}
                    if (obj === '{comma_separated_mac_list}' || obj.includes('comma_separated') || obj.includes('mac_list')) {
                      console.log(`   🔍 Special placeholder detected: ${obj} - extracting MAC addresses from clients`);
                      
                      // Search through previous results for clients array
                      for (let j = vendorResults.length - 1; j >= 0; j--) {
                        const result = vendorResults[j];
                        
                        // Look for array of clients (could be direct array or wrapped in .data)
                        let clients: any[] = [];
                        if (Array.isArray(result)) {
                          clients = result;
                        } else if (result?.data && Array.isArray(result.data)) {
                          clients = result.data;
                        } else if (result?.clients && Array.isArray(result.clients)) {
                          clients = result.clients;
                        }
                        
                        // Extract MAC addresses from clients
                        if (clients.length > 0 && clients[0].mac) {
                          const macList = clients
                            .filter(client => client.mac)
                            .map(client => client.mac)
                            .slice(0, 50) // Limit to 50 clients as per API constraints
                            .join(',');
                          
                          if (macList) {
                            console.log(`   ✅ ${obj} → "${macList.substring(0, 100)}..." (${clients.length} clients found, using ${macList.split(',').length})`);
                            return macList;
                          }
                        }
                      }
                      
                      console.log(`   ⚠️ ${obj} → NOT FOUND (no clients with MAC addresses in previous results)`);
                      return obj; // Return original if not found
                    }
                    
                    // SPECIAL CASE: Handle SSID number placeholders like SSID_NUMBER_FOR_GOODLUCK7 or SSID_NUMBER_FROM_CLIENT_DATA
                    const ssidMatch = obj.match(/^SSID_NUMBER_(?:FOR_(.+)|FROM_.+)$/i);
                    if (ssidMatch) {
                      const targetSsidName = ssidMatch[1] ? ssidMatch[1].toLowerCase().replace(/_/g, '') : null; // "goodluck7" or null
                      console.log(`   🔍 Special placeholder detected: ${obj} - looking for SSID ${targetSsidName ? `named "${targetSsidName}"` : 'from previous results'}`);
                      
                      // Search through previous results for SSID/network data
                      for (let j = vendorResults.length - 1; j >= 0; j--) {
                        const result = vendorResults[j];
                        
                        // Look for array of SSIDs first (most reliable source)
                        let ssids: any[] = [];
                        if (Array.isArray(result)) {
                          // Check if this is an array of SSID objects (they should have 'number' and 'name' fields)
                          if (result.length > 0 && result[0].hasOwnProperty('number') && result[0].hasOwnProperty('name')) {
                            ssids = result;
                          }
                        } else if (result?.data && Array.isArray(result.data)) {
                          if (result.data.length > 0 && result.data[0].hasOwnProperty('number') && result.data[0].hasOwnProperty('name')) {
                            ssids = result.data;
                          }
                        } else if (result?.ssids && Array.isArray(result.ssids)) {
                          ssids = result.ssids;
                        }
                        
                        // If we found SSIDs, search for the right one
                        if (ssids.length > 0) {
                          // If targetSsidName is specified, find exact match
                          if (targetSsidName) {
                            for (const ssid of ssids) {
                              if (ssid.name && typeof ssid.name === 'string') {
                                const ssidNameNormalized = ssid.name.toLowerCase().replace(/[_\s-]/g, '');
                                if (ssidNameNormalized === targetSsidName || ssid.name.toLowerCase() === targetSsidName.toLowerCase()) {
                                  if (ssid.hasOwnProperty('number') && typeof ssid.number === 'number') {
                                    console.log(`   ✅ ${obj} → ${ssid.number} (found SSID "${ssid.name}" with number ${ssid.number})`);
                                    return ssid.number; // Return as integer, not string
                                  }
                                }
                              }
                            }
                          } else {
                            // No specific name - return the first enabled SSID with a number, or just the first one
                            for (const ssid of ssids) {
                              if (ssid.hasOwnProperty('number') && typeof ssid.number === 'number' && ssid.enabled === true) {
                                console.log(`   ✅ ${obj} → ${ssid.number} (found enabled SSID "${ssid.name || 'unknown'}" with number ${ssid.number})`);
                                return ssid.number;
                              }
                            }
                            // Fallback: return first SSID with a number
                            for (const ssid of ssids) {
                              if (ssid.hasOwnProperty('number') && typeof ssid.number === 'number') {
                                console.log(`   ✅ ${obj} → ${ssid.number} (found SSID "${ssid.name || 'unknown'}" with number ${ssid.number})`);
                                return ssid.number;
                              }
                            }
                          }
                        }
                        
                        // Fallback: Look for array of clients with ssidNumber (Meraki format)
                        if (!targetSsidName) {
                          let clients: any[] = [];
                          if (Array.isArray(result) && result.length > 0 && result[0].hasOwnProperty('mac')) {
                            clients = result;
                          } else if (result?.data && Array.isArray(result.data) && result.data.length > 0 && result.data[0].hasOwnProperty('mac')) {
                            clients = result.data;
                          }
                          
                          // Extract from client data
                          if (clients.length > 0) {
                            for (const client of clients) {
                              if (client.hasOwnProperty('ssidNumber') && typeof client.ssidNumber === 'number') {
                                console.log(`   ✅ ${obj} → ${client.ssidNumber} (extracted from client data, SSID: ${client.ssid || 'unknown'})`);
                                return client.ssidNumber; // Return first valid ssidNumber found
                              }
                            }
                          }
                        }
                      }
                      
                      console.log(`   ⚠️ ${obj} → NOT FOUND (no SSID ${targetSsidName ? `with name matching "${targetSsidName}"` : 'number in client data'})`);
                      return obj; // Return original if not found
                    }
                    
                    // Check for curly brace format: {venueId}, {organizationId}, etc.
                    const curlyMatch = obj.match(/^\{([a-zA-Z][a-zA-Z0-9_]*)\}$/);
                    if (curlyMatch) {
                      const placeholder = obj;
                      const fieldNameCamel = curlyMatch[1]; // e.g., "venueId"
                      
                      // Map camelCase to actual field name
                      const fieldMappings: Record<string, string[]> = {
                        'venueId': ['id', 'venueId'],
                        'organizationId': ['id', 'organizationId'],
                        'networkId': ['id', 'networkId'],
                        'apId': ['id', 'apId', 'serialNumber'],
                      };
                      
                      const possibleFields = fieldMappings[fieldNameCamel] || ['id'];
                      
                      // Search through previous results for the value
                      for (let j = vendorResults.length - 1; j >= 0; j--) {
                        const result = vendorResults[j];
                        
                        // Try each possible field name
                        for (const fieldName of possibleFields) {
                          // Handle wrapped responses with .data array
                          if (result?.data && Array.isArray(result.data) && result.data.length > 0) {
                            if (result.data[0][fieldName]) {
                              const resolvedValue = result.data[0][fieldName];
                              console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}].data[0].${fieldName})`);
                              return resolvedValue;
                            }
                          }
                          
                          // Handle direct array response
                          if (Array.isArray(result) && result.length > 0 && result[0][fieldName]) {
                            const resolvedValue = result[0][fieldName];
                            console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}][0].${fieldName})`);
                            return resolvedValue;
                          }
                          
                          // Handle single object response
                          if (result && !Array.isArray(result) && result[fieldName]) {
                            const resolvedValue = result[fieldName];
                            console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}].${fieldName})`);
                            return resolvedValue;
                          }
                        }
                      }
                      
                      // Placeholder not resolved - leave as-is and warn
                      console.log(`   ⚠️  Could not resolve placeholder: ${placeholder}`);
                      return obj;
                    }
                    
                    // Check for uppercase placeholder pattern: VENUE_ID_FROM_STEP_1, etc.
                    const placeholderMatch = obj.match(/^[A-Z][A-Z_]*_FROM_[A-Z_\d]+$/);
                    if (placeholderMatch) {
                      const placeholder = obj;
                      
                      // Extract the field name (VENUE_ID → id, venueId)
                      const fieldMappings: Record<string, string[]> = {
                        'VENUE_ID': ['id', 'venueId'],
                        'ORGANIZATION_ID': ['id', 'organizationId'],
                        'NETWORK_ID': ['id', 'networkId'],
                        'AP_ID': ['id', 'apId', 'serialNumber'],
                      };
                      
                      const baseField = placeholder.split('_FROM_')[0];
                      const possibleFields = fieldMappings[baseField] || ['id'];
                      
                      // Search through previous results for the value
                      for (let j = vendorResults.length - 1; j >= 0; j--) {
                        const result = vendorResults[j];
                        
                        // Try each possible field name
                        for (const fieldName of possibleFields) {
                          // Handle wrapped responses with .data array
                          if (result?.data && Array.isArray(result.data) && result.data.length > 0) {
                            if (result.data[0][fieldName]) {
                              const resolvedValue = result.data[0][fieldName];
                              console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}].data[0].${fieldName})`);
                              return resolvedValue;
                            }
                          }
                          
                          // Handle direct array response
                          if (Array.isArray(result) && result.length > 0 && result[0][fieldName]) {
                            const resolvedValue = result[0][fieldName];
                            console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}][0].${fieldName})`);
                            return resolvedValue;
                          }
                          
                          // Handle single object response
                          if (result && !Array.isArray(result) && result[fieldName]) {
                            const resolvedValue = result[fieldName];
                            console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}].${fieldName})`);
                            return resolvedValue;
                          }
                        }
                      }
                      
                      // Placeholder not resolved - leave as-is and warn
                      console.log(`   ⚠️  Could not resolve placeholder: ${placeholder}`);
                      return obj;
                    }
                    return obj;
                  }
                  return obj;
                };
                
                apiCall.payload = replacePayloadPlaceholders(apiCall.payload);
              }
            }
            
            // Execute the API call
            const result = await apiClient.executeDynamicAPI({
              method: apiCall.method,
              endpoint: apiCall.endpoint,
              pathParams: apiCall.pathParams,
              payload: apiCall.payload
            });
            
            // Extract response data
            let responseData = result?.response || result?.data || result;
            
            // ENRICHMENT: For Meraki SSID queries, attach the network ID to each SSID
            if (vendorName === 'Meraki' && 
                apiCall.endpoint?.includes('/wireless/ssids') && 
                apiCall.pathParams?.networkId &&
                Array.isArray(responseData)) {
              const networkId = apiCall.pathParams.networkId;
              responseData = responseData.map((ssid: any) => ({
                ...ssid,
                merakiNetworkId: networkId
              }));
              console.log(`   ✅ Enriched ${responseData.length} SSIDs with network ID: ${networkId}`);
            }
            
            vendorResults.push(responseData);
          }
          
          // Process results according to vendor's resultProcessing instructions
          if (vendorPlan.resultProcessing) {
            console.log(`   Processing ${vendorName} results: ${vendorPlan.resultProcessing}`);
            
            // Apply the same health query aggregation logic
            const isHealthQuery = 
              vendorPlan.resultProcessing.toLowerCase().includes('health') ||
              vendorPlan.resultProcessing.toLowerCase().includes('connection') ||
              vendorPlan.resultProcessing.toLowerCase().includes('status');
            
            if (isHealthQuery && vendorResults.length >= 2) {
              if (vendorName === 'Meraki' && vendorResults.length >= 3) {
                // Meraki health: Combine device statuses + connection stats + latency stats
                const devices = vendorResults[2] || [];  // device statuses
                const connectionStats = vendorResults[3] || [];  // connection stats
                const latencyStats = vendorResults[4] || [];  // latency stats
                
                // Filter to wireless devices
                const wirelessDevices = Array.isArray(devices) 
                  ? devices.filter((d: any) => d.productType === 'wireless')
                  : [];
                
                multiVendorResults[vendorName] = {
                  devices: wirelessDevices,
                  connectionStats: connectionStats,
                  latencyStats: latencyStats,
                  summary: `${wirelessDevices.length} wireless device(s) with health metrics`
                };
              } else if (vendorName === 'Ruckus') {
                // Ruckus health: Combine AP data + client data
                multiVendorResults[vendorName] = {
                  aps: vendorResults[0]?.data || vendorResults[0] || [],
                  clients: vendorResults[1]?.data || vendorResults[1] || [],
                  summary: `${(vendorResults[0]?.data || vendorResults[0] || []).length} AP(s) with client metrics`
                };
              } else {
                multiVendorResults[vendorName] = vendorResults;
              }
            } else {
              // Non-health query: Return all results
              multiVendorResults[vendorName] = vendorResults.length === 1 
                ? vendorResults[0] 
                : vendorResults;
            }
          } else {
            // No result processing: Return raw results
            multiVendorResults[vendorName] = vendorResults.length === 1 
              ? vendorResults[0] 
              : vendorResults;
          }
          
          console.log(`   ✅ ${vendorName} query completed successfully`);
          
          // Mark this vendor's step as completed
          const vendorStepIndex = Object.keys(plan.vendorPlans || {}).indexOf(vendorName);
          if (steps[vendorStepIndex]) {
            steps[vendorStepIndex].status = "completed";
          }
        } catch (error: any) {
          console.error(`   ❌ ${vendorName} query failed:`, error.message);
          multiVendorResults[vendorName] = {
            error: error.message,
            configured: true,
            failed: true
          };
          
          // Mark this vendor's step as error
          const vendorStepIndex = Object.keys(plan.vendorPlans || {}).indexOf(vendorName);
          if (steps[vendorStepIndex]) {
            steps[vendorStepIndex].status = "error";
            steps[vendorStepIndex].errorReason = error.message;
          }
        }
      }
      
      // Set executionResult to combined multi-vendor data
      executionResult = {
        multiVendor: true,
        vendors: multiVendorResults
      };
      
      console.log('\n✅ Multi-vendor query execution complete');
      
    } else {
      // SINGLE-VENDOR QUERY: Original execution path
      // Execute API calls dynamically using Claude's specifications
      const vendor = plan.vendor || 'Ruckus';
      const apiClient = vendor === 'Meraki' ? merakiClient : ruckusClient;
    
    if (apiClient) {
      try {
        // Execute each API call specified by Claude
        for (let i = 0; i < plan.apiCalls.length; i++) {
          const apiCall = plan.apiCalls[i];
          console.log(`\n🚀 Executing API Call ${i + 1}/${plan.apiCalls.length}:`);
          console.log(`   ${apiCall.method} ${apiCall.endpoint}`);
          console.log(`   Purpose: ${apiCall.purpose}`);
          
          // Mark current step as in progress
          if (steps[i]) {
            steps[i].status = "current";
          }
          
          // AUTO-REPLACE PATH PARAMETERS: Extract from previous results
          if (apiCall.endpoint.includes('{') && allResults.length > 0) {
            console.log('🔍 Detecting path parameters in endpoint...');
            
            // Common patterns to replace
            const pathParamPatterns = [
              { pattern: '{organizationId}', extractFrom: (result: any) => {
                // ONLY match organizations (NO organizationId field, has url/api fields)
                if (Array.isArray(result)) {
                  const org = result.find((item: any) => item.url && !item.organizationId);
                  if (org) return org.id;
                }
                // Single organization
                if (result?.url && !result?.organizationId) {
                  return result.id;
                }
                return null;  // Don't fall back to just any id
              }},
              { pattern: '{networkId}', extractFrom: (result: any) => {
                // ONLY match networks (HAS organizationId field)
                if (Array.isArray(result)) {
                  const network = result.find((item: any) => item.organizationId);
                  if (network) return network.id;
                }
                // Single network
                if (result?.organizationId) {
                  return result.id;
                }
                return null;  // Don't fall back to just any id
              }},
              { pattern: '{number}', extractFrom: (result: any, allResults?: any[], apiCall?: any) => {
                // PRIORITY 1: Check if API call purpose/description mentions a specific SSID name
                // E.g., "Get SSID number for 'goodluck7'" or "for goodluck7" → search for SSID with name "goodluck7"
                if (apiCall && allResults && allResults.length > 0) {
                  let targetSsidName: string | null = null;
                  
                  // Extract SSID name from purpose or description using regex
                  // Patterns supported:
                  // - "for SSID 'ssid_name'" or "for SSID ssid_name"
                  // - "on SSID ssid_name" or "on network ssid_name"
                  const purposeText = apiCall.purpose || apiCall.description || '';
                  
                  // Common action verbs to exclude (these are not SSID names)
                  const actionVerbs = ['block', 'create', 'update', 'delete', 'add', 'remove', 'modify', 'configure', 'set', 'get', 'list', 'show'];
                  
                  // Try quoted SSID names first (most precise)
                  let ssidNameMatch = purposeText.match(/(?:for|on)\s+(?:SSID|network)\s+['"]([^'"]+)['"]/i);
                  if (ssidNameMatch) {
                    targetSsidName = ssidNameMatch[1].trim();
                  } else {
                    // Try unquoted SSID names with explicit "SSID" or "network" keyword
                    ssidNameMatch = purposeText.match(/(?:for|on)\s+(?:SSID|network)\s+([a-zA-Z0-9_-]+)/i);
                    if (ssidNameMatch) {
                      const candidate = ssidNameMatch[1].trim();
                      // Only accept if it's not an action verb
                      if (!actionVerbs.includes(candidate.toLowerCase())) {
                        targetSsidName = candidate;
                      }
                    }
                  }
                  
                  if (targetSsidName) {
                    console.log(`   🎯 API call targets SSID: "${targetSsidName}"`);
                    
                    // Search for matching SSID in previous results
                    for (const prevResult of allResults) {
                      if (Array.isArray(prevResult)) {
                        const matchingSsid = prevResult.find((item: any) => 
                          item.hasOwnProperty('number') && 
                          item.hasOwnProperty('name') &&
                          item.name.toLowerCase() === targetSsidName.toLowerCase()
                        );
                        if (matchingSsid) {
                          console.log(`   ✅ Matched SSID "${targetSsidName}" to number: ${matchingSsid.number}`);
                          return String(matchingSsid.number);
                        }
                      }
                    }
                    console.log(`   ⚠️ Could not find SSID "${targetSsidName}" in results`);
                  }
                }
                
                // PRIORITY 2: Extract SSID number by matching client's SSID name to SSID list
                // If previous API calls included GET /clients, find the client's "ssid" field (SSID name)
                // Then match that name to the SSID list to get the number
                if (allResults && allResults.length > 0) {
                  let clientSsidName: string | null = null;
                  
                  // Search for client data with ssid field
                  for (const prevResult of allResults) {
                    if (Array.isArray(prevResult)) {
                      const clientWithSsid = prevResult.find((item: any) => item.ssid && item.mac);
                      if (clientWithSsid) {
                        clientSsidName = clientWithSsid.ssid;
                        console.log(`   📱 Found client on SSID: "${clientSsidName}"`);
                        break;
                      }
                    }
                  }
                  
                  // If we found a client's SSID name, match it to the SSID list
                  if (clientSsidName) {
                    // Look for SSID list in current or previous results
                    const ssidLists = allResults.filter((r: any) => 
                      Array.isArray(r) && r.some((item: any) => 
                        item.hasOwnProperty('number') && item.hasOwnProperty('name')
                      )
                    );
                    
                    for (const ssidList of ssidLists) {
                      const matchingSsid = ssidList.find((ssid: any) => 
                        ssid.name.toLowerCase() === clientSsidName.toLowerCase() && ssid.hasOwnProperty('number')
                      );
                      if (matchingSsid) {
                        console.log(`   ✅ Matched SSID "${clientSsidName}" to number: ${matchingSsid.number}`);
                        return String(matchingSsid.number);
                      }
                    }
                  }
                }
                
                // PRIORITY 3: Extract SSID number from wireless SSIDs array (fallback to first enabled)
                // Meraki SSIDs have a 'number' field (0-14) and 'name' field
                if (Array.isArray(result)) {
                  // Look for an SSID object (has 'number' field and possibly 'name', 'enabled' fields)
                  const ssid = result.find((item: any) => 
                    item.hasOwnProperty('number') && 
                    item.hasOwnProperty('name') &&
                    item.enabled !== false  // Prefer enabled SSIDs
                  );
                  if (ssid) return String(ssid.number);  // Convert to string for URL replacement
                  
                  // Fallback: any SSID with a number field
                  const anySSID = result.find((item: any) => item.hasOwnProperty('number'));
                  if (anySSID) return String(anySSID.number);
                }
                // Single SSID object
                if (result?.hasOwnProperty('number')) {
                  return String(result.number);
                }
                return null;
              }},
              { pattern: '{id}', extractFrom: (result: any) => {
                if (Array.isArray(result)) {
                  return result[0]?.id;
                }
                return result?.id;
              }}
            ];
            
            // Try to replace each pattern
            for (const { pattern, extractFrom } of pathParamPatterns) {
              if (apiCall.endpoint.includes(pattern)) {
                // Look through previous results IN REVERSE (most recent first)
                for (let j = allResults.length - 1; j >= 0; j--) {
                  const prevResult = allResults[j];
                  // Pass allResults and apiCall to extractFrom for advanced matching (e.g., client SSID → SSID number)
                  const value = extractFrom(prevResult, allResults, apiCall);
                  if (value) {
                    console.log(`   ✅ Replacing ${pattern} with "${value}"`);
                    apiCall.endpoint = apiCall.endpoint.replace(pattern, value);
                    
                    // Also add to pathParams for Meraki API client
                    if (!apiCall.pathParams) {
                      apiCall.pathParams = {};
                    }
                    const paramName = pattern.replace(/[{}]/g, '');
                    apiCall.pathParams[paramName] = value;
                    break;
                  }
                }
              }
            }
            
            console.log(`   Final endpoint: ${apiCall.endpoint}`);
          }
          
          // RESOLVE AI-SPECIFIED PLACEHOLDERS: Handle pathParams with extraction instructions
          // Also handle placeholders directly in endpoint URL (e.g., {venueId}, {serialNumber})
          if (apiCall.endpoint.includes('{') && allResults.length > 0) {
            // Ensure pathParams object exists (create from URL placeholders if needed)
            if (!apiCall.pathParams) {
              apiCall.pathParams = {};
              
              // Extract placeholder names from URL: {venueId} → venueId
              const urlPlaceholders = apiCall.endpoint.match(/\{([^}]+)\}/g);
              if (urlPlaceholders) {
                for (const placeholder of urlPlaceholders) {
                  const key = placeholder.replace(/[{}]/g, '');
                  
                  // Convert camelCase to SNAKE_CASE before uppercasing
                  // venueId → venue_id → VENUE_ID
                  // serialNumber → serial_number → SERIAL_NUMBER
                  const snakeCase = key.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase();
                  
                  // Set placeholder value to signal need for resolution
                  apiCall.pathParams[key] = snakeCase;
                }
              }
            }
            
            const resolved = resolvePlaceholders(apiCall, allResults);
            
            if (resolved.resolutions.length > 0) {
              console.log('🔍 Resolving AI-specified path parameter placeholders...');
              
              for (const resolution of resolved.resolutions) {
                if (resolution.resolvedValue) {
                  console.log(`   ✅ ${resolution.originalValue} → "${resolution.resolvedValue}" (from ${resolution.source})`);
                } else {
                  console.log(`   ❌ ${resolution.originalValue} → NOT FOUND (looking for field: ${resolution.fieldName})`);
                }
              }
              
              // Check if any required placeholders were not resolved
              const failedResolutions = resolved.resolutions.filter(r => !r.resolvedValue);
              if (failedResolutions.length > 0) {
                const failedFields = failedResolutions.map(r => r.fieldName).join(', ');
                console.log(`   ⚠️  Missing required values for: ${failedFields}`);
                console.log(`   ⚠️  Skipping this API call - cannot proceed without these values`);
                
                // Mark step as error
                if (steps[i]) {
                  steps[i].status = "error";
                  steps[i].errorReason = `Missing required path parameters: ${failedFields}`;
                }
                
                continue; // Skip this API call
              }
              
              // Update apiCall with resolved values
              apiCall.endpoint = resolved.endpoint;
              apiCall.pathParams = resolved.pathParams;
              
              console.log(`   Final endpoint: ${apiCall.endpoint}`);
            }
          }
          
          // RESOLVE PAYLOAD PLACEHOLDERS: Handle placeholders in request body
          if (apiCall.payload && typeof apiCall.payload === 'object' && allResults.length > 0) {
            const payloadStr = JSON.stringify(apiCall.payload);
            // Match both formats: {venueId}, {comma_separated_mac_list} OR VENUE_ID_FROM_STEP_1
            // Note: Don't use /g flag with .test() as it maintains state!
            const hasPlaceholders = /\{[a-zA-Z][a-zA-Z0-9_]*\}|[A-Z][A-Z_]*_FROM_[A-Z_\d]+/.test(payloadStr);
            
            console.log(`🔍 Checking for placeholders in payload: ${payloadStr}`);
            console.log(`   Has placeholders: ${hasPlaceholders}`);
            console.log(`   Previous results count: ${allResults.length}`);
            if (allResults.length > 0) {
              console.log(`   First result structure:`, JSON.stringify(allResults[0], null, 2).substring(0, 500));
            }
            
            if (hasPlaceholders) {
              console.log('🔍 Resolving payload placeholders...');
              
              // Recursive function to replace placeholders in nested objects
              const replacePayloadPlaceholders = (obj: any): any => {
                if (Array.isArray(obj)) {
                  return obj.map(item => replacePayloadPlaceholders(item));
                } else if (obj !== null && typeof obj === 'object') {
                  const result: any = {};
                  for (const [key, value] of Object.entries(obj)) {
                    result[key] = replacePayloadPlaceholders(value);
                  }
                  return result;
                } else if (typeof obj === 'string') {
                  // SPECIAL CASE: Handle instructional placeholders like {comma_separated_mac_list}
                  if (obj === '{comma_separated_mac_list}' || obj.includes('comma_separated') || obj.includes('mac_list')) {
                    console.log(`   🔍 Special placeholder detected: ${obj} - extracting MAC addresses from clients`);
                    
                    // Search through previous results for clients array
                    for (let j = allResults.length - 1; j >= 0; j--) {
                      const result = allResults[j];
                      
                      // Look for array of clients (could be direct array or wrapped in .data)
                      let clients: any[] = [];
                      if (Array.isArray(result)) {
                        clients = result;
                      } else if (result?.data && Array.isArray(result.data)) {
                        clients = result.data;
                      } else if (result?.clients && Array.isArray(result.clients)) {
                        clients = result.clients;
                      }
                      
                      // Extract MAC addresses from clients
                      if (clients.length > 0 && clients[0].mac) {
                        const macList = clients
                          .filter(client => client.mac)
                          .map(client => client.mac)
                          .slice(0, 50) // Limit to 50 clients as per API constraints
                          .join(',');
                        
                        if (macList) {
                          console.log(`   ✅ ${obj} → "${macList.substring(0, 100)}..." (${clients.length} clients found, using ${macList.split(',').length})`);
                          return macList;
                        }
                      }
                    }
                    
                    console.log(`   ⚠️ ${obj} → NOT FOUND (no clients with MAC addresses in previous results)`);
                    return obj; // Return original if not found
                  }
                  
                  // SPECIAL CASE: Handle SSID number placeholders like SSID_NUMBER_FOR_GOODLUCK7
                  const ssidMatch = obj.match(/^SSID_NUMBER_FOR_(.+)$/i);
                  if (ssidMatch) {
                    const targetSsidName = ssidMatch[1].toLowerCase().replace(/_/g, ''); // "goodluck7"
                    console.log(`   🔍 Special placeholder detected: ${obj} - looking for SSID named "${targetSsidName}"`);
                    
                    // Search through previous results for SSID/network data
                    for (let j = allResults.length - 1; j >= 0; j--) {
                      const result = allResults[j];
                      
                      // Look for array of SSIDs
                      let ssids: any[] = [];
                      if (Array.isArray(result)) {
                        ssids = result;
                      } else if (result?.data && Array.isArray(result.data)) {
                        ssids = result.data;
                      } else if (result?.ssids && Array.isArray(result.ssids)) {
                        ssids = result.ssids;
                      }
                      
                      // Find SSID by name match
                      if (ssids.length > 0) {
                        for (const ssid of ssids) {
                          if (ssid.name && typeof ssid.name === 'string') {
                            const ssidNameNormalized = ssid.name.toLowerCase().replace(/[_\s-]/g, '');
                            if (ssidNameNormalized === targetSsidName || ssid.name.toLowerCase() === targetSsidName.toLowerCase()) {
                              if (ssid.hasOwnProperty('number') && typeof ssid.number === 'number') {
                                console.log(`   ✅ ${obj} → ${ssid.number} (found SSID "${ssid.name}" with number ${ssid.number})`);
                                return ssid.number; // Return as integer, not string
                              }
                            }
                          }
                        }
                      }
                    }
                    
                    console.log(`   ⚠️ ${obj} → NOT FOUND (no SSID with name matching "${targetSsidName}")`);
                    return obj; // Return original if not found
                  }
                  
                  // Check for curly brace format: {venueId}, {organizationId}, etc.
                  const curlyMatch = obj.match(/^\{([a-zA-Z][a-zA-Z0-9_]*)\}$/);
                  if (curlyMatch) {
                    const placeholder = obj;
                    const fieldNameCamel = curlyMatch[1]; // e.g., "venueId" or "goodluck7_ssid_number"
                    
                    // SPECIAL CASE: Handle SSID number placeholders like {goodluck7_ssid_number} or {ssidNumber}
                    // Check if placeholder contains keywords related to SSID numbers
                    const lowerFieldName = fieldNameCamel.toLowerCase();
                    if ((lowerFieldName.includes('ssid') && lowerFieldName.includes('number')) || 
                        lowerFieldName.endsWith('_ssid_number') || 
                        lowerFieldName.startsWith('ssid_number_')) {
                      console.log(`   🔍 SSID number placeholder detected: ${placeholder}`);
                      
                      // Try to extract SSID name from the placeholder
                      // Patterns: {goodluck7_ssid_number}, {ssid_number_goodluck7}, {ssidNumber}
                      let targetSsidName: string | null = null;
                      
                      // Pattern 1: {name_ssid_number} or {ssid_number_name}
                      const nameMatch = fieldNameCamel.match(/^(.+?)_ssid_number$/i) || 
                                       fieldNameCamel.match(/^ssid_number_(.+)$/i);
                      if (nameMatch) {
                        targetSsidName = nameMatch[1];
                      } else if (lowerFieldName === 'ssidnumber' || lowerFieldName === 'ssid_number') {
                        // Pattern 2: Generic {ssidNumber} - try to infer from context
                        // Look at the API call purpose or previous client data
                        if (apiCall?.purpose) {
                          const purposeMatch = apiCall.purpose.match(/(?:for|on)\s+(?:SSID|network)\s+['"]?([a-zA-Z0-9_-]+)['"]?/i);
                          if (purposeMatch) {
                            targetSsidName = purposeMatch[1];
                          }
                        }
                      }
                      
                      if (targetSsidName) {
                        console.log(`   🎯 Looking for SSID named: "${targetSsidName}"`);
                        
                        // Search through previous results for SSID data
                        for (let j = allResults.length - 1; j >= 0; j--) {
                          const result = allResults[j];
                          
                          // Look for array of SSIDs
                          let ssids: any[] = [];
                          if (Array.isArray(result)) {
                            ssids = result;
                          } else if (result?.data && Array.isArray(result.data)) {
                            ssids = result.data;
                          } else if (result?.ssids && Array.isArray(result.ssids)) {
                            ssids = result.ssids;
                          }
                          
                          // Find SSID by name match
                          if (ssids.length > 0) {
                            for (const ssid of ssids) {
                              if (ssid.name && typeof ssid.name === 'string') {
                                const ssidNameNormalized = ssid.name.toLowerCase().replace(/[_\s-]/g, '');
                                const targetNormalized = targetSsidName.toLowerCase().replace(/[_\s-]/g, '');
                                if (ssidNameNormalized === targetNormalized || ssid.name.toLowerCase() === targetSsidName.toLowerCase()) {
                                  if (ssid.hasOwnProperty('number') && typeof ssid.number === 'number') {
                                    console.log(`   ✅ ${placeholder} → ${ssid.number} (found SSID "${ssid.name}" with number ${ssid.number})`);
                                    return ssid.number; // Return as integer, not string
                                  }
                                }
                              }
                            }
                          }
                        }
                        
                        console.log(`   ⚠️ ${placeholder} → NOT FOUND (no SSID with name matching "${targetSsidName}")`);
                      } else {
                        console.log(`   ⚠️ ${placeholder} → Could not extract SSID name from placeholder`);
                      }
                      
                      return obj; // Return original if not found
                    }
                    
                    // Map camelCase to actual field name
                    const fieldMappings: Record<string, string> = {
                      'venueId': 'id',
                      'organizationId': 'id',
                      'networkId': 'id',
                      'apId': 'id',
                      'deviceId': 'id',
                    };
                    
                    const fieldName = fieldMappings[fieldNameCamel] || fieldNameCamel;
                    
                    // Search through previous results for the value
                    for (let j = allResults.length - 1; j >= 0; j--) {
                      const result = allResults[j];
                      
                      // Handle wrapped responses with .data array
                      if (result?.data && Array.isArray(result.data)) {
                        if (result.data.length > 0 && result.data[0][fieldName]) {
                          const resolvedValue = result.data[0][fieldName];
                          console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}].data[0].${fieldName})`);
                          return resolvedValue;
                        }
                      }
                      
                      // Handle plain arrays
                      if (Array.isArray(result)) {
                        if (result.length > 0 && result[0][fieldName]) {
                          const resolvedValue = result[0][fieldName];
                          console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}][0].${fieldName})`);
                          return resolvedValue;
                        }
                      }
                      
                      // Handle single object
                      if (result[fieldName]) {
                        const resolvedValue = result[fieldName];
                        console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}].${fieldName})`);
                        return resolvedValue;
                      }
                    }
                    
                    console.log(`   ⚠️ ${placeholder} → NOT FOUND (looking for field: ${fieldName})`);
                    return obj; // Return original if not found
                  }
                  
                  // Check for uppercase format: VENUE_ID_FROM_STEP_1
                  const match = obj.match(/^([A-Z][A-Z_]*)_FROM_[A-Z_\d]+$/);
                  if (match) {
                    const placeholder = obj;
                    // Normalize to field name (e.g., VENUE_ID_FROM_STEP_1 → venueId)
                    const fieldNamePart = match[1]; // e.g., "VENUE_ID"
                    
                    // SPECIAL CASE: Handle SSID_NUMBER placeholders
                    if (fieldNamePart === 'SSID_NUMBER') {
                      console.log(`   🔍 SSID_NUMBER placeholder detected: ${placeholder}`);
                      
                      // Strategy: Find clients in previous results, extract their SSID name,
                      // then look for SSID list in results to map name → number
                      let clientSsidName: string | null = null;
                      
                      // Search for clients in previous results
                      for (let j = allResults.length - 1; j >= 0; j--) {
                        const result = allResults[j];
                        
                        // Look for clients array
                        let clients: any[] = [];
                        if (Array.isArray(result)) {
                          clients = result;
                        } else if (result?.data && Array.isArray(result.data)) {
                          clients = result.data;
                        }
                        
                        // Find a client with ssid field
                        if (clients.length > 0) {
                          const clientWithSsid = clients.find((c: any) => c.ssid && typeof c.ssid === 'string');
                          if (clientWithSsid) {
                            clientSsidName = clientWithSsid.ssid;
                            console.log(`   📱 Found client on SSID: "${clientSsidName}"`);
                            break;
                          }
                        }
                      }
                      
                      if (clientSsidName) {
                        // Look for SSID list in previous results
                        for (let j = allResults.length - 1; j >= 0; j--) {
                          const result = allResults[j];
                          
                          // Look for SSID array (has "number" and "name" fields)
                          let ssids: any[] = [];
                          if (Array.isArray(result)) {
                            ssids = result;
                          } else if (result?.data && Array.isArray(result.data)) {
                            ssids = result.data;
                          }
                          
                          // Check if this is an SSID list
                          if (ssids.length > 0 && ssids[0].hasOwnProperty('number') && ssids[0].hasOwnProperty('name')) {
                            // Find matching SSID by name
                            const matchingSsid = ssids.find((ssid: any) => 
                              ssid.name && ssid.name.toLowerCase() === clientSsidName.toLowerCase()
                            );
                            if (matchingSsid && typeof matchingSsid.number === 'number') {
                              console.log(`   ✅ ${placeholder} → ${matchingSsid.number} (matched SSID "${matchingSsid.name}")`);
                              return matchingSsid.number;
                            }
                          }
                        }
                        
                        console.log(`   ⚠️ ${placeholder} → SSID list not found in previous results`);
                        console.log(`   💡 Hint: AI should fetch /networks/{networkId}/wireless/ssids before using ssidNumber`);
                      } else {
                        console.log(`   ⚠️ ${placeholder} → No clients with SSID found in previous results`);
                      }
                      
                      return obj; // Return original placeholder
                    }
                    
                    // Special case mappings
                    const specialCases: Record<string, string> = {
                      'VENUE_ID': 'id', // venues endpoint returns 'id' field
                      'AP_ID': 'id',
                      'NETWORK_ID': 'id',
                      'ORG_ID': 'id',
                    };
                    
                    const fieldName = specialCases[fieldNamePart] || fieldNamePart.toLowerCase();
                    
                    // Search through previous results for the value
                    for (let j = allResults.length - 1; j >= 0; j--) {
                      const result = allResults[j];
                      
                      // Handle wrapped responses with .data array
                      if (result?.data && Array.isArray(result.data)) {
                        if (result.data.length > 0 && result.data[0][fieldName]) {
                          const resolvedValue = result.data[0][fieldName];
                          console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}].data[0].${fieldName})`);
                          return resolvedValue;
                        }
                      }
                      
                      // Handle plain arrays
                      if (Array.isArray(result)) {
                        if (result.length > 0 && result[0][fieldName]) {
                          const resolvedValue = result[0][fieldName];
                          console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}][0].${fieldName})`);
                          return resolvedValue;
                        }
                      }
                      
                      // Handle single object
                      if (result[fieldName]) {
                        const resolvedValue = result[fieldName];
                        console.log(`   ✅ ${placeholder} → "${resolvedValue}" (from result[${j}].${fieldName})`);
                        return resolvedValue;
                      }
                    }
                    
                    console.log(`   ⚠️ ${placeholder} → NOT FOUND (looking for field: ${fieldName})`);
                    return obj; // Return original if not found
                  }
                }
                return obj;
              };
              
              apiCall.payload = replacePayloadPlaceholders(apiCall.payload);
            }
          }
          
          // DUPLICATE CHECK: If this is a network creation call and we have previous query results
          if (apiCall.method === 'POST' && 
              apiCall.endpoint === '/wifiNetworks' && 
              allResults.length > 0 &&
              plan.apiCalls[i - 1]?.endpoint === '/wifiNetworks/query') {
            
            console.log('🔍 Checking for duplicate network names...');
            const existingNetworks = allResults[i - 1]?.data || allResults[i - 1] || [];
            const proposedName = apiCall.payload?.name;
            
            if (proposedName && Array.isArray(existingNetworks)) {
              const existingNames = existingNetworks.map((net: any) => net.name).filter(Boolean);
              console.log(`   Existing networks: ${existingNames.join(', ')}`);
              
              // Check if proposed name already exists
              let finalName = proposedName;
              let counter = 2;
              
              while (existingNames.includes(finalName)) {
                finalName = `${proposedName}-${counter}`;
                counter++;
              }
              
              if (finalName !== proposedName) {
                console.log(`   ⚠️  Network "${proposedName}" already exists!`);
                console.log(`   ✅ Using unique name: "${finalName}"`);
                
                // Update the payload with unique name
                apiCall.payload.name = finalName;
                apiCall.payload.ssid = finalName;
                if (apiCall.payload.wlan) {
                  apiCall.payload.wlan.ssid = finalName;
                }
                
                // Update the step label
                if (steps[i]) {
                  steps[i].label = `${steps[i].label} (renamed to ${finalName})`;
                }
              } else {
                console.log(`   ✅ Network name "${proposedName}" is unique`);
              }
            }
          }
          
          // PUT REQUEST HANDLING: Merge with query results for network updates
          if (apiCall.method === 'PUT' && 
              apiCall.endpoint.includes('/wifiNetworks/{id}') &&
              apiCall.payload === 'MERGE_WITH_QUERY_RESULT') {
            
            console.log('🔄 Preparing PUT request with query result merge...');
            const allNetworks = allResults[i - 1]?.data || allResults[i - 1] || [];
            
            if (Array.isArray(allNetworks) && plan.resultProcessing) {
              // Extract network name and VLAN from resultProcessing
              const nameMatch = plan.resultProcessing.match(/Corporate-WiFi[-\d]*/i) || 
                               plan.resultProcessing.match(/Guest-WiFi[-\d]*/i) ||
                               plan.resultProcessing.match(/name.*?['"]([^'"]+)['"]/i);
              const vlanMatch = plan.resultProcessing.match(/vlan.*?(\d+)/i);
              
              // Use capture group [1] if it exists (from the quotes pattern), otherwise use [0]
              const networkName = nameMatch ? (nameMatch[1] || nameMatch[0]) : null;
              const targetVlan = vlanMatch ? parseInt(vlanMatch[1]) : null;
              
              console.log(`   Looking for network: "${networkName}"`);
              if (targetVlan) console.log(`   Target VLAN: ${targetVlan}`);
              
              // Find the network (case-insensitive)
              const targetNetwork = allNetworks.find((net: any) => 
                net.name && networkName && net.name.toLowerCase() === networkName.toLowerCase()
              );
              
              if (targetNetwork) {
                console.log(`   ✅ Found network: "${targetNetwork.name}" (ID: ${targetNetwork.id})`);
                
                // Replace {id} in endpoint with actual ID
                apiCall.endpoint = apiCall.endpoint.replace('{id}', targetNetwork.id);
                
                // Start with full network config
                const updatedPayload = { ...targetNetwork };
                
                // Apply VLAN update if specified
                if (targetVlan) {
                  updatedPayload.vlan = targetVlan;
                  console.log(`   📝 Updating VLAN to ${targetVlan}`);
                }
                
                // Apply other updates from resultProcessing hints
                if (plan.resultProcessing.includes('WPA3')) {
                  updatedPayload.securityProtocol = "WPA3Personal";
                  console.log(`   🔒 Upgrading to WPA3`);
                }
                if (plan.resultProcessing.includes('dpsk') || plan.resultProcessing.includes('DPSK')) {
                  updatedPayload.nwSubType = "dpsk";
                  console.log(`   🔑 Enabling DPSK`);
                }
                
                // Add required type field (from nwSubType)
                if (updatedPayload.nwSubType) {
                  updatedPayload.type = updatedPayload.nwSubType;
                }
                
                // Remove read-only fields that shouldn't be in PUT request
                delete updatedPayload.id;
                delete updatedPayload.crtTime;
                delete updatedPayload.lastUpdTime;
                delete updatedPayload.apCount;
                delete updatedPayload.clientCount;
                
                // WORKAROUND: Ruckus API requires 'wlan' object for DPSK/PSK networks
                // but doesn't return it in queries (security). Create minimal wlan object.
                if ((updatedPayload.nwSubType === 'dpsk' || updatedPayload.nwSubType === 'psk') && 
                    !updatedPayload.wlan) {
                  console.log(`   ⚠️  DPSK/PSK network requires 'wlan' object - creating minimal structure`);
                  updatedPayload.wlan = {
                    ssid: updatedPayload.ssid || updatedPayload.name,
                    encryption: {
                      method: updatedPayload.securityProtocol === 'WPA3Personal' ? 'WPA3' : 'WPA2',
                      algorithm: 'AES',
                      passphrase: "PRESERVED_FROM_EXISTING_CONFIG"  // Placeholder - API should preserve
                    }
                  };
                }
                
                apiCall.payload = updatedPayload;
                console.log(`   ✅ PUT payload prepared with ${Object.keys(updatedPayload).length} fields`);
                console.log(`   Fields: ${Object.keys(updatedPayload).join(', ')}`);
              } else {
                console.log(`   ⚠️  Network "${networkName}" not found in query results`);
              }
            }
          }
          
          // AUTO-POPULATE CLIENTS: For Meraki applicationUsage endpoint
          const isApplicationUsageEndpoint = 
            vendor === 'Meraki' && 
            apiCall.endpoint?.includes('/clients/applicationUsage');
          
          // Detect if clients parameter is missing or contains a placeholder
          const clientsValue = apiCall.payload?.clients;
          const isPlaceholder = typeof clientsValue === 'string' && 
            (clientsValue.includes('POPULATE') || 
             clientsValue.includes('DERIVED') || 
             clientsValue.includes('FROM_CLIENTS') ||
             clientsValue.includes('QUERY') ||
             clientsValue.includes('PREVIOUS'));
          
          const needsClientPopulation = 
            isApplicationUsageEndpoint && 
            (!clientsValue || isPlaceholder);
          
          if (needsClientPopulation) {
            console.log(`🔍 Detecting applicationUsage endpoint - auto-populating clients... (current value: ${clientsValue || 'missing'})`);
            
            // Look for clients in previous results
            let clientMacs: string[] = [];
            for (let j = allResults.length - 1; j >= 0; j--) {
              const prevResult = allResults[j];
              
              // Check if this result contains clients array
              if (Array.isArray(prevResult) && prevResult.length > 0 && prevResult[0]?.mac) {
                clientMacs = prevResult.map((client: any) => client.mac).filter(Boolean);
                console.log(`   ✅ Found ${clientMacs.length} client MACs from previous result`);
                break;
              }
            }
            
            if (clientMacs.length > 0) {
              // Meraki API allows max 50 clients per call
              const maxClients = 50;
              const selectedMacs = clientMacs.slice(0, maxClients);
              
              // Ensure payload exists
              if (!apiCall.payload) {
                apiCall.payload = {};
              }
              
              apiCall.payload.clients = selectedMacs.join(',');
              console.log(`   ✅ Populated 'clients' parameter with ${selectedMacs.length} MACs`);
            } else {
              console.log(`   ⚠️  No client MACs found in previous results - skipping this API call`);
              // Skip this API call
              if (steps[i]) {
                steps[i].status = "error";
                steps[i].errorReason = "No clients found to query application usage";
              }
              continue;  // Skip to next API call
            }
          }
          
          // PAYLOAD NORMALIZATION: Map semantic aliases to API-expected fields
          if (apiCall.payload && typeof apiCall.payload === 'object') {
            const normalized = { ...apiCall.payload };
            let needsNormalization = false;
            
            // Ruckus client blocking: blockAccess → status OR blocked → status
            if ('blockAccess' in normalized || 'blocked' in normalized) {
              const blockValue = normalized.blockAccess ?? normalized.blocked;
              delete normalized.blockAccess;
              delete normalized.blocked;
              
              // Map boolean to status string
              normalized.status = blockValue ? 'BLOCKED' : 'AUTHORIZED';
              needsNormalization = true;
              
              console.log(`🔧 Normalizing payload: blocked/blockAccess=${blockValue} → status="${normalized.status}"`);
              
              // Optionally preserve blockReason as description
              if (normalized.blockReason) {
                console.log(`   Preserving blockReason: "${normalized.blockReason}"`);
              }
            }
            
            // Apply normalized payload if changes were made
            if (needsNormalization) {
              apiCall.payload = normalized;
            }
          }
          
          // Execute the API call dynamically
          let result = await apiClient.executeDynamicAPI(apiCall);
          
          // ENRICHMENT: For Meraki SSID queries, attach the network ID to each SSID
          if (vendor === 'Meraki' && 
              apiCall.endpoint?.includes('/wireless/ssids') && 
              apiCall.pathParams?.networkId &&
              Array.isArray(result)) {
            const networkId = apiCall.pathParams.networkId;
            result = result.map((ssid: any) => ({
              ...ssid,
              merakiNetworkId: networkId
            }));
            console.log(`   ✅ Enriched ${result.length} SSIDs with network ID: ${networkId}`);
          }
          
          allResults.push(result);
          
          // Track newly created networks for context-aware next steps
          if (apiCall.method === 'POST' && 
              (apiCall.endpoint === '/wifiNetworks' || apiCall.endpoint?.includes('/wireless/ssids'))) {
            const networkName = apiCall.payload?.name || apiCall.payload?.ssid;
            const networkId = result?.response?.id || result?.id || result?.number;
            const networkSsid = apiCall.payload?.ssid || apiCall.payload?.name;
            
            if (networkName && networkId) {
              createdNetworks.push({
                name: networkName,
                id: String(networkId),
                vendor: vendor || 'Unknown',
                ssid: networkSsid
              });
              console.log(`📝 Tracked newly created network: "${networkName}" (ID: ${networkId}, Vendor: ${vendor})`);
            }
          }
          
          // Mark step as completed
          if (steps[i]) {
            steps[i].status = "completed";
          }
          
          // VLAN FIX: Disabled - user prefers to manually set VLANs only when explicitly requested
          // Ruckus API ignores VLAN during POST, but we'll only apply it if user explicitly asked for a VLAN
          if (false && apiClient && apiCall.method === 'POST' && 
              apiCall.endpoint === '/wifiNetworks' && 
              apiCall.payload?.vlan && 
              apiCall.payload.vlan !== 1 &&
              result?.response?.id) {
            
            const specifiedVlan = apiCall.payload.vlan;
            const networkId = result.response.id;
            const networkName = apiCall.payload.name;
            
            console.log(`\n🔧 AUTO-FIX: Applying VLAN ${specifiedVlan} to newly created network "${networkName}"`);
            console.log(`   Network ID: ${networkId}`);
            console.log(`   Reason: Ruckus API ignores VLAN during POST, requires PUT update`);
            
            // Query the network to get its full current configuration (with retry for API propagation delay)
            console.log(`   Step 1: Querying network to get current config...`);
            
            let createdNetwork = null;
            const maxRetries = 5;  // Increased from 3 to 5 attempts
            const retryDelay = 3000;  // Increased from 2s to 3s delay
            
            for (let retry = 0; retry < maxRetries; retry++) {
              if (retry > 0) {
                // Wait before retrying to allow API propagation
                console.log(`   Retry ${retry}/${maxRetries - 1}: Waiting ${retryDelay/1000}s for API propagation...`);
                await new Promise(resolve => setTimeout(resolve, retryDelay));
              }
              
              const queryResult = await apiClient!.executeDynamicAPI({
                method: 'POST',
                endpoint: '/wifiNetworks/query',
                payload: {}
              });
              
              const allNetworks = queryResult?.data || [];
              createdNetwork = allNetworks.find((net: any) => net.id === networkId);
              
              if (createdNetwork) {
                console.log(`   ✅ Found network in query results (attempt ${retry + 1})`);
                break;
              } else {
                console.log(`   ⏳ Network not yet visible in query results (attempt ${retry + 1})`);
              }
            }
            
            if (createdNetwork) {
              console.log(`   Step 2: Found network config with ${Object.keys(createdNetwork).length} fields`);
              
              // Merge VLAN into full config - preserve critical fields from original payload
              const updatedConfig = { 
                ...createdNetwork,
                type: apiCall.payload.type,  // Ensure type is preserved from original payload
                vlan: specifiedVlan
              };
              
              // Remove fields that shouldn't be in PUT request
              delete updatedConfig.id;
              delete updatedConfig.crtTime;
              delete updatedConfig.lastUpdTime;
              delete updatedConfig.apCount;
              delete updatedConfig.clientCount;
              
              console.log(`   Step 3: Updating via PUT with VLAN ${specifiedVlan}...`);
              console.log(`   PUT payload keys: ${Object.keys(updatedConfig).join(', ')}`);
              
              const updateResult = await apiClient!.executeDynamicAPI({
                method: 'PUT',
                endpoint: `/wifiNetworks/${networkId}`,
                payload: updatedConfig
              });
              
              console.log(`   ✅ VLAN ${specifiedVlan} applied successfully!`);
              
              // Update the result to reflect the VLAN change
              if (result.response) {
                result.response.vlan = specifiedVlan;
              }
            } else {
              console.log(`   ⚠️  Could not find network in query results after ${maxRetries} attempts`);
            }
          }
        }
        
        // Process and combine results
        if (plan.resultProcessing) {
          console.log(`\n🔄 Processing results: ${plan.resultProcessing}`);
          
          // Detect if this is an AP wireless network filtering query
          const isAPNetworkQuery = 
            (plan.resultProcessing.toLowerCase().includes("filter") || plan.resultProcessing.toLowerCase().includes("match")) &&
            (plan.resultProcessing.toLowerCase().includes("venueapgroups") || 
             plan.resultProcessing.toLowerCase().includes("venue") && plan.resultProcessing.toLowerCase().includes("apgroup")) &&
            (plan.resultProcessing.toLowerCase().includes("wireless") || plan.resultProcessing.toLowerCase().includes("network"));
          
          // Detect if this is a venue filtering query (venues with APs)
          const isVenueFilterQuery = 
            (plan.resultProcessing.toLowerCase().includes("filter") || 
             plan.resultProcessing.toLowerCase().includes("cross-reference") ||
             plan.resultProcessing.toLowerCase().includes("unique")) &&
            plan.resultProcessing.toLowerCase().includes("venue") &&
            (plan.resultProcessing.toLowerCase().includes("ap") || plan.resultProcessing.toLowerCase().includes("access point"));
          
          // Detect if this is a security protocol filtering query (PSK, passphrase, etc.)
          const isSecurityFilterQuery = 
            plan.resultProcessing.toLowerCase().includes("filter") &&
            (plan.resultProcessing.toLowerCase().includes("securityprotocol") || 
             plan.resultProcessing.toLowerCase().includes("security protocol")) &&
            (plan.resultProcessing.toLowerCase().includes("psk") || 
             plan.resultProcessing.toLowerCase().includes("passphrase") ||
             plan.resultProcessing.toLowerCase().includes("personal") ||
             plan.resultProcessing.toLowerCase().includes("sae") ||
             plan.resultProcessing.toLowerCase().includes("pre-shared"));
          
          // Detect if this is a Meraki device filtering query (health queries)
          const isMerakiDeviceFilterQuery = 
            plan.vendor === 'Meraki' &&
            plan.resultProcessing.toLowerCase().includes("filter") &&
            (plan.resultProcessing.toLowerCase().includes("devices") || 
             plan.resultProcessing.toLowerCase().includes("device")) &&  // Accept singular or plural
            (plan.resultProcessing.toLowerCase().includes("producttype") || 
             plan.resultProcessing.toLowerCase().includes("wireless") ||
             plan.resultProcessing.toLowerCase().includes("switch") ||
             plan.resultProcessing.toLowerCase().includes("camera") ||
             plan.resultProcessing.toLowerCase().includes("appliance"));
          
          if (isAPNetworkQuery && allResults.length >= 2) {
            console.log("  → Detected AP wireless network filtering query");
            
            // First result should be the AP, second should be networks
            const apData = allResults[0]?.data?.[0] || allResults[0]?.[0];
            const networks = allResults[1]?.data || allResults[1] || [];
            
            console.log(`  → AP: ${apData?.name || 'Unknown'} (venueId: ${apData?.venueId}, apGroupId: ${apData?.apGroupId})`);
            console.log(`  → Total networks before filtering: ${networks.length}`);
            
            if (apData && apData.venueId && apData.apGroupId) {
              const filteredNetworks = networks.filter((network: any) => {
                if (!network.venueApGroups || !Array.isArray(network.venueApGroups)) {
                  return false;
                }
                
                const matches = network.venueApGroups.some((group: any) => {
                  const venueMatch = group.venueId === apData.venueId;
                  const groupMatch = group.apGroupIds?.includes(apData.apGroupId) || group.isAllApGroups;
                  return venueMatch && groupMatch;
                });
                
                return matches;
              });
              
              console.log(`  → Filtered networks: ${filteredNetworks.length}`);
              
              executionResult = {
                ap: apData,
                networks: filteredNetworks,
                networkCount: filteredNetworks.length
              };
            }
          } else if (isVenueFilterQuery && allResults.length >= 2) {
            console.log("  → Detected venue filtering query (venues with APs)");
            
            // Intelligently detect which result contains venues vs APs based on API endpoints
            let venuesData: any[] = [];
            let apsData: any[] = [];
            
            plan.apiCalls.forEach((apiCall: any, index: number) => {
              const endpoint = apiCall.endpoint.toLowerCase();
              if (endpoint.includes('/venues/aps') || endpoint.includes('/aps')) {
                apsData = allResults[index]?.data || allResults[index] || [];
              } else if (endpoint.includes('/venues')) {
                venuesData = allResults[index]?.data || allResults[index] || [];
              }
            });
            
            console.log(`  → APs data: ${Array.isArray(apsData) ? apsData.length : 0} items`);
            console.log(`  → Venues data: ${Array.isArray(venuesData) ? venuesData.length : 0} items`);
            
            // Extract unique venueIds from APs
            const venueIdsWithAPs = new Set();
            if (Array.isArray(apsData)) {
              apsData.forEach((ap: any) => {
                if (ap.venueId) {
                  venueIdsWithAPs.add(ap.venueId);
                }
              });
            }
            
            console.log(`  → Found ${venueIdsWithAPs.size} unique venues with APs`);
            console.log(`  → Total venues before filtering: ${Array.isArray(venuesData) ? venuesData.length : 0}`);
            
            // Filter venues to only those that have APs
            const filteredVenues = Array.isArray(venuesData) 
              ? venuesData.filter((venue: any) => venueIdsWithAPs.has(venue.id))
              : [];
            
            console.log(`  → Filtered venues: ${filteredVenues.length}`);
            
            // Include both venues and APs in the result so Claude can see the full context
            executionResult = {
              venues: filteredVenues,
              accessPoints: apsData,
              summary: `Found ${filteredVenues.length} venue(s) with ${apsData.length} access point(s)`
            };
          } else if (isSecurityFilterQuery && allResults.length >= 1) {
            console.log("  → Detected security protocol filtering query");
            
            // Get all networks from the result
            const allNetworks = allResults[0]?.data || allResults[0] || [];
            const totalNetworks = Array.isArray(allNetworks) ? allNetworks.length : 0;
            console.log(`  → Total networks before filtering: ${totalNetworks}`);
            
            if (Array.isArray(allNetworks)) {
              // Filter networks by security protocol
              const filteredNetworks = allNetworks.filter((network: any) => {
                const securityProtocol = network.securityProtocol || '';
                const securityLower = securityProtocol.toLowerCase();
                
                // Check if security protocol indicates PSK/passphrase usage
                return securityLower.includes('psk') || 
                       securityLower.includes('personal') || 
                       securityLower.includes('passphrase') ||
                       securityLower.includes('sae') ||
                       securityLower.includes('pre-shared') ||
                       securityLower.includes('wpa2') ||
                       securityLower.includes('wpa3');
              });
              
              console.log(`  → Filtered networks with PSK/passphrase: ${filteredNetworks.length}`);
              
              // Create structured result with filtering context for Claude
              executionResult = {
                _filteringApplied: true,
                _filterType: "securityProtocol (PSK/passphrase/pre-shared key)",
                _totalNetworksQueried: totalNetworks,
                _matchingNetworks: filteredNetworks.length,
                networks: filteredNetworks,
                summary: `Found ${filteredNetworks.length} network(s) with PSK/passphrase security out of ${totalNetworks} total networks`
              };
            } else {
              executionResult = allNetworks;
            }
          } else if (isMerakiDeviceFilterQuery && allResults.length >= 1) {
            console.log("  → Detected Meraki device filtering query");
            
            // Detect if this is a health query (checks device status + connection stats)
            const isHealthQuery = plan.resultProcessing.toLowerCase().includes('health') ||
                                 plan.resultProcessing.toLowerCase().includes('connection') ||
                                 plan.resultProcessing.toLowerCase().includes('status');
            
            // Find the device statuses result (usually from /devices/statuses endpoint)
            let deviceStatusesIndex = -1;
            for (let i = 0; i < plan.apiCalls.length; i++) {
              if (plan.apiCalls[i].endpoint.includes('/devices/statuses')) {
                deviceStatusesIndex = i;
                break;
              }
            }
            
            // Get devices from the correct result
            const allDevices = deviceStatusesIndex >= 0 
              ? (allResults[deviceStatusesIndex]?.data || allResults[deviceStatusesIndex] || [])
              : (allResults[allResults.length - 1]?.data || allResults[allResults.length - 1] || []);
              
            const totalDevices = Array.isArray(allDevices) ? allDevices.length : 0;
            console.log(`  → Total devices before filtering: ${totalDevices}`);
            
            if (Array.isArray(allDevices)) {
              // Parse the filter criteria from resultProcessing
              const rpLower = plan.resultProcessing.toLowerCase();
              let targetProductType = '';
              
              // Detect what type of device to filter for
              if (rpLower.includes("producttype='wireless'") || rpLower.includes('wireless') || rpLower.includes('access point')) {
                targetProductType = 'wireless';
              } else if (rpLower.includes("producttype='switch'") || rpLower.includes('switch')) {
                targetProductType = 'switch';
              } else if (rpLower.includes("producttype='camera'") || rpLower.includes('camera')) {
                targetProductType = 'camera';
              } else if (rpLower.includes("producttype='appliance'") || rpLower.includes('appliance')) {
                targetProductType = 'appliance';
              }
              
              console.log(`  → Target product type: "${targetProductType}"`);
              
              // Filter devices by productType ONLY (don't filter by networkId - Meraki uses child network IDs)
              const filteredDevices = allDevices.filter((device: any) => {
                const deviceType = (device.productType || '').toLowerCase();
                const matches = deviceType === targetProductType;
                if (!matches && deviceType) {
                  console.log(`    ✗ Excluding ${device.serial} - productType: ${device.productType}`);
                }
                return matches;
              });
              
              console.log(`  → Filtered devices (${targetProductType}): ${filteredDevices.length}`);
              
              // For health queries, combine filtered devices with all other results (connection stats)
              if (isHealthQuery && allResults.length > 1) {
                console.log(`  → Health query detected - combining device statuses with connection stats`);
                
                // Gather all non-device-status results (connection stats, network info, etc.)
                const otherResults: any[] = [];
                allResults.forEach((result: any, index: number) => {
                  if (index !== deviceStatusesIndex && index !== 0 && index !== 1) {
                    // Skip org and network queries (indices 0, 1)
                    // Include connection stats and other health data
                    otherResults.push(result?.data || result);
                  }
                });
                
                console.log(`  → Including ${otherResults.length} additional result(s) (connection stats)`);
                
                executionResult = {
                  devices: filteredDevices,
                  connectionStats: otherResults.length === 1 ? otherResults[0] : otherResults,
                  summary: `${filteredDevices.length} ${targetProductType} device(s) with health metrics`
                };
              } else {
                // Non-health query or single result - just return filtered devices
                executionResult = filteredDevices;
              }
            } else {
              executionResult = allDevices;
            }
          } else if (plan.vendor === 'Ruckus' && 
                     (plan.resultProcessing.toLowerCase().includes('radio') ||
                      plan.resultProcessing.toLowerCase().includes('health')) &&
                     allResults.length > 1) {
            // Ruckus health/radio queries - combine all results
            console.log("  → Detected Ruckus health/radio query - combining all results");
            console.log(`  → Result 1 type: ${Array.isArray(allResults[0]) ? 'array' : typeof allResults[0]}, length: ${Array.isArray(allResults[0]) ? allResults[0].length : 'N/A'}`);
            console.log(`  → Result 2 type: ${Array.isArray(allResults[1]) ? 'array' : typeof allResults[1]}, length: ${Array.isArray(allResults[1]) ? allResults[1].length : 'N/A'}`);
            
            // Extract data from wrapped results
            const extractedResults = allResults.map(r => r?.data || r);
            const totalItems = extractedResults.reduce((sum, r) => {
              return sum + (Array.isArray(r) ? r.length : 0);
            }, 0);
            
            console.log(`  → Total items across all results: ${totalItems}`);
            executionResult = extractedResults;
          } else {
            // Default: use ALL results if we have multiple successful calls
            // (don't default to last result which might be empty)
            console.log(`  → Using default: returning all ${allResults.length} result(s)`);
            
            // Filter out empty results and use the first substantial one
            const substantialResults = allResults.filter(r => {
              if (Array.isArray(r)) return r.length > 0;
              if (r && typeof r === 'object') return Object.keys(r).length > 0;
              return r != null;
            });
            
            if (substantialResults.length === 0) {
              // All results were empty - use allResults anyway
              executionResult = allResults.length === 1 ? allResults[0] : allResults;
            } else if (substantialResults.length === 1) {
              // Single substantial result
              executionResult = substantialResults[0];
              console.log(`     Selected single substantial result (filtered out ${allResults.length - 1} empty result(s))`);
            } else {
              // Multiple substantial results - combine them
              executionResult = substantialResults;
              console.log(`     Returning ${substantialResults.length} substantial results (filtered out ${allResults.length - substantialResults.length} empty result(s))`);
            }
          }
        } else {
          // No processing needed - return results
          executionResult = allResults.length === 1 ? allResults[0] : allResults;
        }
        
        // Extract data if wrapped
        if (executionResult?.data && Array.isArray(executionResult.data)) {
          executionResult = executionResult.data;
        }
        
        logs[3].status = "success";
        const resultCount = Array.isArray(executionResult) ? executionResult.length : 
                           executionResult?.venues?.length || 
                           executionResult?.networks?.length || 
                           executionResult?._matchingNetworks ||
                           executionResult?.networkCount || 1;
        logs[3].details = `Executed ${plan.apiCalls.length} API call(s) → Found ${resultCount} result(s)`;
        
      } catch (apiError: any) {
        console.error("Ruckus API error:", apiError);
        logs[3].status = "error";
        logs[3].details = `API Error: ${apiError.message}`;
        
        // Mark current step as error
        const currentStepIdx = steps.findIndex(s => s.status === "current");
        if (currentStepIdx >= 0) {
          steps[currentStepIdx].status = "error";
          steps[currentStepIdx].errorReason = apiError.message;
        }
        
        // For partial results, still keep what we have
        if (allResults.length > 0) {
          executionResult = allResults.length === 1 ? allResults[0] : allResults;
          logs[3].details = `Partial results: ${allResults.length} API call(s) succeeded, some failed`;
        }
      }
    }
    } // End of single-vendor execution block

    // Step 5: AI Analysis Phase
    let aiAnalysis = "";
    let aiSummary = "";
    let aiNextSteps = "";
    let parsedNextSteps: any[] = [];
    const hasPartialResults = executionResult && allResults.length > 0;
    const hasError = logs[3].details?.includes("Error");
    
    if (hasPartialResults || (!hasError && executionResult)) {
      const analysisLog: ActivityLog = {
        id: "5",
        action: "Analyze: Claude interpreting results",
        status: "processing",
        timestamp: new Date().toISOString(),
        details: "Analyzing API results for insights...",
      };
      logs.push(analysisLog);
      
      try {
        console.log("\n🧠 Phase 2: Claude Analysis");
        console.log(`Sending ${Array.isArray(executionResult) ? executionResult.length : 1} result(s) to Claude for analysis`);
        
        // Check if filtering was applied and extract context
        let filteringContext = '';
        if (executionResult?._filteringApplied) {
          filteringContext = `
IMPORTANT FILTERING CONTEXT:
- Backend applied filtering: ${executionResult._filterType}
- Total items queried: ${executionResult._totalNetworksQueried || executionResult._totalItems || 'N/A'}
- Matching items after filtering: ${executionResult._matchingNetworks || executionResult._matchingItems || 'N/A'}
- The results below show ONLY the items that matched the filter criteria`;
        }

        // Prepare analysis prompt based on single-vendor vs multi-vendor
        let apiStatusText = '';
        let resultsText = '';
        
        if (executionResult?.multiVendor) {
          // Multi-vendor query: Show which vendors were queried
          apiStatusText = `I queried ALL configured vendors:\n`;
          Object.keys(executionResult.vendors).forEach((vendorName: string) => {
            const vendorData = executionResult.vendors[vendorName];
            if (vendorData.error) {
              apiStatusText += `- ${vendorName}: ❌ ${vendorData.configured ? 'Failed' : 'Not configured'}\n`;
            } else {
              apiStatusText += `- ${vendorName}: ✅ Success\n`;
            }
          });
          
          resultsText = `Multi-vendor results (combined from all vendors):\n${JSON.stringify(executionResult.vendors, null, 2)}`;
        } else {
          // Single-vendor query: Show API calls executed
          apiStatusText = plan.apiCalls.map((call: any, i: number) => {
            const stepStatus = steps[i]?.status || 'unknown';
            const errorReason = steps[i]?.errorReason || '';
            return `${i + 1}. ${call.method} ${call.endpoint} - ${call.purpose} [${stepStatus}${errorReason ? ': ' + errorReason : ''}]`;
          }).join('\n');
          
          resultsText = `API results:\n${JSON.stringify(executionResult, null, 2)}`;
        }
        
        // Build context about newly created networks
        let creationContext = '';
        if (createdNetworks.length > 0) {
          creationContext = `
**NEWLY CREATED NETWORKS**:
${createdNetworks.map(net => `- "${net.name}" (ID: ${net.id}, SSID: ${net.ssid || net.name}, Vendor: ${net.vendor})`).join('\n')}

**CRITICAL**: The user just created ${createdNetworks.length === 1 ? 'this network' : 'these networks'}. Your NEXT_STEPS must be EXCLUSIVELY focused on ${createdNetworks.length === 1 ? 'this newly created network' : 'these newly created networks'}.
DO NOT provide generic recommendations. Only recommend actions directly relevant to: ${createdNetworks.map(n => `"${n.name}"`).join(', ')}.`;
        }

        const analysisPrompt = `You are a network troubleshooting expert. The user asked: "${request.prompt}"

I've executed the following:
${apiStatusText}

${hasPartialResults && hasError ? 'Note: Some operations failed, but I have partial results from successful ones.' : ''}
${filteringContext}
${creationContext}

Here are the available results:
${resultsText}

${executionResult?.multiVendor ? `
**MULTI-VENDOR ANALYSIS INSTRUCTIONS**:
- Analyze data from ALL vendors
- Compare and contrast findings across vendors (Meraki vs Ruckus)
- Identify vendor-specific issues vs cross-vendor patterns
- Provide unified recommendations that apply to all vendors
- Highlight any vendor that has critical issues requiring immediate attention
` : ''}

Provide THREE responses:

1. **SUMMARY** (1-2 sentences): A direct, concise answer to the user's question based on available data
2. **DETAILED ANALYSIS** (markdown formatted): Comprehensive insights with clear structure:

   **🚨 CRITICAL APPLICATION DATA FORMATTING RULES 🚨**:
   
   **IF YOUR ANALYSIS INCLUDES APPLICATION/TRAFFIC DATA:**
   
   ✅ CORRECT FORMAT - Use a proper markdown table like this:
   
   ## Top Applications by Data Usage
   
   | Rank | Application | Data Received | Data Sent | Total Data | Usage Pattern |
   |------|-------------|---------------|-----------|------------|---------------|
   | 1 | Google Services | 73.08 KB | 75.18 KB | 148.26 KB | Cloud sync, location, notifications |
   | 2 | Gmail | 995 KB | 99 KB | 1.09 MB | Email retrieval and sync |
   | 3 | YouTube | 5.2 MB | 120 KB | 5.32 MB | Video streaming |
   
   ❌ WRONG FORMAT - DO NOT use pipe-separated single-line format
   
   **MANDATORY REQUIREMENTS**:
   - Use PROPER markdown table syntax with header row and separator row
   - Each data row must be on its own line
   - Limit to top 10-15 applications
   - Use human-readable units (KB, MB, GB) - convert from bytes
   - Add usage pattern explanations
   - If you output pipe-separated values or single-line tables, you have FAILED this task

   ${request.prompt.toLowerCase().includes('health') || request.prompt.toLowerCase().includes('status') || request.prompt.toLowerCase().includes('metric') ? `
   **HEALTH QUERY DETECTED - Your ANALYSIS section must use this structured markdown format:**
   
   ## Network Health Overview
   [Brief overview paragraph summarizing overall health status]
   
   ### Key Findings
   - **Total Networks/APs/Devices**: [Count with status breakdown]
   - **Overall Health Status**: [Healthy/Degraded/Critical based on metrics]
   - **Critical Issues**: [Number and brief description of urgent problems]
   
   ### Signal Quality Distribution
   [Analysis of RSSI/SNR metrics - frontend will auto-render pie charts from the data]
   - Excellent signal: [count] clients (RSSI > -60 dBm)
   - Good signal: [count] clients (RSSI -60 to -70 dBm)
   - Fair signal: [count] clients (RSSI -70 to -80 dBm)
   - Poor signal: [count] clients (RSSI < -80 dBm)
   
   ### Device Status
   [Analysis of device operational states - frontend will auto-render pie charts from the data]
   - Online: [count] devices
   - Offline: [count] devices
   - Alerting: [count] devices
   
   ### Client Distribution
   [Top APs by client count - frontend will auto-render bar charts if data available]
   - List top 5-10 APs with client counts
   
   ### Connection Quality (QoS)
   [QoS statistics if available - frontend will auto-render success rate charts from the data]
   - Connection success rate: [percentage]
   - Failed connections breakdown: Authentication ([count]), DHCP ([count]), DNS ([count])
   
   ### Issues Detected
   - **[Issue Type]**: [Detailed description with specific affected devices/networks and counts]
   - **[Issue Type]**: [Detailed description with specific affected devices/networks and counts]
   
   ### Root Cause Analysis
   [Technical analysis of why issues are occurring and impact on network performance]
   ` : `
   - What the data shows${executionResult?.multiVendor ? ' (break down by vendor)' : ''}
   - Analysis and patterns${executionResult?.multiVendor ? ' across vendors' : ''}
   `}
   ${hasPartialResults && hasError ? '- Note any limitations due to missing data from failed API calls' : ''}

3. **NEXT STEPS** (3-5 specific, actionable recommendations as markdown list):
${createdNetworks.length > 0 ?
`   **NETWORK CREATION DETECTED**: The user just created ${createdNetworks.length === 1 ? 'a new network' : 'new networks'}: ${createdNetworks.map(n => `"${n.name}"`).join(', ')}.
   
   **CRITICAL FILTERING RULES FOR NEXT_STEPS**:
   - ONLY provide recommendations relevant to the newly created network(s): ${createdNetworks.map(n => `"${n.name}"`).join(', ')}
   - Focus on: Testing connectivity, verifying configuration, assigning APs, validating security settings
   - Mention the specific network name(s) in each recommendation
   - DO NOT provide generic recommendations about existing networks
   - DO NOT suggest actions unrelated to the newly created network(s)
   
   Example GOOD next steps:
   - **Test "${createdNetworks[0].name}" Connectivity**: Connect a client device to verify authentication works
   - **Assign APs to "${createdNetworks[0].name}"**: Configure access points to broadcast this SSID
   - **Verify "${createdNetworks[0].name}" Security**: Confirm WPA3/WPA2 settings are active
   
   Example BAD next steps (DO NOT DO THIS):
   - "Review all networks for security issues" (too generic, not specific to new network)
   - "Monitor overall network health" (not specific to newly created network)
   `
: plan.requestType === 'action' && !hasError ? 
`   **IMPORTANT**: The user's requested action has been completed successfully. Your next steps should focus on verification and monitoring, NOT on repeating the configuration that was just applied.
   - Recommend verifying the changes took effect
   - Suggest testing the functionality
   - Recommend monitoring for expected behavior
   DO NOT suggest configuring what was just configured.`
: ''} 

**IMPORTANT: Format your response EXACTLY as shown below. Use plain text markdown, NOT JSON.**

SUMMARY: [your 1-2 sentence summary here]

ANALYSIS:
[your detailed markdown analysis here]

NEXT_STEPS:
- [First specific, actionable recommendation based on what you found in the data]
- [Second specific recommendation with technical details]
- [Third recommendation addressing any issues or improvements identified]
- [Fourth recommendation for ongoing monitoring or verification]
- [Fifth recommendation for documentation or standardization]

**DO NOT use NEXT_STEPS_JSON. Use NEXT_STEPS with a markdown bullet list only.**

**CRITICAL NEXT_STEPS GUIDELINES**:
- Make recommendations HIGHLY SPECIFIC to what you found in the actual data
- If you detected dormant/offline devices → recommend investigating and recovering them
- **SECURITY PRIORITY**: If you found security issues, recommend specific technical upgrades:
  - WPA2 networks → "Upgrade [network names] from WPA2 to WPA3-Personal/WPA2_WPA3_MIXED with 802.11w PMF"
  - Open/weak auth → recommend WPA2-Personal minimum or DPSK for corporate
  - Missing VLAN segmentation → "Configure separate VLANs: Guest (100), Corporate (200), IoT (50)"
  - Disabled PMF → "Enable 802.11w Management Frame Protection on [network names]"
- If you found inconsistent configs → recommend standardization across vendors with specific changes
- If you found high latency/errors → recommend troubleshooting specific devices
- Include specific device names, network names, counts, and vendor names in recommendations
- Each step should be detailed and actionable with exact config changes, not generic advice
- Focus on the most important issues first (security > availability > optimization)

Examples of GOOD next steps:
- "Investigate and recover the 2 dormant Meraki APs (Samus, 9172H) to ensure complete network coverage and security enforcement"
- "Upgrade 3 Ruckus networks (Guest-WiFi, Corporate-Wireless, IoT-Network) from WPA2 to WPA3-Personal with 802.11w PMF enabled for enhanced security"
- "Configure separate VLANs for SSIDs - move Guest-WiFi to VLAN 100, Corporate-Wireless to VLAN 200, and IoT-Network to VLAN 50 for network segmentation"
- "Enable WPA3-SAE encryption on the 'Office-Main' Meraki SSID (currently using WPA2) to prevent KRACK attacks and improve authentication security"
- "Standardize encryption protocols across 5 Ruckus networks by upgrading from WPA2-Personal to WPA2_WPA3_MIXED mode for backward compatibility"

Examples of BAD next steps (too generic):
- "Review the data for insights"
- "Consider security improvements"
- "Monitor the network"

**IMPORTANT - AUTO-REMEDIATION TOOL**:
${plan.requestType === 'action' && !hasError ? 
`DO NOT use the 'provide_remediation_steps' tool for this query. The user requested an action ("${request.prompt}") and all API calls completed successfully. The configuration has already been applied. There is nothing left to remediate.` 
: 
`If you identify issues that can be fixed with specific API calls, you MUST use the 'provide_remediation_steps' tool to provide structured auto-remediation workflows.

**CONCRETE EXAMPLE - HOW TO USE THE TOOL**:
If you detect dormant APs and security issues in the health data, you MUST call the tool like this:

provide_remediation_steps({
  "steps": [
    {
      "id": "recover-dormant-aps",
      "title": "Investigate and recover offline access points",
      "description": "2 Meraki APs (Samus, 9172H) have been dormant for extended periods, reducing network coverage and creating security gaps.",
      "remediable": "manual",
      "riskLevel": "medium",
      "confidence": 90,
      "scope": "2 Meraki access points",
      "vendor": "Meraki",
      "affectedEntities": [
        {"id": "Q5AJ-MUZ7-RLW4", "name": "Samus", "type": "AP"},
        {"id": "Q5BD-N5EN-2CBN", "name": "9172H", "type": "AP"}
      ]
    },
    {
      "id": "upgrade-wpa2-to-wpa3",
      "title": "Upgrade Corporate Networks to WPA2/WPA3 Mixed Mode",
      "description": "5 Ruckus corporate networks are using WPA2-Personal. Upgrade to WPA2_WPA3_MIXED for enhanced security.",
      "remediable": "auto",
      "riskLevel": "medium",
      "confidence": 95,
      "scope": "5 Ruckus corporate networks",
      "vendor": "Ruckus",
      "affectedEntities": [
        {"id": "493500f74f34b4e8893206...", "name": "Demo-Client", "type": "network"},
        {"id": "128ad7aa5584e...", "name": "Lake View Apartments", "type": "network"}
      ],
      "apiCalls": [
        {
          "method": "GET",
          "endpoint": "/wifiNetworks/{networkId}",
          "purpose": "Retrieve current network configuration"
        },
        {
          "method": "PUT",
          "endpoint": "/wifiNetworks/{networkId}",
          "payload": {
            "securityProtocol": "WPA2_WPA3_MIXED",
            "pmfEnabled": true,
            "wlan.encryption.method": "WPA2",
            "wlan.encryption.algorithm": "AES"
          },
          "purpose": "Upgrade network to WPA2/WPA3 mixed mode with PMF"
        }
      ]
    }
  ]
})

DO NOT send an empty object like provide_remediation_steps({}) - you MUST include the steps array with actual remediation steps.

**CRITICAL REQUIREMENT**: For ANY health/status/metric query where you identify actionable issues in your NEXT_STEPS section, you MUST ALSO call the provide_remediation_steps tool with those SAME recommendations in structured format. Do not just write them in NEXT_STEPS - you must call the tool with the full steps array.

If you write "Upgrade 5 corporate networks from WPA2 to WPA3" in NEXT_STEPS, you MUST ALSO include that in the tool call with all required fields (id, title, description, remediable, riskLevel, confidence, scope, vendor, affectedEntities, apiCalls).

${request.prompt.toLowerCase().includes('health') || request.prompt.toLowerCase().includes('status') || request.prompt.toLowerCase().includes('metric') ? `
**HEALTH QUERY REMEDIATION - Look for these auto-remediable issues:**

1. **Poor Signal Quality** (remediable="manual"):
   - Clients with RSSI < -75 dBm
   - Recommendation: Relocate AP or add additional coverage
   - Title: "Improve wireless coverage in [location]"
   
2. **Offline/Alerting Devices** (remediable="auto"):
   - APs showing offline or in alerting state
   - API Call: Reboot device or run diagnostics via vendor API
   - Title: "Investigate and recover offline access points"
   
3. **High Client Load** (remediable="auto"):
   - APs with >50 clients (Ruckus) or >30 clients (Meraki)
   - API Call: Adjust radio settings or enable load balancing
   - Title: "Enable load balancing on overloaded APs"
   
4. **Missing Security Features** (remediable="auto"):
   - PMF disabled (pmfEnabled: false)
   - WPA2 instead of WPA3
   - No client isolation on guest networks
   - API Call: Update network configuration with security upgrades
   - Title: "Enable 802.11w PMF on [network names]"
   
5. **Connection Failures** (remediable="manual"):
   - High authentication failure rate
   - DHCP timeout issues
   - Recommendation: Investigate RADIUS/authentication server or DHCP pool
   - Title: "Troubleshoot authentication failures on [SSID]"
` : ''}
`} Include:
- Steps marked remediable="auto" with complete apiCalls array (method, endpoint, payload, purpose)
- Steps marked remediable="manual" for issues requiring physical access or human verification
- Steps marked remediable="info" for monitoring/informational recommendations
- **REQUIRED affectedEntities array**: Extract network IDs, device serials, or AP names from the query results
- Confidence scores (85-95 for standard fixes, 70-85 for complex scenarios)
- Risk levels (low for monitoring/QoS, medium for config changes, high for security/auth changes)

**CRITICAL - affectedEntities**:
You MUST populate affectedEntities by extracting IDs and names from the actual query results:
- For Ruckus networks: Extract "id" field and "name" from wifiNetworks query results
- For Meraki networks: Extract "id" field and "name" or "ssid" from networks query
- For APs: Extract serial number or device ID and "name" from device status results
- Use the actual data from the API results - DO NOT use placeholders like {networkId}

Example from Ruckus query results:
If query shows: {"id": "5a2f9b8c-1234-5678", "name": "Guest-WiFi", "securityProtocol": "open"}
Then affectedEntities: [{"id": "5a2f9b8c-1234-5678", "name": "Guest-WiFi", "type": "network"}]

**⛔ DEPRECATED - DO NOT USE - RUCKUS NETWORK TYPE CONVERSION DOES NOT WORK ⛔**:
The following DPSK conversion workflow is documented here for reference only but MUST NOT be used.
Ruckus API does not allow changing network type after creation (error WIFI-10006).

DO NOT recommend converting "open" networks to "dpsk" - it will fail with "Network type can not be changed" error.
DO NOT use any of the instructions below - they are kept for historical reference only.

<DEPRECATED_WORKFLOW>
When securing Ruckus open networks, you WOULD use DPSK configuration IF IT WORKED (but it doesn't).

For OPEN to DPSK+WPA2 conversion (DOES NOT WORK - TYPE IS IMMUTABLE):
- "type": "dpsk" ← THIS FAILS - Cannot change type field
- "securityProtocol": "WPA2Personal"
- "pmfEnabled": true
- "wlan.ssid": "<actual-ssid>"
- "wlan.macAddressAuthentication": false
- "wlan.dpskService.enabled": true
- "wlan.dpskService.passphraseFormat": "MOST_SECURED"
- "wlan.dpskService.passphraseLength": 18
- "wlan.dpskService.passphraseExpiration": "UNLIMITED"
- "wlan.encryption.method": "WPA2"
- "wlan.encryption.algorithm": "AES"

This payload will be rejected by Ruckus API with error WIFI-10006.
</DEPRECATED_WORKFLOW>

**⛔ CRITICAL - RUCKUS API LIMITATION - READ THIS FIRST ⛔**:
Network type CANNOT be changed after creation (error WIFI-10006: "Network type can not be changed").
The "type" field is IMMUTABLE after network creation.

You absolutely CANNOT convert between network types:
- ❌ WRONG: Converting "open" → "dpsk" 
- ❌ WRONG: Converting "open" → "psk"  
- ❌ WRONG: Converting "psk" → "dpsk"
- ❌ WRONG: Any modification to the "type" field

**EXAMPLE OF WHAT NOT TO DO**:
If you see: {"name": "Guest-WiFi", "type": "open", "securityProtocol": "open"}
❌ WRONG Response: "Secure this network by converting to DPSK"
❌ WRONG API Call: PUT /wifiNetworks/{id} with {"type": "dpsk", ...} ← THIS WILL FAIL

Instead, you can ONLY modify other fields like securityProtocol, pmfEnabled, client isolation, rate limiting, etc.
For "open" networks specifically, the best you can do is: Create a NEW network with DPSK and instruct the admin to manually migrate devices and deprecate the old open network.

**✅ CORRECT - ONLY recommend these workflows that work within API constraints:**

**WORKFLOW 1: WPA2 → WPA3 SECURITY UPGRADE (Corporate Networks)**:
For networks already using WPA2Personal, upgrade to WPA2_WPA3_MIXED for stronger security while maintaining backward compatibility.

Detect networks that need upgrade:
- securityProtocol is "WPA2Personal" (not WPA3 or mixed)
- Typically corporate networks (VLAN 200, or names like "Corporate", "Office", "Internal")
- NOT guest networks (those need different treatment)

Remediation payload for WPA2→WPA3 upgrade:
{
  "securityProtocol": "WPA2_WPA3_MIXED",           // Allows both WPA2 and WPA3 clients
  "pmfEnabled": true,                               // Required for WPA3, enables 802.11w
  "wlan.encryption.method": "WPA2",                 // Keep WPA2 for compatibility
  "wlan.encryption.algorithm": "AES",               // Ensure AES (not TKIP)
  "wlan.vlanId": 200,                               // Corporate VLAN for segmentation
  "wlan.ssid": "<copy-actual-ssid-from-query>"     // Preserve existing SSID
}

Title: "Upgrade Corporate Network to WPA2/WPA3 Mixed Mode"
Description: "Enable WPA3-SAE authentication alongside WPA2 for enhanced security against password guessing attacks while maintaining compatibility with legacy devices. Includes PMF (802.11w) protection against deauthentication attacks."
Risk Level: medium
Confidence: 90-95

**WORKFLOW 2: GUEST NETWORK SECURITY LOCKDOWN**:
For guest networks, apply comprehensive security hardening with isolation and rate limiting.

Detect guest networks that need hardening:
- VLAN 100 or name contains "guest", "visitor", "public"
- Missing client isolation (clientIsolation is false)
- No rate limiting configured (userUplinkRateLimiting is 0 or userDownlinkRateLimiting is 0)
- Missing PMF (pmfEnabled is false)

Remediation payload for guest network lockdown:
{
  "pmfEnabled": true,                                              // Enable 802.11w protection
  "wlan.vlanId": 100,                                              // Guest VLAN isolation
  "wlan.advancedCustomization.clientIsolation": true,             // Prevent guest-to-guest communication
  "wlan.advancedCustomization.userUplinkRateLimiting": 50,        // 50 Mbps upload limit per client (max: 200)
  "wlan.advancedCustomization.userDownlinkRateLimiting": 100,     // 100 Mbps download limit per client (max: 200)
  "wlan.ssid": "<copy-actual-ssid-from-query>"                    // Preserve existing SSID
}

**CRITICAL - RUCKUS RATE LIMITING CONSTRAINTS**:
The Ruckus API enforces maximum values for rate limiting:
- userUplinkRateLimiting: MUST be ≤ 200 Mbps
- userDownlinkRateLimiting: MUST be ≤ 200 Mbps
Use reasonable values like 50 Mbps up / 100 Mbps down for guest networks to ensure fair usage while staying within API limits.

Title: "Harden Guest Network Security"
Description: "Enable client isolation to prevent guest devices from communicating with each other, apply per-client bandwidth limits (50 Mbps up / 100 Mbps down) to ensure fair usage, enable PMF protection, and enforce VLAN 100 segregation from corporate network."
Risk Level: low
Confidence: 95

**WORKFLOW 3: ENABLE PROTECTED MANAGEMENT FRAMES (PMF)**:
For ANY network missing PMF (pmfEnabled is false), recommend enabling it.

Remediation payload for PMF enablement:
{
  "pmfEnabled": true,
  "wlan.ssid": "<copy-actual-ssid-from-query>"
}

Title: "Enable Protected Management Frames (802.11w)"
Description: "Enable PMF to protect against deauthentication and disassociation attacks. Required for WPA3 compliance and recommended for all WPA2 networks."
Risk Level: low
Confidence: 95

Examples of issues that should use the tool:
- Voice traffic latency → QoS optimization with specific Meraki API calls
- Security vulnerabilities → SSID configuration updates with Meraki/Ruckus APIs + affectedEntities with actual network IDs
- Dormant devices → Manual investigation (remediable="manual") + affectedEntities with device serials
- Configuration inconsistencies → Standardization with vendor API calls + affectedEntities with network IDs

Be conversational and helpful. If you detect issues, provide root cause analysis. If asked about predictions or capacity, provide data-driven insights. If some data is missing due to API failures, acknowledge it and work with what's available.`;

        const analysisResponse = await anthropic.messages.create({
          model: "claude-sonnet-4-5-20250929",
          max_tokens: 4000,
          tools: [
            {
              name: "provide_remediation_steps",
              description: "Provide structured auto-remediation steps for network issues. Only use this if you can provide specific API calls to fix detected issues.",
              input_schema: {
                type: "object",
                properties: {
                  steps: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: {
                          type: "string",
                          description: "Unique identifier for this step (e.g., 'optimize-voice-qos')"
                        },
                        title: {
                          type: "string",
                          description: "Brief title describing the remediation action"
                        },
                        description: {
                          type: "string",
                          description: "Detailed description of what needs to be done and why"
                        },
                        remediable: {
                          type: "string",
                          enum: ["auto", "manual", "info"],
                          description: "auto: Can be automated with API calls, manual: Requires human intervention, info: Informational only"
                        },
                        riskLevel: {
                          type: "string",
                          enum: ["low", "medium", "high"],
                          description: "Risk level of executing this remediation"
                        },
                        confidence: {
                          type: "number",
                          description: "AI confidence score (0-100)"
                        },
                        scope: {
                          type: "string",
                          description: "What will be affected (e.g., '3 Meraki APs', '2 networks')"
                        },
                        affectedEntities: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              id: {
                                type: "string",
                                description: "Network ID, device serial, or entity identifier from query results"
                              },
                              name: {
                                type: "string",
                                description: "Human-readable name (network name, AP name, etc.)"
                              },
                              type: {
                                type: "string",
                                description: "Entity type (e.g., 'network', 'AP', 'switch')"
                              }
                            },
                            required: ["id", "name"]
                          },
                          description: "REQUIRED: List specific entities with IDs from query results that will be affected"
                        },
                        vendor: {
                          type: "string",
                          enum: ["Meraki", "Ruckus", "All"],
                          description: "Which vendor this applies to"
                        },
                        apiCalls: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              method: {
                                type: "string",
                                enum: ["GET", "POST", "PUT", "DELETE", "PATCH"],
                                description: "HTTP method. CRITICAL: Ruckus network updates use PUT, not PATCH"
                              },
                              endpoint: {
                                type: "string",
                                description: "API endpoint (can include {placeholders})"
                              },
                              payload: {
                                type: "object",
                                description: "Request body/parameters"
                              },
                              purpose: {
                                type: "string",
                                description: "What this API call does"
                              }
                            },
                            required: ["method", "endpoint", "purpose"]
                          },
                          description: "API calls to execute. REQUIRED for remediable=auto, omit for manual/info"
                        }
                      },
                      required: ["id", "title", "description", "remediable", "riskLevel", "confidence", "scope", "vendor"]
                    }
                  }
                },
                required: ["steps"]
              }
            }
          ],
          messages: [
            {
              role: "user",
              content: analysisPrompt
            }
          ]
        });
        
        // Extract text content
        const textContent = analysisResponse.content.find(block => block.type === 'text');
        const fullResponse = textContent?.type === 'text' ? textContent.text : "";
        
        console.log(`📦 Claude response blocks: ${analysisResponse.content.map(b => b.type).join(', ')}`);
        
        // Extract tool use (remediation steps)
        const toolUse = analysisResponse.content.find(block => block.type === 'tool_use');
        console.log(`🔧 Tool use detected:`, toolUse ? 'YES' : 'NO');
        if (toolUse && toolUse.type === 'tool_use' && toolUse.name === 'provide_remediation_steps') {
          const toolInput = toolUse.input as { steps: any[] };
          console.log(`📋 Tool input received:`, JSON.stringify(toolInput, null, 2).substring(0, 500));
          if (toolInput.steps && Array.isArray(toolInput.steps) && toolInput.steps.length > 0) {
            console.log(`🔢 Processing ${toolInput.steps.length} remediation step(s)...`);
            const validatedSteps: RemediationStep[] = [];
            for (const step of toolInput.steps) {
              const result = remediationStepSchema.safeParse(step);
              if (result.success) {
                validatedSteps.push(result.data);
              } else {
                console.error(`⚠️ Invalid remediation step from tool:`, JSON.stringify(result.error.errors, null, 2));
                console.error(`   Step data:`, JSON.stringify(step, null, 2));
              }
            }
            parsedNextSteps = validatedSteps;
            console.log(`✅ Validated ${validatedSteps.length}/${toolInput.steps.length} remediation step(s) from tool`);
          } else {
            console.log(`⚠️ Tool call detected but steps array is empty/missing - will parse from NEXT_STEPS text instead`);
          }
        }
        
        // Parse summary, detailed analysis, and next steps from text response
        const summaryMatch = fullResponse.match(/SUMMARY:\s*([^\n]+(?:\n(?!ANALYSIS:|NEXT_STEPS:)[^\n]+)*)/i);
        const analysisMatch = fullResponse.match(/ANALYSIS:\s*([\s\S]*?)(?=NEXT_STEPS:|$)/i);
        const nextStepsMatch = fullResponse.match(/NEXT_STEPS:\s*([\s\S]*?)$/i);
        
        aiSummary = summaryMatch ? summaryMatch[1].trim() : "";
        aiAnalysis = analysisMatch ? analysisMatch[1].trim() : fullResponse;
        aiNextSteps = nextStepsMatch ? nextStepsMatch[1].trim() : "";
        
        // DEBUG: Log raw analysis to check for table formatting
        console.log('📝 Raw aiAnalysis length:', aiAnalysis.length);
        console.log('📝 aiAnalysis preview (first 500 chars):', aiAnalysis.substring(0, 500));
        console.log('📝 Contains newlines:', aiAnalysis.includes('\n') ? 'YES' : 'NO');
        console.log('📝 Contains pipe tables:', aiAnalysis.includes('|') ? 'YES' : 'NO');
        if (aiAnalysis.includes('|')) {
          const tableLines = aiAnalysis.split('\n').filter(line => line.includes('|'));
          console.log(`📝 Table lines found: ${tableLines.length}`);
          if (tableLines.length > 0) {
            console.log('📝 First table line:', tableLines[0].substring(0, 200));
          }
        }
        
        // Auto-generate remediation steps from NEXT_STEPS text if Claude didn't provide them via tool
        if ((!parsedNextSteps || parsedNextSteps.length === 0) && aiNextSteps) {
          console.log('🔄 Auto-generating remediation steps from NEXT_STEPS text...');
          console.log('   NEXT_STEPS preview:', aiNextSteps.substring(0, 300));
          const autoGeneratedSteps: RemediationStep[] = [];
          
          // Parse bullet points from NEXT_STEPS - matches lines starting with "- **" or just "**"
          const bulletPoints = aiNextSteps.match(/^[\-\*\s]*\*\*(.+?)\*\*/gm);
          console.log(`   Found ${bulletPoints?.length || 0} bullet point(s)`);
          if (bulletPoints && bulletPoints.length > 0) {
            bulletPoints.forEach((bullet, index) => {
              // Remove leading dash/asterisks and extract text between ** markers
              const cleanBullet = bullet.replace(/^[\-\*\s]+\*\*/, '').replace(/\*\*.*$/, '').trim();
              console.log(`   Step ${index + 1}: ${cleanBullet.substring(0, 80)}...`);
              
              // Determine if this is auto-remediable based on keywords
              let remediable: "auto" | "manual" | "info" = "manual";
              let riskLevel: "low" | "medium" | "high" = "medium";
              let confidence = 85;
              
              // Auto-remediable patterns
              if (cleanBullet.toLowerCase().includes('upgrade') && cleanBullet.toLowerCase().includes('wpa')) {
                remediable = "auto";
                riskLevel = "medium";
                confidence = 95;
              } else if (cleanBullet.toLowerCase().includes('harden') || cleanBullet.toLowerCase().includes('enable') && cleanBullet.toLowerCase().includes('isolation')) {
                remediable = "auto";
                riskLevel = "medium";
                confidence = 90;
              } else if (cleanBullet.toLowerCase().includes('delete') || cleanBullet.toLowerCase().includes('secure') && cleanBullet.toLowerCase().includes('open')) {
                remediable = "auto";
                riskLevel = "high";
                confidence = 85;
              } else if (cleanBullet.toLowerCase().includes('enable') && (cleanBullet.toLowerCase().includes('wifi') || cleanBullet.toLowerCase().includes('6ghz'))) {
                remediable = "auto";
                riskLevel = "low";
                confidence = 90;
              } else if (cleanBullet.toLowerCase().includes('investigate') || cleanBullet.toLowerCase().includes('recover') || cleanBullet.toLowerCase().includes('troubleshoot')) {
                remediable = "manual";
                riskLevel = "medium";
                confidence = 90;
              }
              
              // Determine vendor from content
              let vendor = "All";
              if (cleanBullet.toLowerCase().includes('ruckus')) vendor = "Ruckus";
              else if (cleanBullet.toLowerCase().includes('meraki')) vendor = "Meraki";
              
              // Extract scope from numbers in the text
              const numberMatch = cleanBullet.match(/(\d+)\s+(network|ap|device|ssid)/i);
              const scope = numberMatch ? `${numberMatch[1]} ${numberMatch[2]}${parseInt(numberMatch[1]) > 1 ? 's' : ''}` : "Network infrastructure";
              
              autoGeneratedSteps.push({
                id: `auto-step-${index + 1}`,
                title: cleanBullet.length > 80 ? cleanBullet.substring(0, 77) + '...' : cleanBullet,
                description: cleanBullet,
                remediable,
                riskLevel,
                confidence,
                scope,
                vendor,
              });
            });
            
            parsedNextSteps = autoGeneratedSteps;
            console.log(`✅ Auto-generated ${autoGeneratedSteps.length} remediation step(s) from NEXT_STEPS text`);
          }
        }
        
        console.log("✅ Claude analysis complete");
        
        logs[logs.length - 1].status = "success";
        logs[logs.length - 1].details = "AI analysis completed with insights";
        
      } catch (analysisError: any) {
        console.error("Analysis error:", analysisError);
        logs[logs.length - 1].status = "error";
        logs[logs.length - 1].details = `Analysis failed: ${analysisError.message}`;
        aiAnalysis = "Unable to generate analysis at this time.";
      }
    }

    // Step 6: Final status
    const finalLog = {
      id: "6",
      action: "Complete: Results ready with AI insights",
      status: "success" as const,
      timestamp: new Date().toISOString(),
      details: plan.description || "Operation completed successfully",
    };
    
    if (executionResult && !logs[3].details?.includes("Error")) {
      finalLog.details = `${plan.description || "Query"} completed with AI analysis`;
    }
    
    logs.push(finalLog);
    
    // Mark all steps as completed before returning
    steps.forEach(step => {
      if (step.status !== "error") {
        step.status = "completed";
      }
    });

    // Detect security gaps if we have device data
    // Filter data if user specifically asked about guest networks
    let filteredDataForGaps = executionResult;
    const queryLower = request.prompt.toLowerCase();
    const isGuestQuery = queryLower.includes('guest network') || 
                         queryLower.includes('guest wifi') ||
                         (queryLower.includes('guest') && queryLower.includes('network'));
    
    if (isGuestQuery && executionResult) {
      console.log('🔍 User query is specifically about guest networks - filtering data for security gap detection');
      
      // Check if this is a wrapped response object {fields, totalCount, page, data}
      if (executionResult.data && Array.isArray(executionResult.data)) {
        console.log(`   Detected wrapped response with ${executionResult.data.length} networks`);
        const guestNetworks = executionResult.data.filter((network: any) => {
          const vlanId = network.vlan || network.vlanId || 0;
          const networkName = network.name || network.ssid || '';
          return vlanId === 100 || 
                 networkName.toLowerCase().includes('guest') || 
                 networkName.toLowerCase().includes('visitor') ||
                 network.nwSubType === 'guest' ||
                 network.type === 'guest';
        });
        console.log(`   ✂️ Filtered from ${executionResult.data.length} networks to ${guestNetworks.length} guest networks`);
        filteredDataForGaps = {...executionResult, data: guestNetworks};
      }
      // Check if this is an array of data
      else if (Array.isArray(executionResult)) {
        // Check if first item is a wrapper
        const firstItem = executionResult[0];
        if (firstItem && firstItem.data && Array.isArray(firstItem.data)) {
          console.log(`   Detected array with wrapped response containing ${firstItem.data.length} networks`);
          const guestNetworks = firstItem.data.filter((network: any) => {
            const vlanId = network.vlan || network.vlanId || 0;
            const networkName = network.name || network.ssid || '';
            return vlanId === 100 || 
                   networkName.toLowerCase().includes('guest') || 
                   networkName.toLowerCase().includes('visitor') ||
                   network.nwSubType === 'guest' ||
                   network.type === 'guest';
          });
          console.log(`   ✂️ Filtered from ${firstItem.data.length} networks to ${guestNetworks.length} guest networks`);
          filteredDataForGaps = [{...firstItem, data: guestNetworks}];
        } else {
          // Direct array of networks
          console.log(`   Detected direct array with ${executionResult.length} networks`);
          filteredDataForGaps = executionResult.filter((network: any) => {
            const vlanId = network.vlan || network.vlanId || 0;
            const networkName = network.name || network.ssid || '';
            return vlanId === 100 || 
                   networkName.toLowerCase().includes('guest') || 
                   networkName.toLowerCase().includes('visitor') ||
                   network.nwSubType === 'guest' ||
                   network.type === 'guest';
          });
          console.log(`   ✂️ Filtered from ${executionResult.length} networks to ${filteredDataForGaps.length} guest networks`);
        }
      }
    }
    
    const securityGaps = filteredDataForGaps ? detectSecurityGaps(filteredDataForGaps) : [];

    return {
      steps,
      logs,
      deviceData: executionResult,
      analysis: aiAnalysis,
      summary: aiSummary,
      nextSteps: aiNextSteps || "",
      remediationSteps: parsedNextSteps.length > 0 ? parsedNextSteps : [],
      securityGaps: securityGaps.length > 0 ? securityGaps : undefined,
      success: true,
      message: plan.description || "Query executed successfully",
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
