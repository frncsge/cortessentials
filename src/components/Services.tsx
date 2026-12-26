import ServicesCard from "./ServicesCard";
import { services } from "../constants/services";
import SectionHeading from "./SectionHeading";

function Services() {
  return (
    <section id="services" className="scroll-mt-16">
      <SectionHeading
        title={"Services Offered"}
        caption={
          "Straightforward pricing with no surprises. Choose a service to get started."
        }
      />
      <div className="max-w-7xl mx-auto px-page grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
        {services.map((service) => (
          <ServicesCard
            key={service.id}
            img={service.img}
            label={service.label}
            caption={service.caption}
            price={service.price}
            href={service.href}
            btnLabel={service.btnLabel}
          />
        ))}
      </div>
    </section>
  );
}

export default Services;
