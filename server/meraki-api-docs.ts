export const merakiApiDocumentation = `
# Meraki Dashboard API Documentation

## 🏥 Health Monitoring Queries - QUICK START GUIDE

When user asks about **device health**, **network health**, **client health**, or **connection quality**, use these endpoints:

### For Device Status (online/offline/alerting):
1. Get organizationId from getOrganizations()
2. **Use Method**: getOrganizationDevicesStatuses(organizationId) - Use this method instead of dynamic API
3. Returns: All devices with status field → **Auto-renders Device Status Distribution pie chart**

### For Wireless Client Health (RSSI, SNR, signal quality):
**IMPORTANT**: Meraki API does NOT return RSSI/SNR in standard client endpoints.
- Use GET /networks/{networkId}/wireless/clients/signalQualityHistory for historical signal data
- Or recommend using Ruckus API for real-time client health metrics (RSSI, SNR, MCS)

### For Connection Quality & Success Rates:
1. Get networkId from getOrganizationNetworks()
2. **Use Method**: getNetworkWirelessConnectionStats(networkId) - Use this method instead of dynamic API
3. Returns: Connection stats (assoc, auth, dhcp, dns, success counts)

**Common Mistake to Avoid**: Don't use dynamic API for health queries - use the dedicated methods above for better reliability.

## Authentication
- API Key required in header: X-Cisco-Meraki-API-Key
- Base URL: https://api.meraki.com/api/v1

## Events & Alerts Endpoints (Health Monitoring)

### Get Network Events (Event Log)
- Endpoint: GET /networks/{networkId}/events
- Returns: Paginated event log with detailed event history
- Response fields: occurredAt, networkId, type, description, category, clientId, clientMac, deviceSerial, deviceName, ssidNumber, eventData
- Event types: association, disassociation, wpa_auth, wpa_deauth, splash_auth, 8021x_auth, 8021x_deauth, client_connectivity, and more
- Use cases: Track client connections, authentication failures, connectivity issues, security events, user activity
- Query parameters: startingAfter (timestamp), endingBefore (timestamp), productType, includedEventTypes[], excludedEventTypes[], perPage (max 1000)

### Get Network Alerts History
- Endpoint: GET /networks/{networkId}/alerts/history  
- Returns: Alert history with alert type, timestamp, device info, delivery status
- Alert types: gatewayDown, repeaterDown, usageAlert, settingsChanged, dhcpNoLeases, vpnConnectivityChange, and more
- Response includes: alertType, occurredAt, destinations (email/push/SMS/webhook with sentAt timestamps), alertData payload, device info
- Use cases: Track network health issues, offline devices, configuration changes, capacity problems, connectivity failures

### Get Network Alerts Settings
- Endpoint: GET /networks/{networkId}/alerts/settings
- Returns: Currently configured alert settings including enabled alerts, destinations, thresholds, filters
- Response includes: defaultDestinations (emails, SNMP, webhooks), alerts array with enabled status, alertDestinations, filters (conditions/thresholds)
- Use cases: Review what alerts are being monitored, check notification destinations

## CRITICAL: Application Blocking via Wireless SSID Layer-7 Firewall Rules

**USE THIS FOR BLOCKING APPLICATIONS (Facebook, YouTube, etc.)**

**REQUIRED WORKFLOW FOR BLOCKING (WHEN CLIENT-SPECIFIC):**
1. GET /organizations to get organizationId
2. GET /organizations/{organizationId}/networks to get networkId
3. **GET /networks/{networkId}/clients to find the client by MAC address and extract their ssid field (SSID name)**
4. GET /networks/{networkId}/wireless/ssids to get all SSIDs and find which number (0-14) matches the client's SSID name
5. GET /networks/{networkId}/wireless/ssids/{number}/firewall/l7FirewallRules to get existing rules
6. PUT /networks/{networkId}/wireless/ssids/{number}/firewall/l7FirewallRules with updated rules (includes existing + new)

**REQUIRED WORKFLOW FOR BLOCKING (WHEN NETWORK-WIDE):**
1. GET /organizations to get organizationId
2. GET /organizations/{organizationId}/networks to get networkId
3. GET /networks/{networkId}/wireless/ssids to get SSID number (0-14)
   **CRITICAL**: When writing the "purpose" field for this API call, use format: "Get SSID number for network {network_name}"
4. GET /networks/{networkId}/wireless/ssids/{number}/firewall/l7FirewallRules to get existing rules
5. PUT /networks/{networkId}/wireless/ssids/{number}/firewall/l7FirewallRules with updated rules (includes existing + new)
   **CRITICAL**: When writing the "purpose" field for this API call, use format: "Apply L7 rules on SSID {ssid_name}"

**EXAMPLE: Blocking Facebook on primary SSID**
Step 1: GET /networks/L_123/wireless/ssids → Returns [{number: 0, name: "Corporate-WiFi"}, {number: 1, name: "Guest"}]
Step 2: GET /networks/L_123/wireless/ssids/0/firewall/l7FirewallRules → Returns {rules: []}
Step 3: PUT /networks/L_123/wireless/ssids/0/firewall/l7FirewallRules with payload:
{
  "rules": [
    {
      "policy": "deny",
      "type": "application",
      "value": {
        "id": "meraki:layer7/application/5",
        "name": "Facebook"
      },
      "comment": "Block Facebook"
    }
  ]
}

### Get SSID L7 Firewall Rules
- Endpoint: GET /networks/{networkId}/wireless/ssids/{number}/firewall/l7FirewallRules
- Returns: Current Layer-7 firewall rules for the specified SSID
- Response: Array of rule objects with policy, type, value, comment
- Use case: Retrieve existing application/content blocking rules before modification

### Update SSID L7 Firewall Rules (PRIMARY BLOCKING METHOD)
- Endpoint: PUT /networks/{networkId}/wireless/ssids/{number}/firewall/l7FirewallRules
- **This is how you block applications on Meraki - NOT via group policies or client-specific rules**
- **CRITICAL: You MUST first call GET /networks/{networkId}/wireless/ssids to get the SSID number (0-14) before calling this endpoint**
- **CRITICAL: The {number} parameter is the SSID index (typically 0 for primary SSID), NOT a client ID or device serial**
- **CRITICAL: If blocking for a specific client's network, use SSID 0 (primary) unless you know they're on a different SSID**
- Payload: { "rules": [...] }
- Rule Object Structure:
  - policy: "deny" (only deny is supported for wireless L7 rules)
  - type: "application", "applicationCategory", "host", "ipRange", "port"
  - value: Corresponding identifier (see below)
  - comment (optional): Human-readable description
- Rule Types and Values:
  - application: **MUST BE OBJECT FORMAT** {"id": "meraki:layer7/application/{appId}", "name": "App Name"}
    Example: {"id": "meraki:layer7/application/5", "name": "Facebook"}
    **CRITICAL: Do NOT use string format like "meraki:layer7/application/5" - it will fail with 400 error**
  - applicationCategory: **MUST BE OBJECT FORMAT** {"id": "meraki:layer7/category/{catId}", "name": "Category Name"}
    Example: {"id": "meraki:layer7/category/2", "name": "Social & Photo Sharing"}
    **CRITICAL: Do NOT use string format like "meraki:layer7/category/2" - it will fail with 400 error**
  - host: domain name (e.g., "facebook.com", "*.facebook.com") - string format is OK for host type
  - ipRange: CIDR notation (e.g., "10.1.2.0/24" or "10.1.2.0/24:4444" with port) - string format is OK
  - port: port number as string (e.g., "23") - string format is OK
- Behavior Notes:
  - Only "deny" policy is supported for wireless L7 rules
  - Rule ordering matters (first match wins)
  - PUT replaces the entire rule set (not incremental)
  - Empty array [] clears all rules
  - **CRITICAL WORKFLOW**: Always GET existing rules first, modify array, then PUT back
  - Rules apply to ALL clients on that SSID (not per-client)
- Returns: Updated rule set
- Use case: Block specific applications, domains, or categories on wireless SSIDs
- Example payload for blocking social media (requires TWO category rules):
  {
    "rules": [
      {
        "policy": "deny",
        "type": "applicationCategory",
        "value": {
          "id": "meraki:layer7/category/2",
          "name": "Blogging"
        },
        "comment": "Block Blogging (part of social media)"
      },
      {
        "policy": "deny",
        "type": "applicationCategory",
        "value": {
          "id": "meraki:layer7/category/9",
          "name": "Social web & photo sharing"
        },
        "comment": "Block Social web & photo sharing (part of social media)"
      }
    ]
  }
- Example payload for blocking specific applications:
  {
    "rules": [
      {
        "policy": "deny",
        "type": "application",
        "value": {
          "id": "meraki:layer7/application/5",
          "name": "Facebook"
        },
        "comment": "Block Facebook"
      },
      {
        "policy": "deny",
        "type": "application",
        "value": {
          "id": "meraki:layer7/application/267",
          "name": "Instagram"
        },
        "comment": "Block Instagram"
      },
      {
        "policy": "deny",
        "type": "host",
        "value": "*.tiktok.com",
        "comment": "Block TikTok domain (host type uses string)"
      }
    ]
  }

### Get Application Categories (for L7 Rules)
- Endpoint: GET /networks/{networkId}/appliance/firewall/l7FirewallRules/applicationCategories
- Returns: List of available application categories and their IDs
- Response: Array with id, name, applications array
- Use case: Discover application IDs and category IDs for use in L7 firewall rules
- **Common Applications** (use object format in rules):
  - Facebook: {"id": "meraki:layer7/application/5", "name": "Facebook"}
  - YouTube: {"id": "meraki:layer7/application/53", "name": "YouTube"}
  - Netflix: {"id": "meraki:layer7/application/119", "name": "Netflix"}
  - Twitter: {"id": "meraki:layer7/application/194", "name": "Twitter"}
  - Instagram: {"id": "meraki:layer7/application/267", "name": "Instagram"}
  - TikTok: {"id": "meraki:layer7/application/1141", "name": "TikTok"}
- **Common Categories** (use object format in rules):
  - Email: {"id": "meraki:layer7/category/1", "name": "Email"}
  - Blogging: {"id": "meraki:layer7/category/2", "name": "Blogging"}
  - Streaming Media: {"id": "meraki:layer7/category/4", "name": "Streaming Media"}
  - File Sharing: {"id": "meraki:layer7/category/6", "name": "File Sharing"}
  - Social web & photo sharing: {"id": "meraki:layer7/category/9", "name": "Social web & photo sharing"}
  
- **CRITICAL: When user says "social media", block BOTH of these categories:**
  1. Blogging (category 2)
  2. Social web & photo sharing (category 9)
  **DO NOT block File Sharing when user says "social media" - file sharing is separate**

- **IMPORTANT: Use ONLY applicationCategory types for blocking**
  - Specific application IDs may not exist in all networks and will cause 400 errors
  - Category-based blocking is more reliable and covers all apps in that category
  - Only use specific application IDs if you've verified they exist via GET applicationCategories endpoint

### Get Wireless SSIDs (needed for L7 blocking)
- Endpoint: GET /networks/{networkId}/wireless/ssids
- Returns: Array of SSIDs configured on the network
- Response fields: number (SSID index 0-14), name, enabled, ssidAdminAccessible, authMode, encryptionMode
- Use case: Find which SSID number to use when configuring L7 firewall rules
- **IMPORTANT**: To block an app for a client, you need their SSID number from this endpoint

## Organization Management

### List All Organizations
- Endpoint: GET /organizations
- Returns: Array of organizations accessible by the API key
- Response fields: id, name, url, api.enabled

### Get Organization Details
- Endpoint: GET /organizations/{organizationId}
- Returns: Specific organization details

### Get Organization Networks
- Endpoint: GET /organizations/{organizationId}/networks
- Returns: All networks in the organization
- Response fields: id, organizationId, name, productTypes, timeZone, tags

### Get Organization Devices
- Endpoint: GET /organizations/{organizationId}/devices
- Returns: All devices across all networks in organization
- Response fields: serial, model, name, networkId, mac, lanIp, tags, firmware, productType

### Get Organization Device Statuses (Health Check) ⭐ RECOMMENDED FOR HEALTH QUERIES
- Endpoint: GET /organizations/{organizationId}/devices/statuses
- **Method Available**: getOrganizationDevicesStatuses(organizationId) - Use this method instead of dynamic API
- Returns: Health status for all devices in organization
- Response fields: name, serial, mac, productType, networkId, status, lastReportedAt, lanIp, publicIp, uplink, gateway, alerts
- **Status values**: online, offline, alerting, dormant
- **Use case**: When user asks about device health, device status, or network health monitoring
- **Chart visualization**: Results with status field will automatically render a Device Status Distribution pie chart

### Get Network Wireless Connection Stats (Aggregated) ⭐ RECOMMENDED FOR HEALTH QUERIES
- Endpoint: GET /networks/{networkId}/wireless/connectionStats
- **Method Available**: getNetworkWirelessConnectionStats(networkId) - Use this method instead of dynamic API
- Parameters:
  - timespan (optional): Duration in seconds (max 2592000 - 30 days)
  - t0, t1 (optional): Time range (ISO 8601)
  - band, ssid, vlan, apTag (optional): Filters
- Returns: Aggregated connection statistics for entire network
- Response fields: assoc, auth, dhcp, dns, success (connection attempt counts)
- **Use case**: When user asks about connection quality, wireless health, or connection success rates

### Get Network Wireless Devices Connection Stats (Per-AP)
- Endpoint: GET /networks/{networkId}/wireless/devices/connectionStats
- Parameters: Same as above (timespan, t0/t1, band, ssid, vlan, apTag)
- Returns: Array of connection statistics grouped by AP/device
- Response fields per device: serial, connectionStats (assoc, auth, dhcp, dns, success)

### Get Single Device Wireless Connection Stats
- Endpoint: GET /devices/{serial}/wireless/connectionStats
- Parameters: Same as above (timespan, t0/t1, band, ssid, vlan, apTag)
- Returns: Connection statistics for specific AP
- Response fields: serial, connectionStats (assoc, auth, dhcp, dns, success)

### Get Network Wireless Clients Connection Stats (Per-Client)
- Endpoint: GET /networks/{networkId}/wireless/clients/connectionStats
- Parameters: Same as above (timespan, t0/t1, band, ssid, vlan, apTag)
- Returns: Array of connection statistics grouped by client MAC
- Response fields per client: mac, connectionStats (assoc, auth, dhcp, dns, success)

### Get Device Wireless Status (Health Check)
- Endpoint: GET /devices/{serial}/wireless/status
- Returns: Operational status and basic health metrics for AP
- Response fields: basicServiceSets (SSIDs broadcasted), powerSaveStats

### Get Device Signal Quality History (RSSI/SNR per AP)
- Endpoint: GET /devices/{serial}/wireless/signalQualityHistory
- Parameters:
  - timespan (optional): Duration in seconds (max 2592000 - 30 days, default 86400)
  - resolution (optional): Time resolution in seconds (default 300)
  - t0, t1 (optional): Time range (ISO 8601)
- Returns: Time-series signal quality data for the AP
- Response fields: startTs, endTs, rssi (average RSSI in dBm), snr (average SNR in dB)
- Use case: Monitor AP signal strength over time, detect degradation

### Get Network Wireless Clients Signal Quality History (RSSI/SNR per client)
- Endpoint: GET /networks/{networkId}/wireless/clients/signalQualityHistory
- Parameters: Same as above (timespan, resolution, t0/t1)
- Returns: Array of signal quality data grouped by client MAC
- Response fields per client: mac, signalQualityOverTime array with startTs, endTs, rssi, snr
- Use case: Identify clients with poor signal strength

### Get Network Wireless Devices Latency Stats (Per-AP)
- Endpoint: GET /networks/{networkId}/wireless/devices/latencyStats
- Parameters:
  - timespan (optional): Duration in seconds (max 2592000 - 30 days, default 86400)
  - t0, t1 (optional): Time range (ISO 8601)
  - band, ssid, vlan, apTag (optional): Filters
- Returns: Array of latency statistics grouped by AP/device
- Response fields per device: serial, latencyStats with backgroundTraffic and bestEffortTraffic buckets
- Latency buckets: MS_0_32, MS_32_64, MS_64_128, MS_128_256, MS_256_512, MS_512_1024, MS_1024_2048, MS_2048_INF
- Use case: Identify APs with high latency, track performance degradation

### Get Device Wireless Latency Stats (Single AP)
- Endpoint: GET /devices/{serial}/wireless/latencyStats
- Parameters: Same as above (timespan, t0/t1, band, ssid, vlan, apTag)
- Returns: Latency statistics for specific AP
- Response fields: serial, latencyStats with backgroundTraffic and bestEffortTraffic buckets

### Get Network Wireless Clients Latency Stats (Per-Client)
- Endpoint: GET /networks/{networkId}/wireless/clients/latencyStats
- Parameters: Same as above (timespan, t0/t1, band, ssid, vlan, apTag)
- Returns: Array of latency statistics grouped by client MAC
- Response fields per client: mac, latencyStats with backgroundTraffic and bestEffortTraffic buckets
- Use case: Identify clients experiencing high latency

## Network Management

### Get Network Details
- Endpoint: GET /networks/{networkId}
- Returns: Network information including name, productTypes, timeZone

### Get Network Devices
- Endpoint: GET /networks/{networkId}/devices
- Returns: Array of devices in the specified network
- Response fields: serial, model, name, mac, lanIp, lat, lng, address, tags

### Get Network Clients
- Endpoint: GET /networks/{networkId}/clients
- Parameters: 
  - timespan (optional): Duration in seconds (max 2592000 - 30 days)
  - perPage (optional): Number of entries per page
- Returns: Array of clients connected to the network
- Response fields: id, mac, description, ip, ip6, ssid (SSID name), user, vlan, switchport, usage, recentDeviceConnection (Wireless/Wired), firstSeen, lastSeen
- **CRITICAL FOR L7 BLOCKING**: Use this endpoint to find which SSID a specific client (by MAC) is connected to
- Example: To block apps for client "1a:4e:bd:3c:af:ae", first GET clients to find their ssid field (e.g., "goodluck7")
- Then GET /wireless/ssids to find which number (0-14) corresponds to that SSID name

### Get Wireless SSIDs
- Endpoint: GET /networks/{networkId}/wireless/ssids
- Returns: Array of SSIDs configured on the network
- Response fields: number, name, enabled, splashPage, ssidAdminAccessible, authMode, encryptionMode, wpaEncryptionMode, visible

## Traffic Analytics & Application Visibility

### Get Network Traffic Analysis Settings
- Endpoint: GET /networks/{networkId}/trafficAnalysis
- Returns: Current traffic analysis mode for the network
- Response fields: mode (disabled, basic, detailed)
- Use case: Check if detailed traffic analytics are enabled before querying traffic data
- Note: "detailed" mode is required for application visibility and client traffic history

### Get Network Client Traffic History
- Endpoint: GET /networks/{networkId}/clients/{clientId}/trafficHistory
- Parameters:
  - perPage (optional): Number of entries per page (default 50)
  - startingAfter (optional): Pagination cursor
  - endingBefore (optional): Pagination cursor
- Returns: Per-client network traffic data over time
- Response fields: ts (timestamp), application, destination, protocol, port, recv (KB), sent (KB), numFlows, activeSeconds
- Requirements: Traffic analysis must be set to "detailed" mode
- Use case: See what applications a specific client is using, bandwidth per app
- Example response:
  [
    {
      "ts": "2025-10-24T00:00:00Z",
      "application": "Gmail",
      "destination": "mail.google.com",
      "protocol": "TCP",
      "port": 443,
      "recv": 1024,
      "sent": 512,
      "numFlows": 8,
      "activeSeconds": 300
    }
  ]

### Get Network Client Usage History
- Endpoint: GET /networks/{networkId}/clients/{clientId}/usageHistory
- Returns: Daily usage history (sent/received) for a given client
- Response fields: ts (timestamp), sent (bytes), received (bytes)
- Use case: Track total bandwidth consumption by client over time

### Get Network Clients Application Usage
- Endpoint: GET /networks/{networkId}/clients/applicationUsage
- Parameters:
  - clients (required): Comma-separated list of client MACs or IPs (max 50)
  - ssidNumber (optional): Filter by SSID
  - perPage (optional): Number of entries per page
  - timespan (optional): Duration in seconds (max 2592000 - 30 days)
  - t0, t1 (optional): Time range (ISO 8601)
- Returns: Application usage data for specified clients
- Response fields: clientId, clientIp, clientMac, applicationUsage array with application, sent, recv
- Use case: Get top applications used by specific clients or groups
- Example response:
  [
    {
      "clientMac": "00:11:22:33:44:55",
      "clientIp": "192.168.1.100",
      "applicationUsage": [
        {"application": "YouTube", "sent": 5120, "recv": 102400},
        {"application": "Zoom", "sent": 20480, "recv": 10240}
      ]
    }
  ]

### Get Network Wireless Client Health Scores
- Endpoint: GET /networks/{networkId}/wireless/clients/{clientId}/healthScores
- Parameters:
  - timespan (optional): Duration in seconds (max 2592000 - 30 days)
  - t0, t1 (optional): Time range (ISO 8601)
- Returns: Health scores for a wireless client (performance, onboarding, connectivity)
- Response fields: mac, clientId, performance, onboarding, connectivity (scores 0-100)
- Use case: Identify clients with poor wireless experience

### Get Network Wireless Client Count History
- Endpoint: GET /networks/{networkId}/wireless/clientCountHistory
- Parameters:
  - timespan (optional): Duration in seconds (max 2592000 - 30 days)
  - resolution (optional): Time resolution in seconds (default 300)
  - t0, t1 (optional): Time range (ISO 8601)
  - deviceSerial (optional): Filter by specific AP
  - clientId (optional): Filter by specific client
  - apTag (optional): Filter by AP tag
  - band (optional): Filter by band (2.4, 5, 6)
  - ssid (optional): Filter by SSID
- Returns: Wireless client count over time
- Response fields: startTs, endTs, clientCount
- Use case: Track client density, identify peak usage times

## Device Management

### Get Device Details
- Endpoint: GET /devices/{serial}
- Returns: Specific device information
- Response fields: serial, model, name, networkId, mac, lanIp, tags, firmware, lat, lng, address

### Get Device Clients
- Endpoint: GET /devices/{serial}/clients
- Parameters:
  - timespan (optional): Duration in seconds (default 86400 - 1 day)
- Returns: Array of clients connected to the device
- Response fields: id, mac, description, ip, usage, vlan

### Update Device
- Endpoint: PUT /devices/{serial}
- Payload: { "name": "...", "tags": [...], "lat": ..., "lng": ..., "address": "..." }
- Returns: Updated device object

### Reboot Device
- Endpoint: POST /devices/{serial}/reboot
- Returns: Success message

## Common Query Patterns

**"List all organizations"**
→ GET /organizations

**"Show all networks"** or **"List networks in organization X"**
→ GET /organizations/{organizationId}/networks

**"List all devices"** or **"Show devices in organization X"**
→ GET /organizations/{organizationId}/devices

**"Show devices in network X"**
→ GET /networks/{networkId}/devices

**"List wireless networks"** or **"Show SSIDs"**
→ GET /networks/{networkId}/wireless/ssids

**"Show clients"** or **"List connected clients in network X"**
→ GET /networks/{networkId}/clients

**"What clients are on device X"** or **"Show clients connected to serial Y"**
→ GET /devices/{serial}/clients

**"Get device details"** or **"Show device with serial X"**
→ GET /devices/{serial}

**"What are the top applications"** or **"Show application usage"**
→ First: GET /networks/{networkId}/clients to get client MACs
→ Then: GET /networks/{networkId}/clients/applicationUsage?clients={mac1,mac2,mac3}

**"What is client X using"** or **"Show traffic for client Y"**
→ GET /networks/{networkId}/clients/{clientId}/trafficHistory

**"How much bandwidth is client X using"** or **"Show usage for client Y"**
→ GET /networks/{networkId}/clients/{clientId}/usageHistory

**"Is traffic analysis enabled"** or **"Check analytics settings"**
→ GET /networks/{networkId}/trafficAnalysis

**"Show client health"** or **"What's the wireless health score for client X"**
→ GET /networks/{networkId}/wireless/clients/{clientId}/healthScores

**"How many clients are connected"** or **"Show client count over time"**
→ GET /networks/{networkId}/wireless/clientCountHistory

## Query Construction Guidelines

1. **Organization-Level Queries**: Start with GET /organizations to get organizationId
2. **Network-Level Queries**: Use GET /organizations/{organizationId}/networks to list networks
3. **Device Queries**: Use serial number as identifier
4. **Client Queries**: Can query at network or device level
5. **Timespan Parameter**: For client queries, use timespan in seconds (e.g., 86400 for 1 day, 604800 for 1 week)

## Product Types
- appliance: MX security appliances
- switch: MS switches  
- wireless: MR access points
- camera: MV cameras
- systemsManager: SM mobile device management

## Rate Limits
- Maximum 10 API calls per second per organization
- 429 error returned when rate limit exceeded
`;
