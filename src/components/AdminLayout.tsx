import { NavLink, Outlet } from "react-router";
import type { IconType } from "react-icons";
import { LuCalendarCheck, LuClock, LuScissors, LuLogOut } from "react-icons/lu";
import { supabase } from "../lib/supabase";
import { queryClient } from "../lib/queryClient";
import { FiSidebar } from "react-icons/fi";
import { useState } from "react";
import TopLoadingBar from "./TopLoadingBar";

type AdminNavItem = {
  to: string;
  label: string;
  icon: IconType;
  end?: boolean;
};

const adminLinks: AdminNavItem[] = [
  { to: "/admin", label: "Bookings", icon: LuCalendarCheck, end: true },
  { to: "/admin/schedule", label: "Schedule", icon: LuClock },
  { to: "/admin/services", label: "Services", icon: LuScissors },
];

export default function AdminLayout() {
  const [openMenu, setOpenMenu] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const toggleMenu = (open: boolean) => {
    setIsAnimating(true);
    setOpenMenu(open);
  };

  const handleLogout = async () => {
    if (!confirm("Are you sure you want to log out?")) return;
    await supabase.auth.signOut();
    queryClient.clear();
  };

  return (
    <div className="min-h-svh flex flex-col md:flex-row">
      <TopLoadingBar />
      <aside
        onTransitionEnd={() => setIsAnimating(false)}
        className={`fixed inset-y-0 left-0 z-50 md:sticky md:top-0 md:h-svh flex flex-col w-60 border-r surface p-6 ${
          isAnimating ? "transition-transform duration-300" : ""
        } ${openMenu ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <span className="font-display text-subheading tracking-tight text-dark mb-8 cursor-default">
          CORTEssentials
        </span>

        <nav className="flex flex-col gap-2">
          {adminLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 ${
                  isActive
                    ? "bg-dark text-light font-medium rounded-lg"
                    : "text-muted hover:text-dark"
                }`
              }
              onClick={() => openMenu && toggleMenu(false)}
            >
              <link.icon size={18} />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <button
          className="mt-auto flex items-center gap-3 px-3 py-2.5 text-muted hover:text-dark cursor-pointer transition"
          onClick={handleLogout}
        >
          <LuLogOut size={18} />
          Logout
        </button>
      </aside>

      <header className="md:hidden h-16 sticky top-0 z-30 border-b surface px-page flex items-center">
        <button
          onClick={() => toggleMenu(true)}
          aria-label="Open menu"
          className="p-3 -m-3 cursor-pointer flex items-center gap-1 hover:bg-hover-subtle"
        >
          <FiSidebar size={20} />
          <span className="text-subheading tracking-tight font-display text-dark">
            CORTEssentials
          </span>
        </button>
      </header>

      {openMenu && (
        <div
          className="fixed inset-0 bg-dark/30 z-40 md:hidden"
          onClick={() => toggleMenu(false)}
        />
      )}

      <main className="flex-1 bg-canvas p-6 md:p-10">
        <div className="max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
