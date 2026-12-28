import type { ReactNode } from "react";
import NotificationBell from "./NotificationBell";

type AdminPageHeaderProps = {
  children: ReactNode;
};

export default function AdminPageHeader({ children }: AdminPageHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center flex-wrap gap-x-2 gap-y-1 min-w-0">
        {children}
      </div>

      <div className="hidden md:flex items-center shrink-0">
        <NotificationBell align="right" />
      </div>
    </div>
  );
}
