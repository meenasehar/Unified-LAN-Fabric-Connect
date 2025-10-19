# Agentic AI SD-WAN Controller Prototype

## Overview

This project is an enterprise network management platform that integrates Palo Alto Networks' Strata Cloud Manager with AI-powered multi-vendor LAN device management. Its primary purpose is to enable zero-touch provisioning of network infrastructure (switches, access points) across multiple branch locations. The platform uses agentic AI to automatically detect, identify, and integrate devices from various vendors (Ruckus, Meraki, Aruba) into the SD-WAN ecosystem. It provides real-time network topology visibility, device health monitoring, automated API workflow execution, and degraded experience detection in distributed enterprise environments.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

### October 19, 2025 - AI Improvisation & UX Enhancements ✅
- **Intelligent Field Improvisation**: AI now auto-generates meaningful defaults for non-critical fields
  - **Only passwords are required** - AI improvises sensible names, SSIDs, and VLANs from context
  - Example: "create corporate wifi, password Test123!" → generates name="Corporate-WiFi", ssid="Corporate-WiFi", vlan=200
  - Improvisation examples: "Guest-Network" for guest wifi, "Engineering-WiFi" for engineering teams
  - Backend validation only checks for critical security fields (passwords for DPSK/PSK networks)
  - User gets helpful prompt: "I can create the network with sensible defaults, just need the password"
- **PST Timezone Display**: All Agent Activity timestamps now show Pacific Standard Time
  - Format: `4:06:12 PM PST` (previously showed ISO timestamps)
  - Monospace font for timestamps for better readability
  - Uses `date-fns-tz` for accurate timezone conversion
- **Visual Transition Effects**: Clear indication when new query replaces old Agent Activity
  - Card-level fade-in animation with primary-colored border highlight
  - Subtle background tint on header during new queries
  - Staggered log entry animations (slide-in from left with 50ms delays)
  - Makes query transitions visually obvious to users

### October 17, 2025 - Meraki API Integration ✅
- **Multi-Vendor Support Expansion**: Added Cisco Meraki Dashboard API integration
  - Created `MerakiAPIClient` class with authentication using X-Cisco-Meraki-API-Key header
  - Implemented core endpoints: organizations, networks, devices, clients, wireless SSIDs
  - Dynamic API execution support for GET/POST/PUT/DELETE/PATCH methods
  - Comprehensive error handling with detailed error messages
- **AI Agent Enhancement**: Updated Claude system prompt to support multi-vendor queries
  - AI now detects vendor from user query ("show meraki organizations" vs "list ruckus APs")
  - Added `vendor` field to API plan structure (Ruckus/Meraki)
  - Routing logic automatically selects appropriate API client based on vendor
  - Complete Meraki API documentation integrated into Claude's context
- **Meraki API Documentation**: Created comprehensive reference guide
  - Organization, network, and device management endpoints
  - Client querying at network and device level
  - Wireless SSID configuration endpoints
  - Product types: appliance (MX), switch (MS), wireless (MR), camera (MV)
  - Rate limiting: 10 calls/second per organization
- **Secure Configuration**: Meraki API key stored in Replit Secrets
  - Auto-detected and initialized on startup
  - Added to vendor list for AI agent context
  - Endpoint: https://api.meraki.com/api/v1

### October 16, 2025 - Fixed AI Analysis for Filtered Results ✅
- **Root Cause**: Backend filtered results but didn't tell Claude filtering was applied
  - Claude received filtered arrays without context (e.g., 21 networks out of 25 total)
  - Claude analyzed incomplete picture, giving wrong answers ("no networks found" when 21 existed)
  - User saw correct data but wrong AI explanation
- **Solution**: Provide filtering metadata to Claude for context-aware analysis
  - Backend creates structured result with `_filteringApplied`, `_filterType`, `_totalNetworksQueried`, `_matchingNetworks` fields
  - Added "IMPORTANT FILTERING CONTEXT" section in Claude's analysis prompt showing total vs. matched items
  - Claude now knows: "Backend filtered 21 out of 25 networks for PSK/passphrase security"
  - Frontend displays filtering info in header: "Filtered Networks (securityProtocol...)" with summary
