# Agentic AI SD-WAN Controller Prototype

## Overview

This is an enterprise network management platform that combines Palo Alto Networks' Strata Cloud Manager with AI-powered LAN device onboarding capabilities. The application enables zero-touch provisioning of network infrastructure (switches, access points) across multiple branch locations by leveraging agentic AI to automatically detect, identify, and integrate devices from various vendors (particularly Ruckus) into the SD-WAN ecosystem.

The platform provides real-time visibility into global network topology, device health monitoring, automated API workflow execution, and degraded experience detection across distributed enterprise locations.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

### October 16, 2025 - API Execution Enhancements ✅
- **API Call Visibility**: Agent Activity logs now display actual API endpoints called
  - Shows full endpoint with method: `API Call: POST /venues/switches/query → Result`
  - Differentiates between switch and AP endpoints based on user query
  - Backend detects device type from prompt ("switch" vs "ap") and calls correct API
- **Switch Discovery**: Added `discoverSwitches()` method to Ruckus API client
  - Endpoint: `POST /venues/switches/query`
  - Successfully discovering 2 ICX8200-24ZP switches (serials: FNE4331V00F, FNE4331V00G)
  - Proper device type detection from user prompts
- **Error Reason Display**: API Execution Steps now show failure reasons
  - Added `errorReason` field to step interface
  - Failed steps display error message in small gray text below step label
  - Helps users understand why API calls fail (404, auth issues, etc.)
- **Step Status Colors**: Fixed confusing status indicators
  - Green checkmark: Completed successfully
  - Blue circle: Currently in progress (changed from red/orange to avoid confusion)
  - Red X: Error/Failed
  - Gray circle: Pending (not started)
  - Fixed step completion logic to mark API call steps as completed when successful

### October 16, 2025 - Device Data Display Added ✅
- **Device Results Component**: New UI component displays actual device data from Ruckus API
  - Created `DeviceDataDisplay.tsx` component with scrollable device cards
  - Shows comprehensive device details: name, MAC, serial, IP, firmware, location, status
  - Real-time device count badge and status indicators (green checkmark for online devices)
  - Backend now returns `deviceData` field containing actual API response
  - Displays up to 200 devices in a clean, scannable format with monospace fonts for technical data
  - Located in AI Agent tab below Activity Log and Execution Timeline

### October 15, 2025 - AI Agent Integration Complete ✅
- **Claude AI Integration**: Fully functional agentic AI layer for natural language device onboarding
  - Backend service (`server/ai-agent.ts`) processes prompts using Anthropic Claude API
  - Intelligent fallback logic with pattern matching for vendor/device/location extraction
  - POST `/api/ai-agent/onboard` endpoint returns structured logs, workflow steps, and device data
  - Frontend displays real-time activity logs, API execution timeline, and device results
  - Each AI request shows current operation's logs and steps (replaces previous, not appends)
