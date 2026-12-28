import { LuEye, LuEyeOff, LuPencil, LuTrash2 } from "react-icons/lu";
import type { Service } from "../types/serviceType";
import type { ActionMenuItem } from "./ActionMenu";

type BuildServiceActionItemsParams = {
  service: Service;
  onEdit: (service: Service) => void;
  onToggleActive: (service: Service) => void;
  onDelete: (service: Service) => void;
};

export function buildServiceActionItems({
  service,
  onEdit,
  onToggleActive,
  onDelete,
}: BuildServiceActionItemsParams): ActionMenuItem[] {
  return [
    {
      label: "Edit service",
      icon: <LuPencil size={15} />,
      onClick: () => onEdit(service),
    },
    {
      label: service.is_active ? "Hide service" : "Activate service",
      icon: service.is_active ? <LuEyeOff size={15} /> : <LuEye size={15} />,
      onClick: () => onToggleActive(service),
    },
    {
      label: "Delete service",
      icon: <LuTrash2 size={15} />,
      tone: "danger",
      separatorBefore: true,
      onClick: () => onDelete(service),
    },
  ];
}
