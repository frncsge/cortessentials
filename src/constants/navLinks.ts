export type NavLink = {
  id: string;
  label: string;
  href: string;
};

export const navLinks: NavLink[] = [
  { id: "services", label: "Services", href: "#services" },
  { id: "recents", label: "Recents", href: "#recents" },
  { id: "location", label: "Location", href: "#location" },
];

export const homeServiceNavLinks: NavLink[] = [];
