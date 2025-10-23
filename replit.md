# Agentic AI SD-WAN Controller Prototype

## Overview
This project is an enterprise network management platform that integrates Palo Alto Networks' Strata Cloud Manager with AI-powered multi-vendor LAN device management. Its primary purpose is to enable zero-touch provisioning of network infrastructure (switches, access points) across multiple branch locations. The platform uses agentic AI to automatically detect, identify, and integrate devices from various vendors (Ruckus, Meraki, Aruba) into the SD-WAN ecosystem. It provides real-time network topology visibility, comprehensive device health monitoring with connection issues/latency/signal strength analysis, automated API workflow execution, and degraded experience detection in distributed enterprise environments.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
**Framework**: React 18 with TypeScript, using Vite.
**Routing**: Wouter.
**UI Component System**: shadcn/ui built on Radix UI primitives with Tailwind CSS. Design adheres to Material Design 3 principles, dark-mode-first, using Palo Alto Networks brand colors.
**State Management**: TanStack Query for server state; React hooks and Context API for local UI state.
**Styling Strategy**: Tailwind CSS with custom CSS variables for theming (HSL color values for dynamic light/dark mode).
**Key Design Decisions**: Monospace font (JetBrains Mono) for technical data, Inter font for UI text, enterprise-focused color palette, responsive grid layouts with metric cards. Visual transition effects provide clear indications for user interactions. AI responses are split into a concise summary and detailed analysis for optimal UX, with robust partial failure handling. Query visibility and history are maintained for improved user experience.

### Backend Architecture
**Runtime**: Node.js with Express.js (ESM modules).
**API Design**: RESTful API structure under `/api`.
**Development Server**: Custom Vite middleware for HMR.
**Storage Layer**: Abstracted `IStorage` interface with `MemStorage` (in-memory) for development, designed for database-backed implementation.
**Request Logging**: Custom middleware logs API requests and responses.
**Error Handling**: Centralized middleware for normalized error responses.
**AI Agent Enhancement**: The AI agent supports multi-vendor queries (Ruckus, Meraki) by dynamically selecting the appropriate API client. It improvises defaults for non-critical fields and prevents duplicate network names by auto-generating unique identifiers. The system provides filtering metadata to the AI for context-aware analysis and handles security protocol filtering by post-processing results.

### Database Design
**ORM**: Drizzle ORM for PostgreSQL with Neon serverless driver.
**Schema Structure**:
- `users` table: User authentication.
- `lanDevices` table: Device inventory (serial, MAC, vendor, type, location, IP, firmware, timestamps).
- `aiAgentLogs` table: AI agent activity logs with status and JSONB metadata.
- `apiCalls` table: API execution audit trail (endpoints, methods, request/response, duration).
- `vendorIntegrations` table: Multi-vendor API configuration (name, API key, endpoint URL).
**Key Decisions**: PostgreSQL for JSONB support, UUID primary keys, Zod for type-safe validation, default timestamps for audit trails.

## External Dependencies
**AI Integration**: Anthropic SDK (`@anthropic-ai/sdk`).
**Database**: Neon serverless PostgreSQL (`@neondatabase/serverless`).
**UI Component Libraries**: Radix UI, shadcn/ui, Lucide React.
**Development Tools**: Replit-specific Vite plugins (cartographer, dev-banner, runtime-error-modal), TSX, ESbuild.
**Utility Libraries**: date-fns, class-variance-authority, clsx, cmdk.

## Recent Changes

### October 23, 2025 - Comprehensive Health Query Enhancement ✅
- **Enhanced AI Agent for Detailed Health Analysis**: Health queries now provide comprehensive diagnostics
  - **Connection Issues**: Disconnects, failed authentications, connection errors detected and reported
  - **Latency Metrics**: Response times analyzed (flags delays >100ms as concerning)
  - **Signal Strength Analysis**: RSSI/SNR monitoring for wireless (RSSI < -70 dBm flagged as poor)
  - **Open Incidents Detection**: Devices in alerting/degraded states identified
  - **Client-Specific Issues**: Per-client problems reported with MAC addresses and symptoms
  - **SSID-Specific Issues**: Per-network degradation and performance problems highlighted
  - **Root Cause Analysis**: AI provides detailed diagnosis of detected problems
