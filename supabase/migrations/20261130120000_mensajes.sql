-- =============================================================================
-- Mensajes entre el entrenador y cada cliente (chat privado por cliente).
--
--   * Cada mensaje pertenece a UN cliente (su conversación con el entrenador).
--   * Lo ven solo el entrenador de ese cliente y el propio cliente (y este
--     último solo si tiene el acceso al portal activado).
--   * Quién escribe lo pone siempre la base de datos: nadie puede hacerse pasar
--     por el otro.
--   * Nadie edita mensajes. Marcar como leído se hace con
--     marcar_mensajes_leidos(), que solo marca los mensajes del OTRO.
--   * Un mensaje puede ir ligado a un tema (objetivos, dieta, entreno) o a un
--     día concreto ("el jueves se me complica"): columnas tema y fecha.
--   * El entrenador puede borrar mensajes; el cliente no. Al borrar la ficha
--     del cliente se borra toda la conversación (RGPD).
-- =============================================================================

create table if not exists public.mensajes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  autor_id uuid references public.perfiles (id) on delete set null,
  de_entrenador boolean not null default false,
  texto text not null check (char_length(btrim(texto)) between 1 and 4000),
  tema text not null default 'general'
    check (tema in ('general', 'objetivos', 'dieta', 'entreno', 'dia')),
  fecha date,
  leido_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists mensajes_cliente_fecha on public.mensajes (cliente_id, created_at);
create index if not exists mensajes_sin_leer on public.mensajes (cliente_id, de_entrenador) where leido_at is null;

-- Autor, remitente, fecha y "leído" los pone la base de datos al crear el mensaje
create or replace function public.preparar_mensaje() returns trigger
language plpgsql as $$
begin
  new.autor_id = auth.uid();
  new.de_entrenador = public.es_entrenador();
  new.leido_at = null;
  new.created_at = now();
  return new;
end $$;

drop trigger if exists mensajes_preparar on public.mensajes;
create trigger mensajes_preparar before insert on public.mensajes
  for each row execute function public.preparar_mensaje();

alter table public.mensajes enable row level security;

drop policy if exists "entrenador ve mensajes" on public.mensajes;
create policy "entrenador ve mensajes" on public.mensajes for select
  using (public.es_mi_cliente(cliente_id));
drop policy if exists "entrenador escribe mensajes" on public.mensajes;
create policy "entrenador escribe mensajes" on public.mensajes for insert
  with check (public.es_mi_cliente(cliente_id));
drop policy if exists "entrenador borra mensajes" on public.mensajes;
create policy "entrenador borra mensajes" on public.mensajes for delete
  using (public.es_mi_cliente(cliente_id));

drop policy if exists "cliente ve sus mensajes" on public.mensajes;
create policy "cliente ve sus mensajes" on public.mensajes for select
  using (public.soy_cliente(cliente_id));
drop policy if exists "cliente escribe mensajes" on public.mensajes;
create policy "cliente escribe mensajes" on public.mensajes for insert
  with check (public.soy_cliente(cliente_id));

revoke all on public.mensajes from anon;
revoke update on public.mensajes from authenticated;
grant select, insert, delete on public.mensajes to authenticated;

-- Marca como leídos los mensajes que ha escrito la otra parte en esta conversación
create or replace function public.marcar_mensajes_leidos(p_cliente uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.es_mi_cliente(p_cliente) then
    update public.mensajes set leido_at = now()
     where cliente_id = p_cliente and not de_entrenador and leido_at is null;
  elsif public.soy_cliente(p_cliente) then
    update public.mensajes set leido_at = now()
     where cliente_id = p_cliente and de_entrenador and leido_at is null;
  else
    raise exception 'No autorizado';
  end if;
end $$;

revoke execute on function public.marcar_mensajes_leidos(uuid) from public, anon;
grant execute on function public.marcar_mensajes_leidos(uuid) to authenticated;
