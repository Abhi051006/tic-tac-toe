"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Gamepad2, History, Home, Settings, Trophy, UserRound, UsersRound } from "lucide-react";
import { useAppData } from "@/components/providers/app-data-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/", label: "Home", icon: Home },
  { href: "/play", label: "Play", icon: Gamepad2 },
  { href: "/statistics", label: "Statistics", icon: BarChart3 },
  { href: "/history", label: "History", icon: History },
  { href: "/achievements", label: "Achievements", icon: Trophy },
  { href: "/leaderboard", label: "Leaderboard", icon: UsersRound },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, stats } = useAppData();
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <div className="mx-auto flex min-h-screen max-w-[1640px]">
        <aside className="hidden w-[250px] shrink-0 border-r border-[var(--line)] bg-[var(--panel)] px-5 py-7 lg:flex lg:flex-col">
          <Link href="/" className="mb-10 flex items-center gap-3 px-2">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[var(--accent)] font-display text-xl font-black text-white shadow-lg shadow-sky-950/15">XO</span>
            <span>
              <span className="block font-display text-lg font-black tracking-tight">Noughts</span>
              <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Play smarter</span>
            </span>
          </Link>
          <nav className="space-y-1" aria-label="Main navigation">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={cn("nav-link", active && "nav-link-active")}>
                  <Icon size={18} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto rounded-2xl border border-[var(--line)] bg-[var(--canvas-soft)] p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">Current streak</p>
            <p className="mt-1 font-display text-3xl font-black">{stats.currentStreak} <span className="text-base text-[var(--muted)]">wins</span></p>
            <Link href="/statistics" className="mt-3 inline-flex text-sm font-bold text-[var(--accent)] hover:underline">View performance</Link>
          </div>
        </aside>

        <div className="min-w-0 flex-1 pb-20 lg:pb-0">
          <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[var(--line)] bg-[color:var(--canvas)/0.88] px-5 backdrop-blur-xl sm:px-8">
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent)] font-display font-black text-white">XO</span>
              <span className="font-display font-black">Noughts</span>
            </Link>
            <div className="hidden lg:block" />
            <div className="flex items-center gap-2 sm:gap-3">
              <Link href="/settings" className="icon-button" aria-label="Open settings"><Settings size={19} /></Link>
              <Link href={user ? "/profile" : "/auth/login"} className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--panel)] py-1.5 pl-1.5 pr-3 transition hover:border-[var(--accent)]">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--accent-soft)] text-xs font-black text-[var(--accent)]">{profile.avatar.slice(0, 1).toUpperCase()}</span>
                <span className="hidden max-w-28 truncate text-sm font-bold sm:inline">{user ? (user.user_metadata.display_name || user.email) : "Sign in"}</span>
                <UserRound className="hidden sm:block" size={15} aria-hidden="true" />
              </Link>
              {user && <button className="hidden text-xs font-bold text-[var(--muted)] hover:text-[var(--accent)] md:block" onClick={() => void signOut()}>Log out</button>}
            </div>
          </header>
          {children}
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-[72px] items-center justify-around border-t border-[var(--line)] bg-[color:var(--panel)/0.96] px-2 backdrop-blur-xl lg:hidden" aria-label="Mobile navigation">
        {navigation.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={cn("mobile-nav-link", active && "mobile-nav-link-active")}>
              <Icon size={19} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
