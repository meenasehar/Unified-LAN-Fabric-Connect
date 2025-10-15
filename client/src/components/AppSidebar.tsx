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
  SidebarHeader,
} from "@/components/ui/sidebar";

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

const quickAccessIcons = [
  { icon: Star, label: "Favorites" },
  { icon: Bell, label: "Notifications" },
  { icon: HelpCircle, label: "Help" },
  { icon: User, label: "Profile" },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-md bg-primary flex items-center justify-center">
            <Network className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-sidebar-foreground">
              LAN Fabric Connect
            </span>
            <span className="text-xs text-muted-foreground">Palo Alto Networks</span>
          </div>
        </div>
      </SidebarHeader>

      <div className="flex flex-col p-2 border-b border-sidebar-border">
        <button className="flex items-center gap-2 p-2 hover:bg-sidebar-accent rounded-md">
          <Search className="h-4 w-4 text-sidebar-foreground" />
        </button>
        <button className="flex items-center gap-2 p-2 hover:bg-sidebar-accent rounded-md">
          <MapPin className="h-4 w-4 text-sidebar-foreground" />
        </button>
        <button className="flex items-center gap-2 p-2 hover:bg-sidebar-accent rounded-md">
          <Activity className="h-4 w-4 text-sidebar-foreground" />
        </button>
        <button className="flex items-center gap-2 p-2 hover:bg-sidebar-accent rounded-md">
          <FileText className="h-4 w-4 text-sidebar-foreground" />
        </button>
        <button className="flex items-center gap-2 p-2 hover:bg-sidebar-accent rounded-md">
          <Cloud className="h-4 w-4 text-sidebar-foreground" />
        </button>
      </div>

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
                          <Link href={item.url}>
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

      <div className="mt-auto p-2 border-t border-sidebar-border">
        <div className="flex items-center justify-around">
          {quickAccessIcons.map((item) => (
            <button
              key={item.label}
              className="p-2 hover:bg-sidebar-accent rounded-md"
              title={item.label}
            >
              <item.icon className="h-4 w-4 text-sidebar-foreground" />
            </button>
          ))}
        </div>
      </div>
    </Sidebar>
  );
}
