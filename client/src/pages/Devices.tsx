import { useState } from "react";
import { DeviceTable } from "@/components/DeviceTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search } from "lucide-react";

export default function Devices() {
  const [searchQuery, setSearchQuery] = useState("");

  const mockDevices = [
    {
      id: "1",
      serialNumber: "RK-AP-001-SC",
      vendor: "Ruckus",
      deviceType: "Access Point",
      location: "Santa Clara - Floor 2",
      status: "online" as const,
      ipAddress: "10.0.2.15",
    },
    {
      id: "2",
      serialNumber: "RK-SW-002-SC",
      vendor: "Ruckus",
      deviceType: "Switch",
      location: "Santa Clara - Floor 1",
      status: "online" as const,
      ipAddress: "10.0.1.10",
    },
    {
      id: "3",
      serialNumber: "RK-AP-003-SC",
      vendor: "Ruckus",
      deviceType: "Access Point",
      location: "Santa Clara - Floor 3",
      status: "pending" as const,
    },
    {
      id: "4",
      serialNumber: "RK-AP-004-NY",
      vendor: "Ruckus",
      deviceType: "Access Point",
      location: "New York - Floor 1",
      status: "online" as const,
      ipAddress: "10.1.2.20",
    },
    {
      id: "5",
      serialNumber: "RK-SW-005-NY",
      vendor: "Ruckus",
      deviceType: "Switch",
      location: "New York - Floor 1",
      status: "offline" as const,
      ipAddress: "10.1.1.10",
    },
  ];

  const filteredDevices = mockDevices.filter(
    (device) =>
      device.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.vendor.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">
            LAN Devices
          </h1>
          <p className="text-muted-foreground">
            Manage and monitor all LAN infrastructure devices
          </p>
        </div>
        <Button data-testid="button-add-device">
          <Plus className="h-4 w-4 mr-2" />
          Add Device
        </Button>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search devices..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-devices"
          />
        </div>
      </div>

      <DeviceTable devices={filteredDevices} />
    </div>
  );
}
