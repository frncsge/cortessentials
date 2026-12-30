import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router";
import { LuMenu } from "react-icons/lu";
import { IoClose } from "react-icons/io5";
import type { NavLink } from "../constants/navLinks";
import { BOOKING_URL, HOME_SERVICE_URL } from "../constants/links";

type NavbarProps = {
  sectionLinks?: NavLink[];
};

function Navbar({ sectionLinks = [] }: NavbarProps) {
  const [openMenu, setOpenMenu] = useState(false);
  const { pathname } = useLocation();
  const isHomeService = pathname.startsWith(HOME_SERVICE_URL);

  useEffect(() => {
    document.body.style.overflow = openMenu ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [openMenu]);

  const handleHomeClick = () => {
    setOpenMenu(false);
    if (pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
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
          <ul className="flex gap-7 items-center">
            <li>
              <Link
                to="/"
                onClick={handleHomeClick}
                className="text-sm font-medium text-secondary hover:text-dark transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-4 rounded-sm"
              >
                Home
              </Link>
            </li>
            {sectionLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  className="text-sm font-medium text-secondary hover:text-dark transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-4 rounded-sm"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2.5">
            <Link
              to={HOME_SERVICE_URL}
              aria-current={isHomeService ? "page" : undefined}
              className={`btn-outline text-sm ${
                isHomeService ? "border-dark bg-hover-subtle" : ""
              }`}
            >
              Home service
            </Link>
            <Link to={BOOKING_URL} className="btn-primary text-sm">
              Book now
            </Link>
          </div>
        </div>

        <button
          type="button"
          className="md:hidden p-2.5 -mr-2.5 rounded-lg text-dark hover:bg-hover-subtle active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer transition-[background-color,transform] duration-150 ease-out"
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
            <li>
              <Link
                className="block py-3.5 text-base font-medium text-secondary hover:text-dark transition-colors duration-150"
                to="/"
                onClick={handleHomeClick}
              >
                Home
              </Link>
            </li>
            {sectionLinks.map((link) => (
              <li key={link.id}>
                <a
                  className="block py-3.5 text-base font-medium text-secondary hover:text-dark transition-colors duration-150"
                  href={link.href}
                  onClick={() => setOpenMenu(false)}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-4 border-t border-border-subtle space-y-2.5">
            <Link
              to={HOME_SERVICE_URL}
              aria-current={isHomeService ? "page" : undefined}
              onClick={() => setOpenMenu(false)}
              className={`btn-outline w-full text-sm ${
                isHomeService ? "border-dark bg-hover-subtle" : ""
              }`}
            >
              Home service
            </Link>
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
