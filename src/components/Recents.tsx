import SectionHeading from "./SectionHeading";
import { recentCuts } from "../constants/recents";

function Recents() {
  return (
    <section id="recents" className="scroll-mt-18">
      <SectionHeading
        title={"Recent Cuts"}
        caption={"A few looks from some of my best works."}
      />
      <div className="max-w-7xl mx-auto px-page">
        <div className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2">
          {recentCuts.map((cut) => (
            <div
              key={cut.id}
              className="shrink-0 snap-start w-[75vw] sm:w-72 md:w-80 aspect-[4/5] card bg-surface-subtle"
            >
              <img
                src={cut.img}
                alt={cut.alt}
                loading="lazy"
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-[filter] duration-300 ease-out"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Recents;
