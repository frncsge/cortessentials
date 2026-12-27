import { LuClock3, LuTrash2 } from "react-icons/lu";
import StatusBadge from "./StatusBadge";
import type { Service } from "../types/serviceType";
import { formatDuration } from "../utils/time";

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
  return (
    <div className="card p-4 flex flex-col lg:flex-row justify-between gap-4">
      <div className={`space-y-1 ${service.is_active ? "" : "opacity-65"}`}>
        <div className="flex items-center gap-2">
          <h2 className="font-medium">{service.name}</h2>
          <StatusBadge status={service.is_active ? "active" : "hidden"} />
        </div>
        <span className="flex items-center gap-1 text-muted text-sm">
          <LuClock3 size={15} /> {formatDuration(service.duration_minutes)}
        </span>
      </div>

      <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0">
        <span
          className={`text-subheading font-medium ${service.is_active ? "" : "opacity-65"}`}
        >
          ₱{service.price}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleActive(service)}
            className="btn-outline text-xs hover:bg-hover-subtle! hover:text-dark!"
          >
            {service.is_active ? "Hide" : "Activate"}
          </button>
          <button
            type="button"
            onClick={() => onEdit(service)}
            className="btn-outline text-xs"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(service)}
            aria-label={`Delete ${service.name}`}
            title="Delete"
            className="btn-outline text-xs hover:bg-danger-subtle! text-danger! border-danger-border!"
          >
            <LuTrash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
