import type { MouseEvent } from "react";

export const SCRAMBLE_REPLAY_EVENT = "cortessentials:scramble-price";

export function handleSectionLinkClick(
  e: MouseEvent<HTMLAnchorElement>,
  href: string,
) {
  if (!href.startsWith("#")) return;
  const targetId = href.slice(1);

  if (targetId === "home-service") {
    window.dispatchEvent(new CustomEvent(SCRAMBLE_REPLAY_EVENT));
  }

  if (window.location.hash === href) {
    e.preventDefault();
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
  }
}
