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
    if (!hash) return;
    const targetId = hash.replace(/^#/, "");
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
  }, [hash]);

  return (
    <>
      <Navbar sectionLinks={navLinks} />
      <Hero />
      <Services />
      <Recents />
      <Location />
      <Cta />
      <Footer />
    </>
  );
}

export default Index;
