# Agentic AI SD-WAN Controller Prototype

## Overview
This project is an enterprise network management platform that integrates Palo Alto Networks' Strata Cloud Manager with AI-powered multi-vendor LAN device management. Its primary purpose is to enable zero-touch provisioning of network infrastructure (switches, access points) across multiple branch locations. The platform uses agentic AI to automatically detect, identify, and integrate devices from various vendors (Ruckus, Meraki, Aruba) into the SD-WAN ecosystem. It provides real-time network topology visibility, comprehensive device health monitoring, automated API workflow execution, and degraded experience detection in distributed enterprise environments. The business vision is to streamline network operations, enhance security posture, and reduce operational costs for enterprises with complex, multi-vendor network environments.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
**Framework**: React 18 with TypeScript and Vite.
**Routing**: Wouter.
**UI Component System**: shadcn/ui (Radix UI primitives, Tailwind CSS). Design adheres to Material Design 3, dark-mode-first, using Palo Alto Networks brand colors.
**State Management**: TanStack Query for server state; React hooks and Context API for local UI state.
**Styling Strategy**: Tailwind CSS with custom CSS variables (HSL for dynamic light/dark mode).
**Key Design Decisions**: Monospace font (JetBrains Mono) for technical data, Inter font for UI text, enterprise-focused color palette, responsive grid layouts with metric cards. Visual transition effects for user interactions. AI responses split into concise summary and detailed analysis, with robust partial failure handling. Query visibility and history are maintained. Raw query results are collapsible by default.

**AI Next Steps Recommendations**: Claude generates context-aware, device-specific next steps in markdown bullet format (NEXT_STEPS: - item). The AI prompt includes explicit examples of good vs bad recommendations to ensure specificity (e.g., "Investigate and recover the 2 dormant Meraki APs (Samus, 9172H)" rather than "Review the data"). Frontend parses markdown lists by extracting lines starting with `-`, displaying 3-5 actionable items with device names, vendor specifics, and technical details. Generic fallback text only appears when AI response fails to generate recommendations.
**Network Topology Visualization**: Branch name header displayed prominently at top of topology diagram. Horizontal flow layout with WAN Edge on left, switches stacked vertically in middle, and access points arranged horizontally to the right of each switch. Device health indicated by border colors (green=healthy, amber=degraded, red=critical). Curved SVG connection lines flow horizontally from switches to APs, color-coded by device status. Branch site filtering available on overview page. Vendor branding displayed on all devices (Prisma SD-WAN logo for WAN Edge, HP for switches, vendor assignment per switch for APs - even-indexed switches connect to Ruckus APs, odd-indexed switches connect to Meraki APs). Side-by-side device details sidebar (320px width) uses compact layout with all information visible without scrolling. Topology remains fully visible when sidebar is open (not overlay). Connection lines recalculate automatically when sidebar opens/closes using 350ms delay to match CSS transition timing.

**Incidents Management**: Clickable "Open Incidents" button in device sidebar displays detailed incident modal. Mock incidents are device-type specific: wireless APs show connectivity/radio issues (connection failures, interface offline, latency, interference), switches show infrastructure issues (port failures, CPU utilization, power redundancy), WAN shows link failures and tunnel flapping. Each incident displays severity badge (critical/warning/info), title, description, category icon (connectivity/performance/configuration), and relative timestamp. Modal includes scroll area for multiple incidents and proper accessibility labels.

