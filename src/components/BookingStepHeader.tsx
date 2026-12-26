import BackButton from "./BackButton";

type BookingStepHeaderProps = {
  title: string;
  subtitle: string;
  backLabel?: string;
  onBack?: () => void;
  backDisabled?: boolean;
};

export default function BookingStepHeader({
  title,
  subtitle,
  backLabel,
  onBack,
  backDisabled,
}: BookingStepHeaderProps) {
  return (
    <div className="space-y-1">
      {backLabel && onBack && (
        <BackButton
          label={backLabel}
          onClick={onBack}
          disabled={backDisabled}
        />
      )}
      <h1 className="font-display text-heading">{title}</h1>
      <p className="text-muted text-sm">{subtitle}</p>
    </div>
  );
}
