import { easeOut, motion, useReducedMotion } from "motion/react";
import { LuArrowRight } from "react-icons/lu";
import { handleSectionLinkClick } from "../utils/sectionNavigation";

type ServicesCardProps = {
  img: string;
  imgClassName?: string;
  label: string;
  caption?: string;
  actionLabel?: string;
  actionHref?: string;
  index: number;
};

function ServicesCard({
  img,
  imgClassName,
  label,
  caption,
  actionLabel,
  actionHref,
  index,
}: ServicesCardProps) {
  const prefersReducedMotion = useReducedMotion();

  const content = (
    <>
      <div className="w-full aspect-[4/3] overflow-hidden rounded-xl bg-dark-hover">
        <img
          className={`block w-full h-full object-cover grayscale ${imgClassName ?? ""}`.trim()}
          src={img}
          loading="lazy"
          alt={label}
        />
      </div>
      <div className="mt-4">
        <h3 className="text-lg font-semibold tracking-tight text-light leading-snug">
          {label}
        </h3>
        {actionLabel && actionHref ? (
          <span className="mt-2 inline-flex items-center gap-2 text-base text-light/70 group-hover:text-light transition-colors duration-150">
            <span>{actionLabel}</span>
            <LuArrowRight
              size={16}
              aria-hidden="true"
              className="transition-transform duration-150 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
            />
          </span>
        ) : caption ? (
          <p className="mt-2 text-base text-light/70 leading-relaxed">
            {caption}
          </p>
        ) : null}
      </div>
    </>
  );

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.45, delay: index * 0.06, ease: easeOut }}
      className="flex flex-col"
    >
      {actionHref && actionLabel ? (
        <a
          href={actionHref}
          onClick={(e) => handleSectionLinkClick(e, actionHref)}
          className="group flex flex-col rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light focus-visible:ring-offset-4 focus-visible:ring-offset-dark"
        >
          {content}
        </a>
      ) : (
        content
      )}
    </motion.article>
  );
}

export default ServicesCard;
