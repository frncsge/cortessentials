import type { ReactNode } from "react";

type EmptyStateCardProps = {
  message: string;
  action?: ReactNode;
};

export default function EmptyStateCard({
  message,
  action,
}: EmptyStateCardProps) {
  return (
    <div className="card p-8 text-center space-y-3">
      <p className="text-sm text-muted">{message}</p>
      {action}
    </div>
  );
}
