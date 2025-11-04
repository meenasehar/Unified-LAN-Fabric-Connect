# Agentic AI SD-WAN Controller Prototype

## Overview
This project is an enterprise network management platform that integrates Palo Alto Networks' Strata Cloud Manager with AI-powered multi-vendor LAN device management. Its primary purpose is to enable zero-touch provisioning of network infrastructure (switches, access points) across multiple branch locations. The platform uses agentic AI to automatically detect, identify, and integrate devices from various vendors (Ruckus, Meraki, Aruba) into the SD-WAN ecosystem. It provides real-time network topology visibility, comprehensive device health monitoring, automated API workflow execution, and degraded experience detection in distributed enterprise environments. The business vision is to streamline network operations, enhance security posture, and reduce operational costs for enterprises with complex, multi-vendor network environments.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
**Framework**: React 18 with TypeScript and Vite, utilizing Wouter for routing.
**UI Component System**: shadcn/ui (Radix UI primitives, Tailwind CSS), adhering to Material Design 3, dark-mode-first, and Palo Alto Networks brand colors.
**State Management**: TanStack Query for server state; React hooks and Context API for local UI state.
**Styling Strategy**: Tailwind CSS with custom CSS variables (HSL for dynamic light/dark mode).
**Key Design Decisions**: Enterprise-focused color palette, responsive grid layouts, visual transition effects. AI responses provide concise summaries and detailed analyses, with robust partial failure handling.
**Data Visualization**: Automatic chart rendering for bandwidth analytics queries (e.g., "top apps," "top clients") using Recharts, displaying interactive horizontal bar charts with stacked bars, human-readable byte formatting, and total bandwidth badges. Aggregation logic handles nested applicationUsage arrays.
**Health Metrics Visualization**: Automatic chart rendering for network health queries using HealthMetricsCharts component. Detects and visualizes client health metrics (RSSI/SNR signal quality distributions as pie charts), device status (online/offline/alerting as pie charts), client distribution by AP (top 10 APs as bar charts), and QoS connection success rates with connection stage breakdown (assoc→auth→dhcp→dns→success). Supports both Ruckus and Meraki response formats, including multi-vendor wrapped payloads `{multiVendor: true, vendors: {Meraki: {...}, Ruckus: {...}}}`. Detection functions drill into nested vendor data to identify client arrays, device arrays, and QoS statistics. Extraction helpers (`extractClientData`, `extractDeviceData`, `extractQoSData`) unwrap and flatten multi-vendor data into unified arrays for visualization. QoS detection handles Meraki connectionStats/latencyStats and Ruckus qosStatistics formats, with calculated success rates from connection counts, zero-association fallback denominator logic (assoc || auth || dhcp || dns || success || 1), and Ruckus percentage normalization (values ≤1 multiplied by 100). RSSI/SNR buckets use inclusive minimum boundaries (>= -60, >= -70, >= -80, >= -90 dBm) to properly categorize all signal strength values.
**Structured Health Analysis**: AI agent generates structured health analysis with clear markdown sections when queries contain "health", "status", or "metric" keywords. Response includes Health Overview summary, Key Findings with metric breakdowns, Signal Quality analysis, Device Status overview, Issues Detected with specific problems, and Root Cause analysis with technical details.
**Health Query Auto-Remediation**: AI automatically generates remediation workflows for health-related issues, distinguishing between manual remediation (poor signal quality, connection failures) and auto-remediation opportunities (offline/alerting devices, high client load, missing security features). Remediation steps include specific API actions, entity targeting, and impact assessments.
**AI Next Steps Recommendations**: Claude generates context-aware, device-specific next steps in markdown bullet format, with an emphasis on actionable and specific recommendations.
**Network Topology Visualization**: Horizontal left-to-right flow (WAN → Switches → APs → Client Groups) with minimalist icon-based design featuring soft glow effects. Device icons display with no background shapes, relying solely on subtle shadow glows for visual distinction. WAN, switches, and APs use status-based glow effects (green for healthy, yellow for degraded, red for critical). Client devices are grouped by type and displayed with type-specific glow colors (blue-laptops, purple-phones, pink-printers, yellow-cameras, cyan-IoT) and device counts. Prominent branch name header, curved SVG connection lines, and vendor branding labels. Side-by-side device details sidebar provides compact information without obscuring the topology.
**Client Device Visualization**: Client devices are grouped by category and displayed as circular glowing nodes with device-specific icons (laptop, smartphone, printer, camera, IoT) and count badges. Clicking any grouped client icon opens ClientDetailsSidebar with comprehensive per-client details including MAC addresses, IP addresses, hostnames, manufacturer identification, signal strength with quality indicators (Excellent/Good/Fair/Poor based on RSSI thresholds), connection duration, data usage statistics, VLAN assignments, and SSID associations. Client data is dynamically generated with realistic patterns: cameras on SecurityCams SSID/VLAN 30, IoT devices on SmartHome SSID/VLAN 40, laptops/phones on Corporate SSID/VLAN 10. Signal quality uses color-coded indicators (green for >= -60 dBm, yellow for >= -70 dBm, orange for >= -80 dBm, red for < -80 dBm). Data usage varies by device type (cameras: 1-6 GB, laptops: 200MB-2GB, others: 50-550MB).
**Incidents Management**: Clickable "Open Incidents" button displays a detailed modal with device-type specific mock incidents, severity badges, titles, descriptions, category icons, and relative timestamps.
**Auto-Remediation Workflow**: Auto-remediation suggestions appear for security analysis queries or failed action queries. Incidents are classified as AI-remediable, human-remediable, or informational. The Remediation Confirmation Modal displays risk level, AI confidence, scope of changes, and affected entities. Entity-aware execution extracts specific network IDs and serials. Remediation workflows include WPA2 to WPA3 upgrades, Guest Network Hardening, and PMF enablement, all using a GET-then-merge-then-PUT pattern and providing entity-specific success/failure reporting. The "View Changes Applied" feature provides a side-by-side comparison of before/after configurations.
**Security Gap Detection & Network Remediation**: AI agent detects security vulnerabilities in wireless networks (e.g., WPA2 vs WPA3, open networks, disabled 802.11w). Smart filtering ensures detection logic validates actual network configuration against desired states. Identified gaps are displayed in a SecurityGapTable with vendor badges, severity, descriptions, and "Auto-Remediate" options. Post-remediation, buttons transform to "Fixed" status, and a collapsible changes summary is displayed.

