-- Run this migration in the Supabase SQL Editor, or with the Supabase CLI.
-- Application users never need a service-role key; all browser access uses the anon key + RLS.

create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 2 and 32),
  avatar_url text,
  bio text not null default '' check (char_length(bio) <= 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_username_lower_unique on public.profiles (lower(username));

create table public.games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('ai', 'pass_and_play')),
  opponent text not null check (char_length(opponent) between 1 and 40),
  difficulty text check (difficulty in ('easy', 'medium', 'hard', 'impossible')),
  result text not null check (result in ('win', 'loss', 'draw')),
  starting_player text not null check (starting_player in ('X', 'O')),
  player_symbol text not null check (player_symbol in ('X', 'O')),
  duration integer not null check (duration between 0 and 14400),
  move_count smallint not null check (move_count between 1 and 9),
  created_at timestamptz not null default now(),
  check ((mode = 'ai' and difficulty is not null) or (mode = 'pass_and_play' and difficulty is null))
);
create index games_user_created_idx on public.games (user_id, created_at desc);
create index games_user_result_idx on public.games (user_id, result);
create index games_difficulty_idx on public.games (difficulty) where mode = 'ai';

create table public.game_moves (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  player text not null check (player in ('X', 'O')),
  position smallint not null check (position between 0 and 8),
  move_number smallint not null check (move_number between 1 and 9),
  created_at timestamptz not null default now(),
  unique (game_id, move_number),
  unique (game_id, position)
);
create index game_moves_game_idx on public.game_moves (game_id, move_number);

create table public.statistics (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  total_games integer not null default 0,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  win_rate numeric(5,2) not null default 0,
  current_streak integer not null default 0,
  best_streak integer not null default 0,
  ai_stats jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  check (total_games >= 0 and wins >= 0 and losses >= 0 and draws >= 0)
);

create table public.achievements (
  id text primary key,
  name text not null unique,
  description text not null,
  icon text not null,
  requirement_type text not null,
  requirement_value integer not null check (requirement_value > 0)
);

create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  progress integer not null default 0 check (progress >= 0),
  unlocked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);
create index user_achievements_user_idx on public.user_achievements (user_id);

create table public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  board_theme text not null default 'classic' check (board_theme in ('classic', 'neon', 'cyberpunk', 'glass', 'minimal', 'retro')),
  symbol_style text not null default 'classic' check (symbol_style in ('classic', 'rounded', 'neon', 'hand_drawn')),
  animations boolean not null default true,
  sound_enabled boolean not null default false,
  sound_volume smallint not null default 65 check (sound_volume between 0 and 100),
  preferred_difficulty text not null default 'medium' check (preferred_difficulty in ('easy', 'medium', 'hard', 'impossible')),
  preferred_symbol text not null default 'X' check (preferred_symbol in ('X', 'O', 'random')),
  starting_player text not null default 'X' check (starting_player in ('X', 'O', 'random')),
  privacy_screen boolean not null default true,
  ai_thinking_delay smallint not null default 450 check (ai_thinking_delay in (250, 450, 800)),
  updated_at timestamptz not null default now()
);

insert into public.achievements (id, name, description, icon, requirement_type, requirement_value) values
  ('first-game', 'First Move', 'Play your first game.', 'Flag', 'games_played', 1),
  ('first-win', 'First Victory', 'Win your first game.', 'Trophy', 'wins', 1),
  ('streak-5', 'Winning Streak', 'Win 5 games in a row.', 'Flame', 'best_streak', 5),
  ('streak-10', 'Dominator', 'Win 10 games in a row.', 'Crown', 'best_streak', 10),
  ('easy-10', 'Beginner Crusher', 'Win 10 Easy AI games.', 'Zap', 'difficulty_wins', 10),
  ('medium-10', 'AI Challenger', 'Win 10 Medium AI games.', 'Swords', 'difficulty_wins', 10),
  ('hard-10', 'AI Slayer', 'Win 10 Hard AI games.', 'ShieldCheck', 'difficulty_wins', 10),
  ('machine-draw-10', 'Impossible Survivor', 'Draw against Impossible AI 10 times.', 'Bot', 'impossible_draws', 10),
  ('draw-10', 'Draw Master', 'Earn 10 draws.', 'Handshake', 'draws', 10),
  ('pass-25', 'Multiplayer Champion', 'Win 25 Pass & Play games as Player 1.', 'Users', 'pass_wins', 25)
