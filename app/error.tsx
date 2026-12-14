"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="grid min-h-screen place-items-center bg-[var(--canvas)] p-6 text-center"><section className="game-surface max-w-md p-8"><p className="eyebrow">Something went wrong</p><h1 className="mt-3 font-display text-4xl font-black">The board is still here.</h1><p className="mt-3 leading-7 text-[var(--muted)]">Try loading this view again. Your locally saved games remain on this device.</p><div className="mt-7 flex justify-center gap-3"><button className="primary-button" onClick={reset}>Try again</button><Link href="/" className="secondary-button">Home</Link></div></section></main>;
}