- **Ruckus API Integration**: ✅ FULLY WORKING - Real API execution layer successfully discovering devices
  - Created `server/ruckus-api.ts` with comprehensive Ruckus Cloud API client
  - Implements device discovery, onboarding, health monitoring, and venue management
  - Uses secure credential management via Replit secrets (RUCKUS_CLIENT_ID, RUCKUS_API_KEY, RUCKUS_CONTROLLER_URL, RUCKUS_TENANT_ID)
  - **OAuth2 authentication**: ✅ Successfully authenticating to Ruckus Cloud (https://ruckus.cloud/oauth2/token)
  - **Client ID**: 0c14e140ba5c36e81f74523c09033e53
  - **Client Secret**: 29a6478a1ef0b6879fc1ddb7f4e02a1f (stored as RUCKUS_API_KEY)
  - **Tenant ID**: 488b2547e8994d88b44ae7685c3c8d13
  - **Device Discovery**: ✅ Successfully discovering Ruckus APs via POST https://api.ruckus.cloud/venues/aps/query
  - **Test Result**: Successfully discovered 3 Ruckus access points with full device details
  - **Dynamic vendor detection**: AI agent automatically includes Ruckus when secrets are configured
  - **Real API execution**: AI agent executes actual OAuth + device discovery calls (not simulations)
  - **Detailed logging**: OAuth flow, token expiry, device count, and AP details logged for debugging
  - Falls back to simulation for non-Ruckus vendors (Meraki, Aruba) until their integrations are added
- **Unified Tab-Based Navigation**: Consolidated all LAN Fabric Connect functionality into single page with horizontal tabs
  - **Overview Tab**: Dashboard with LAN device metrics, world map, and degraded experience table
  - **LAN Devices Tab**: Device management with filtering and multi-vendor device table
  - **AI Agent Tab**: Natural language interface with agent prompt, activity logs, and API execution timeline
  - **Settings Tab**: Vendor integrations management and AI agent configuration
- **Two-Panel Navigation System**: Implemented Strata Cloud Manager-style dual sidebar layout with collapsible functionality
  - **Panel 1 (Icon Panel - 64px)**: Always visible icon navigation rail with:
    - Palo Alto Networks yellow hexagon logo at top (#E8B647)
    - Configuration icon button (inverted pentagon with wrench, toggles Panel 2)
      - Custom SVG icon: inverted pentagon (pointing down) with wrench on right side
      - Sharp, clean white/gray lines matching Lucide icon style
      - Gray/muted color scheme with small chevron indicator
      - Shows subtle highlighted state (bg-sidebar-accent) when Panel 2 is open
      - Has z-50 to stay above menu panel
    - Icon buttons: Search, Target, Analytics, Monitors, Alerts, Binoculars
    - Settings icon at bottom
  - **Panel 2 (Menu Panel - 14rem/224px)**: Collapsible configuration menu, hidden by default
    - Opens/closes when Configuration icon is clicked in Panel 1
    - Automatically closes when a menu item is selected (improves UX)
    - Reliable toggle behavior - can be opened and closed repeatedly
    - Uses fixed positioning to overlay on top of main content (does not push content)
    - Positioned at `left: 64px` (after icon panel), `z-index: 40`
    - Full text visibility confirmed - no cutoff on any headers or menu items
    - Vertical scrolling enabled (`overflow-y-auto`) for accessing all menu items
    - Contains sections: CONFIGURATION, PRISMA ACCESS AGENT, OPERATIONS, POSTURE, PRISMA SD-WAN
    - "LAN Fabric Connect" positioned under PRISMA SD-WAN section
  - Created custom PaloAltoLogo SVG component for hexagon branding (uses currentColor for dynamic styling)
  - All hexagonal logos use consistent yellow color #E8B647 (no red/orange hexagons)
- **World Map Enhancement**: Updated map visualization with darker, monochromatic color scheme
  - Pure black background for enhanced contrast
  - Grayscale filter applied to map image for monochromatic appearance
  - Optimized opacity (40%) for visible lighter gray country borders
  - MapPin status indicators with clear visibility on dark background
  - Simplified tooltips: removed "Total" value, showing only Switches, Access Points, and Incidents
- **Vendor Integrations**: Added multi-vendor integration management in Settings page
  - Removed Strata Cloud Manager configuration section
  - Implemented vendor-agnostic API integration system
  - Added dialog-based form for creating new integrations with name, API key, and endpoint fields
  - Pre-loaded sample integrations for Meraki and Aruba
  - Added CRUD API endpoints for managing vendor integrations
  - Updated database schema with vendorIntegrations table
- **Dashboard Simplification**: Removed Branch Sites and Degraded Experience metric cards from top section, keeping only LAN Devices metric
- **Device Filtering System**: Replaced search bar with advanced filter widget on Devices page
  - "Add filter" button opens popover with field selector (Serial Number, Vendor, Device Type, Branch Site, Location, Status)
  - Support for multiple active filters with AND logic
  - Filter badges display active filters with remove capability
  - Added "Branch Site" column to device table
  - Added sample devices from Meraki and Aruba vendors

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript, using Vite as the build tool and development server.

**Routing**: Client-side routing implemented with Wouter (lightweight React Router alternative).

**UI Component System**: shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling. The design follows Material Design 3 principles adapted for enterprise use with a dark-mode-first approach featuring Palo Alto Networks brand colors (red-orange primary accent).

**State Management**: TanStack Query (React Query) for server state management with custom query client configuration. Local UI state managed through React hooks and Context API (ThemeContext for theme toggling).

**Styling Strategy**: Tailwind CSS with custom design tokens defined in CSS variables for theming. The system uses HSL color values for dynamic light/dark mode switching. Custom utility classes like `hover-elevate` and `active-elevate-2` provide consistent interaction patterns across the UI.

**Key Design Decisions**:
- Monospace font (JetBrains Mono) for technical data like device IDs, API logs, and serial numbers
- Inter font family for all UI elements and body text
- Enterprise-focused color palette with distinct colors for device status, vendor identification, and alert severity
- Responsive grid layouts with enterprise metric cards for dashboard visualization

### Backend Architecture

**Runtime**: Node.js with Express.js framework using ESM modules.

**API Design**: RESTful API structure with routes prefixed under `/api`. Currently using a minimal routing setup with placeholder for route registration.

**Development Server**: Custom Vite middleware integration for hot module replacement in development. The server conditionally loads Replit-specific plugins for the cloud development environment.

**Storage Layer**: Abstracted through an `IStorage` interface with an in-memory implementation (`MemStorage`) for development. The interface defines CRUD methods for user management and is designed to be swapped with a database-backed implementation.

**Request Logging**: Custom middleware that logs API requests with method, path, status code, duration, and truncated response bodies for debugging.

**Error Handling**: Centralized error handling middleware that normalizes error responses and preserves error stack traces.

### Database Design

**ORM**: Drizzle ORM configured for PostgreSQL with Neon serverless driver.

**Schema Structure**:

1. **users table**: Basic user authentication with username/password (UUID primary keys)

2. **lanDevices table**: Core device inventory tracking serial numbers, MAC addresses, vendor, device type, location, IP address, firmware version, and onboarding timestamps

3. **aiAgentLogs table**: Activity log for AI agent actions including status tracking, vendor identification, and JSONB details field for flexible metadata storage

4. **apiCalls table**: Comprehensive API execution audit trail capturing endpoints, HTTP methods, request/response bodies, execution duration, and timestamps

5. **vendorIntegrations table**: Multi-vendor API integration configuration storing integration name, API key, endpoint URL, and creation timestamp. Enables vendor-agnostic LAN integration with support for Meraki, Aruba, Ruckus, and other network vendors.

**Key Decisions**:
- PostgreSQL chosen for JSONB support enabling flexible metadata storage
- UUID primary keys for distributed system compatibility
- Zod schema validation integrated through drizzle-zod for type-safe validation
- Timestamps default to current time for audit trails

### External Dependencies

**AI Integration**: Anthropic SDK (@anthropic-ai/sdk) for AI agent capabilities - likely used for device identification, workflow planning, and API orchestration.

**Database**: Neon serverless PostgreSQL (@neondatabase/serverless) for cloud-native database connectivity with connection pooling.

**UI Component Libraries**: 
- Radix UI primitives for accessible, unstyled components
- shadcn/ui configuration for enterprise-grade component patterns
- Lucide React for consistent iconography

**Development Tools**:
- Replit-specific Vite plugins for cloud IDE integration (cartographer, dev-banner, runtime-error-modal)
- TSX for TypeScript execution in development
- ESbuild for production builds

**Session Management**: connect-pg-simple for PostgreSQL-backed session storage (dependency present but not yet implemented in codebase).

**Utility Libraries**:
- date-fns for date manipulation
- class-variance-authority and clsx for dynamic className generation
- cmdk for command palette functionality

The architecture is designed for enterprise scalability with clear separation between presentation, business logic, and data layers, while maintaining flexibility for AI-driven automation workflows.