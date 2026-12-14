import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="eyebrow">{eyebrow}</p><h1 className="mt-2 font-display text-4xl font-black tracking-tight sm:text-5xl">{title}</h1><p className="mt-2 max-w-2xl leading-7 text-[var(--muted)]">{description}</p></div>{action}</div>;
}

export function StatCard({ label, value, detail, accent = false }: { label: string; value: string | number; detail?: string; accent?: boolean }) {
  return <article className={cn("rounded-2xl border p-5", accent ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-[var(--panel)]")}><p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">{label}</p><p className="mt-2 font-display text-3xl font-black">{value}</p>{detail && <p className="mt-1 text-sm text-[var(--muted)]">{detail}</p>}</article>;
}