on conflict (id) do update set name = excluded.name, description = excluded.description, icon = excluded.icon, requirement_type = excluded.requirement_type, requirement_value = excluded.requirement_value;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_username text;
begin
  v_username := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  if v_username !~ '^[a-z0-9_]{3,20}$' then
    v_username := 'player_' || substr(replace(new.id::text, '-', ''), 1, 10);
  end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, v_username, coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Player'));
  insert into public.statistics (user_id) values (new.id);
  insert into public.user_settings (user_id) values (new.id);
  insert into public.user_achievements (user_id, achievement_id)
  select new.id, id from public.achievements;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
create trigger profiles_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();
create trigger settings_updated_at before update on public.user_settings for each row execute procedure public.set_updated_at();

create or replace function public.board_outcome(p_board text[])
returns text language plpgsql immutable as $$
begin
  if p_board[1] is not null and p_board[1] = p_board[2] and p_board[2] = p_board[3] then return p_board[1]; end if;
  if p_board[4] is not null and p_board[4] = p_board[5] and p_board[5] = p_board[6] then return p_board[4]; end if;
  if p_board[7] is not null and p_board[7] = p_board[8] and p_board[8] = p_board[9] then return p_board[7]; end if;
  if p_board[1] is not null and p_board[1] = p_board[4] and p_board[4] = p_board[7] then return p_board[1]; end if;
  if p_board[2] is not null and p_board[2] = p_board[5] and p_board[5] = p_board[8] then return p_board[2]; end if;
  if p_board[3] is not null and p_board[3] = p_board[6] and p_board[6] = p_board[9] then return p_board[3]; end if;
  if p_board[1] is not null and p_board[1] = p_board[5] and p_board[5] = p_board[9] then return p_board[1]; end if;
  if p_board[3] is not null and p_board[3] = p_board[5] and p_board[5] = p_board[7] then return p_board[3]; end if;
  if array_position(p_board, null) is null then return 'draw'; end if;
  return null;
end;
$$;

