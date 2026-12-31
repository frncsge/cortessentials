import type { ComponentPropsWithRef } from "react";

export type SkeletonProps = ComponentPropsWithRef<"span">;

export function Skeleton({
  className = "",
  "aria-hidden": ariaHidden = true,
  ...spanProps
}: SkeletonProps) {
  return (
    <span
      aria-hidden={ariaHidden}
      className={`block rounded-md skeleton-shimmer ${className}`.trim()}
      {...spanProps}
    />
  );
}

type DetailCardSkeletonProps = {
  rows?: number;
  showFooter?: boolean;
};

export function DetailCardSkeleton({
  rows = 3,
  showFooter = true,
}: DetailCardSkeletonProps) {
  return (
    <div
      className="card border border-border-default overflow-hidden"
      aria-hidden="true"
    >
      {/* Header: title & status badge */}
      <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>

      {/* Key-value rows */}
      <div className="divide-y divide-border-subtle">
        {Array.from({ length: rows }, (_, index) => (
          <div
            key={index}
            className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-2.5 items-center"
          >
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-36 max-w-full" />
          </div>
        ))}
      </div>

      {/* Optional expandable footer */}
      {showFooter && (
        <div className="border-t border-border-subtle py-2.5 flex justify-center">
          <Skeleton className="h-3.5 w-16" />
        </div>
      )}
    </div>
  );
}

export function BookingCardSkeleton() {
  return <DetailCardSkeleton rows={3} showFooter />;
}

type DataTableSkeletonProps = {
  gridClassName: string;
  cellClassNames: string[];
  rows?: number;
  showActions?: boolean;
};

export function DataTableSkeleton({
  gridClassName,
  cellClassNames,
  rows = 4,
  showActions = true,
}: DataTableSkeletonProps) {
  return (
    <div className="px-6 pb-4" aria-hidden="true">
      <div
        className={`bg-surface-subtle rounded-lg px-4 py-3 grid gap-4 ${gridClassName}`}
      >
        {cellClassNames.map((_, col) => (
          <Skeleton key={col} className="h-3.5 w-14" />
        ))}
      </div>
      <div className="divide-y divide-border-subtle">
        {Array.from({ length: rows }, (_, row) => (
          <div
            key={row}
            className={`px-4 py-4 grid gap-4 items-center ${gridClassName}`}
          >
            {cellClassNames.map((cellClass, col) => (
              <Skeleton key={col} className={cellClass} />
            ))}
            {showActions && <Skeleton className="h-6 w-6 rounded-md ml-auto" />}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BookingsTableSkeleton() {
  return (
    <DataTableSkeleton
      gridClassName="grid-cols-[1.4fr_1.4fr_1.2fr_0.8fr_0.6fr_2.5rem]"
      cellClassNames={[
        "h-4 w-32",
        "h-4 w-36 max-w-full",
        "h-4 w-28",
        "h-6 w-20 rounded-full",
        "h-4 w-12 ml-auto",
      ]}
    />
  );
}

export function AdminServiceCardSkeleton() {
  return <DetailCardSkeleton rows={2} showFooter={false} />;
}

export function ServicesTableSkeleton() {
  return (
    <DataTableSkeleton
      gridClassName="grid-cols-[2fr_1fr_0.8fr_0.6fr_2.5rem]"
      cellClassNames={[
        "h-4 w-40 max-w-full",
        "h-4 w-16",
        "h-6 w-16 rounded-full",
        "h-4 w-12 ml-auto",
      ]}
    />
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
