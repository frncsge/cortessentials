import type { Service } from "../types/serviceType";
import { formatDuration } from "../utils/time";
import DataTable, { type DataTableColumn } from "./DataTable";
import { buildServiceActionItems } from "./serviceActions";
import StatusBadge from "./StatusBadge";

type ServicesTableProps = {
  services: Service[];
  onEdit: (service: Service) => void;
  onToggleActive: (service: Service) => void;
  onDelete: (service: Service) => void;
};

const serviceColumns: DataTableColumn<Service>[] = [
  {
    key: "service",
    header: "Service",
    render: (service) => (
      <p
        className="font-medium text-dark truncate max-w-80"
        title={service.name}
      >
        {service.name}
      </p>
    ),
  },
  {
    key: "duration",
    header: "Duration",
    cellClassName: "whitespace-nowrap tabular-nums",
    render: (service) => (
      <span className="text-secondary">
        {formatDuration(service.duration_minutes)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    cellClassName: "whitespace-nowrap",
    render: (service) => (
      <StatusBadge status={service.is_active ? "active" : "hidden"} />
    ),
  },
  {
    key: "price",
    header: "Price",
    align: "right",
    cellClassName: "whitespace-nowrap tabular-nums",
    render: (service) => <span className="text-secondary">₱{service.price}</span>,
  },
];

export default function ServicesTable({
  services,
  onEdit,
  onToggleActive,
  onDelete,
}: ServicesTableProps) {
  return (
    <DataTable
      columns={serviceColumns}
      rows={services}
      getRowKey={(service) => service.id}
      getRowActions={(service) => ({
        ariaLabel: `Actions for ${service.name}`,
        items: buildServiceActionItems({
          service,
          onEdit,
          onToggleActive,
          onDelete,
        }),
      })}
    />
  );
}