### Backend Architecture
**Runtime**: Node.js with Express.js (ESM modules).
**API Design**: RESTful API structure under `/api`.
**Storage Layer**: Abstracted `IStorage` interface with `MemStorage` for development, designed for database-backed implementation.
**AI Agent Enhancement**: Supports multi-vendor queries (Ruckus, Meraki) by dynamically selecting API clients, improvising defaults for non-critical fields, preventing duplicate network names, and applying security best practices. Handles API quirks and enhances JSON parsing. Multi-vendor queries are automatically executed and results aggregated.
**Meraki Traffic Analytics Integration**: Includes comprehensive application visibility and traffic analytics endpoints, enabling AI to answer queries about top applications, bandwidth usage, and network analytics.
**PathParamResolver & Payload Placeholder Resolution**: Intelligent 3-tier resolution for Meraki SSID number placeholders, using regex patterns and client SSID matching. Automatically resolves AI-generated placeholders (e.g., "VENUE_ID_FROM_STEP_1") in both URL path parameters and request payload bodies by extracting values from previous API responses. Supports nested payload structures and matches placeholders to appropriate field names (VENUE_ID → id, AP_ID → id, etc.).
**Meraki L7 Category IDs**: AI is guided to use only category-based blocking (e.g., Email, Blogging, Social web & photo sharing) rather than specific application IDs to avoid API errors.
**AI Model**: Uses Claude Sonnet 4.5 (claude-sonnet-4-5-20250929) for intelligent API planning and execution.

### Database Design
**ORM**: Drizzle ORM for PostgreSQL with Neon serverless driver.
**Schema Structure**: Includes `users`, `lanDevices`, `aiAgentLogs`, `apiCalls`, and `vendorIntegrations` tables.
**Key Decisions**: PostgreSQL for JSONB support, UUID primary keys, Zod for type-safe validation, and default timestamps for audit trails.

### System Design Choices
Employs a two-phase AI workflow: API Generation → Execution → Analysis. Focuses on performance optimizations (token caching, parallel calls, query merging) and comprehensive error handling for partial failures, JSON parsing issues, and API recovery.

## External Dependencies
**AI Integration**: Anthropic SDK (`@anthropic-ai/sdk`).
**Database**: Neon serverless PostgreSQL (`@neondatabase/serverless`).
**UI Component Libraries**: Radix UI, shadcn/ui, Lucide React.
**Development Tools**: Replit-specific Vite plugins (cartographer, dev-banner, runtime-error-modal), TSX, ESbuild.
**Utility Libraries**: date-fns, class-variance-authority, clsx, cmdk.