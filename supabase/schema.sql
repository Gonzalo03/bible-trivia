-- Versículos bíblicos
create table questions (
  id uuid primary key default gen_random_uuid(),
  full_text text not null,
  reference text not null
);

-- Salas de juego
create table rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  status text not null default 'waiting',
  player1_id uuid not null,
  player2_id uuid,
  player1_hp int not null default 100,
  player2_hp int not null default 100,
  current_turn uuid not null,
  -- jsonb shape: { questionId, fullText, reference, encryptedText, targetWord, options[] }
  current_question jsonb,
  current_revealed text default '',
  winner_id uuid,
  created_at timestamptz default now()
);

alter publication supabase_realtime add table rooms;

insert into questions (full_text, reference) values
  ('De tal manera amó Dios al mundo, que dio a su Hijo unigénito, para que todo aquel que cree en él no se pierda, sino que tenga vida eterna.', 'Juan 3:16'),
  ('Todo lo puedo en Cristo que me fortalece.', 'Filipenses 4:13'),
  ('El Señor es mi pastor, nada me faltará.', 'Salmos 23:1'),
  ('Porque yo sé los planes que tengo para ustedes, planes de bienestar y no de calamidad, para darles un futuro y una esperanza.', 'Jeremías 29:11'),
  ('Confía en el Señor con todo tu corazón, y no te apoyes en tu propio entendimiento.', 'Proverbios 3:5');

alter table questions enable row level security;
alter table rooms enable row level security;

create policy "questions_read" on questions for select using (true);
create policy "rooms_read" on rooms for select using (true);
create policy "rooms_insert" on rooms for insert with check (auth.uid() = player1_id);
create policy "rooms_update" on rooms for update using (
  auth.uid() = player1_id or auth.uid() = player2_id
);

-- RPC: pregunta aleatoria
create or replace function get_random_question()
returns table (id uuid, full_text text, reference text)
language sql
as $$
  select id, full_text, reference from questions order by random() limit 1;
$$;

-- RPC: aplicar daño atómicamente (FOR UPDATE para evitar race conditions)
create or replace function apply_damage(p_room_id uuid, p_player_id uuid, p_damage int)
returns table (new_hp int, finished boolean, winner_id uuid)
language plpgsql
as $$
declare
  v_player1_id uuid;
  v_player1_hp int;
  v_player2_hp int;
  v_new_hp int;
  v_finished boolean := false;
  v_winner_id uuid := null;
begin
  select player1_id, player1_hp, player2_hp
    into v_player1_id, v_player1_hp, v_player2_hp
    from rooms where id = p_room_id for update;

  if p_player_id = v_player1_id then
    v_new_hp := greatest(0, v_player1_hp - p_damage);
    update rooms set player1_hp = v_new_hp where id = p_room_id;
    if v_new_hp = 0 then
      v_finished := true;
      v_winner_id := (select player2_id from rooms where id = p_room_id);
    end if;
  else
    v_new_hp := greatest(0, v_player2_hp - p_damage);
    update rooms set player2_hp = v_new_hp where id = p_room_id;
    if v_new_hp = 0 then
      v_finished := true;
      v_winner_id := v_player1_id;
    end if;
  end if;

  if v_finished then
    update rooms set status = 'finished', winner_id = v_winner_id where id = p_room_id;
  end if;

  return query select v_new_hp, v_finished, v_winner_id;
end;
$$;
