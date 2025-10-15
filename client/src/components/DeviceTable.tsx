import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DeviceStatusBadge } from "./DeviceStatusBadge";
import { Button } from "@/components/ui/button";
import { MoreVertical } from "lucide-react";

interface Device {
  id: string;
  serialNumber: string;
  vendor: string;
  deviceType: string;
  location: string;
  branchSite: string;
  status: "online" | "offline" | "pending" | "error";
  ipAddress?: string;
}

interface DeviceTableProps {
  devices: Device[];
}

export function DeviceTable({ devices }: DeviceTableProps) {
  return (
    <div className="rounded-md border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Serial Number</TableHead>
            <TableHead>Vendor</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Branch Site</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>IP Address</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {devices.map((device) => (
            <TableRow key={device.id} data-testid={`row-device-${device.id}`}>
              <TableCell className="font-mono text-sm">
                {device.serialNumber}
              </TableCell>
              <TableCell>{device.vendor}</TableCell>
              <TableCell>{device.deviceType}</TableCell>
              <TableCell>{device.branchSite}</TableCell>
              <TableCell>{device.location}</TableCell>
              <TableCell className="font-mono text-sm">
                {device.ipAddress || "—"}
              </TableCell>
              <TableCell>
                <DeviceStatusBadge
                  status={device.status}
                  testId={`status-${device.id}`}
                />
              </TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="icon"
                  data-testid={`button-actions-${device.id}`}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
