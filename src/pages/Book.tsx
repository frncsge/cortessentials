import { useCallback, useState } from "react";
import { Link } from "react-router";
import BookingConfirmation from "../components/BookingConfirmation";
import BookingDateTimeStep from "../components/BookingDateTimeStep";
import BookingDetailsStep, {
  type ClientDetailsFormValues,
  type ClientDetailsPayload,
} from "../components/BookingDetailsStep";
import BookingServiceStep from "../components/BookingServiceStep";
import BookingStepper, {
  BookingHeaderProgressBar,
} from "../components/BookingStepper";
import BookingSummary from "../components/BookingSummary";
import MobileBookingBar from "../components/MobileBookingBar";
import { useBookingAvailability } from "../hooks/useBookingAvailability";
import { useBookingSubmission } from "../hooks/useBookingSubmission";
import { useCalendar } from "../hooks/useCalendar";
import { getTurnstileSiteKey } from "../services/bookingService";
import { formatCompactDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";

type BookingStep = 1 | 2 | 3 | 4;

type StepProgressAction = {
  nextStep: 2 | 3;
  desktopCtaLabel: string;
  mobileSubtitle: string;
  disabled: boolean;
};

const EMPTY_CLIENT_DETAILS: ClientDetailsFormValues = {
  name: "",
  phone: "",
  email: "",
  notes: "",
};

const TURNSTILE_SITE_KEY = getTurnstileSiteKey();

function getStepProgressAction(
  step: BookingStep,
  {
    serviceCount,
    totalDuration,
    selectedDate,
    selectedTime,
  }: {
    serviceCount: number;
    totalDuration: number;
    selectedDate: string | null;
    selectedTime: string | null;
  },
): StepProgressAction | null {
  if (step === 1) {
    return {
      nextStep: 2,
      desktopCtaLabel: "Continue to Date & Time →",
      mobileSubtitle:
        serviceCount > 0
          ? `${serviceCount} ${serviceCount === 1 ? "service" : "services"} · ${formatDuration(totalDuration)}`
          : "Select a service to continue",
      disabled: serviceCount === 0,
    };
  }

  if (step === 2) {
    return {
      nextStep: 3,
      desktopCtaLabel: selectedTime
        ? "Continue to Details →"
        : "Select a time to continue",
      mobileSubtitle:
        selectedDate && selectedTime
          ? `${formatCompactDate(selectedDate)} · ${formatTime(selectedTime)}`
          : selectedDate
            ? "Pick a time slot"
            : "Pick a date & time",
      disabled: !selectedDate || !selectedTime,
    };
  }

  return null;
}

export default function Book() {
  const [step, setStep] = useState<BookingStep>(1);
  const [previousStep, setPreviousStep] = useState<BookingStep>(1);
  const [step2SyncNonce, setStep2SyncNonce] = useState(0);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [hasManualDateSelection, setHasManualDateSelection] = useState(false);
  const [clientDetails, setClientDetails] =
    useState<ClientDetailsFormValues>(EMPTY_CLIENT_DETAILS);
  const [confirmedClientName, setConfirmedClientName] = useState("");
  const [confirmedDate, setConfirmedDate] = useState<string | null>(null);

  const {
    currentMonth,
    selectedDate,
    handleMonthChange,
    setSelectedDate,
    jumpToDate,
  } = useCalendar();

  const clearSelectedTime = useCallback(() => {
    setSelectedTime(null);
  }, []);

  const {
    services,
    selectedServices,
    totalPrice,
    totalDuration,
    loadingServices,
    maxBookableDate,
    disabledDates,
    selectedDayHours,
    isSelectedDateOutOfWindow,
    availableSlots,
    loadingCalendar,
    loadingSingleDaySlots,
    noOpeningsAnywhere,
    refreshDateBusyRanges,
  } = useBookingAvailability({
    step,
    previousStep,
    step2SyncNonce,
    currentMonth,
    selectedDate,
    selectedTime,
    selectedServiceIds,
    hasManualDateSelection,
    jumpToDate,
    setSelectedDate,
    onClearSelectedTime: clearSelectedTime,
  });

  const handleSlotConflict = useCallback(
    async (conflictDate: string) => {
      await refreshDateBusyRanges(conflictDate);
      setSelectedTime(null);
    },
    [refreshDateBusyRanges],
  );

  const handleBookingSuccess = useCallback(
    (clientName: string, bookedDate: string) => {
      setConfirmedClientName(clientName);
      setConfirmedDate(bookedDate);
      setPreviousStep(3);
      setStep(4);
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    },
    [],
  );

  const {
    submitting,
    submitError,
    turnstileResetKey,
    clearSubmitError,
    submitBooking,
  } = useBookingSubmission({
    onSlotConflict: handleSlotConflict,
    onSuccess: handleBookingSuccess,
  });

  const goToStep = useCallback(
    (nextStep: BookingStep) => {
      clearSubmitError();
      setPreviousStep(step);
      setStep(nextStep);
      if (nextStep === 2) {
        setStep2SyncNonce((prev) => prev + 1);
      }
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: nextStep === 4 ? "instant" : "smooth",
      });
    },
    [clearSubmitError, step],
  );

  const handleToggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setSelectedTime(null);
  };

  const handleSelectDate = (date: string) => {
    setHasManualDateSelection(true);
    setSelectedDate(date);
    setSelectedTime(null);
  };

  const handleConfirmBooking = async (
    details: ClientDetailsPayload,
    turnstileToken: string,
  ) => {
    if (!selectedTime || !selectedDate || selectedServices.length === 0) return;

    await submitBooking({
      bookingDate: selectedDate,
      startTime: selectedTime,
      serviceIds: selectedServices.map((s) => s.id),
      details,
      turnstileToken,
    });
  };

  const handleBookAnother = () => {
    setSelectedServiceIds([]);
    setSelectedDate(null);
    setSelectedTime(null);
    setHasManualDateSelection(false);
    setClientDetails(EMPTY_CLIENT_DETAILS);
    setConfirmedClientName("");
    setConfirmedDate(null);
    goToStep(1);
  };

  const finalConfirmedDate = confirmedDate ?? selectedDate;
  const progressAction = getStepProgressAction(step, {
    serviceCount: selectedServices.length,
    totalDuration,
    selectedDate,
    selectedTime,
  });

  return (
    <div
      className={`min-h-svh bg-canvas ${
        progressAction ? "pb-28 lg:pb-12" : "pb-12"
      }`}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b surface">
        <div className="max-w-7xl mx-auto px-page h-18 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-display text-subheading tracking-tight text-dark shrink-0"
          >
            CORTEssentials
          </Link>

          {step !== 4 && (
            <BookingStepper currentStep={step} onStepSelect={goToStep} />
          )}
        </div>

        {step !== 4 && <BookingHeaderProgressBar currentStep={step} />}
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-page py-6 sm:py-8">
        {step === 4 && selectedTime && finalConfirmedDate ? (
          <BookingConfirmation
            clientName={confirmedClientName}
            selectedServices={selectedServices}
            selectedDate={finalConfirmedDate}
            selectedTime={selectedTime}
            onBookAnother={handleBookAnother}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_var(--width-booking-sidebar)] gap-6 lg:gap-8 items-start">
            <div>
              {step === 1 && (
                <BookingServiceStep
                  services={services}
                  selectedIds={selectedServiceIds}
                  loading={loadingServices}
                  onToggle={handleToggleService}
                />
              )}

              {step === 2 && (
                <BookingDateTimeStep
                  currentMonth={currentMonth}
                  selectedDate={selectedDate}
                  maxDate={maxBookableDate}
                  onMonthChange={handleMonthChange}
                  onSelectDate={handleSelectDate}
                  disabledDates={disabledDates}
                  availableSlots={availableSlots}
                  selectedTime={selectedTime}
                  onSelectTime={setSelectedTime}
                  loadingCalendar={loadingCalendar}
                  loadingSlots={loadingSingleDaySlots}
                  isClosed={selectedDayHours.isClosed}
                  isOutOfWindow={isSelectedDateOutOfWindow}
                  noOpeningsAnywhere={noOpeningsAnywhere}
                  totalDuration={totalDuration}
                  onBack={() => goToStep(1)}
                />
              )}

              {step === 3 && selectedTime && selectedDate && (
                <BookingDetailsStep
                  values={clientDetails}
                  onChange={setClientDetails}
                  selectedServices={selectedServices}
                  selectedDate={selectedDate}
                  selectedTime={selectedTime}
                  totalPrice={totalPrice}
                  submitting={submitting}
                  submitError={submitError}
                  turnstileSiteKey={TURNSTILE_SITE_KEY}
                  turnstileResetKey={turnstileResetKey}
                  onSubmit={handleConfirmBooking}
                  onBack={() => goToStep(2)}
                />
              )}
            </div>

            {/* Desktop Sticky Summary */}
            <aside className="hidden lg:block lg:sticky lg:top-24">
              <BookingSummary
                size="sm"
                selectedServices={selectedServices}
                selectedDate={step >= 2 ? selectedDate : null}
                selectedTime={step >= 2 ? selectedTime : null}
                footer={
                  progressAction && (
                    <button
                      type="button"
                      onClick={() => goToStep(progressAction.nextStep)}
                      disabled={progressAction.disabled}
                      className="btn-primary w-full text-xs sm:text-sm"
                    >
                      {progressAction.desktopCtaLabel}
                    </button>
                  )
                }
              />
            </aside>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Bar */}
      {progressAction && (
        <MobileBookingBar
          priceLabel={selectedServices.length > 0 ? `₱${totalPrice}` : "—"}
          subtitle={progressAction.mobileSubtitle}
          disabled={progressAction.disabled}
          onContinue={() => goToStep(progressAction.nextStep)}
        />
      )}
    </div>
  );
}
