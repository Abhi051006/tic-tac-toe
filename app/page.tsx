import Link from "next/link";
import { ArrowUpRight, Bot, Compass, Globe, Play, Trophy, Users } from "lucide-react";
import { AppShell } from "@/components/navigation/app-shell";

export default function Home() {
  return (
    <AppShell>
      <main className="overflow-hidden">
        <section className="relative mx-auto max-w-7xl px-5 pb-16 pt-14 sm:px-8 sm:pt-20 lg:pb-24">
          <div className="hero-orb hero-orb-one" /><div className="hero-orb hero-orb-two" />
          <div className="relative max-w-3xl">
            <p className="eyebrow">The original strategy game, evolved</p>
            <h1 className="mt-5 font-display text-6xl font-black leading-[0.9] tracking-[-0.055em] sm:text-7xl lg:text-8xl">TIC TAC<br /><span className="text-[var(--accent)]">TOE.</span></h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-[var(--muted)] sm:text-xl">Classic strategy. Smarter opponents. Create private rooms, duel friends live, or match online with smart AI fallback.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/play?mode=online" className="primary-button"><Globe size={18} /> Play with Friends</Link>
              <Link href="/play" className="secondary-button"><Play size={18} fill="currentColor" /> Play vs AI</Link>
              <Link href="/play?mode=pass_and_play" className="secondary-button"><Users size={18} /> Pass & Play</Link>
            </div>
            <div className="mt-12 flex flex-wrap gap-x-9 gap-y-4 text-sm font-bold text-[var(--muted)]">
              <span className="flex items-center gap-2"><Globe size={17} className="text-[var(--accent)]" /> 2-Player Friend Rooms</span>
              <span className="flex items-center gap-2"><Bot size={17} className="text-[var(--accent)]" /> Minimax AI Fallback</span>
              <span className="flex items-center gap-2"><Trophy size={17} className="text-[var(--accent)]" /> Progress that stays yours</span>
            </div>
          </div>
          <div className="hero-board-preview" aria-hidden="true"><span className="preview-x">X</span><span /><span className="preview-o">O</span><span /><span className="preview-x">X</span><span /><span /><span /><span className="preview-o">O</span></div>
        </section>
        <section className="border-y border-[var(--line)] bg-[var(--panel)]">
          <div className="mx-auto grid max-w-7xl gap-px sm:grid-cols-3">
            <Feature icon={<Globe />} number="01" title="Online Friend Rooms" text="Create 2-player rooms with custom codes and shareable links, or search for a random match with AI fallback." />
            <Feature icon={<Bot />} number="02" title="Sharp AI opponents" text="From forgiving Rookie to an unbeatable Machine, our Minimax engine plays every game dynamically." />
            <Feature icon={<Trophy />} number="03" title="Build your record" text="Track real games, streaks, achievements, and cloud account statistics across devices." />
          </div>
        </section>
        <section className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-5 py-12 sm:px-8 md:flex-row md:items-center">
          <div><p className="eyebrow">Ready when you are</p><h2 className="mt-2 font-display text-3xl font-black">Your next board is waiting.</h2></div>
          <Link href="/play?mode=online" className="secondary-button w-fit">Play Online Now <ArrowUpRight size={18} /></Link>
        </section>
      </main>
    </AppShell>
  );
}

function Feature({ icon, number, title, text }: { icon: React.ReactNode; number: string; title: string; text: string }) {
  return <article className="bg-[var(--panel)] p-7 sm:p-9"><div className="flex items-center justify-between text-[var(--accent)]">{icon}<span className="font-display text-sm font-black text-[var(--muted)]">{number}</span></div><h2 className="mt-7 font-display text-2xl font-black">{title}</h2><p className="mt-2 max-w-sm leading-7 text-[var(--muted)]">{text}</p></article>;
}
