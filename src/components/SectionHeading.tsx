import { easeOut, motion, useReducedMotion } from "motion/react";

type Prop = {
  title: string;
  caption: string;
};

function SectionHeading({ title, caption }: Prop) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.45, ease: easeOut }}
      className="max-w-7xl mx-auto px-page pt-section pb-8 md:pb-10"
    >
      <h2 className="text-heading font-display tracking-tight text-dark leading-tight">
        {title}
      </h2>
      <p className="mt-2.5 text-secondary text-sm sm:text-base max-w-prose leading-relaxed">
        {caption}
      </p>
    </motion.div>
  );
}

export default SectionHeading;
