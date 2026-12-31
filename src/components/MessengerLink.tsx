import { FaFacebookMessenger } from "react-icons/fa6";
import { MESSENGER_URL } from "../constants/links";

type MessengerLinkProps = {
  label: string;
  iconSize?: number;
  className?: string;
};

export default function MessengerLink({
  label,
  iconSize = 16,
  className = "",
}: MessengerLinkProps) {
  return (
    <a
      href={MESSENGER_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`btn-messenger whitespace-nowrap ${className}`.trim()}
    >
      <FaFacebookMessenger size={iconSize} aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}
