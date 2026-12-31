import { useState, useEffect, useRef, type MouseEvent } from "react";
import { Link, useLocation } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { NavLink } from "../constants/navLinks";
import { BOOKING_URL } from "../constants/links";
import { EASE_OUT_EXPO } from "../constants/motion";
import { handleSectionLinkClick } from "../utils/sectionNavigation";

type NavbarProps = {
  sectionLinks?: NavLink[];
};

const NAVBAR_HEIGHT_PX = 72;
const MOBILE_MENU_ID = "mobile-nav-menu";
const DESKTOP_NAV_MEDIA_QUERY = "(min-width: 768px)";
const SCROLLSPY_VIEWPORT_RATIO = 0.28;
const SCROLLSPY_MAX_OFFSET_PX = 220;
const DROPDOWN_DURATION_S = 0.22;
const SHADOW_FADE_DURATION_S = 0.2;
const DROPDOWN_SHADOW_BLEED_CLIP = "inset(0 0 -48px 0)";

function getSectionId(href: string): string | null {
  return href.startsWith("#") ? href.slice(1) : null;
}

type NavItemLinkProps = {
  link: NavLink;
  pathname: string;
  isCurrentRoute: boolean;
  isActiveSection: boolean;
  className: string;
  onCloseMenu: () => void;
  onSectionClick: (e: MouseEvent<HTMLAnchorElement>, href: string) => void;
};

function NavItemLink({
  link,
  pathname,
  isCurrentRoute,
  isActiveSection,
  className,
  onCloseMenu,
  onSectionClick,
}: NavItemLinkProps) {
  if (isCurrentRoute) {
    return (
      <a
        href={pathname}
        aria-current="page"
        onClick={(e) => {
          e.preventDefault();
          onCloseMenu();
        }}
        className={className}
      >
        {link.label}
      </a>
    );
  }

  if (pathname !== "/" && link.href.startsWith("#")) {
    return (
      <Link to={`/${link.href}`} onClick={onCloseMenu} className={className}>
        {link.label}
      </Link>
    );
  }

  return (
    <a
      href={link.href}
      aria-current={isActiveSection ? "location" : undefined}
      onClick={(e) => onSectionClick(e, link.href)}
      className={className}
    >
      {link.label}
    </a>
  );
}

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

    const desktopMedia = window.matchMedia(DESKTOP_NAV_MEDIA_QUERY);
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
    if (pathname !== "/") return;

    const ids = sectionLinks
      .map((link) => getSectionId(link.href))
      .filter((id): id is string => id !== null);

    if (ids.length === 0) return;

    let frameId = 0;

    const updateActiveSection = () => {
      frameId = 0;
      const probeY =
        NAVBAR_HEIGHT_PX +
        Math.min(
          window.innerHeight * SCROLLSPY_VIEWPORT_RATIO,
          SCROLLSPY_MAX_OFFSET_PX,
        );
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
  }, [pathname, sectionLinks]);

  const effectiveActiveSectionId = pathname === "/" ? activeSectionId : null;
  const hasCurrentRoute = sectionLinks.some(
    (link) => link.routePath !== undefined && pathname === link.routePath,
  );
  const hasActiveLink = effectiveActiveSectionId !== null || hasCurrentRoute;

  const closeMenu = () => {
    document.body.style.overflow = "";
    setOpenMenu(false);
  };

  const handleHomeClick = () => {
    closeMenu();
    if (pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleMobileLinkClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    closeMenu();
    handleSectionLinkClick(e, href);
  };

  return (
    <>
      {openMenu && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 md:hidden"
          onClick={closeMenu}
        />
      )}

      <header className="sticky top-0 z-50 bg-light shrink-0">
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
                  const sectionId = getSectionId(link.href);
                  const isCurrentRoute =
                    link.routePath !== undefined && pathname === link.routePath;
                  const isActiveSection =
                    sectionId !== null &&
                    effectiveActiveSectionId === sectionId;
                  const isActive = isCurrentRoute || isActiveSection;

                  return (
                    <li key={link.id}>
                      <NavItemLink
                        link={link}
                        pathname={pathname}
                        isCurrentRoute={isCurrentRoute}
                        isActiveSection={isActiveSection}
                        onCloseMenu={closeMenu}
                        onSectionClick={handleSectionLinkClick}
                        className={`text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-4 rounded-sm ${
                          isActive
                            ? "text-dark"
                            : "text-dark/50 hover:text-dark"
                        }`}
                      />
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
              style={{ clipPath: DROPDOWN_SHADOW_BLEED_CLIP }}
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
                    : { duration: DROPDOWN_DURATION_S, ease: EASE_OUT_EXPO }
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
                      : { duration: SHADOW_FADE_DURATION_S, ease: "easeOut" }
                  }
                  className="pointer-events-none absolute inset-0 -z-10 shadow-bar-down"
                />

                <ul className="max-w-7xl mx-auto px-page pt-1 pb-6 flex flex-col">
                  {sectionLinks.map((link) => {
                    const sectionId = getSectionId(link.href);
                    const isCurrentRoute =
                      link.routePath !== undefined &&
                      pathname === link.routePath;
                    const isActiveSection =
                      sectionId !== null &&
                      effectiveActiveSectionId === sectionId;
                    const isActive = isCurrentRoute || isActiveSection;
                    const isMuted = hasActiveLink && !isActive;

                    return (
                      <li key={link.id}>
                        <NavItemLink
                          link={link}
                          pathname={pathname}
                          isCurrentRoute={isCurrentRoute}
                          isActiveSection={isActiveSection}
                          onCloseMenu={closeMenu}
                          onSectionClick={handleMobileLinkClick}
                          className={`block py-3 text-base font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 rounded-sm ${
                            isMuted
                              ? "text-dark/50 hover:text-dark"
                              : "text-dark"
                          }`}
                        />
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
