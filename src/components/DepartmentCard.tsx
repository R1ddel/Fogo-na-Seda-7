import Link from "next/link";
import type { Department } from "@/data/products";

export function DepartmentCard({
  department,
  index = 0,
}: {
  department: Department;
  index?: number;
}) {
  return (
    <article
      className="card-surface animate-fade-up group flex flex-col"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <Link href={department.href} className="card-media relative block aspect-[16/10] overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(circle at 62% 38%, ${department.accent}99, transparent 52%),
              radial-gradient(circle at 20% 80%, rgba(0,0,0,0.55), transparent 45%),
              linear-gradient(145deg, #1c130c, #070707 72%)
            `,
          }}
        />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(120deg,transparent,transparent_14px,rgba(232,185,35,0.035)_14px,rgba(232,185,35,0.035)_28px)]" />
        <div className="product-photo-sheen" />
        {department.ageRestricted && (
          <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border-2 border-gold bg-black/70 text-xs font-bold text-gold">
            18+
          </span>
        )}
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 via-black/10 to-transparent p-4">
          <span className="font-display text-lg font-bold tracking-tight text-white drop-shadow-md md:text-xl">
            {department.title}
          </span>
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="text-sm leading-relaxed text-muted">
          {department.description}
        </p>
        <Link
          href={department.href}
          className="mt-auto inline-flex w-fit items-center rounded-[var(--radius-sm)] bg-gold px-4 py-2 text-sm font-bold text-black transition hover:bg-gold-bright"
        >
          Explorar ›
        </Link>
      </div>
    </article>
  );
}
