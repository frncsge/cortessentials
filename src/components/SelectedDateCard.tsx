import { LuCalendar } from "react-icons/lu";
import { Skeleton } from "./Skeleton";

type SelectedDateCardProps = {
  title: string;
  subtitle: string;
  loading?: boolean;
};

export default function SelectedDateCard({
  title,
  subtitle,
  loading = false,
}: SelectedDateCardProps) {
  return (
    <div className="card px-5 py-4 flex items-center gap-3.5">
      <LuCalendar
        size={18}
        aria-hidden="true"
        className="text-muted shrink-0"
      />
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight text-dark leading-snug">
          {title}
        </h2>
        {loading ? (
          <Skeleton className="h-4 w-24 mt-1" />
        ) : (
          <p className="text-sm text-muted tabular-nums mt-0.5">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
