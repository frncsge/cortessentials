import { navLinks } from "../constants/navLinks";

function Footer() {
  return (
    <footer className="mt-section border-t border-border-default">
      <div className="max-w-7xl mx-auto px-page py-12 flex flex-col items-center gap-6">
        <span className="text-subheading font-display tracking-tight text-dark">
          CORTEssentials
        </span>
        <ul className="flex flex-wrap justify-center gap-7 items-center">
          {navLinks.map((link) => (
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
        <hr className="w-full border-border-subtle" />
        <p className="text-xs text-muted">
          2026 CORTEssentials. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
