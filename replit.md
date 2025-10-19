# Agentic AI SD-WAN Controller Prototype

## Overview
This project is an enterprise network management platform that integrates Palo Alto Networks' Strata Cloud Manager with AI-powered multi-vendor LAN device management. Its primary purpose is to enable zero-touch provisioning of network infrastructure (switches, access points) across multiple branch locations. The platform uses agentic AI to automatically detect, identify, and integrate devices from various vendors (Ruckus, Meraki, Aruba) into the SD-WAN ecosystem. It provides real-time network topology visibility, device health monitoring, automated API workflow execution, and degraded experience detection in distributed enterprise environments.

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