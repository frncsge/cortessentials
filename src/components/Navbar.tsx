import { useState, useEffect, useRef, type MouseEvent } from "react";
import { Link, useLocation } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { NavLink } from "../constants/navLinks";
import { BOOKING_URL } from "../constants/links";
import { handleSectionLinkClick } from "../utils/sectionNavigation";

type NavbarProps = {
  sectionLinks?: NavLink[];
};

const NAVBAR_HEIGHT_PX = 72;
const MOBILE_MENU_ID = "mobile-nav-menu";
const DROPDOWN_EASE = [0.22, 1, 0.36, 1] as const;

function Navbar({ sectionLinks = [] }: NavbarProps) {
  const [openMenu, setOpenMenu] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { pathname } = useLocation();

  useEffect(() => {
    document.body.style.overflow = openMenu ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [openMenu]);

  useEffect(() => {
    if (!openMenu) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(false);
        toggleButtonRef.current?.focus();
      }
    };

    const desktopMedia = window.matchMedia("(min-width: 768px)");
    const handleViewportChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setOpenMenu(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    desktopMedia.addEventListener("change", handleViewportChange);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      desktopMedia.removeEventListener("change", handleViewportChange);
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
    <>
      {openMenu && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 md:hidden"
          onClick={() => setOpenMenu(false)}
        />
      )}

      <header className="sticky top-0 z-50 bg-light">
        <div className="relative z-20 bg-light">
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

            {sectionLinks.length > 0 && (
              <button
                ref={toggleButtonRef}
                type="button"
                className="md:hidden inline-flex items-center justify-center w-10 h-10 -mr-2.5 rounded-lg text-dark hover:bg-hover-subtle active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
                aria-label={openMenu ? "Close menu" : "Open menu"}
                aria-expanded={openMenu}
                aria-controls={MOBILE_MENU_ID}
                onClick={() => setOpenMenu((prev) => !prev)}
              >
                <span
                  aria-hidden="true"
                  className="relative block w-5 h-5"
                >
                  <span
                    className={`absolute left-0 top-1/2 -mt-[0.875px] block h-[1.75px] w-5 rounded-full bg-current transition-transform duration-200 ease-out motion-reduce:transition-none ${
                      openMenu
                        ? "translate-y-0 rotate-45"
                        : "-translate-y-[3.5px] rotate-0"
                    }`}
                  />
                  <span
                    className={`absolute left-0 top-1/2 -mt-[0.875px] block h-[1.75px] w-5 rounded-full bg-current transition-transform duration-200 ease-out motion-reduce:transition-none ${
                      openMenu
                        ? "translate-y-0 -rotate-45"
                        : "translate-y-[3.5px] rotate-0"
                    }`}
                  />
                </span>
              </button>
            )}
          </nav>
        </div>

        <AnimatePresence>
          {openMenu && sectionLinks.length > 0 && (
            <div
              key="mobile-nav-dropdown"
              className="md:hidden absolute inset-x-0 top-full z-10 pointer-events-none"
              style={{ clipPath: "inset(0 0 -48px 0)" }}
            >
              <motion.nav
                id={MOBILE_MENU_ID}
                aria-label="Mobile menu"
                initial={prefersReducedMotion ? false : { y: "-100%" }}
                animate={{ y: 0 }}
                exit={prefersReducedMotion ? undefined : { y: "-100%" }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.22, ease: DROPDOWN_EASE }
                }
                className="relative pointer-events-auto bg-light border-b border-border-default"
              >
                <motion.div
                  aria-hidden="true"
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.2, ease: "easeOut" }
                  }
                  className="pointer-events-none absolute inset-0 -z-10 shadow-bar-down"
                />

                <ul className="max-w-7xl mx-auto px-page pt-1 pb-6 flex flex-col">
                  {sectionLinks.map((link) => {
                    const sectionId = link.href.startsWith("#")
                      ? link.href.slice(1)
                      : null;
                    const isActive =
                      sectionId !== null && activeSectionId === sectionId;
                    const isMuted = activeSectionId !== null && !isActive;

                    return (
                      <li key={link.id}>
                        <a
                          href={link.href}
                          aria-current={isActive ? "location" : undefined}
                          onClick={(e) => handleMobileLinkClick(e, link.href)}
                          className={`block py-3 text-base font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 rounded-sm ${
                            isMuted
                              ? "text-dark/50 hover:text-dark"
                              : "text-dark"
                          }`}
                        >
                          {link.label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </motion.nav>
            </div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}

export default Navbar;
