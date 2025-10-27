// Ruckus Cloud API Documentation for Dynamic Query Construction
export const RUCKUS_API_DOCUMENTATION = `
# Ruckus Cloud API Documentation

Base URL: https://api.ruckus.cloud
Authentication: OAuth 2.0 Bearer Token

## CRITICAL ENDPOINT CORRECTIONS
**IMPORTANT**: The following endpoints DO NOT EXIST in the Ruckus API and will return 404 errors:
- ❌ /venues/clients/query (DOES NOT EXIST)
- ❌ /clients/query (DOES NOT EXIST)
- ❌ /events/query (DOES NOT EXIST)

**ALWAYS use these correct endpoints instead**:
- ✅ /venues/aps/clients/query (for wireless clients connected to APs)
- ✅ /venues/switches/clients/query (for wired clients connected to switches)
- For health metrics and connection statistics, use the AP query endpoints that include client counts and operational status

## Venues

### Create Venue
- Endpoint: POST /venues
- Payload Example:
{
  "name": "Building 345",
  "address": {
    "city": "San Jose",
    "country": "United States",
    "timezone": "America/Los_Angeles",
    "addressLine": "390 Java Dr",
    "latitude": 37.4112751,
    "longitude": -122.0191908
  },
  "description": "Building 345"
}

### List All Venues
- Endpoint: GET /venues
- Returns: Array of venue objects with id, name, description, address

## Access Points (APs)

### Create Access Point
- Endpoint: POST /venues/{venueId}/aps
- Payload Example:
{
  "name": "R550",
  "serialNumber": "{{apSerialNumber}}",
  "venueId": "{{venueId}}",
  "description": "AP description",
  "tags": ["Test"]
}

### List All Access Points
- Endpoint: POST /venues/aps/query
- Payload: {} (empty for all APs) or with filters
- Returns: Array of AP objects with serialNumber, name, apGroupId, venueId, model, macAddress, firmwareVersion, status, networkStatus, radioStatuses

### Retrieve Serial Numbers for Venue
- Endpoint: POST /venues/aps/query
- Payload:
{
  "fields": ["serialNumber"],
  "filters": {"venueId": ["{{venueId}}"]}
}

### Get AP Details by Serial Number
- Endpoint: POST /venues/aps/query
- Payload:
{
  "filters": {"serialNumber": ["{{serialNumber}}"]}
}

## Wireless Networks (SSIDs/WLANs)

### List All Wireless Networks
- Endpoint: POST /wifiNetworks/query
- Payload: {} (empty for all networks)
- Returns: Array of network objects with name, id, ssid, vlan, securityProtocol, venueApGroups, apCount, clientCount
- **Important**: To filter by security type (e.g., "PSK", "passphrase", "pre-shared key"), always query ALL networks first without filters, then analyze the securityProtocol field in the response. Do NOT use securityProtocol in filters as the exact values are API-specific.

### Get Networks for Specific Venue
- Endpoint: POST /wifiNetworks/query
- Payload:
{
  "filters": {"venueId": ["{{venueId}}"]}
}

### Query Networks by Security Type (PSK/Passphrase/Pre-Shared Key)
- **Best Practice**: Query all networks first, then filter in analysis phase
- Endpoint: POST /wifiNetworks/query
- Payload: {} (do NOT use securityProtocol filter - values are not documented)
- Analysis: Filter results where securityProtocol indicates PSK usage (look for terms like "PSK", "PERSONAL", "PASSPHRASE", "SAE", "WPA2", "WPA3" in the securityProtocol field)

## Switches

### List All Switches
- Endpoint: POST /venues/switches/query
- Payload: {} (empty for all switches)
- Returns: Array of switch objects

## Events & Alarms ⚠️ LIMITED SUPPORT

**IMPORTANT**: Ruckus Cloud API has very limited events/alarms support compared to Meraki.

### What DOESN'T Work:
- ❌ POST /events/query - This endpoint DOES NOT EXIST (returns 404 error)
- ❌ No centralized event log endpoint
- ❌ No alert history endpoint
- ❌ No webhooks for real-time alerts

### What DOES Work (Alternative Health Monitoring):
- ✅ Device Status in AP Query: POST /venues/aps/query returns operational status, lastSeen, connectionState for each AP
- ✅ Client Counts: Network and AP queries include clientCount fields to monitor active connections
- ✅ Network Configuration: Query wireless network settings to detect misconfigurations

**Recommended Health Monitoring Approach for Ruckus:**
1. Query AP status to check for offline/disconnected devices
2. Monitor client counts to detect capacity or connectivity issues  
3. Query network configurations to validate security settings
4. Note: For detailed event logs, Ruckus requires using their Dashboard UI or syslog integration (not available via API)

## Client Management

### List All Wireless Clients (Connected to APs)
- Endpoint: POST /venues/aps/clients/query
- Payload: {} (empty for all wireless clients)
- Returns: Array of client objects with macAddress, ipAddress, username, ssid, apSerial, apName, venueName, manufacturer, vlan, rssi

### List Clients Connected to Specific AP
- Endpoint: POST /venues/aps/clients/query
- Payload:
{
  "filters": {"apSerial": ["{{apSerialNumber}}"]}
}

### List Clients on Specific SSID
- Endpoint: POST /venues/aps/clients/query
- Payload:
{
  "filters": {"ssid": ["{{ssidName}}"]}
}

### List Switch Clients (Wired)
- Endpoint: POST /venues/switches/clients/query
- Payload: {} (empty for all switch clients)
- Returns: Array of wired client objects with macAddress, ipAddress, switchSerial, port, vlan, manufacturer

### List Clients on Specific Switch
- Endpoint: POST /venues/switches/clients/query
- Payload:
{
  "filters": {"switchSerial": ["{{switchSerialNumber}}"]}
}

### List Clients on Specific Switch Port
- Endpoint: POST /venues/switches/clients/query
- Payload:
{
  "filters": {
    "switchSerial": ["{{switchSerialNumber}}"],
    "port": ["{{portNumber}}"]
  }
}

### Block Risky Client on AP
- Endpoint: PATCH /venues/{venueId}/aps/{serialNumber}/clients/{macAddress}
- Used to block specific clients

## Network Management

### Update WiFi Network
- Endpoint: PUT /wifiNetworks/{id}
- **IMPORTANT**: Ruckus API uses PUT (not PATCH) for updates
- Used to modify existing network configuration
- **Required Path Parameter**: id (network ID from query results)
- **Payload**: Include the COMPLETE network configuration with updated fields
- **Common Updates**: 
  - VLAN assignment: Include full config with updated vlan field
  - Security settings: Include full config with updated wlan.encryption
  - Enable/disable: Include full config with enabled: true/false
- **CRITICAL**: Must include ALL required fields (type, name, ssid, wlan.ssid, etc.) even if not changing them

**Example - Update VLAN:**
PUT /wifiNetworks/5a2f9b8c-1234-5678-90ab-cdef12345678
Payload: {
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
  }
}

### Delete WiFi Network
- Endpoint: DELETE /wifiNetworks/{id}
- **Required Path Parameter**: id (network ID)
- No payload required
- Use with caution - permanently removes the network

### Create Wireless Network
- Endpoint: POST /wifiNetworks
- **CRITICAL**: Type values are case-sensitive and MUST be lowercase
- **Valid type values**: "dpsk", "psk", "open", "guest", "aaa", "hotspot20"
- **CRITICAL REQUIRED FIELDS**:
  - type (lowercase string)
  - name (network name)
  - ssid (SSID name - top level)
  - wlan.ssid (SSID name inside wlan object - MUST match top-level ssid)
  - wlan.passphrase (WiFi password, 8-63 characters) - INSIDE the wlan object, NOT as top-level encryption.passphrase
  - wlan.encryption (encryption configuration with method and algorithm)
  - **CRITICAL**: ALWAYS use "test123$" for the passphrase value (from environment WIFI_DEFAULT_PASSWORD)
  - The passphrase goes in wlan.passphrase, not in a separate encryption object!

**Complete DPSK Network Payload Example:**
{
  "type": "dpsk",
  "name": "Corporate-WiFi",
  "ssid": "Corporate-WiFi", 
  "vlan": 200,
  "enabled": true,
  "broadcastSsid": true,
  "dpskEnabled": true,
  "wlan": {
    "ssid": "Corporate-WiFi",
    "passphrase": "test123$",
    "encryption": {
      "method": "WPA2",
      "algorithm": "AES"
    }
  }
}
**CRITICAL**: The passphrase goes INSIDE the wlan object, not in a separate top-level encryption object!

**Complete PSK Network Payload Example:**
{
  "type": "psk",
  "name": "Guest-WiFi",
  "ssid": "Guest-WiFi",
  "vlan": 100,
  "enabled": true,
  "broadcastSsid": true,
  "wlan": {
    "ssid": "Guest-WiFi",
    "passphrase": "test123$",
    "encryption": {
      "method": "WPA2",
      "algorithm": "AES"
    }
  }
}
**CRITICAL**: The passphrase goes INSIDE the wlan object as wlan.passphrase, NOT in a separate top-level encryption object!

### Network Type Requirements:
- **dpsk**: Requires wlan.ssid + wlan.passphrase + wlan.encryption + dpskEnabled: true
- **psk**: Requires wlan.ssid + wlan.passphrase + wlan.encryption
- **open**: Minimal fields (type, name, ssid, enabled) - no passphrase needed
- **CRITICAL**: The passphrase is INSIDE wlan object: wlan.passphrase (not encryption.passphrase)
- **IMPORTANT**: wlan.ssid MUST match the top-level ssid field
- **Encryption methods**: "WPA2", "WPA3", "WPA2_WPA3_MIXED"
- **Encryption algorithms**: "AES" (standard), "TKIP" (legacy)

## Query Construction Guidelines

1. **Listing/Discovery Queries**: Use POST endpoints with empty payload {}
2. **Filtering**: Use "filters" object with field name and array of values
3. **Field Selection**: Use "fields" array to specify which fields to return
4. **Path Parameters**: Replace {venueId}, {serialNumber}, {macAddress} with actual values
5. **Identifiers**: 
   - AP can be identified by: serialNumber, name, or macAddress
   - Venue identified by: venueId or name
   - Network identified by: id, name, or ssid

## Common Query Patterns

**"List all APs"**
→ POST /venues/aps/query with payload: {}

**"Find AP by name X"**
→ POST /venues/aps/query with payload: {"filters": {"name": ["X"]}}

**"What networks are attached to AP X"**
→ POST /venues/aps/query to find AP details (get venueId, apGroupId)
→ POST /wifiNetworks/query to get all networks
→ Filter networks where venueApGroups contains the AP's venueId and apGroupId

**"List wireless networks"**
→ POST /wifiNetworks/query with payload: {}

**"List all clients"** or **"Show connected clients"**
→ POST /venues/aps/clients/query with payload: {} (for wireless clients)
→ POST /venues/switches/clients/query with payload: {} (for wired/switch clients)

**"What clients are connected to switch X"**
→ POST /venues/switches/clients/query with payload: {"filters": {"switchSerial": ["X"]}}

**"Show clients on AP Y"** or **"Clients connected to access point Y"**
→ POST /venues/aps/clients/query with payload: {"filters": {"apSerial": ["Y"]}}

**"List clients on SSID Z"** or **"Who is connected to wireless network Z"**
→ POST /venues/aps/clients/query with payload: {"filters": {"ssid": ["Z"]}}

**"Show switches"**
→ POST /venues/switches/query with payload: {}
`;
