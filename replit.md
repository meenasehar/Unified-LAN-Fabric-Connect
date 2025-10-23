# Agentic AI SD-WAN Controller Prototype

## Overview
This project is an enterprise network management platform that integrates Palo Alto Networks' Strata Cloud Manager with AI-powered multi-vendor LAN device management. Its primary purpose is to enable zero-touch provisioning of network infrastructure (switches, access points) across multiple branch locations. The platform uses agentic AI to automatically detect, identify, and integrate devices from various vendors (Ruckus, Meraki, Aruba) into the SD-WAN ecosystem. It provides real-time network topology visibility, comprehensive device health monitoring, automated API workflow execution, and degraded experience detection in distributed enterprise environments. The business vision is to streamline network operations, enhance security posture, and reduce operational costs for enterprises with complex, multi-vendor network environments.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
**Framework**: React 18 with TypeScript, using Vite.
**Routing**: Wouter.
**UI Component System**: shadcn/ui built on Radix UI primitives with Tailwind CSS. Design adheres to Material Design 3 principles, dark-mode-first, using Palo Alto Networks brand colors.
**State Management**: TanStack Query for server state; React hooks and Context API for local UI state.
**Styling Strategy**: Tailwind CSS with custom CSS variables for theming (HSL color values for dynamic light/dark mode).
**Key Design Decisions**: Monospace font (JetBrains Mono) for technical data, Inter font for UI text, enterprise-focused color palette, responsive grid layouts with metric cards. Visual transition effects provide clear indications for user interactions. AI responses are split into a concise summary and detailed analysis for optimal UX, with robust partial failure handling. Query visibility and history are maintained for improved user experience. Raw query results are collapsible by default.

### Backend Architecture
**Runtime**: Node.js with Express.js (ESM modules).
**API Design**: RESTful API structure under `/api`.
**Development Server**: Custom Vite middleware for HMR.
**Storage Layer**: Abstracted `IStorage` interface with `MemStorage` (in-memory) for development, designed for database-backed implementation.
**Request Logging**: Custom middleware logs API requests and responses.
**Error Handling**: Centralized middleware for normalized error responses.
**AI Agent Enhancement**: The AI agent supports multi-vendor queries (Ruckus, Meraki) by dynamically selecting the appropriate API client. It improvises defaults for non-critical fields, prevents duplicate network names, and applies security best practices (e.g., WPA3, specific VLANs) during network configuration. It also robustly handles API quirks like Ruckus VLAN application via a POST-then-PUT strategy with intelligent retries and enhanced JSON parsing for AI responses. Filtering of query results based on AI's instructions is implemented.

### Database Design
**ORM**: Drizzle ORM for PostgreSQL with Neon serverless driver.
**Schema Structure**:
- `users` table: User authentication.
- `lanDevices` table: Device inventory (serial, MAC, vendor, type, location, IP, firmware, timestamps).
- `aiAgentLogs` table: AI agent activity logs with status and JSONB metadata.
- `apiCalls` table: API execution audit trail (endpoints, methods, request/response, duration).
- `vendorIntegrations` table: Multi-vendor API configuration (name, API key, endpoint URL).
**Key Decisions**: PostgreSQL for JSONB support, UUID primary keys, Zod for type-safe validation, default timestamps for audit trails.

### System Design Choices
The system employs a two-phase AI workflow: API Generation → Execution → Analysis. It focuses on performance optimizations like token caching, parallel calls, and query merging. Error handling includes strategies for partial failures, JSON parsing issues, and API recovery.

## External Dependencies
**AI Integration**: Anthropic SDK (`@anthropic-ai/sdk`).
**Database**: Neon serverless PostgreSQL (`@neondatabase/serverless`).
**UI Component Libraries**: Radix UI, shadcn/ui, Lucide React.
**Development Tools**: Replit-specific Vite plugins (cartographer, dev-banner, runtime-error-modal), TSX, ESbuild.
**Utility Libraries**: date-fns, class-variance-authority, clsx, cmdk.

## Recent Changes

