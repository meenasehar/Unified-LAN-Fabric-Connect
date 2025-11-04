import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X, Laptop, Smartphone, Printer, Camera, Cpu, Wifi, Clock, HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useMemo } from "react";

interface ClientInfo {
  id: string;
  hostname: string;
  mac: string;
  ip: string;
  manufacturer: string;
  signalStrength: number;
  connectedTime: string;
  dataUsage: string;
  vlan: number;
  ssid: string;
}

interface ClientDetailsSidebarProps {
  clientType: string;
  apId: string;
  apName: string;
  clientCount: number;
  onClose: () => void;
}

export function ClientDetailsSidebar({ clientType, apId, apName, clientCount, onClose }: ClientDetailsSidebarProps) {
  const getClientIcon = (type: string) => {
    switch (type) {
      case "laptop": return Laptop;
      case "phone": return Smartphone;
      case "printer": return Printer;
      case "camera": return Camera;
      case "iot": return Cpu;
      default: return Laptop;
    }
  };

  const getClientTypeLabel = (type: string) => {
    switch (type) {
      case "laptop": return "Laptops";
      case "phone": return "Smartphones";
      case "printer": return "Printers";
      case "camera": return "IP Cameras";
      case "iot": return "IoT Devices";
      default: return type;
    }
  };

  // Generate realistic client data based on device type
  const generateClientData = (type: string, count: number): ClientInfo[] => {
    const manufacturers = {
      laptop: ["Apple", "Dell", "HP", "Lenovo", "Microsoft", "Asus", "Acer", "MSI", "Razer", "LG"],
      phone: ["Apple", "Samsung", "Google", "OnePlus", "Xiaomi", "Motorola", "Nokia", "Oppo", "Realme", "Sony"],
      printer: ["HP", "Canon", "Epson", "Brother", "Xerox", "Ricoh", "Lexmark", "Kyocera"],
      camera: ["Hikvision", "Axis", "Dahua", "Hanwha", "Uniview", "Bosch", "Vivotek", "Avigilon"],
      iot: ["Amazon", "Google", "Philips", "Nest", "Ring", "TP-Link", "Sonos", "Wyze", "Lutron", "Ecobee"],
    };

    const hostnamePrefixes = {
      laptop: ["MacBook", "ThinkPad", "Latitude", "Surface", "Pavilion", "EliteBook", "Inspiron", "Vostro", "ZenBook", "Swift"],
      phone: ["iPhone", "Galaxy", "Pixel", "OnePlus", "Mi", "Moto", "Nokia", "Reno", "Nord", "Xperia"],
      printer: ["LaserJet", "Pixma", "EcoTank", "MFC", "WorkCentre", "Phaser", "OfficeJet", "ImageRunner"],
      camera: ["IPCam", "AxisCam", "SecCam", "ViewCam", "NetCam", "DomeCam", "BulletCam", "PTZCam"],
      iot: ["Echo", "Nest", "Hue", "Ring", "SmartHub", "HomePod", "Chromecast", "WyzeCam", "SmartLock", "Thermostat"],
    };

    const mfr = manufacturers[type as keyof typeof manufacturers] || ["Unknown"];
    const prefixes = hostnamePrefixes[type as keyof typeof hostnamePrefixes] || ["Device"];

    return Array.from({ length: count }, (_, i) => {
      const randomMfr = mfr[Math.floor(Math.random() * mfr.length)];
      const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
      const macOctets = Array.from({ length: 6 }, () => 
        Math.floor(Math.random() * 256).toString(16).padStart(2, '0')
      ).join(':');
      const ip = `192.168.1.${100 + i}`;
      
      // Generate realistic signal strength (-40 to -80 dBm)
      const signalStrength = -40 - Math.floor(Math.random() * 40);
      
      // Generate connection time (minutes to days)
      const connectedMinutes = Math.floor(Math.random() * 10080); // Up to 7 days
      const connectedTime = connectedMinutes < 60 
        ? `${connectedMinutes}m`
        : connectedMinutes < 1440
        ? `${Math.floor(connectedMinutes / 60)}h`
        : `${Math.floor(connectedMinutes / 1440)}d`;
      
      // Generate data usage
      const dataUsageMB = type === "camera" 
        ? Math.floor(Math.random() * 5000) + 1000  // Cameras use more data
        : type === "laptop"
        ? Math.floor(Math.random() * 2000) + 200
        : Math.floor(Math.random() * 500) + 50;
      
      const dataUsage = dataUsageMB < 1024
        ? `${dataUsageMB} MB`
        : `${(dataUsageMB / 1024).toFixed(1)} GB`;

      // Realistic SSID and VLAN assignments
      let ssid: string;
      let vlan: number;
      
      if (type === "camera") {
        ssid = "SecurityCams";
        vlan = 30;
      } else if (type === "iot") {
        ssid = "SmartHome";
        vlan = 40;
      } else if (type === "printer") {
        ssid = "Corporate";
        vlan = 10;
      } else if (type === "phone") {
        // Most smartphones connect to guest network
        const isGuest = Math.random() > 0.3; // 70% guest, 30% corporate
        ssid = isGuest ? "Guest-WiFi" : "Corporate";
        vlan = isGuest ? 20 : 10;
      } else {
        // Laptops - mix of corporate and guest
        const isGuest = Math.random() > 0.7; // 30% guest, 70% corporate
        ssid = isGuest ? "Guest-WiFi" : "Corporate";
        vlan = isGuest ? 20 : 10;
      }

      return {
        id: `client-${type}-${i}`,
        hostname: `${randomPrefix}-${String(i + 1).padStart(3, '0')}`,
        mac: macOctets.toUpperCase(),
        ip,
        manufacturer: randomMfr,
        signalStrength,
        connectedTime,
        dataUsage,
        vlan,
        ssid,
      };
    });
  };

  const clients = useMemo(
    () => generateClientData(clientType, clientCount),
    [clientType, clientCount, apId]
  );

  const Icon = getClientIcon(clientType);

  const getSignalColor = (rssi: number) => {
    if (rssi >= -60) return "text-chart-1"; // Excellent
    if (rssi >= -70) return "text-chart-2"; // Good
    if (rssi >= -80) return "text-chart-3"; // Fair
    return "text-destructive"; // Poor
  };

  const getSignalLabel = (rssi: number) => {
    if (rssi >= -60) return "Excellent";
    if (rssi >= -70) return "Good";
    if (rssi >= -80) return "Fair";
    return "Poor";
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    }
  };

  return (
    <div 
      className="h-full w-96 bg-card border-l border-border overflow-y-auto"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      data-testid="client-details-sidebar"
    >
      <div className="sticky top-0 bg-card border-b border-border p-3 flex items-center justify-between z-10">
        <div className="flex items-center gap-2 flex-1">
          <Icon className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-base font-semibold">{getClientTypeLabel(clientType)}</h2>
            <p className="text-xs text-muted-foreground">{apName} • {clients.length} connected</p>
          </div>
        </div>
        <Button 
          size="icon" 
          variant="ghost" 
          onClick={onClose}
          data-testid="button-close-client-sidebar"
          className="h-7 w-7"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="p-3 space-y-2">
        {clients.map((client) => (
          <Card key={client.id} className="p-3 hover-elevate cursor-pointer transition-all duration-200" data-testid={`client-card-${client.id}`}>
            <div className="space-y-2">
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold truncate">{client.hostname}</h3>
                  <p className="text-xs text-muted-foreground">{client.manufacturer}</p>
                </div>
                <Badge variant="outline" className="text-xs h-5 shrink-0">
                  VLAN {client.vlan}
                </Badge>
              </div>

              <Separator />

              {/* Network Info */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-muted-foreground mb-0.5">MAC Address</p>
                  <p className="font-mono text-[10px] font-medium">{client.mac}</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-0.5">IP Address</p>
                  <p className="font-mono text-[10px] font-medium">{client.ip}</p>
                </div>
              </div>

              {/* Signal & Connection */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <Wifi className={`h-3.5 w-3.5 ${getSignalColor(client.signalStrength)}`} />
                  <div>
                    <p className="text-muted-foreground text-[10px]">Signal</p>
                    <p className={`font-semibold ${getSignalColor(client.signalStrength)}`}>
                      {getSignalLabel(client.signalStrength)}
                    </p>
                    <p className="text-[9px] text-muted-foreground">{client.signalStrength} dBm</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <p className="text-muted-foreground text-[10px]">Connected</p>
                    <p className="font-semibold">{client.connectedTime}</p>
                  </div>
                </div>
              </div>

              {/* Data Usage & SSID */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <HardDrive className="h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <p className="text-muted-foreground text-[10px]">Data Usage</p>
                    <p className="font-semibold">{client.dataUsage}</p>
                  </div>
                </div>
                <div>
                  <p className="text-muted-foreground text-[10px] mb-0.5">SSID</p>
                  <Badge variant="secondary" className="text-[10px] h-4 px-1.5">
                    {client.ssid}
                  </Badge>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