- **Multi-API Health Checks**: Health queries now execute multiple API calls for complete picture
  - Meraki: Device statuses + wireless connection stats (latency, success rates)
  - Ruckus: AP operational status + client connection details
- **Enhanced Analysis Instructions**: AI analysis now required to address all health dimensions when user asks about "health", "status", or "issues"
- **Example Health Queries**: "show me the health of meraki access points", "check ruckus AP health", "are there any network issues", "which clients are having problems"

### October 23, 2025 - Collapsible Raw Data & Layout Improvements ✅
- **Reorganized AI Agent Layout**: AI analysis now appears above raw query results for better information hierarchy
  - **Before**: AI Summary → Activity Log/Next Steps → Raw Data → AI Analysis (buried at bottom)
  - **After**: AI Summary → AI Analysis → Activity Log/Next Steps → Raw Data (collapsible)
  - **UX Improvement**: Users see insights first, can dig into raw data if needed
- **Collapsible Raw Query Results**: Raw device/network data now hidden in expandable dropdown
  - Click "Raw Query Results" header with chevron icon to expand/collapse
  - Starts collapsed by default to reduce visual clutter
  - Preserves all data - just makes it optional to view
  - Uses smooth animation for expand/collapse transition
- **Clean Component Architecture**: Refactored DeviceDataDisplay with `renderResultCard` helper
  - Single point of collapsible logic instead of duplicated across branches
  - Handles all data types (clients, devices, networks) uniformly
  - Fixes block scoping issues from previous implementation

### October 23, 2025 - Meraki Device Filtering & UI Improvements ✅
- **Fixed Query Results Filtering Issue**: Query results now correctly filter devices based on AI's resultProcessing instruction
  - **Problem**: When asking for "Meraki access points health", all 18 devices (cameras, APs, switches) were shown instead of just wireless APs
  - **Solution**: Added Meraki device filtering logic to backend that parses productType from resultProcessing and filters accordingly
  - **Supported Filters**: wireless (APs), switch, camera, appliance
  - Backend now detects filter criteria from AI's response and applies it before returning results to frontend
  - Example: "show me meraki APs" → backend filters to productType='wireless' → only wireless devices displayed
- **UI Color Improvements**: Changed all red UI elements to subtle blue for better UX
  - AI Response card border: red → blue
  - Brain icon in AI Response: red → blue
  - All AI-related icons/accents now use calming blue instead of alarming red
  - Red remains exclusively for actual errors/warnings
- **Cleaned Up Next Steps Widget**: Removed redundant header lines
  - Removed "Operation Completed Successfully" with checkmark
  - Removed "AI-suggested next steps based on your query:" label
  - Goes straight to bulleted list for cleaner, more concise display

### October 20, 2025 - Automatic VLAN Application Fix with Enhanced Retry ✅
- **Ruckus API VLAN Quirk Resolved**: API accepts `vlan` during POST but silently ignores it
  - Networks created with `vlan: 200` would appear with `vlan: 1` (default)
  - Implemented automatic POST-then-PUT strategy with intelligent retry mechanism
  - System now detects when VLAN is specified during creation
  - Automatically queries newly created network and issues PUT to apply correct VLAN
  - Process is seamless: user specifies VLAN once, system handles POST+PUT automatically
  - Example: "Create corporate network with VLAN 200" → POST creates network → AUTO PUT updates VLAN 200
- **Intelligent Retry Mechanism**: Handles API propagation delays
  - **Problem**: Newly created networks take 3-15 seconds to appear in query results
  - **Solution**: Retry logic with 5 attempts, 3-second delays (up to 15 seconds total wait)
  - **Process**: POST network → wait → query for network → retry if not found → PUT when found
  - **Field Handling**: Preserves required `type` field, removes read-only fields (id, timestamps, counts)
  - **Logging**: Detailed step-by-step logs show query attempts, retries, and VLAN application success
- **User Experience**: Single command now correctly applies custom VLANs without manual intervention
  - **Note**: Networks created before Oct 20, 2025 still have VLAN 1 and need manual update via "update [name] to VLAN [number]"

