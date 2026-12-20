import { LuCheck, LuClock3 } from "react-icons/lu";
import type { Service } from "../types/serviceType";
import { formatDuration } from "../utils/time";
import { BookingServiceCardSkeleton } from "./Skeleton";

type BookingServiceStepProps = {
  services: Service[];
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
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-heading">Choose your services</h1>
        <p className="text-muted text-sm mt-1">
          Select one or more services. Duration and total update automatically.
        </p>
      </div>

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
        <div className="card p-8 text-center text-muted text-sm">
          No services are available for booking right now. Please check back
          soon.
        </div>
      ) : (
        <div className="space-y-3">
          {services.map((service) => {
            const isSelected = selectedIds.includes(service.id);

            return (
              <button
                key={service.id}
                type="button"
                onClick={() => onToggle(service.id)}
                aria-pressed={isSelected}
                className={`card w-full text-left p-4 flex items-center justify-between gap-4 cursor-pointer transition ${
                  isSelected
                    ? "border-dark! ring-1 ring-dark"
                    : "hover:border-black/20"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                      isSelected
                        ? "bg-dark text-light border-dark"
                        : "border-black/20 bg-white"
                    }`}
                  >
                    {isSelected && <LuCheck size={14} />}
                  </span>

                  <div className="min-w-0 space-y-0.5">
                    <p className="font-medium truncate">{service.name}</p>
                    <span className="flex items-center gap-1 text-muted text-sm">
                      <LuClock3 size={14} />{" "}
                      {formatDuration(service.duration_minutes)}
                    </span>
                  </div>
                </div>

                <span className="text-subheading font-medium shrink-0 tabular-nums">
                  ₱{service.price}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
