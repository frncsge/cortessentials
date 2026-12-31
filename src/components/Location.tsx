import SectionHeading from "./SectionHeading";
import { MAP_EMBED_URL } from "../constants/links";

function Location() {
  return (
    <section id="location" className="scroll-mt-18 pb-section">
      <SectionHeading
        title={"Shop Location"}
        caption={
          "Swing by the spot and let's get you cleaned up. Just check the hours available, pick a time, and I'll see you there."
        }
        align="center"
      />

      <div className="max-w-7xl mx-auto px-page">
        <div className="w-full h-96 rounded-xl border border-border-default shadow-sm overflow-hidden bg-surface-subtle">
          <iframe
            src={MAP_EMBED_URL}
            className="w-full h-full border-0"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            title="CORTEssentials Shop Location"
          />
        </div>
      </div>
    </section>
  );
}

export default Location;