**Auto-Remediation Workflow**: Incidents are classified by remediation type: AI-remediable (shows "Auto-Remediate" button with Bot icon), human-remediable (shows disabled "Manual Action Required" button with User icon), or informational (no remediation button). When admin clicks "Auto-Remediate", a RemediationConfirmationModal displays risk level (low/medium/high with color-coded badges), AI confidence score (percentage with progress bar when provided), scope of changes summary, and affected entities list. **Entity-Aware Execution (October 2025)**: AI agent extracts specific network IDs, device serials, and entity names from query results to populate affectedEntities array. Modal displays each affected entity with type badge, human-readable name, and UUID. Backend execution iterates through entities, replacing ALL `{placeholder}` patterns in API endpoints with real entity IDs. For Ruckus PUT operations, system fetches current network config via GET, deep-merges with proposed changes (handling dot-notation fields like wlan.encryption.passphrase), and executes PUT with complete payload to preserve existing fields. Ruckus API client normalizes controller URLs in constructor (ensures https://api.ruckus.cloud) regardless of instantiation method. Results include per-entity success/failure with entityId and entityName. **Ruckus API Limitations (October 2025)**: Discovered that network type field is IMMUTABLE after creation. Attempting to change type (e.g., "open"→"dpsk", "psk"→"dpsk") fails with error WIFI-10006: "Network type can not be changed". DPSK conversion workflow initially documented but proven non-functional through testing, now marked deprecated in codebase. This limitation fundamentally restricts security remediation options for open networks. **Working Auto-Remediation Workflows (October 2025)**: Three validated workflows bypass type limitation: (1) **WPA2→WPA3 Security Upgrade** for corporate networks - upgrades securityProtocol from WPA2Personal to WPA2_WPA3_MIXED for backward compatibility, enables PMF (802.11w), ensures AES encryption, sets VLAN 200 for segmentation (risk: medium, confidence: 90-95%); (2) **Guest Network Hardening** - enables client isolation to prevent guest-to-guest communication, applies per-client bandwidth limits (50 Mbps up / 100 Mbps down, max: 200 Mbps per Ruckus API constraint), enables PMF, enforces VLAN 100 segregation (risk: low, confidence: 95%); (3) **Enable PMF (802.11w)** - adds Protected Management Frame protection against deauth/disassociation attacks for any network missing it (risk: low, confidence: 95%). All workflows preserve existing network configurations through GET-then-merge-then-PUT pattern, use actual network names/IDs from query results (never placeholders like {networkId}), and provide entity-specific success/failure reporting with detailed error messages. Security gap detection updated to identify these specific remediation opportunities. Future enhancements: promote Incident types to shared schema with Zod validation, wire remediation results back into device state for real-time UI updates.

**Security Gap Detection & Network Remediation**: AI agent automatically detects security vulnerabilities in wireless networks (WPA2 vs WPA3, open networks, disabled 802.11w Protection Management Frames). SecurityGapTable displays all identified gaps with vendor badges, severity levels, gap descriptions, and recommendations. Each gap has an "Auto-Remediate" button that opens NetworkRemediationModal allowing admins to select specific networks to update via checkboxes. Modal shows risk assessment, AI confidence (95%), and current vs proposed configurations. POST to /api/ai-agent/remediate-networks executes real vendor API calls (Meraki updateNetworkWirelessSSID, Ruckus executeDynamicAPI) for security upgrades. SSIDs enriched with merakiNetworkId during queries for successful remediation. All three AI results sections (Analysis & Insights, API Execution Steps, Agent Activity) are collapsible and collapsed by default to reduce visual clutter.

### Backend Architecture
**Runtime**: Node.js with Express.js (ESM modules).
**API Design**: RESTful API structure under `/api`.
**Storage Layer**: Abstracted `IStorage` interface with `MemStorage` for development, designed for database-backed implementation.
**AI Agent Enhancement**: Supports multi-vendor queries (Ruckus, Meraki) by dynamically selecting API clients. Improvised defaults for non-critical fields, prevention of duplicate network names, and application of security best practices (e.g., WPA3, specific VLANs). Handles API quirks (e.g., Ruckus VLAN via POST-then-PUT with retries) and enhances JSON parsing for AI responses. Filters query results based on AI instructions. Multi-vendor queries are automatically executed across all configured vendors when a generic query is detected, and results are aggregated for unified analysis.

### Database Design
**ORM**: Drizzle ORM for PostgreSQL with Neon serverless driver.
**Schema Structure**:
- `users`: User authentication.
- `lanDevices`: Device inventory.
- `aiAgentLogs`: AI agent activity logs.
- `apiCalls`: API execution audit trail.
- `vendorIntegrations`: Multi-vendor API configuration.
**Key Decisions**: PostgreSQL for JSONB support, UUID primary keys, Zod for type-safe validation, default timestamps for audit trails.

### System Design Choices
The system employs a two-phase AI workflow: API Generation → Execution → Analysis. Focuses on performance optimizations (token caching, parallel calls, query merging). Error handling includes strategies for partial failures, JSON parsing issues, and API recovery.

## External Dependencies
**AI Integration**: Anthropic SDK (`@anthropic-ai/sdk`).
**Database**: Neon serverless PostgreSQL (`@neondatabase/serverless`).
**UI Component Libraries**: Radix UI, shadcn/ui, Lucide React.
**Development Tools**: Replit-specific Vite plugins (cartographer, dev-banner, runtime-error-modal), TSX, ESbuild.
**Utility Libraries**: date-fns, class-variance-authority, clsx, cmdk.