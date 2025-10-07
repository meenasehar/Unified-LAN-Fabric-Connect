import { DeviceStatusBadge } from "../DeviceStatusBadge";

export default function DeviceStatusBadgeExample() {
  return (
    <div className="p-6 flex gap-2 flex-wrap">
      <DeviceStatusBadge status="online" testId="badge-online" />
      <DeviceStatusBadge status="offline" testId="badge-offline" />
      <DeviceStatusBadge status="pending" testId="badge-pending" />
      <DeviceStatusBadge status="error" testId="badge-error" />
    </div>
  );
}