### October 23, 2025 - Multi-Vendor Query Support ✅
- **Implemented Multi-Vendor Query Capability**: Generic queries now automatically query ALL configured vendors
  - **Feature**: When user asks generic questions (e.g., "what is radio health of APs") without specifying a vendor, system queries both Meraki AND Ruckus
  - **Vendor Detection**: AI detects generic queries via keywords like "APs", "access points", "wireless", "health" without vendor name
  - **Execution Flow**:
    1. AI returns vendor="All" with vendorPlans structure containing API calls for each vendor
    2. Backend executes API calls for each configured vendor (Meraki, Ruckus)
    3. Results aggregated with vendor labels: `{ multiVendor: true, vendors: { Meraki: {...}, Ruckus: {...} } }`
    4. Claude analyzes combined data and provides cross-vendor comparison
  - **Health Query Support**: Multi-vendor health queries combine device status, connection stats, and latency data across all vendors
  - **Analysis Enhancement**: Claude provides unified analysis with cross-vendor patterns, vendor-specific issues, and unified recommendations
  - **Implementation Details**:
    - Validation logic handles both single-vendor (apiCalls) and multi-vendor (vendorPlans) plan structures
    - Each vendor executes independently with automatic path parameter replacement
    - Health metrics aggregated per vendor, then combined for analysis
    - Agent Activity logs show "Multi-vendor query" with per-vendor execution steps
  - **Example Query**: "what is the radio health of APs" → Queries Meraki (5 API calls) + Ruckus (3 API calls) → Unified health report
  - **E2E Testing**: Successfully tested with generic health queries showing cross-vendor analysis

### October 23, 2025 - Critical Health Query Aggregation Fix ✅
- **Fixed Meraki Result Aggregation Bug**: Health query detection was failing due to singular vs plural word mismatch
  - **Root Cause**: Detection required "devices" (plural) but AI generated "Device Status: Filter..." (singular)
  - **Solution**: Updated condition to accept both "device" and "devices"
  - **Impact**: All API calls now properly aggregated into structured health report for Meraki queries
- **Fixed Ruckus Health Query Aggregation**: Radio health queries were returning 0 results
  - **Root Cause**: System was only returning last result (clients) instead of combining AP + client data
  - **Solution**: Added detection for Ruckus health/radio queries to combine all results
  - **Impact**: Ruckus radio health queries now return full AP data + client metrics
