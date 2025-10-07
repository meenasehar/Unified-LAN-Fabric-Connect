# Design Guidelines: Agentic AI SD-WAN Controller Prototype

## Design Approach: Enterprise Design System

**Selected Framework**: Material Design 3 with enterprise customization
**Justification**: This is a utility-focused, information-dense network management platform requiring proven patterns for dashboards, data visualization, and complex workflows. The design prioritizes clarity, efficiency, and professional credibility for network administrators.

## Core Design Elements

### A. Color Palette

**Dark Mode Primary** (Palo Alto Networks Brand Integration):
- Primary: 10 85% 50% (Palo Alto Red-Orange)
- Primary Container: 10 80% 25%
- Secondary: 200 15% 40% (Professional Blue-Gray)
- Surface: 220 15% 12%
- Surface Variant: 220 10% 18%
- Background: 220 15% 8%
- Error: 0 80% 55%
- Success: 140 60% 45%

**Light Mode** (if needed):
- Primary: 10 85% 45%
- Surface: 220 15% 98%
- Background: 0 0% 100%

**Data Visualization Colors**:
- Device Online: 140 60% 50%
- Device Offline: 0 70% 50%
- Processing: 45 95% 55%
- Vendor Ruckus: 280 70% 55%

### B. Typography

**Font Families**:
- Primary: 'Inter' (Google Fonts) - UI elements, body text
- Monospace: 'JetBrains Mono' - API logs, code snippets, device IDs

**Type Scale**:
- Display (Dashboard Headers): text-4xl font-bold (2.25rem)
- H1 (Section Titles): text-2xl font-semibold (1.5rem)
- H2 (Card Headers): text-lg font-semibold (1.125rem)
- Body: text-sm font-normal (0.875rem)
- Caption (Metadata): text-xs font-normal (0.75rem)
- Code/Logs: font-mono text-xs

### C. Layout System

**Spacing Primitives**: Use Tailwind units of 2, 4, 6, 8, 12, 16
- Component padding: p-4 or p-6
- Section spacing: space-y-6 or space-y-8
- Card gaps: gap-4
- Dashboard grid gaps: gap-6

**Grid Structure**:
- Main layout: Sidebar (16rem fixed) + Main content (flex-1)
- Dashboard cards: grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3
- Metrics row: grid grid-cols-2 md:grid-cols-4

### D. Component Library

**Navigation**:
- Fixed sidebar with Palo Alto Networks logo, main navigation items with icons
- Top bar: breadcrumbs, user profile, notifications
- Active state: border-l-4 border-primary with bg-primary/10

**Dashboard Components**:
- Metric Cards: Elevated cards (shadow-lg) with large numbers, icons, trend indicators
- Device Status Table: Striped rows, status badges, action buttons
- Network Topology Viewer: Canvas-based visualization with nodes and connections
- AI Agent Activity Panel: Real-time log stream with syntax highlighting

**Data Display**:
- Tables: Compact, sortable headers, zebra striping, row hover states
- Status Badges: Rounded-full px-3 py-1 text-xs with semantic colors
- Progress Indicators: Linear progress bars for API execution steps
- Code Blocks: Dark background panels with syntax highlighting

**Interactive Elements**:
- Primary Actions: bg-primary hover:bg-primary/90 rounded-lg px-6 py-2.5
- Secondary Actions: border border-primary/50 hover:bg-primary/10
- Natural Language Input: Prominent search bar with AI sparkle icon, autocomplete suggestions
- Device Onboarding Modal: Multi-step wizard with progress indicator

**Feedback & Status**:
- Toast Notifications: Top-right positioned, auto-dismiss
- Loading States: Skeleton screens for data loading, shimmer effects
- Error States: Inline validation, error summaries with retry actions

### E. Visual Patterns

**Card Design**:
- Elevated surfaces: bg-surface rounded-xl border border-white/5
- Subtle shadows: shadow-lg shadow-black/20
- Inner content padding: p-6

**Data Visualization**:
- Charts: Use Chart.js or Recharts with brand color palette
- Network Diagram: D3.js force-directed graph with node clustering
- Timeline View: Vertical timeline for API execution steps

**Animation Guidelines**:
- Page transitions: Minimal, fade-in only
- Data updates: Subtle pulse animation for new entries
- Loading: Spinner for async operations
- Avoid: Heavy animations, parallax, decorative motion

## Layout Specifications

### Main Dashboard View
1. **Top Navigation Bar** (h-16): Logo, breadcrumbs, search, user menu
2. **Sidebar** (w-64): Collapsible navigation with sections: Overview, Devices, AI Agent, API Logs, Settings
3. **Main Content Area**: 
   - Hero Metrics Row: 4 cards showing Active Devices, Pending Tasks, API Success Rate, AI Agent Status
   - Network Topology Panel: Interactive visualization of SD-WAN + LAN infrastructure
   - Recent Activity Feed: Scrollable log of AI agent actions and API calls
   - Device Onboarding Section: Natural language prompt input with quick action buttons

### AI Agent Interaction Panel
- Natural language input field (prominent, w-full with AI icon)
- Suggested prompts as chips below input
- Agent reasoning display: Step-by-step breakdown with expandable details
- API execution timeline with status indicators
- Results panel showing device onboarding confirmation

### Device Management View
- Filters sidebar: Vendor, status, location
- Device grid/list toggle
- Bulk action toolbar
- Device detail modal: Full specs, health metrics, API call history

## Accessibility & Responsiveness

- High contrast mode support with WCAG AAA compliance
- Keyboard navigation for all interactive elements
- Responsive breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)
- Mobile: Stack dashboard cards, collapsible sidebar
- Screen reader labels for all data visualizations

## Images

**Logo & Branding**:
- Palo Alto Networks logo in sidebar (160x40px, SVG preferred)
- Strata Cloud Manager wordmark in header

**No Hero Image**: This is a dashboard application - focus on data density and immediate utility rather than marketing imagery

**Icon Library**: Material Icons via CDN for consistent iconography throughout the interface