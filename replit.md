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

### October 23, 2025 - Signal Strength & Latency Metrics Enhancement ✅
- **Added Wireless-Specific Health Metrics**: Health queries now include signal strength (RSSI/SNR) and latency data
  - **New Meraki API Endpoints**:
    - `/devices/{serial}/wireless/signalQualityHistory` - Per-AP RSSI/SNR time-series
    - `/networks/{networkId}/wireless/clients/signalQualityHistory` - Per-client signal quality  
    - `/networks/{networkId}/wireless/devices/latencyStats` - Per-AP latency distribution (0-32ms, 32-64ms, etc.)
    - `/networks/{networkId}/wireless/clients/latencyStats` - Per-client latency statistics
  - **Enhanced Health Query Template**: Now makes 6 API calls (added latency + signal endpoints)
  - **AI Analysis Enhancements**: 
    - Signal strength: Flags RSSI < -70 dBm or SNR < 20 dB as poor coverage
    - Latency analysis: Flags APs with >10% traffic in MS_256+ buckets
    - Cross-metric correlation: Identifies critical issues (offline + high latency + poor signal)
  - **Device Filtering Fix**: Removed networkId filtering to fix 0 devices bug
    - Meraki uses child network IDs (N_xxx) vs combined IDs (L_xxx) causing mismatch
    - Now filters ONLY by `productType='wireless'` 
    - Added debug logging for excluded devices

### October 23, 2025 - Multi-AP Health Aggregation Fix ✅
- **Fixed Health Result Aggregation**: All wireless APs now reported (was showing only 1 AP)
  - Detects health queries via 'health', 'connection', or 'status' keywords
  - Combines device statuses with connection stats from all API calls
  - Returns structured output: `{ devices: [...], connectionStats: [...] }`
  - Made organizationId/networkId extractors mutually exclusive to prevent cross-contamination