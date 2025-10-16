# LAN Fabric Connect - System Architecture

## Overview
Agentic AI-based Dynamic LAN Integration system that enables natural language troubleshooting for multi-vendor network infrastructure.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              USER INTERACTION                                 │
│                                                                               │
│  User asks: "which networks use passphrase?"                                  │
│             "is the ground floor venue having issues?"                        │
│             "show me all access points"                                       │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND (React + TypeScript)                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐          │
│  │  LanFabricConnect│  │   AiAnalysis     │  │  DeviceData      │          │
│  │      Page        │  │    Display       │  │   Display        │          │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘          │
│           │                     ▲                      ▲                      │
│           │                     │                      │                      │
│           ▼                     │                      │                      │
│  ┌──────────────────────────────────────────────────────────────┐          │
│  │            API Request: POST /api/ai-agent/onboard            │          │
│  │                   { prompt: "user query" }                    │          │
│  └──────────────────────────────────────────────────────────────┘          │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        BACKEND (Express.js + TypeScript)                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ╔═══════════════════════════════════════════════════════════════════════╗  │
│  ║                    PHASE 1: API IDENTIFICATION                         ║  │
│  ╠═══════════════════════════════════════════════════════════════════════╣  │
│  ║                                                                         ║  │
│  ║  1. Claude AI analyzes user query                                      ║  │
│  ║     ↓                                                                   ║  │
│  ║  2. Consults Ruckus API documentation (ruckus-api-docs.ts)             ║  │
│  ║     ↓                                                                   ║  │
│  ║  3. Generates execution plan with API calls:                           ║  │
│  ║     {                                                                   ║  │
│  ║       apiCalls: [                                                       ║  │
│  ║         { endpoint: "POST /wifiNetworks/query", ... },                 ║  │
│  ║         { endpoint: "POST /venues/aps/query", ... }                    ║  │
│  ║       ],                                                                ║  │
│  ║       resultProcessing: "filter by securityProtocol PSK/passphrase"    ║  │
│  ║     }                                                                   ║  │
│  ║                                                                         ║  │
│  ╚═══════════════════════════════════════════════════════════════════════╝  │
│                                      │                                        │
│                                      ▼                                        │
│  ╔═══════════════════════════════════════════════════════════════════════╗  │
│  ║                    API EXECUTION & FILTERING                           ║  │
│  ╠═══════════════════════════════════════════════════════════════════════╣  │
│  ║                                                                         ║  │
│  ║  1. Execute API calls to Ruckus Cloud ──────────────────┐              ║  │
│  ║                                                          │              ║  │
│  ║  2. Detect filtering requirements:                      │              ║  │
│  ║     • Security protocol filtering?                      ▼              ║  │
│  ║     • Venue filtering (with APs)?           ┌────────────────────┐    ║  │
│  ║     • AP network filtering?                 │   Ruckus Cloud API │    ║  │
│  ║                                              │                    │    ║  │
│  ║  3. Apply post-processing filters:          │  • Venues          │    ║  │
│  ║     - Query ALL items (e.g., 25 networks)   │  • Access Points   │    ║  │
│  ║     - Filter by criteria (PSK/passphrase)   │  • Switches        │    ║  │
│  ║     - Result: 21 matching networks          │  • Networks        │    ║  │
│  ║                                              │  • Clients         │    ║  │
│  ║  4. Create structured result with metadata: │  • Events          │    ║  │
│  ║     {                                        └────────────────────┘    ║  │
│  ║       _filteringApplied: true,                       │                 ║  │
│  ║       _filterType: "securityProtocol...",            │                 ║  │
│  ║       _totalNetworksQueried: 25,                     │                 ║  │
│  ║       _matchingNetworks: 21,              ◄──────────┘                 ║  │
│  ║       networks: [...filtered results...]                               ║  │
│  ║     }                                                                   ║  │
│  ║                                                                         ║  │
│  ╚═══════════════════════════════════════════════════════════════════════╝  │
│                                      │                                        │
│                                      ▼                                        │
│  ╔═══════════════════════════════════════════════════════════════════════╗  │
│  ║                    PHASE 2: AI ANALYSIS                                ║  │
│  ╠═══════════════════════════════════════════════════════════════════════╣  │
│  ║                                                                         ║  │
│  ║  1. Send results + filtering context to Claude AI:                     ║  │
│  ║                                                                         ║  │
│  ║     "IMPORTANT FILTERING CONTEXT:                                      ║  │
│  ║      - Backend applied filtering: securityProtocol (PSK/passphrase)    ║  │
│  ║      - Total items queried: 25                                         ║  │
│  ║      - Matching items after filtering: 21                              ║  │
│  ║      - The results below show ONLY filtered items"                     ║  │
│  ║                                                                         ║  │
│  ║     + JSON of filtered results                                         ║  │
│  ║                                                                         ║  │
│  ║  2. Claude generates:                                                  ║  │
│  ║     • SUMMARY: "21 of 25 networks use passphrase-based security"       ║  │
│  ║     • ANALYSIS: Detailed markdown insights with recommendations        ║  │
│  ║                                                                         ║  │
│  ╚═══════════════════════════════════════════════════════════════════════╝  │
│                                      │                                        │
│                                      ▼                                        │
│  ┌──────────────────────────────────────────────────────────────┐          │
│  │                    API Response                               │          │
│  │  {                                                            │          │
│  │    steps: [...execution steps...],                           │          │
│  │    logs: [...activity logs...],                              │          │
│  │    deviceData: {...filtered results...},                     │          │
│  │    summary: "21 of 25 networks use passphrase...",           │          │
│  │    analysis: "## Security Analysis\n..."                     │          │
│  │  }                                                            │          │
│  └──────────────────────────────────────────────────────────────┘          │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND RENDERING                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────┐            │
│  │  1. AI SUMMARY (Prominent Card)                             │            │
│  │     "21 of 25 networks use passphrase-based security"       │            │
│  └─────────────────────────────────────────────────────────────┘            │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────┐            │
│  │  2. AGENT ACTIVITY & API TIMELINE (Side-by-side)            │            │
│  │     • Perception: Analyzing request ✓                       │            │
│  │     • Identify: API endpoint selection ✓                    │            │
│  │     • Execute: API calls in progress ✓                      │            │
│  │     • Analyze: Claude interpreting results ✓                │            │
│  └─────────────────────────────────────────────────────────────┘            │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────┐            │
│  │  3. DEVICE DATA (Filtered Networks)                         │            │
│  │     Header: "Filtered Networks (securityProtocol...)"       │            │
│  │     Badge: "21 networks"                                    │            │
│  │     Summary: "Found 21 network(s) out of 25 total..."      │            │
│  │                                                             │            │
│  │     [Network Card 1: REC-Clients - WPA2Personal]            │            │
│  │     [Network Card 2: Demo-WPA2-DHCP - WPA2Personal]         │            │
│  │     [Network Card 3: Aaron-WPA2 - WPA2Personal]             │            │
│  │     ... (21 cards total)                                    │            │
│  └─────────────────────────────────────────────────────────────┘            │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────┐            │
│  │  4. AI ANALYSIS (Detailed Markdown)                         │            │
│  │     ## Security Analysis                                    │            │
│  │     The majority of networks (21/25) use PSK...             │            │
│  │     ### Recommendations                                     │            │
│  │     - Consider WPA3 migration...                            │            │
│  └─────────────────────────────────────────────────────────────┘            │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Key Components

