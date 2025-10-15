import { Link, useLocation } from "wouter";
import {
  Network,
  Cpu,
  Settings as SettingsIcon,
  LayoutDashboard,
  Search,
  MapPin,
  Activity,
  FileText,
  ChevronRight,
  Star,
  Cloud,
  Bell,
  HelpCircle,
  User,
  Target,
  Monitor,
  Binoculars,
  MousePointerClick,
  type LucideIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { PaloAltoLogo } from "./PaloAltoLogo";
import { ConfigurationIcon } from "./ConfigurationIcon";

const sidebarSections = [
  {
    label: "CONFIGURATION",
    items: [
      { title: "App Acceleration", url: "#", disabled: true },
      { title: "ZTNA Connector", url: "#", disabled: true },
      { title: "Privileged Remote Access", url: "#", disabled: true },
      { title: "Colo Connect", url: "#", disabled: true },
      { title: "IoT Policy Recommendation", url: "#", disabled: true },
      { title: "Prisma Access Upgrades", url: "#", disabled: true },
      { title: "Agent Security", url: "#", disabled: true },
    ],
  },
  {
    label: "PRISMA ACCESS AGENT",
    items: [
      { title: "Endpoint Management", url: "#", disabled: true },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { title: "Push Config", url: "#", disabled: true },
      { title: "Push Status", url: "#", disabled: true },
      { title: "Config Version Snapshots", url: "#", disabled: true },
    ],
  },
  {
    label: "POSTURE",
    items: [
      { title: "Settings", url: "#", disabled: true },
      { title: "Config Cleanup", url: "#", disabled: true },
      { title: "Policy Optimizer", url: "#", disabled: true },
      { title: "Policy Analyzer", url: "#", disabled: true },
    ],
  },
  {
    label: "PRISMA SD-WAN",
    items: [
      { title: "Branch Sites", url: "#", disabled: true },
      { title: "Data Centers", url: "#", disabled: true },
      { title: "LAN Fabric Connect", url: "/" },
      { title: "ION Devices", url: "#", disabled: true },
      { title: "Policies", url: "#", disabled: true },
      { title: "Resources", url: "#", disabled: true, hasIcon: true },
      { title: "CloudBlades", url: "#", disabled: true },
    ],
  },
];

const iconNavItems = [
  { icon: Search, label: "Search", hasChevron: false },
  { icon: Target, label: "Target", hasChevron: false },
  { icon: Activity, label: "Analytics", hasChevron: true },
  { icon: Monitor, label: "Monitors", hasChevron: true },
  { icon: Bell, label: "Alerts", hasChevron: true },
  { icon: Binoculars, label: "Discovery", hasChevron: false },
];

interface IconPanelProps {
  isMenuPanelOpen: boolean;
  onToggleMenuPanel: () => void;
}

export function IconPanel({ isMenuPanelOpen, onToggleMenuPanel }: IconPanelProps) {
  return (
    <div className="w-16 bg-sidebar border-r border-sidebar-border flex flex-col h-screen relative z-50">
      {/* Logo at top */}
      <div className="h-16 flex items-center justify-center border-b border-sidebar-border">
        <PaloAltoLogo className="h-8 w-8 text-[#E8B647]" />
      </div>

      {/* Configuration button - toggles menu panel */}
      <div className="pt-4 px-2">
        <button
          onClick={onToggleMenuPanel}
          className={`flex items-center justify-center h-12 w-full hover-elevate active-elevate-2 rounded-md relative ${
            isMenuPanelOpen ? 'bg-sidebar-accent' : ''
          }`}
          data-testid="icon-nav-configuration"
        >
          <ConfigurationIcon className="h-5 w-5 text-muted-foreground" />
          <ChevronRight className="h-3 w-3 absolute right-1 text-muted-foreground" />
        </button>
      </div>

      {/* Icon navigation items */}
      <div className="flex-1 flex flex-col py-4 gap-2">
        {iconNavItems.map((item) => (
          <button
            key={item.label}
            className="flex items-center justify-center h-12 hover-elevate active-elevate-2 mx-2 rounded-md relative"
            data-testid={`icon-nav-${item.label.toLowerCase()}`}
          >
            <item.icon className="h-5 w-5 text-sidebar-foreground" />
            {item.hasChevron && (
              <ChevronRight className="h-3 w-3 text-muted-foreground absolute right-1" />
            )}
          </button>
        ))}
      </div>

      {/* Active LAN Fabric Connect indicator */}
      <div className="mb-4">
        <Link href="/">
          <div className="mx-2 h-12 bg-[#E8B647]/20 hover-elevate active-elevate-2 rounded-md flex items-center justify-center relative border border-[#E8B647]/40">
            <PaloAltoLogo className="h-5 w-5 text-[#E8B647]" />
            <ChevronRight className="h-3 w-3 text-[#E8B647] absolute right-1" />
          </div>
        </Link>
      </div>

      {/* Settings at bottom */}
      <div className="border-t border-sidebar-border p-2">
        <button
          className="flex items-center justify-center h-12 w-full hover-elevate active-elevate-2 rounded-md relative"
          data-testid="icon-nav-settings"
        >
          <SettingsIcon className="h-5 w-5 text-sidebar-foreground" />
          <ChevronRight className="h-3 w-3 text-muted-foreground absolute right-1" />
        </button>
      </div>
    </div>
  );
}

interface AppSidebarProps {
  onCloseMenu?: () => void;
}

export function AppSidebar({ onCloseMenu }: AppSidebarProps) {
  const [location] = useLocation();

  const handleMenuItemClick = () => {
    if (onCloseMenu) {
      onCloseMenu();
    }
  };

  return (
    <Sidebar collapsible="none">
      <SidebarContent>
        {sidebarSections.map((section) => (
          <SidebarGroup key={section.label}>
            <SidebarGroupLabel className="text-xs font-semibold text-sidebar-foreground px-3 py-2">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const isActive = location === item.url;
                  const Icon = ('icon' in item ? item.icon : undefined) as LucideIcon | undefined;
                  
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild={!item.disabled}
                        isActive={isActive}
                        disabled={item.disabled}
                        data-testid={item.disabled ? undefined : `link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                        className={item.disabled ? "opacity-60" : ""}
                      >
                        {item.disabled ? (
                          <div className="flex items-center justify-between w-full">
                            <span>{item.title}</span>
                            {'hasIcon' in item && item.hasIcon && <Star className="h-3 w-3" />}
                          </div>
                        ) : (
                          <Link href={item.url} onClick={handleMenuItemClick}>
                            <div className="flex items-center gap-2">
                              {Icon && <Icon className="h-4 w-4" />}
                              <span>{item.title}</span>
                            </div>
                          </Link>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