- **Fixed Invalid Signal Quality Endpoint**: Removed non-existent endpoint causing 404 errors
  - **Issue**: `/networks/{networkId}/wireless/clients/signalQualityHistory` returns 404 (doesn't exist in Meraki API)
  - **Solution**: Removed from health query template to prevent errors
  - **Available Alternative**: `/devices/{serial}/wireless/signalQualityHistory` exists but requires per-device calls (too costly)
  - **Decision**: Skip signal quality in health queries; focus on available metrics
- **Health Query Now Works Correctly**: Makes 5 API calls with proper result aggregation
  - **API Calls**:
    1. `GET /organizations` - Get organization ID
    2. `GET /organizations/{organizationId}/networks` - Get network ID (MANDATORY)
    3. `GET /organizations/{organizationId}/devices/statuses` - **Device status + alerts**
    4. `GET /networks/{networkId}/wireless/devices/connectionStats` - **Connection failures**
    5. `GET /networks/{networkId}/wireless/devices/latencyStats` - **Latency distribution**
  - **Aggregated Result Structure**:
    ```json
    {
      "devices": [...filtered wireless APs with status...],
      "connectionStats": [...connection & latency data...],
      "summary": "X wireless device(s) with health metrics"
    }
    ```
  - **Health Metrics Provided**:
    - ✅ Device status (online/offline/alerting)
    - ✅ Connection failures per AP (auth/assoc/dhcp/dns rates)
    - ✅ Latency distribution per AP (buckets showing >256ms issues)
    - ✅ Alert status from device statuses
    - ✅ Cross-metric correlation analysis

### October 23, 2025 - Multi-AP Health Aggregation Fix ✅
- **Fixed Health Result Aggregation**: All wireless APs now reported (was showing only 1 AP)
  - Detects health queries via 'health', 'connection', or 'status' keywords
  - Combines device statuses with connection stats from all API calls
  - Returns structured output: `{ devices: [...], connectionStats: [...] }`
  - Made organizationId/networkId extractors mutually exclusive to prevent cross-contamination

### October 23, 2025 - Branch Site Filter & Network Topology Visualization ✅
- **Added Branch Site Filter to Overview Page**: Users can now toggle between enterprise-wide view and branch-specific views
  - **Filter Dropdown**: Select component in Dashboard header allows selection of individual branch sites or enterprise view
  - **Dynamic Header**: Page title and subtitle update based on selected branch (e.g., "Austin Branch" vs "Overview")
  - **Clear Filter Button**: Quick reset to enterprise view when a branch is selected
  - **Branch Indicators**: Dropdown shows incident count for branches with issues
- **Branch-Specific Metrics**: LAN Devices metric card dynamically updates based on selected branch
  - Shows branch-specific device counts (switches + access points)
  - Displays incident count badge when branch has incidents
  - Subtitle updates to show branch name or "Enterprise-wide"
- **Network Topology Visualization**: Compact icon-only hierarchical topology view with collapsible device details sidebar
  - **Compact Icon-Only View**: Minimalist design showing only device icons to reduce visual clutter
    - **Device Icons**: Globe (WAN), Network (switches), Wifi (access points)
    - **Status Indicators**: Small CheckCircle/AlertCircle badges on icons
    - **Hierarchical Layout**: WAN at top → Switches in grid (up to 3 columns) → APs wrapped flexibly under each switch
    - **Interactive Buttons**: All devices are clickable with hover/active states
  - **Tree View with Curved Connection Lines**: Visual representation of device relationships using SVG paths
    - **SVG Layer**: Absolute positioned overlay with pointer-events:none (clicks pass through to devices)
    - **Quadratic Bezier Curves**: Smooth curved lines connecting switches to their access points
    - **Line Styling**: 1.5px stroke width, 0.4 opacity for subtle appearance
    - **Color Coding**: Lines inherit AP status colors (green=healthy, amber=degraded, red=critical)
    - **Connection Points**: Lines connect from bottom center of switch to top center of AP
    - **Dynamic Calculation**: useEffect tracks device positions via data-device-id attributes
    - **Performance**: Memoized switches array prevents infinite render loops
    - **Scalability**: Tested with 20+ APs, no overlap or performance issues
  - **Device Details Sidebar**: Contextual information panel that opens when device is clicked
    - **Fixed Right Sidebar**: 396px wide, slides in from right with backdrop overlay
    - **All Devices Show**: Status badge, Uptime percentage, Open Incidents count
    - **Access Points Additionally Show**: Radio Health (progress bar), Connection Failures rate, Average Latency, Connected Clients
    - **Client Device Categorization**: Breakdown by device type (Laptops, Printers, IP Cameras, Phones, IoT Devices)
    - **Multiple Close Methods**: Close button (X), clicking overlay/background, pressing Escape key
  - **Scalability**: Layout prevents overlaps even with 20+ devices, flex-wrap ensures clean presentation
  - **Deterministic Metrics**: All metrics (clients, uptime, radio health) calculated based on device status
  - **Smart Status Distribution**:
    - Healthy branches: All devices show healthy status (green)
    - Degraded branches: WAN and first switch degraded (amber), others healthy
    - Critical branches: WAN critical (red), first switch degraded, subset of APs critical
- **Conditional View Switching**: Tab label changes from "Network Map" to "Network Topology" when branch selected
- **Filtered Degraded Devices**: Table shows only devices from selected branch based on location prefix matching
- **Implementation Details**:
  - Branch data shared between Dashboard and WorldMap components
  - NetworkTopology component accepts branchName, switches, accessPoints, status as props
  - Device positioning uses percentage-based layout for responsive design
  - Connection topology calculated dynamically to distribute APs evenly across switches
  - Status colors consistent with existing chart colors (chart-1: healthy, chart-3: degraded, destructive: critical)