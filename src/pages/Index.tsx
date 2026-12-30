import { useEffect } from "react";
import { useLocation } from "react-router";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import Services from "../components/Services";
import Location from "../components/Location";
import HomeServiceSection from "../components/HomeServiceSection";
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
    <div className="min-h-svh bg-light">
      <Navbar sectionLinks={navLinks} />
      <main>
        <Hero />
        <Services />
        <Recents />
        <Location />
        <HomeServiceSection />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}

export default Index;
