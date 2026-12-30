import { useEffect } from "react";
import { useLocation } from "react-router";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import Services from "../components/Services";
import Location from "../components/Location";
import Recents from "../components/Recents";
import Cta from "../components/Cta";
import Footer from "../components/Footer";
import { navLinks } from "../constants/navLinks";

function Index() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const targetId = hash.replace(/^#/, "");
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
  }, [hash]);

  return (
    <>
      <Navbar sectionLinks={navLinks} />
      <main>
        <Hero />
        {/* Placeholder dark section below the hero seam for upcoming landing content */}
        <section
          aria-label="Featured section placeholder"
          className="min-h-svh w-full bg-dark"
        />
        <Services />
        <Recents />
        <Location />
        <Cta />
      </main>
      <Footer />
    </>
  );
}

export default Index;
