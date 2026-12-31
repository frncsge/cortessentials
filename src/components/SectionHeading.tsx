import { easeOut, motion, useReducedMotion } from "motion/react";

type SectionHeadingProps = {
  title: string;
  caption: string;
  align?: "left" | "center";
};

function SectionHeading({
  title,
  caption,
  align = "left",
}: SectionHeadingProps) {
  const prefersReducedMotion = useReducedMotion();
  const isCentered = align === "center";

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.45, ease: easeOut }}
      className={`max-w-7xl mx-auto px-page pt-section pb-12 md:pb-16 ${
        isCentered ? "text-center flex flex-col items-center" : ""
      }`}
    >
      <h2 className="text-heading font-display tracking-tight text-dark leading-[1.08] text-balance">
        {title}
      </h2>
      <p
        className={`mt-4 text-secondary text-base sm:text-lg max-w-xl leading-relaxed ${
          isCentered ? "text-pretty" : ""
        }`}
      >
        {caption}
      </p>
    </motion.div>
  );
}

export default SectionHeading;