### 1. Frontend Components
- **LanFabricConnect.tsx** - Main page with AI query interface
- **AiAnalysisDisplay.tsx** - Renders AI summary and detailed analysis (markdown)
- **DeviceDataDisplay.tsx** - Smart display for filtered/structured results
- **ApiExecutionTimeline.tsx** - Shows API execution progress

### 2. Backend Services
- **ai-agent.ts** - Core AI orchestration logic (two-phase architecture)
- **ruckus-api.ts** - Ruckus Cloud API client
- **ruckus-api-docs.ts** - API documentation for Claude's reference

### 3. Filtering Logic (Post-Processing)
- **Security Protocol Filtering**: Queries all networks, filters by PSK/PERSONAL/PASSPHRASE/SAE/WPA2/WPA3
- **Venue Filtering**: Cross-references venues with access points
- **AP Network Filtering**: Matches networks to specific AP's venue/group

### 4. External Integrations
- **Anthropic Claude AI** (claude-3-5-sonnet-20241022)
  - Phase 1: API identification and planning
  - Phase 2: Result analysis and insights
- **Ruckus Cloud API** (api.ruckus.cloud)
  - Venues, Access Points, Switches, Networks, Clients, Events

---

## Data Flow

1. **User Query** → Frontend captures natural language question
2. **Phase 1** → Claude identifies required APIs from documentation
3. **API Execution** → Backend calls Ruckus Cloud APIs
4. **Post-Processing** → Filters results and adds metadata context
5. **Phase 2** → Claude analyzes filtered results with full context
6. **Response** → Returns structured data + AI summary + detailed analysis
7. **Rendering** → Frontend displays with filtering context visible

---

## Filtering Context Feature

**Problem Solved**: Claude was receiving filtered data without knowing filtering was applied, causing incorrect analysis.

**Solution**: Structured result with metadata
```typescript
{
  _filteringApplied: true,
  _filterType: "securityProtocol (PSK/passphrase/pre-shared key)",
  _totalNetworksQueried: 25,
  _matchingNetworks: 21,
  networks: [...filtered items...],
  summary: "Found 21 network(s) with PSK/passphrase security out of 25 total networks"
}
```

This metadata is sent to Claude in the analysis prompt, ensuring accurate AI responses that reflect the filtering applied.

---

## Technology Stack

**Frontend**
- React 18 + TypeScript
- Wouter (routing)
- TanStack Query (state management)
- shadcn/ui + Radix UI (components)
- Tailwind CSS (styling)

**Backend**
- Node.js + Express.js
- TypeScript
- Anthropic SDK (@anthropic-ai/sdk)
- Axios (HTTP client)

**External Services**
- Anthropic Claude API (AI analysis)
- Ruckus Cloud API (network data)
