import ServicesCard from "./ServicesCard";
import { services } from "../constants/services";

function Services() {
  return (
    <section
      id="services"
      aria-label="Services"
      className="scroll-mt-18 w-full bg-dark py-section"
    >
      <div className="max-w-7xl mx-auto px-page grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12 lg:gap-8">
        {services.map((service, index) => (
          <ServicesCard
            key={service.id}
            img={service.img}
            imgClassName={service.imgClassName}
            label={service.label}
            caption={service.caption}
            actionLabel={service.actionLabel}
            actionHref={service.actionHref}
            index={index}
          />
        ))}
      </div>
    </section>
  );
}

export default Services;
