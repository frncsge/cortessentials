import type { Booking, BookingStatus } from "../types/bookingType";
import { formatDisplayDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";
import Modal, { ModalBody, ModalFooter } from "./Modal";
import StatusBadge from "./StatusBadge";

type BookingDetailsModalProps = {
  booking: Booking | null;
  onClose: () => void;
  onEdit: (booking: Booking) => void;
  onUpdateStatus: (id: string, status: BookingStatus) => Promise<boolean>;
};

export default function BookingDetailsModal({
  booking,
  onClose,
  onEdit,
  onUpdateStatus,
}: BookingDetailsModalProps) {
  const handleStatusChange = async (status: BookingStatus) => {
    if (!booking) return;
    const updated = await onUpdateStatus(booking.id, status);
    if (updated) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={Boolean(booking)}
      onClose={onClose}
      title="Booking Details"
      subtitle={
        booking && (
          <p className="text-sm text-muted tabular-nums">
            {formatDisplayDate(booking.booking_date)} ·{" "}
            {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
          </p>
        )
      }
      size="md"
    >
      {booking && (
        <>
          <ModalBody className="py-2!">
            <dl className="divide-y divide-border-subtle text-sm">
              <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3 items-center">
                <dt className="text-muted">Status</dt>
                <dd>
                  <StatusBadge status={booking.status} />
                </dd>
              </div>

              <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3 items-baseline">
                <dt className="text-muted">Client</dt>
                <dd className="font-medium text-dark min-w-0 break-words">
                  {booking.client_name}
                </dd>
              </div>

              <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3 items-baseline">
                <dt className="text-muted">Phone</dt>
                <dd className="text-secondary tabular-nums min-w-0 break-words">
                  {booking.client_phone}
                </dd>
              </div>

              <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3 items-baseline">
                <dt className="text-muted">Email</dt>
                <dd className="text-secondary min-w-0 break-all">
                  {booking.client_email}
                </dd>
              </div>

              <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3 items-baseline">
                <dt className="text-muted">Duration</dt>
                <dd className="text-secondary tabular-nums">
                  {formatDuration(booking.total_duration_minutes)}
                </dd>
              </div>

              <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3 items-baseline">
                <dt className="text-muted">Services</dt>
                <dd className="space-y-1.5 min-w-0">
                  {booking.services.map((service) => (
                    <div
                      key={service.id}
                      className="flex items-baseline justify-between gap-3"
                    >
                      <span className="text-secondary truncate">
                        {service.name}
                      </span>
                      <span className="text-muted tabular-nums shrink-0">
                        ₱{service.price}
                      </span>
                    </div>
                  ))}
                </dd>
              </div>

              {booking.notes && (
                <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3 items-baseline">
                  <dt className="text-muted">Notes</dt>
                  <dd className="text-secondary italic min-w-0 break-words leading-relaxed">
                    &ldquo;{booking.notes}&rdquo;
                  </dd>
                </div>
              )}

              <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3 items-baseline">
                <dt className="text-muted">Total</dt>
                <dd className="font-medium text-dark tabular-nums">
                  ₱{booking.total_price}
                </dd>
              </div>
            </dl>
          </ModalBody>

          <ModalFooter
            align={booking.status === "confirmed" ? "between" : "end"}
          >
            {booking.status === "confirmed" ? (
              <>
                <button
                  type="button"
                  onClick={() => handleStatusChange("cancelled")}
                  className="px-3.5 py-2 text-sm font-medium rounded-lg bg-light border border-border-strong text-dark hover:bg-danger-subtle hover:text-danger hover:border-danger-border cursor-pointer transition"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(booking);
                    }}
                    className="btn-outline text-sm"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange("completed")}
                    className="btn-primary text-sm"
                  >
                    Complete
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="btn-outline text-sm"
              >
                Close
              </button>
            )}
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}
