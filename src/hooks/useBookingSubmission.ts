import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createBooking } from "../services/bookingService";
import type { ClientDetailsPayload } from "../utils/validation";

const NETWORK_ERROR_MESSAGE =
  "Network error. Please check your connection and try again.";

type UseBookingSubmissionParams = {
  onSlotConflict: (date: string) => Promise<void>;
  onSuccess: (clientName: string, date: string) => void;
};

type SubmitBookingInput = {
  bookingDate: string;
  startTime: string;
  serviceIds: string[];
  details: ClientDetailsPayload;
  turnstileToken: string;
};

export function useBookingSubmission({
  onSlotConflict,
  onSuccess,
}: UseBookingSubmissionParams) {
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const clearSubmitError = useCallback(() => {
    setSubmitError(null);
  }, []);

  const submitBooking = useCallback(
    async ({
      bookingDate,
      startTime,
      serviceIds,
      details,
      turnstileToken,
    }: SubmitBookingInput) => {
      if (!startTime || !bookingDate || serviceIds.length === 0) return;

      setSubmitting(true);
      setSubmitError(null);

      try {
        const result = await createBooking({
          turnstileToken,
          booking_date: bookingDate,
          start_time: startTime,
          service_ids: serviceIds,
          client_name: details.client_name,
          client_phone: details.client_phone,
          client_email: details.client_email,
          notes: details.notes,
        });

        if (!result.ok) {
          if (result.isSlotConflict) {
            await onSlotConflict(bookingDate);
          }

          setTurnstileResetKey((prev) => prev + 1);
          setSubmitError(result.error);
          return;
        }

        queryClient.invalidateQueries({ queryKey: ["admin", "bookings"] });
        onSuccess(details.client_name, bookingDate);
      } catch {
        setTurnstileResetKey((prev) => prev + 1);
        setSubmitError(NETWORK_ERROR_MESSAGE);
      } finally {
        setSubmitting(false);
      }
    },
    [onSlotConflict, onSuccess, queryClient],
  );

  return {
    submitting,
    submitError,
    turnstileResetKey,
    clearSubmitError,
    submitBooking,
  };
}
