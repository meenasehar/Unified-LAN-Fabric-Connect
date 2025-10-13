import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin } from "lucide-react";

interface BranchSite {
  id: string;
  name: string;
  location: { lat: number; lng: number };
  switches: number;
  accessPoints: number;
  status: "healthy" | "degraded" | "critical";
  incidents: number;
}

const branchSites: BranchSite[] = [
  { id: "1", name: "Santa Clara", location: { lat: 37.3541, lng: -121.9552 }, switches: 5, accessPoints: 12, status: "healthy", incidents: 0 },
  { id: "2", name: "New York", location: { lat: 40.7128, lng: -74.0060 }, switches: 8, accessPoints: 18, status: "healthy", incidents: 0 },
  { id: "3", name: "Austin", location: { lat: 30.2672, lng: -97.7431 }, switches: 4, accessPoints: 10, status: "degraded", incidents: 2 },
  { id: "4", name: "Seattle", location: { lat: 47.6062, lng: -122.3321 }, switches: 6, accessPoints: 14, status: "healthy", incidents: 0 },
  { id: "5", name: "London", location: { lat: 51.5074, lng: -0.1278 }, switches: 7, accessPoints: 15, status: "healthy", incidents: 0 },
  { id: "6", name: "Tokyo", location: { lat: 35.6762, lng: 139.6503 }, switches: 9, accessPoints: 20, status: "critical", incidents: 5 },
  { id: "7", name: "Singapore", location: { lat: 1.3521, lng: 103.8198 }, switches: 5, accessPoints: 11, status: "healthy", incidents: 0 },
  { id: "8", name: "Sydney", location: { lat: -33.8688, lng: 151.2093 }, switches: 4, accessPoints: 9, status: "degraded", incidents: 1 },
  { id: "9", name: "Mumbai", location: { lat: 19.0760, lng: 72.8777 }, switches: 6, accessPoints: 13, status: "healthy", incidents: 0 },
  { id: "10", name: "Frankfurt", location: { lat: 50.1109, lng: 8.6821 }, switches: 5, accessPoints: 12, status: "healthy", incidents: 0 },
];

export function WorldMap() {
  const [hoveredSite, setHoveredSite] = useState<string | null>(null);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy": return "rgb(34, 197, 94)";
      case "degraded": return "rgb(245, 158, 11)";
      case "critical": return "rgb(239, 68, 68)";
      default: return "rgb(156, 163, 175)";
    }
  };

  const latToY = (lat: number) => {
    return ((90 - lat) / 180) * 100;
  };

  const lngToX = (lng: number) => {
    return ((lng + 180) / 360) * 100;
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="relative w-full h-[500px] bg-[#0a1628]">
          <img 
            src="https://upload.wikimedia.org/wikipedia/commons/8/83/Equirectangular_projection_SW.jpg" 
            alt="World Map"
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-transparent to-background/20" />
          
          {branchSites.map((site) => {
            const totalDevices = site.switches + site.accessPoints;
            const x = lngToX(site.location.lng);
            const y = latToY(site.location.lat);
            const isHovered = hoveredSite === site.id;

            return (
              <div
                key={site.id}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-200 cursor-pointer"
                style={{ left: `${x}%`, top: `${y}%` }}
                onMouseEnter={() => setHoveredSite(site.id)}
                onMouseLeave={() => setHoveredSite(null)}
                data-testid={`map-site-${site.id}`}
              >
                <div className="relative">
                  <div
                    className={`rounded-full flex items-center justify-center transition-all duration-200 ${
                      isHovered ? "scale-125" : "scale-100"
                    }`}
                    style={{
                      width: "44px",
                      height: "44px",
                      backgroundColor: getStatusColor(site.status),
                    }}
                  >
                    <MapPin className="h-6 w-6 text-white" />
                  </div>
                  
                  {site.incidents > 0 && (
                    <div className="absolute -top-1 -right-1 h-5 w-5 bg-destructive rounded-full flex items-center justify-center border-2 border-background">
                      <span className="text-[10px] font-bold text-white">{site.incidents}</span>
                    </div>
                  )}

                  {isHovered && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 bg-popover border border-popover-border rounded-lg p-3 shadow-xl z-10 whitespace-nowrap">
                      <div className="text-sm font-semibold mb-2">{site.name}</div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between gap-6">
                          <span className="text-muted-foreground">Switches:</span>
                          <span className="font-medium">{site.switches}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-muted-foreground">Access Points:</span>
                          <span className="font-medium">{site.accessPoints}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-muted-foreground">Total:</span>
                          <span className="font-semibold">{totalDevices}</span>
                        </div>
                        {site.incidents > 0 && (
                          <div className="flex justify-between gap-6 pt-1 border-t border-border">
                            <span className="text-destructive">Incidents:</span>
                            <span className="font-semibold text-destructive">{site.incidents}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
