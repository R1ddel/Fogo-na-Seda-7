import Link from "next/link";

export function Logo({
  size = "md",
  href = "/",
}: {
  size?: "sm" | "md" | "lg" | "hero";
  href?: string;
}) {
  const h = size === "hero" ? 64 : size === "lg" ? 56 : size === "sm" ? 56 : 52;
  const w = Math.round(h * (132 / 56));

  return (
    <Link href={href} className="home-logo" aria-label="Fogo na Seda Tabacaria">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/home/logo-lockup.png"
        alt=""
        width={w}
        height={h}
        className="home-logo-img"
      />
    </Link>
  );
}
