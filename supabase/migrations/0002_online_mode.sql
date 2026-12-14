-- Migration 0002: Add 'online' to games table mode constraint

alter table public.games drop constraint if exists games_mode_check;
alter table public.games add constraint games_mode_check check (mode in ('ai', 'pass_and_play', 'online'));

-- Update save_completed_game to support 'online' mode
create or replace function public.save_completed_game(p_game jsonb, p_moves jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid(); v_game_id uuid; v_board text[] := array_fill(null::text, array[9]);
  v_mode text := p_game ->> 'mode'; v_start text := p_game ->> 'starting_player'; v_player_symbol text := p_game ->> 'player_symbol';
  v_result text := p_game ->> 'result'; v_outcome text; v_expected text; v_move jsonb; v_position integer; v_player text; v_index integer := 0;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if v_mode not in ('ai', 'pass_and_play', 'online') then raise exception 'Invalid mode'; end if;
  if v_start not in ('X', 'O') or v_player_symbol not in ('X', 'O') then raise exception 'Invalid symbol'; end if;
  if v_result not in ('win', 'loss', 'draw') then raise exception 'Invalid result'; end if;
  if jsonb_typeof(p_moves) <> 'array' or jsonb_array_length(p_moves) not between 1 and 9 then raise exception 'Invalid moves'; end if;
  if coalesce((p_game ->> 'move_count')::integer, -1) <> jsonb_array_length(p_moves) then raise exception 'Move count mismatch'; end if;
  if coalesce((p_game ->> 'duration')::integer, -1) not between 0 and 14400 then raise exception 'Invalid duration'; end if;
  if (v_mode = 'ai' and coalesce(p_game ->> 'difficulty', '') not in ('easy', 'medium', 'hard', 'impossible')) or (v_mode <> 'ai' and p_game ->> 'difficulty' is not null) then raise exception 'Invalid difficulty'; end if;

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
