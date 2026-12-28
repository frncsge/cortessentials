type TogglePillProps = {
  label: string;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
};

export default function TogglePill({
  label,
  selected,
  onClick,
  disabled = false,
}: TogglePillProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 transition duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
        selected
          ? "bg-dark text-light border-dark"
          : "bg-light text-secondary border-border-strong hover:bg-hover-subtle hover:text-dark hover:border-border-hover"
      }`}
    >
      {label}
    </button>
  );
}