### October 20, 2025 - JSON Parsing Robustness Enhancement ✅
- **Fixed AI Response Parser**: Enhanced JSON extraction to handle JavaScript template literals
  - Claude AI sometimes uses backticks (`` ` ``) for multi-line strings (valid in JavaScript, not JSON)
  - Parser now converts: `"field": \`content\`` → `"field": "content"` before JSON.parse()
  - Automatically escapes quotes, newlines, tabs in converted content
  - Prevents "Unexpected token '`'" parsing errors
  - Example: `resultProcessing` field with security checklist now parses correctly
- **Test Coverage**: Verified security analysis queries complete successfully without JSON errors
  - Submitted "analyze the security posture of corporate wifi network"
  - Confirmed no "JSON parse error" or "failed to generate valid API specification" messages
  - Agent activity logs and API execution timeline display correctly

### October 19, 2025 - Network Update Capability & API Fixes ✅
- **Fixed Ruckus Network Update API**: Corrected HTTP method from PATCH to PUT
  - Ruckus API requires PUT (not PATCH) for network modifications
  - Implemented query-result merging: GET current config → modify fields → PUT complete object
  - Case-insensitive network name search (finds "corporate wifi", "Corporate-WiFi", etc.)
  - Automatic ID resolution: replaces `{id}` path parameters with actual network IDs from queries
- **Security Best Practices Integration**: Enhanced network configuration with enterprise standards
  - **Encryption Priority**: WPA3 > WPA2_WPA3_MIXED > WPA2 (always with AES algorithm)
  - **Corporate Networks**: VLAN 200, DPSK for dynamic authentication, WPA3 encryption
  - **Guest Networks**: VLAN 100 (isolated), PSK or open, WPA2/AES minimum
  - **Network Segmentation**: Documented VLAN standards (Corporate: 200, Guest: 100, IoT: 50)
  - AI now auto-applies these practices when updating networks
- **Intelligent PUT Request Handling**: Backend preprocesses updates before API execution
  - Detects PUT to /wifiNetworks/{id} and searches for matching network by name pattern
  - Merges update fields (VLAN, encryption, DPSK) into complete network configuration
  - Logs detailed update process: found network, applied changes, field count
  - Example: "Update corporate wifi to VLAN 200" → finds network, merges vlan: 200, executes PUT
- **Duplicate Network Name Prevention**: Automatic detection and resolution of duplicate network names
  - AI always queries existing networks before creating new ones
  - If proposed name already exists, system auto-generates unique name by appending number
  - Example: If "Corporate-WiFi" exists, creates "Corporate-WiFi-2", then "Corporate-WiFi-3", etc.
  - Process visible in step labels: "Create network (renamed to Corporate-WiFi-2)"

### October 20, 2025 - Architecture Documentation ✅
- **Comprehensive Architecture Diagram**: Created visual system architecture diagram
  - Professional enterprise-style diagram showing all layers (Frontend, API Gateway, AI Agent, Multi-Vendor APIs, External Services)
  - Data flow visualization from user query through AI processing to vendor API execution
  - Located at: `attached_assets/generated_images/LAN_Fabric_Connect_Architecture_6f079a14.png`
- **Complete Architecture Documentation**: Generated `ARCHITECTURE.md` with detailed technical specifications
  - Full component breakdown (Frontend, Backend, AI Agent, Storage, External Services)
  - Two-phase AI workflow explanation (API Generation → Execution → Analysis)
  - Data flow diagrams for query execution and network update operations
  - Design decisions with rationale and alternatives considered
  - Security architecture (authentication, data protection, best practices)
  - Performance optimizations (token caching, parallel calls, query merging)
  - Error handling strategies (partial failure, JSON parsing, API recovery)
  - Known limitations and workarounds (Ruckus VLAN/passphrase issue, propagation delays)
  - Future enhancements roadmap (Strata integration, zero-touch provisioning, topology visualization)
  - Complete technology stack summary
  - Deployment architecture (development vs production)
- **Critical Limitation Documented**: Ruckus API VLAN update limitation with DPSK/PSK networks
  - **Issue**: API requires actual passphrase for VLAN updates but doesn't return it in queries (security)
  - **Impact**: PUT requests with placeholder passphrase return 200 OK but don't persist VLAN change
  - **Workarounds**: (1) Request passphrase from user, (2) Use Ruckus Cloud Manager UI, (3) Change to open network temporarily
  - **Future Solution**: Implement secure passphrase vault with encryption