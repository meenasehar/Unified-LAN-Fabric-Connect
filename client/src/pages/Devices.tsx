import { useState } from "react";
import { DeviceTable } from "@/components/DeviceTable";
import { DeviceFilter, type Filter } from "@/components/DeviceFilter";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function Devices() {
  const [filters, setFilters] = useState<Filter[]>([]);

  const mockDevices = [
    {
      id: "1",
      serialNumber: "RK-AP-001-SC",
      vendor: "Ruckus",
      deviceType: "Access Point",
      branchSite: "Santa Clara",
      location: "Santa Clara - Floor 2",
      status: "online" as const,
      ipAddress: "10.0.2.15",
    },
    {
      id: "2",
      serialNumber: "RK-SW-002-SC",
      vendor: "Ruckus",
      deviceType: "Switch",
      branchSite: "Santa Clara",
      location: "Santa Clara - Floor 1",
      status: "online" as const,
      ipAddress: "10.0.1.10",
    },
    {
      id: "3",
      serialNumber: "RK-AP-003-SC",
      vendor: "Ruckus",
      deviceType: "Access Point",
      branchSite: "Santa Clara",
      location: "Santa Clara - Floor 3",
      status: "pending" as const,
    },
    {
      id: "4",
      serialNumber: "RK-AP-004-NY",
      vendor: "Ruckus",
      deviceType: "Access Point",
      branchSite: "New York",
      location: "New York - Floor 1",
      status: "online" as const,
      ipAddress: "10.1.2.20",
    },
    {
      id: "5",
      serialNumber: "RK-SW-005-NY",
      vendor: "Ruckus",
      deviceType: "Switch",
      branchSite: "New York",
      location: "New York - Floor 1",
      status: "offline" as const,
      ipAddress: "10.1.1.10",
    },
    {
      id: "6",
      serialNumber: "MR-AP-001-TOK",
      vendor: "Meraki",
      deviceType: "Access Point",
      branchSite: "Tokyo",
      location: "Tokyo - Floor 1",
      status: "online" as const,
      ipAddress: "10.3.1.20",
    },
    {
      id: "7",
      serialNumber: "AR-SW-001-LON",
      vendor: "Aruba",
      deviceType: "Switch",
      branchSite: "London",
      location: "London - Floor 1",
      status: "online" as const,
      ipAddress: "10.4.1.10",
    },
  ];

  const handleAddFilter = (filter: Omit<Filter, "id">) => {
    const newFilter: Filter = {
      ...filter,
      id: Math.random().toString(36).substr(2, 9),
    };
    setFilters([...filters, newFilter]);
  };

  const handleRemoveFilter = (id: string) => {
    setFilters(filters.filter((f) => f.id !== id));
  };

  const filteredDevices = mockDevices.filter((device) => {
    if (filters.length === 0) return true;
    
    return filters.every((filter) => {
      const deviceValue = device[filter.field as keyof typeof device]?.toString().toLowerCase() || "";
      return deviceValue.includes(filter.value.toLowerCase());
    });
  });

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

      <DeviceFilter
        filters={filters}
        onAddFilter={handleAddFilter}
        onRemoveFilter={handleRemoveFilter}
      />

      <DeviceTable devices={filteredDevices} />
    </div>
  );
}