- **Result**: AI summaries and analysis now accurately reflect the filtered data
  - "Yes, 21 of 25 networks use passphrase-based security" ✅
  - Works for all filter types: security protocols, venues with APs, AP networks, etc.

### October 16, 2025 - Fixed Security Protocol Filtering (Backend) ✅
- **Issue**: Queries for PSK/passphrase networks returned 0 results
  - Claude was guessing securityProtocol filter values ("WPA2_PERSONAL", "WPA3_PERSONAL")
  - Ruckus API uses different values (e.g., "WPA2Personal", "WPA23Mixed", "Passphrase (PSK/SAE)")
  - Filter mismatches resulted in empty results despite many PSK networks existing
- **Fix**: Changed approach from API-level filtering to post-processing
  - Claude now queries ALL networks without securityProtocol filters
  - Backend detects security-type queries and filters results in processing phase
  - Filters by checking if securityProtocol contains: PSK, PERSONAL, PASSPHRASE, SAE, WPA2, WPA3
  - Successfully identifies 21+ PSK/passphrase networks

### October 16, 2025 - Enhanced AI Response UX & Partial Failure Handling ✅
- **Summary + Detailed Analysis Split**: AI responses now provide both concise answers and comprehensive insights
  - **Summary**: 1-2 sentence direct answer displayed prominently at top with primary border and Brain icon
  - **Detailed Analysis**: Markdown-formatted comprehensive insights displayed at bottom with recommendations
  - Claude generates both in single response using "SUMMARY:" and "ANALYSIS:" markers
  - Frontend separates and displays each appropriately for optimal UX
- **Robust Partial Failure Handling**: System gracefully handles API endpoint failures
  - Continues analysis even when some API calls fail (e.g., missing client endpoint)
  - Collects partial results from successful API calls
  - Passes API status (completed/error with reasons) to Claude for context-aware analysis
  - Claude acknowledges limitations and provides insights based on available data
  - **Example**: `/venues/clients/query` endpoint 404 → still analyzes venues, APs, and events data
- **Fixed Multi-API Result Context**: Claude now receives complete data from multi-step queries
  - **Issue**: For venue-with-APs queries, Claude only received filtered venues without AP data
  - **Fix**: Backend now sends structured object `{ venues: [...], accessPoints: [...] }` to Claude
  - **Result**: Claude can correlate venues with their APs and provide specific insights like "Ground-Floor has 2 APs, Legacy has 1 AP"
  - **UI Display Fix**: DeviceDataDisplay now properly renders venues+APs structure
    - Shows "Venues with Access Points" header with "2 venues · 3 APs" badge
    - Each venue card displays location info and lists its access points with serial numbers, models, status
    - No more generic "1 result" / "Device 1" for structured multi-entity responses
- **Improved JSON Parsing**: Enhanced Claude response parsing to handle complex multi-line responses
  - Sanitizes newlines in JSON string fields before parsing
  - Brace-balancing extraction to isolate JSON from explanatory text
  - Handles Claude's natural tendency to add context around structured responses
- **UI Layout Optimization**: Clear visual hierarchy for AI responses
  1. Current Query (with Processing badge)
  2. AI Summary (prominent, primary-bordered card)
  3. Agent Activity + API Timeline (side-by-side execution details)
  4. Device Data (raw API results)
  5. AI Analysis (detailed insights at bottom)

### October 16, 2025 - Conversational AI Troubleshooting System ✅
- **Two-Phase Architecture**: Transformed from API executor to intelligent troubleshooting assistant
  - **Phase 1 - Data Collection**: Claude identifies which APIs to call, system executes
  - **Phase 2 - AI Analysis (NEW)**: Claude analyzes API results and provides natural language insights
