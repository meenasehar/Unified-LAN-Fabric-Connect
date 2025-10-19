// Ruckus Cloud API Documentation for Dynamic Query Construction
export const RUCKUS_API_DOCUMENTATION = `
# Ruckus Cloud API Documentation

Base URL: https://api.ruckus.cloud
Authentication: OAuth 2.0 Bearer Token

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

## Events & Alarms

### Query Events/Alarms for AP
- Endpoint: POST /events/query
- Payload:
{
  "filters": {"serialNumber": ["{{serialNumber}}"]}
}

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

### Create Wireless Network
- Endpoint: POST /wifiNetworks
- **CRITICAL**: Must include "type" field at root level indicating authentication type
- **IMPORTANT**: Type values are case-sensitive and MUST be lowercase
- **Valid type values**: "dpsk", "psk", "open", "guest", "aaa", "hotspot20"
- Payload structure:
{
  "type": "{{authenticationType}}",  // REQUIRED lowercase value: "dpsk", "psk", "open", "guest", "aaa", or "hotspot20"
  "name": "{{networkName}}",
  "ssid": "{{ssidName}}",
  "vlan": {{vlanId}},
  "enabled": true,
  "broadcastSsid": true,
  // Additional fields based on type:
  // For "psk": include "passphrase"
  // For "dpsk": include "dpskEnabled": true
  // For "open" or "guest": minimal fields needed
  // For "aaa": include radius configuration
}

### Common Network Types (type field must be lowercase):
- **dpsk** (Dynamic Pre-Shared Key): For corporate networks with unique per-user keys. Set "dpskEnabled": true
- **psk** (Pre-Shared Key): For standard WPA2/WPA3 with shared passphrase. Include "passphrase" field
- **open**: For open networks without authentication
- **guest**: For guest networks (often with captive portal)
- **aaa**: For 802.1X/RADIUS authentication
- **hotspot20**: For Hotspot 2.0/Passpoint networks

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
