import type { ComponentPropsWithRef } from "react";
import { FaFacebookMessenger } from "react-icons/fa6";
import { MESSENGER_URL } from "../constants/links";

export type MessengerLinkProps = Omit<
  ComponentPropsWithRef<"a">,
  "children"
> & {
  label: string;
  iconSize?: number;
};

export default function MessengerLink({
  label,
  iconSize = 16,
  href = MESSENGER_URL,
  target = "_blank",
  rel = "noopener noreferrer",
  className = "",
  ...anchorProps
}: MessengerLinkProps) {
  return (
    <a
      href={href}
      target={target}
      rel={rel}
      className={`btn-messenger whitespace-nowrap ${className}`.trim()}
      {...anchorProps}
    >
      <FaFacebookMessenger size={iconSize} aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}
