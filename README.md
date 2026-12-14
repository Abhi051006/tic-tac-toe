# Noughts

A polished, offline-first Tic-Tac-Toe platform built with Next.js, TypeScript, and Supabase. It offers four real AI levels, local Pass & Play, guest progress, cloud accounts, validated game history, achievements, themes, replay, and an authenticated leaderboard.

## Screenshots

Add product screenshots here after deployment.

## Features

- Four distinct AI difficulties: Easy, Medium, Hard, and an optimal Minimax-based Impossible mode.
- Pass & Play with an optional privacy handoff screen between turns.
- Guest-first play with local history, statistics, settings, profile, achievements, replay, and offline support.
- Supabase Auth: email/password signup, login, logout, password reset, persistent sessions, and optional Google OAuth.
- Cloud profile editing, validated cloud game saving, guest-progress import, account deletion Edge Function, and authenticated leaderboard.
- Row Level Security on all private Supabase data. Browser clients never receive a service-role key.
- Light, dark, and system display modes plus six board themes and four symbol styles.
- Optional interaction-gated sound, reduced-motion support, keyboard-accessible cells, responsive navigation, and PWA shell caching.

## Stack

- Next.js App Router, React 19, TypeScript, Tailwind CSS
- Supabase Auth, PostgreSQL, Row Level Security, Storage policies, and Edge Functions
- Lucide icons, Sonner notifications, next-themes, Zod, Vitest

## Architecture

```text
app/                    Routes and application shell
components/game/        Game UI and interaction flow
components/dashboard/   Statistics, history, achievements, profile, settings
game/engine/            Board rules, game state, and win detection
game/ai/                Difficulty strategies and Minimax search
lib/supabase/           Browser/server clients and cloud game services
supabase/migrations/    Database schema, RLS, RPCs, and triggers
supabase/functions/     Privileged account deletion Edge Function
```

The game engine is independent of React. Completed cloud games go through `save_completed_game`, which verifies the move sequence, player alternation, winning board, move count, and reported result before inserting data and refreshing statistics.

## Supabase Setup

1. Create a Supabase project.
2. In the SQL Editor, run [0001_noughts.sql](./supabase/migrations/0001_noughts.sql).
3. Create a public Storage bucket named `avatars` if you enable avatar uploads. The migration includes owner-scoped object policies.
4. In Authentication settings, add `http://localhost:3000/auth/callback` and your deployed `/auth/callback` URL as redirect URLs.
5. Enable the Email provider. Enable Google only if you configure its provider credentials in Supabase.
6. Deploy the delete-account function:

```bash
supabase functions deploy delete-account
```

`SUPABASE_SERVICE_ROLE_KEY` is used only inside that Edge Function. Never add it to `.env.local`, Vercel public environment variables, or frontend code.

## Environment Variables

Copy `.env.example` to `.env.local` and supply values from Supabase:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Without these values, the application stays fully playable in guest mode. Cloud auth, sync, imports, and the leaderboard display a clear configuration state instead of failing.

## Local Development

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`. `npm` works too if it is installed correctly on your system.

## Testing And Validation

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm build
```

The test suite covers board outcomes, illegal moves, state transitions, AI wins/blocks, legal AI moves, Minimax choice, and an exhaustive search proving the Impossible AI cannot lose when it plays as O.

## Deploy To Vercel

1. Push this repository to a Git provider and import it in Vercel.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel's Environment Variables.
3. Deploy. Add the final Vercel URL to Supabase Auth redirect URLs.
4. Deploy `delete-account` with the Supabase CLI once. The function reads server-side Supabase secrets from its own environment.

## Known Limitations

- The app is designed for single-device Pass & Play; it does not include real-time remote multiplayer.
- Offline play caches the app shell after its first visit. Auth, cloud synchronization, and leaderboard data require an internet connection.
- Avatar upload UI can be added once the `avatars` bucket is enabled; owner-scoped Storage policies are already supplied.
