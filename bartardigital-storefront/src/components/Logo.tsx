import Image from "next/image";
import Link from "next/link";

export function Logo() {
  return (
    <Link className="btLogo" href="/" aria-label="برتر دیجیتال - رضایت پس از خرید">
      <Image className="btLogoWide" src="/legacy/img/bartardigital-with-rahati.svg" width={319} height={51} alt="برتر دیجیتال - رضایت پس از خرید" priority />
      <Image className="btLogoCompact" src="/legacy/img/bartardigital-logo.svg" width={152} height={49} alt="برتر دیجیتال" priority />
    </Link>
  );
}