-- This RPC is the only way an authenticated browser can create cloud game data.
-- It validates the complete move sequence, turn order, final board, and reported result.
create or replace function public.save_completed_game(p_game jsonb, p_moves jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid(); v_game_id uuid; v_board text[] := array_fill(null::text, array[9]);
  v_mode text := p_game ->> 'mode'; v_start text := p_game ->> 'starting_player'; v_player_symbol text := p_game ->> 'player_symbol';
  v_result text := p_game ->> 'result'; v_outcome text; v_expected text; v_move jsonb; v_position integer; v_player text; v_index integer := 0;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if v_mode not in ('ai', 'pass_and_play') then raise exception 'Invalid mode'; end if;
  if v_start not in ('X', 'O') or v_player_symbol not in ('X', 'O') then raise exception 'Invalid symbol'; end if;
  if v_result not in ('win', 'loss', 'draw') then raise exception 'Invalid result'; end if;
  if jsonb_typeof(p_moves) <> 'array' or jsonb_array_length(p_moves) not between 1 and 9 then raise exception 'Invalid moves'; end if;
  if coalesce((p_game ->> 'move_count')::integer, -1) <> jsonb_array_length(p_moves) then raise exception 'Move count mismatch'; end if;
  if coalesce((p_game ->> 'duration')::integer, -1) not between 0 and 14400 then raise exception 'Invalid duration'; end if;
  if (v_mode = 'ai' and coalesce(p_game ->> 'difficulty', '') not in ('easy', 'medium', 'hard', 'impossible')) or (v_mode = 'pass_and_play' and p_game ->> 'difficulty' is not null) then raise exception 'Invalid difficulty'; end if;

  for v_move in select value from jsonb_array_elements(p_moves) loop
    v_index := v_index + 1; v_position := (v_move ->> 'position')::integer; v_player := v_move ->> 'player';
    v_expected := case when mod(v_index, 2) = 1 then v_start else case when v_start = 'X' then 'O' else 'X' end end;
    if v_position not between 0 and 8 or v_player <> v_expected or v_board[v_position + 1] is not null then raise exception 'Illegal move sequence'; end if;
    v_board[v_position + 1] := v_player; v_outcome := public.board_outcome(v_board);
    if v_outcome is not null and v_index < jsonb_array_length(p_moves) then raise exception 'Moves after game completion'; end if;
  end loop;
  if v_outcome is null then raise exception 'Incomplete game'; end if;
  if (v_outcome = 'draw' and v_result <> 'draw') or (v_outcome <> 'draw' and v_result <> case when v_outcome = v_player_symbol then 'win' else 'loss' end) then raise exception 'Result does not match board'; end if;

  insert into public.games (user_id, mode, opponent, difficulty, result, starting_player, player_symbol, duration, move_count)
  values (v_user_id, v_mode, coalesce(nullif(p_game ->> 'opponent', ''), 'Opponent'), nullif(p_game ->> 'difficulty', ''), v_result, v_start, v_player_symbol, (p_game ->> 'duration')::integer, jsonb_array_length(p_moves)) returning id into v_game_id;
  v_index := 0;
  for v_move in select value from jsonb_array_elements(p_moves) loop
    v_index := v_index + 1;
    insert into public.game_moves (game_id, player, position, move_number) values (v_game_id, v_move ->> 'player', (v_move ->> 'position')::smallint, v_index);
  end loop;
  return v_game_id;
end;
$$;

create or replace function public.refresh_user_statistics()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_current integer; v_best integer; v_ai jsonb; v_level jsonb; v_key text;
begin
  select current_streak, best_streak, ai_stats into v_current, v_best, v_ai from public.statistics where user_id = new.user_id for update;
  v_current := case when new.result = 'win' then v_current + 1 else 0 end;
  if new.mode = 'ai' then
    v_key := new.difficulty; v_level := coalesce(v_ai -> v_key, '{"total_games":0,"wins":0,"losses":0,"draws":0}'::jsonb);
    v_ai := jsonb_set(v_ai, array[v_key], jsonb_build_object('total_games', (v_level ->> 'total_games')::integer + 1, 'wins', (v_level ->> 'wins')::integer + case when new.result = 'win' then 1 else 0 end, 'losses', (v_level ->> 'losses')::integer + case when new.result = 'loss' then 1 else 0 end, 'draws', (v_level ->> 'draws')::integer + case when new.result = 'draw' then 1 else 0 end));
  end if;
  update public.statistics set total_games = total_games + 1, wins = wins + case when new.result = 'win' then 1 else 0 end, losses = losses + case when new.result = 'loss' then 1 else 0 end, draws = draws + case when new.result = 'draw' then 1 else 0 end, current_streak = v_current, best_streak = greatest(v_best, v_current), ai_stats = v_ai, updated_at = now() where user_id = new.user_id;
  update public.statistics set win_rate = case when total_games = 0 then 0 else round((wins::numeric / total_games::numeric) * 100, 2) end where user_id = new.user_id;
  update public.user_achievements ua
  set progress = case ua.achievement_id
    when 'first-game' then (select total_games from public.statistics where user_id = new.user_id)
    when 'first-win' then (select wins from public.statistics where user_id = new.user_id)
    when 'streak-5' then (select best_streak from public.statistics where user_id = new.user_id)
    when 'streak-10' then (select best_streak from public.statistics where user_id = new.user_id)
    when 'easy-10' then coalesce((select (ai_stats -> 'easy' ->> 'wins')::integer from public.statistics where user_id = new.user_id), 0)
    when 'medium-10' then coalesce((select (ai_stats -> 'medium' ->> 'wins')::integer from public.statistics where user_id = new.user_id), 0)
    when 'hard-10' then coalesce((select (ai_stats -> 'hard' ->> 'wins')::integer from public.statistics where user_id = new.user_id), 0)
    when 'machine-draw-10' then coalesce((select (ai_stats -> 'impossible' ->> 'draws')::integer from public.statistics where user_id = new.user_id), 0)
    when 'draw-10' then (select draws from public.statistics where user_id = new.user_id)
    when 'pass-25' then (select count(*) from public.games where user_id = new.user_id and mode = 'pass_and_play' and result = 'win')
    else ua.progress end,
  unlocked_at = case when ua.unlocked_at is not null then ua.unlocked_at when case ua.achievement_id
    when 'first-game' then (select total_games from public.statistics where user_id = new.user_id)
    when 'first-win' then (select wins from public.statistics where user_id = new.user_id)
    when 'streak-5' then (select best_streak from public.statistics where user_id = new.user_id)
    when 'streak-10' then (select best_streak from public.statistics where user_id = new.user_id)
    when 'easy-10' then coalesce((select (ai_stats -> 'easy' ->> 'wins')::integer from public.statistics where user_id = new.user_id), 0)
    when 'medium-10' then coalesce((select (ai_stats -> 'medium' ->> 'wins')::integer from public.statistics where user_id = new.user_id), 0)
    when 'hard-10' then coalesce((select (ai_stats -> 'hard' ->> 'wins')::integer from public.statistics where user_id = new.user_id), 0)
    when 'machine-draw-10' then coalesce((select (ai_stats -> 'impossible' ->> 'draws')::integer from public.statistics where user_id = new.user_id), 0)
    when 'draw-10' then (select draws from public.statistics where user_id = new.user_id)
    when 'pass-25' then (select count(*) from public.games where user_id = new.user_id and mode = 'pass_and_play' and result = 'win')
    else 0 end >= (select requirement_value from public.achievements where id = ua.achievement_id) then now() else null end
  where ua.user_id = new.user_id;
  return new;
end;
$$;
create trigger game_refresh_statistics after insert on public.games for each row execute procedure public.refresh_user_statistics();

create or replace function public.leaderboard(p_limit integer default 50)
returns table (username text, display_name text, wins integer, win_rate numeric, best_streak integer, total_games integer, hard_wins integer, impossible_draws integer)
language sql stable security definer set search_path = public as $$
  select p.username, p.display_name, s.wins, s.win_rate, s.best_streak, s.total_games,
    coalesce((s.ai_stats -> 'hard' ->> 'wins')::integer, 0), coalesce((s.ai_stats -> 'impossible' ->> 'draws')::integer, 0)
  from public.statistics s join public.profiles p on p.id = s.user_id
  order by s.wins desc, s.win_rate desc, s.best_streak desc limit least(greatest(p_limit, 1), 100);
$$;

alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.game_moves enable row level security;
alter table public.statistics enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.user_settings enable row level security;

create policy "read own profile" on public.profiles for select using (auth.uid() = id);
create policy "update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "read own games" on public.games for select using (auth.uid() = user_id);
create policy "read own moves" on public.game_moves for select using (exists (select 1 from public.games where games.id = game_moves.game_id and games.user_id = auth.uid()));
create policy "read own statistics" on public.statistics for select using (auth.uid() = user_id);
create policy "read achievements" on public.achievements for select using (true);
create policy "read own achievement progress" on public.user_achievements for select using (auth.uid() = user_id);
create policy "read own settings" on public.user_settings for select using (auth.uid() = user_id);
create policy "insert own settings" on public.user_settings for insert with check (auth.uid() = user_id);
create policy "update own settings" on public.user_settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on function public.save_completed_game(jsonb, jsonb) from public;
grant execute on function public.save_completed_game(jsonb, jsonb) to authenticated;
revoke all on function public.leaderboard(integer) from public;
grant execute on function public.leaderboard(integer) to authenticated;

-- Create a public "avatars" Storage bucket in the Dashboard, then run these policies.
-- Public reads allow safe avatar URLs; writes remain restricted to the owner directory.
create policy "avatar uploads are owner scoped" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar updates are owner scoped" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar deletes are owner scoped" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
