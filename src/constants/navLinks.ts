import { HOME_SERVICE_URL } from "./links";

export type NavLink = {
  id: string;
  label: string;
  href: string;
  routePath?: string;
};

export const navLinks: NavLink[] = [
  { id: "services", label: "Services", href: "#services" },
  { id: "recents", label: "Recents", href: "#recents" },
  { id: "location", label: "Location", href: "#location" },
  {
    id: "home-service",
    label: "Home service",
    href: "#home-service",
    routePath: HOME_SERVICE_URL,
  },
];
