type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-md bg-skeleton motion-safe:animate-pulse ${className}`}
    />
  );
}

export function BookingCardSkeleton() {
  return (
    <div
      className="card border border-border-default overflow-hidden"
      aria-hidden="true"
    >
      {/* Header: time & status badge */}
      <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>

      {/* Key-value rows */}
      <div className="divide-y divide-border-subtle">
        {[1, 2, 3].map((row) => (
          <div
            key={row}
            className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-2.5 items-center"
          >
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-36 max-w-full" />
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="border-t border-border-subtle py-2.5 flex justify-center">
        <Skeleton className="h-3.5 w-16" />
      </div>
    </div>
  );
}

export function BookingsTableSkeleton() {
  return (
    <div className="px-6 pb-4" aria-hidden="true">
      <div className="bg-surface-subtle rounded-lg px-4 py-3 grid grid-cols-[1.4fr_1.4fr_1.2fr_0.8fr_0.6fr_2.5rem] gap-4">
        {[1, 2, 3, 4, 5].map((col) => (
          <Skeleton key={col} className="h-3.5 w-14" />
        ))}
      </div>
      <div className="divide-y divide-border-subtle">
        {[1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="px-4 py-4 grid grid-cols-[1.4fr_1.4fr_1.2fr_0.8fr_0.6fr_2.5rem] gap-4 items-center"
          >
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-36 max-w-full" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-4 w-12 ml-auto" />
            <Skeleton className="h-6 w-6 rounded-md ml-auto" />
          </div>
        ))}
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
