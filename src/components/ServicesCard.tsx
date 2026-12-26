import { Link } from "react-router";

type Prop = {
  img: string;
  label: string;
  caption: string;
  price: string;
  href: string;
  btnLabel: string;
};

function ServicesCard({ img, label, caption, price, href, btnLabel }: Prop) {
  return (
    <div className="card flex flex-col hover:border-border-strong transition-colors duration-150">
      <div className="w-full aspect-[4/3] overflow-hidden bg-surface-subtle">
        <img
          className="w-full h-full object-cover grayscale hover:grayscale-0 transition-[filter] duration-300 ease-out"
          src={img}
          loading="lazy"
          alt={label}
        />
      </div>
      <div className="p-5 flex-1 flex flex-col">
        <h3 className="text-base font-semibold tracking-tight text-dark leading-snug">
          {label}
        </h3>
        <p className="mt-1.5 text-sm text-muted leading-relaxed">{caption}</p>
        <div className="mt-auto pt-5 flex flex-col gap-3.5">
          <div className="border-t border-border-subtle pt-4">
            <span className="text-lg font-semibold tracking-tight text-dark tabular-nums">
              {price}
            </span>
          </div>
          {href.startsWith("/") ? (
            <Link to={href} className="w-full btn-outline text-sm">
              {btnLabel}
            </Link>
          ) : (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full btn-outline text-sm"
            >
              {btnLabel}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default ServicesCard;
