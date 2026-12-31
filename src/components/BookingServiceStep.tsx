import { LuScissors } from "react-icons/lu";
import type { SelectableServiceItem } from "../types/serviceType";
import BookingStepHeader from "./BookingStepHeader";
import EmptyStateBox from "./EmptyStateBox";
import SelectableServiceCard from "./SelectableServiceCard";
import { BookingServiceCardSkeleton } from "./Skeleton";

type BookingServiceStepProps = {
  services: SelectableServiceItem[];
  selectedIds: string[];
  loading: boolean;
  onToggle: (id: string) => void;
};

export default function BookingServiceStep({
  services,
  selectedIds,
  loading,
  onToggle,
}: BookingServiceStepProps) {
  return (
    <div className="space-y-5">
      <BookingStepHeader
        title="Choose your services"
        subtitle="Select one or more services. Duration and total update automatically."
      />

      {loading ? (
        <div
          className="space-y-3"
          role="status"
          aria-label="Loading services"
        >
          <span className="sr-only">Loading services...</span>
          {[1, 2, 3, 4].map((n) => (
            <BookingServiceCardSkeleton key={n} />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="card p-6">
          <EmptyStateBox
            icon={<LuScissors size={18} />}
            title="No services available"
            description="Check back soon for open booking options."
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {services.map((service) => (
            <li key={service.id}>
              <SelectableServiceCard
                service={service}
                isSelected={selectedIds.includes(service.id)}
                onToggle={onToggle}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
