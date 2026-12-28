import type { Service } from "../types/serviceType";
import { formatDuration } from "../utils/time";
import DetailCard from "./DetailCard";
import DetailRow from "./DetailRow";
import { buildServiceActionItems } from "./serviceActions";
import StatusBadge from "./StatusBadge";

type AdminServiceCardProps = {
  service: Service;
  onEdit: (service: Service) => void;
  onToggleActive: (service: Service) => void;
  onDelete: (service: Service) => void;
};

export default function AdminServiceCard({
  service,
  onEdit,
  onToggleActive,
  onDelete,
}: AdminServiceCardProps) {
  const actionItems = buildServiceActionItems({
    service,
    onEdit,
    onToggleActive,
    onDelete,
  });

  return (
    <DetailCard
      title={service.name}
      status={<StatusBadge status={service.is_active ? "active" : "hidden"} />}
      actionMenu={{
        ariaLabel: `Actions for ${service.name}`,
        items: actionItems,
      }}
    >
      <DetailRow
        label="Duration"
        className="px-4 py-2.5"
        valueClassName="text-secondary tabular-nums"
      >
        {formatDuration(service.duration_minutes)}
      </DetailRow>

      <DetailRow
        label="Price"
        className="px-4 py-2.5"
        valueClassName="text-secondary tabular-nums"
      >
        ₱{service.price}
      </DetailRow>
    </DetailCard>
  );
}
