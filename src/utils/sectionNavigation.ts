import type { MouseEvent } from "react";

export const SECTION_NAVIGATE_EVENT = "cortessentials:section-navigate";

export type SectionNavigateEventDetail = {
  sectionId: string;
};

export function handleSectionLinkClick(
  e: MouseEvent<HTMLAnchorElement>,
  href: string,
) {
  if (!href.startsWith("#")) return;
  const sectionId = href.slice(1);

  window.dispatchEvent(
    new CustomEvent<SectionNavigateEventDetail>(SECTION_NAVIGATE_EVENT, {
      detail: { sectionId },
    }),
  );

  if (window.location.hash === href) {
    e.preventDefault();
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  }
}
