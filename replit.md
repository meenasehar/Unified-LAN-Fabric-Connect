# Agentic AI SD-WAN Controller Prototype

## Overview

This project is an enterprise network management platform that integrates Palo Alto Networks' Strata Cloud Manager with AI-powered LAN device onboarding. Its primary purpose is to enable zero-touch provisioning of network infrastructure (switches, access points) across multiple branch locations. The platform uses agentic AI to automatically detect, identify, and integrate devices from various vendors (with a focus on Ruckus) into the SD-WAN ecosystem. It provides real-time network topology visibility, device health monitoring, automated API workflow execution, and degraded experience detection in distributed enterprise environments.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

### October 16, 2025 - AI Agent Query Enhancement ✅
- **Query Support**: AI agent now handles both onboarding AND infrastructure queries
  - Onboarding requests: "Onboard new AP in location X", "Add switch to branch Y"
  - Infrastructure queries: "What wireless network is attached to AP-123", "List all switches", "Show APs in location X"
- **AP Wireless Network Queries**: Added ability to find which wireless networks are attached to specific APs
  - Detects queries like "what network is attached to [AP name/serial]"
  - Searches for AP by name, serial number, or MAC address
  - Returns AP details and all attached wireless networks (SSIDs)
  - Method: `getAPWirelessNetworks()` in Ruckus API client
- **Enhanced System Prompt**: Updated AI to understand request types (onboarding vs query) and extract device identifiers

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