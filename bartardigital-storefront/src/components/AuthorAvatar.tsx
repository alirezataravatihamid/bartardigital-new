import { SmartImage } from "./SmartImage";

export function AuthorAvatar({ name, src, size = "md" }: { name: string; src?: string | null; size?: "sm" | "md" | "lg" }) {
  return <span className={`authorAvatar ${size}`}><SmartImage src={src || "/theme/img/bartardigital-logo.svg"} alt={`تصویر ${name}`}/></span>;
}
