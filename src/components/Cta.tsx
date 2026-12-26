import { Link } from "react-router";
import ctaImg from "../assets/cta-img.jpg";
import { BOOKING_URL } from "../constants/links";

function Cta() {
  return (
    <section className="max-w-7xl mx-auto pt-section md:px-page">
      <div className="relative w-full min-h-72 py-12 px-6 md:rounded-2xl overflow-hidden flex items-center justify-center">
        <img
          src={ctaImg}
          alt="Haircutting tools"
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover grayscale"
        />

        <div className="absolute inset-0 bg-dark/65" />

        <div className="relative z-10 text-light text-center flex flex-col items-center max-w-lg">
          <h2 className="text-heading font-display tracking-tight leading-tight">
            Ready for a fresh cut?
          </h2>
          <p className="mt-2.5 text-light/80 text-sm sm:text-base leading-relaxed">
            Reserve your slot online in seconds.
          </p>
          <Link
            to={BOOKING_URL}
            className="mt-6 inline-flex items-center justify-center rounded-lg px-6 py-2.5 min-h-11 bg-light text-dark text-sm font-medium hover:bg-surface-subtle active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light focus-visible:ring-offset-2 focus-visible:ring-offset-dark transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            Book now
          </Link>
        </div>
      </div>
    </section>
  );
}

export default Cta;
