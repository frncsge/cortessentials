import { useState, useEffect, type MouseEvent } from "react";
import { Link, useLocation } from "react-router";
import { LuMenu } from "react-icons/lu";
import { IoClose } from "react-icons/io5";
import type { NavLink } from "../constants/navLinks";
import { BOOKING_URL } from "../constants/links";
import { handleSectionLinkClick } from "../utils/sectionNavigation";

type NavbarProps = {
  sectionLinks?: NavLink[];
};

const NAVBAR_HEIGHT_PX = 72;

function Navbar({ sectionLinks = [] }: NavbarProps) {
  const [openMenu, setOpenMenu] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    document.body.style.overflow = openMenu ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [openMenu]);

  useEffect(() => {
    const ids = sectionLinks
      .filter((link) => link.href.startsWith("#"))
      .map((link) => link.href.slice(1));

    if (ids.length === 0) return;

    let frameId = 0;

    const updateActiveSection = () => {
      frameId = 0;
      const probeY = NAVBAR_HEIGHT_PX + Math.min(window.innerHeight * 0.28, 220);
      let currentId: string | null = null;

      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          currentId = id;
          break;
        }
      }

      setActiveSectionId((prev) => (prev === currentId ? prev : currentId));
    };

    const scheduleUpdate = () => {
      if (frameId === 0) {
        frameId = requestAnimationFrame(updateActiveSection);
      }
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [sectionLinks]);

  const handleHomeClick = () => {
    document.body.style.overflow = "";
    setOpenMenu(false);
    if (pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleMobileLinkClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    document.body.style.overflow = "";
    setOpenMenu(false);
    handleSectionLinkClick(e, href);
  };

  return (
    <header className="sticky top-0 z-50 border-b surface">
      <nav
        aria-label="Primary"
        className="max-w-7xl mx-auto h-18 px-page flex justify-between items-center gap-6"
      >
        <Link
          to="/"
          onClick={handleHomeClick}
          className="text-subheading font-display tracking-tight text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-4 rounded-sm"
        >
          CORTEssentials
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <ul className="flex gap-8 items-center">
            {sectionLinks.map((link) => {
              const sectionId = link.href.startsWith("#")
                ? link.href.slice(1)
                : null;
              const isActive =
                sectionId !== null && activeSectionId === sectionId;

              return (
                <li key={link.id}>
                  <a
                    href={link.href}
                    aria-current={isActive ? "location" : undefined}
                    onClick={(e) => handleSectionLinkClick(e, link.href)}
                    className={`text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-4 rounded-sm ${
                      isActive
                        ? "text-dark"
                        : "text-dark/50 hover:text-dark"
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <Link to={BOOKING_URL} className="btn-primary text-sm">
            Book now
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden p-2 -mr-2 rounded-lg text-dark hover:bg-hover-subtle active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer transition-[background-color,transform] duration-150 ease-out"
          aria-label="Open menu"
          aria-expanded={openMenu}
          onClick={() => setOpenMenu(true)}
        >
          <LuMenu size={22} />
        </button>

        {openMenu && (
          <div
            className="fixed inset-0 bg-dark/40 md:hidden"
            onClick={() => setOpenMenu(false)}
          />
        )}

        <aside
          aria-label="Mobile menu"
          className={`fixed inset-y-0 right-0 w-72 bg-light border-l border-border-default px-6 py-4 flex flex-col gap-6 md:hidden transition-transform duration-200 ease-out motion-reduce:transition-none shadow-lg ${openMenu ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="flex items-center justify-between">
            <Link
              to="/"
              onClick={handleHomeClick}
              className="text-subheading font-display tracking-tight text-dark"
            >
              CORTEssentials
            </Link>
            <button
              type="button"
              className="p-2 -mr-2 rounded-lg text-secondary hover:text-dark hover:bg-hover-subtle active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer transition-[color,background-color,transform] duration-150 ease-out"
              aria-label="Close menu"
              onClick={() => setOpenMenu(false)}
            >
              <IoClose size={22} />
            </button>
          </div>

          <ul className="flex flex-col divide-y divide-border-subtle">
            {sectionLinks.map((link) => {
              const sectionId = link.href.startsWith("#")
                ? link.href.slice(1)
                : null;
              const isActive =
                sectionId !== null && activeSectionId === sectionId;

              return (
                <li key={link.id}>
                  <a
                    href={link.href}
                    aria-current={isActive ? "location" : undefined}
                    onClick={(e) => handleMobileLinkClick(e, link.href)}
                    className={`block py-4 text-base font-medium transition-colors duration-150 ${
                      isActive
                        ? "text-dark"
                        : "text-dark/50 hover:text-dark"
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="mt-auto pt-4 border-t border-border-subtle">
            <Link
              to={BOOKING_URL}
              onClick={() => setOpenMenu(false)}
              className="btn-primary w-full text-sm"
            >
              Book now
            </Link>
          </div>
        </aside>
      </nav>
    </header>
  );
}

export default Navbar;
