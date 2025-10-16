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

### Get Networks for Specific Venue
- Endpoint: POST /wifiNetworks/query
- Payload:
{
  "filters": {"venueId": ["{{venueId}}"]}
}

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

### Block Risky Client on AP
- Endpoint: PATCH /venues/{venueId}/aps/{serialNumber}/clients/{macAddress}
- Used to block specific clients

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

**"Show switches"**
→ POST /venues/switches/query with payload: {}
`;