- **How It Works**:
  1. User asks question in natural language
  2. **Phase 1**: Claude identifies needed APIs → System executes → Collects raw data
  3. **Phase 2**: System sends raw data back to Claude → Claude analyzes → Returns insights
  4. User sees both raw data AND conversational analysis with recommendations
- **Conversational Capabilities**:
  - Root cause analysis ("Why is AP down?")
  - Predictive insights ("Which devices will fail soon?")
  - Capacity planning ("Are we approaching capacity?")
  - Health monitoring with explanations
  - Natural language troubleshooting dialogues
- **Frontend Enhancements**:
  - New `AiAnalysisDisplay` component with markdown rendering
  - Displays Claude's analysis prominently above raw data
  - Formatted insights with recommendations and next steps
  - Analysis included in query history for reference
- **Technical Implementation**:
  - Added `analysis` field to API response structure
  - Second Claude API call analyzes results (max 2000 tokens)
  - React-markdown for rich formatting of insights
  - Filtering logic for AP networks, venues, and clients

### October 16, 2025 - Query Visibility and History ✅
- **Query Persistence**: Submitted questions now stay visible after submission
  - Current query displays in highlighted box positioned above Agent Activity section
  - Shows "Processing..." badge during AI execution
  - Updates when new query submitted or history item selected
- **UI Improvements**: Removed generic success toast notifications
  - No more "Successfully initiated onboarding for..." redundant messages
  - Only error toasts shown; success visible through actual results
- **Query History**: Complete history of all queries and results
  - Displays all past queries with timestamps (e.g., "2 minutes ago")
  - Shows result count, step count, and error status for each query
  - Click any history item to instantly restore that query and its complete results
  - History includes: query text, logs, steps, and device data
  - Most recent queries appear first
- **Improved UX**: No more disappearing questions, easy result comparison

### October 16, 2025 - Wireless Networks Discovery Working ✅
- **Network vs AP Distinction**: Fixed detection logic to properly distinguish wireless networks from access points
  - Queries containing "network", "ssid", or "wlan" now route to `POST /wifiNetworks/query` (wireless networks endpoint)
  - Previously, "wireless networks" was incorrectly routed to APs endpoint (`POST /venues/aps/query`)
  - Added `discoverWirelessNetworks()` method to Ruckus API client
  - Detection priority: networks > switches > APs (ensures "wireless network" doesn't trigger AP detection)
  - **VERIFIED WORKING**: Successfully discovered 25 wireless networks (SSIDs) from Ruckus Cloud
  - Endpoint: `POST /wifiNetworks/query` (corrected from incorrect `/venues/wlans/query`)
  - Handles multiple response formats from Ruckus API (array, data.data, etc.)
- **Step Completion Fix**: All API execution steps now properly complete with green checkmarks
  - Fixed infinite blue spinner issue where last step stayed in "current" status
  - All steps marked as "completed" when API operation succeeds
  - No more stuck progress indicators

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript, using Vite.
**Routing**: Wouter.
**UI Component System**: shadcn/ui built on Radix UI primitives with Tailwind CSS. Design adheres to Material Design 3 principles, dark-mode-first, using Palo Alto Networks brand colors.
**State Management**: TanStack Query for server state; React hooks and Context API for local UI state.
**Styling Strategy**: Tailwind CSS with custom CSS variables for theming (HSL color values for dynamic light/dark mode).
**Key Design Decisions**: Monospace font (JetBrains Mono) for technical data, Inter font for UI text, enterprise-focused color palette, responsive grid layouts with metric cards.

### Backend Architecture

**Runtime**: Node.js with Express.js (ESM modules).
**API Design**: RESTful API structure under `/api`.
**Development Server**: Custom Vite middleware for HMR.
**Storage Layer**: Abstracted `IStorage` interface with `MemStorage` (in-memory) for development, designed for database-backed implementation.
**Request Logging**: Custom middleware logs API requests and responses.
**Error Handling**: Centralized middleware for normalized error responses.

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