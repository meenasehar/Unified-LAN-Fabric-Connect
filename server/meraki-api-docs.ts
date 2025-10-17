export const merakiApiDocumentation = `
# Meraki Dashboard API Documentation

## Authentication
- API Key required in header: X-Cisco-Meraki-API-Key
- Base URL: https://api.meraki.com/api/v1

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
- Response fields: id, mac, description, ip, ip6, user, vlan, switchport, usage

### Get Wireless SSIDs
- Endpoint: GET /networks/{networkId}/wireless/ssids
- Returns: Array of SSIDs configured on the network
- Response fields: number, name, enabled, splashPage, ssidAdminAccessible, authMode, encryptionMode, wpaEncryptionMode, visible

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
