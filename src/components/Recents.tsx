import SectionHeading from "./SectionHeading";
import { recentCuts } from "../constants/recents";

function Recents() {
  return (
    <section id="recents" className="scroll-mt-18 pb-8 md:pb-14">
      <SectionHeading
        title={"Recent Cuts"}
        caption={"A few looks from some of my best works."}
        align="center"
      />
      <div className="max-w-7xl mx-auto px-page">
        <div className="flex gap-6 md:gap-8 overflow-x-auto snap-x snap-mandatory pb-2">
          {recentCuts.map((cut) => (
            <div
              key={cut.id}
              className="shrink-0 snap-start w-[75vw] sm:w-72 md:w-80 aspect-[4/5] card bg-surface-subtle"
            >
              <img
                src={cut.img}
                alt={cut.alt}
                loading="lazy"
                className="w-full h-full object-cover grayscale"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Recents;
