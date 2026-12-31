import haircutImg from "../assets/haircut-service.jpg";
import fadeDesignImg from "../assets/fade-design-service.jpg";
import eyebrowTrimImg from "../assets/eyebrow-trim-service.jpg";
import mustacheImg from "../assets/mustache-service.jpg";
import heroImg from "../assets/hero-image.jpg";

export type Service = {
  id: string;
  img: string;
  imgClassName?: string;
  label: string;
  caption?: string;
  actionLabel?: string;
  actionHref?: string;
};

export const services: Service[] = [
  {
    img: haircutImg,
    id: "haircut",
    label: "CORTE (Haircut)",
    caption: "Precision fades, tapers, and classic cuts tailored to your style.",
  },
  {
    img: fadeDesignImg,
    id: "fadeDesign",
    label: "Fade Designs",
    caption: "Crisp designs carefully trimmed to your liking.",
  },
  {
    img: eyebrowTrimImg,
    id: "eyebrowTrim",
    label: "Eyebrow Trim",
    caption: "Just as important as the haircut, making you look extra fresh.",
  },
  {
    img: mustacheImg,
    id: "mustache",
    label: "Mustache (Shave or Shape)",
    caption: "Get a clean shave or have your mustache shaped neatly.",
  },
  {
    img: heroImg,
    imgClassName: "object-[50%_38%]",
    id: "homeService",
    label: "Home Service",
    actionLabel: "Learn more",
    actionHref: "#home-service",
  },
];
