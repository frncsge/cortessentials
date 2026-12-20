type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-md bg-neutral-200/75 motion-safe:animate-pulse ${className}`}
    />
  );
}

export function BookingCardSkeleton() {
  return (
    <div className="card p-5 space-y-6" aria-hidden="true">
      {/* Row 1: time & status badge */}
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>

      {/* Row 2: client details & price */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2 flex-1 min-w-0">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3.5 w-48" />
          <Skeleton className="h-3.5 w-56 max-w-full" />
        </div>
        <Skeleton className="h-5 w-14 shrink-0" />
      </div>

      {/* Row 3: action buttons */}
      <div className="flex justify-end gap-2 pt-2">
        <Skeleton className="h-7 w-12 rounded-lg" />
        <Skeleton className="h-7 w-16 rounded-lg" />
        <Skeleton className="h-7 w-20 rounded-lg" />
      </div>
    </div>
  );
}

export function AdminServiceCardSkeleton() {
  return (
    <div
      className="card p-4 flex flex-col lg:flex-row justify-between gap-4"
      aria-hidden="true"
    >
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <Skeleton className="h-4 w-20" />
      </div>

      <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0">
        <Skeleton className="h-6 w-14" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-14 rounded-lg" />
          <Skeleton className="h-8 w-12 rounded-lg" />
          <Skeleton className="h-8 w-10 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function BookingServiceCardSkeleton() {
  return (
    <div
      className="card w-full p-4 flex items-center justify-between gap-4"
      aria-hidden="true"
    >
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <Skeleton className="w-5 h-5 rounded-md shrink-0" />
        <div className="space-y-2 min-w-0 flex-1">
          <Skeleton className="h-4 w-40 max-w-full" />
          <Skeleton className="h-3.5 w-20" />
        </div>
      </div>
      <Skeleton className="h-6 w-14 shrink-0" />
    </div>
  );
}
