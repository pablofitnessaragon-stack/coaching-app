-- =============================================================================
-- Entrenamiento (fuerza y cardio).
--
--   * ejercicios_propios: ejercicios que crea el entrenador además de la
--     biblioteca común (que vive en el código, con sus fotos).
--   * plantillas_entrenamiento: sesiones reutilizables ("Pierna A", "Cardio
--     zona 2"...) solo del entrenador.
--   * entrenamientos: la sesión que le toca a un cliente un día concreto.
--     Los bloques (ejercicios con series/reps o cardio) van en JSON.
--     El cliente marca lo que ha hecho, cómo se ha sentido y un comentario,
--     SOLO con registrar_entreno() (no puede cambiar lo que le ha puesto el
--     entrenador).
-- Seguridad: entrenador con es_mi_cliente(); cliente con soy_cliente() (solo
-- si tiene el acceso al portal activado). Borrar un cliente borra sus entrenos.
-- =============================================================================

-- ¿El usuario conectado es cliente (con acceso) de este entrenador?
create or replace function public.es_mi_entrenador(p_entrenador uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.clientes
    where usuario_id = auth.uid() and acceso_portal and entrenador_id = p_entrenador
  );
$$;

-- ---------- Ejercicios propios del entrenador ----------
create table if not exists public.ejercicios_propios (
  id uuid primary key default gen_random_uuid(),
  entrenador_id uuid not null references public.perfiles (id) on delete cascade default auth.uid(),
  nombre text not null check (char_length(trim(nombre)) between 2 and 120),
  grupo text not null,
  equipo text not null default 'otro',
  pasos text[] not null default '{}',
  video_url text check (video_url is null or video_url ~ '^https://'),
  created_at timestamptz not null default now()
);
create index if not exists ejercicios_propios_entrenador_idx on public.ejercicios_propios (entrenador_id);

-- ---------- Plantillas ----------
create table if not exists public.plantillas_entrenamiento (
  id uuid primary key default gen_random_uuid(),
  entrenador_id uuid not null references public.perfiles (id) on delete cascade default auth.uid(),
  titulo text not null check (char_length(trim(titulo)) between 2 and 80),
  tipo text not null default 'fuerza' check (tipo in ('fuerza', 'cardio', 'mixto')),
  notas text not null default '',
  ejercicios jsonb not null default '[]' check (jsonb_typeof(ejercicios) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists plantillas_entrenamiento_entrenador_idx on public.plantillas_entrenamiento (entrenador_id);
drop trigger if exists plantillas_updated_at on public.plantillas_entrenamiento;
create trigger plantillas_updated_at before update on public.plantillas_entrenamiento
  for each row execute function public.tocar_updated_at();

-- ---------- Entrenamientos de cada cliente ----------
create table if not exists public.entrenamientos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  fecha date not null,
  titulo text not null check (char_length(trim(titulo)) between 2 and 80),
  tipo text not null default 'fuerza' check (tipo in ('fuerza', 'cardio', 'mixto')),
  notas text not null default '',
  ejercicios jsonb not null default '[]' check (jsonb_typeof(ejercicios) = 'array'),
  -- Lo rellena el cliente con registrar_entreno()
  hechos smallint[] not null default '{}',
  sensacion smallint check (sensacion between 1 and 5),
  comentario_cliente text check (char_length(comentario_cliente) <= 1000),
  completado_en timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists entrenamientos_cliente_fecha_idx on public.entrenamientos (cliente_id, fecha);
drop trigger if exists entrenamientos_updated_at on public.entrenamientos;
create trigger entrenamientos_updated_at before update on public.entrenamientos
  for each row execute function public.tocar_updated_at();

-- ---------- Reglas de acceso (RLS) ----------
alter table public.ejercicios_propios enable row level security;
alter table public.plantillas_entrenamiento enable row level security;
alter table public.entrenamientos enable row level security;

drop policy if exists "entrenador gestiona sus ejercicios" on public.ejercicios_propios;
create policy "entrenador gestiona sus ejercicios" on public.ejercicios_propios for all
  using (entrenador_id = auth.uid() and public.es_entrenador())
  with check (entrenador_id = auth.uid() and public.es_entrenador());
drop policy if exists "cliente ve los ejercicios de su entrenador" on public.ejercicios_propios;
create policy "cliente ve los ejercicios de su entrenador" on public.ejercicios_propios for select
  using (public.es_mi_entrenador(entrenador_id));

drop policy if exists "entrenador gestiona sus plantillas" on public.plantillas_entrenamiento;
create policy "entrenador gestiona sus plantillas" on public.plantillas_entrenamiento for all
  using (entrenador_id = auth.uid() and public.es_entrenador())
  with check (entrenador_id = auth.uid() and public.es_entrenador());

drop policy if exists "entrenador gestiona entrenamientos" on public.entrenamientos;
create policy "entrenador gestiona entrenamientos" on public.entrenamientos for all
  using (public.es_mi_cliente(cliente_id)) with check (public.es_mi_cliente(cliente_id));
drop policy if exists "cliente ve sus entrenamientos" on public.entrenamientos;
create policy "cliente ve sus entrenamientos" on public.entrenamientos for select
  using (public.soy_cliente(cliente_id));

-- ---------- El cliente apunta lo que ha hecho ----------
create or replace function public.registrar_entreno(
  p_entreno uuid,
  p_hechos smallint[],
  p_sensacion smallint,
  p_comentario text,
  p_terminado boolean
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_cliente uuid;
begin
  select cliente_id into v_cliente from public.entrenamientos where id = p_entreno;
  if v_cliente is null or not public.soy_cliente(v_cliente) then
    raise exception 'No autorizado';
  end if;
  update public.entrenamientos set
    hechos = coalesce(p_hechos, '{}'),
    sensacion = p_sensacion,
    comentario_cliente = nullif(trim(left(p_comentario, 1000)), ''),
    completado_en = case when p_terminado then coalesce(completado_en, now()) else null end
  where id = p_entreno;
end $$;

-- ---------- Permisos ----------
revoke all on public.ejercicios_propios, public.plantillas_entrenamiento, public.entrenamientos from anon;
grant select, insert, update, delete on public.ejercicios_propios, public.plantillas_entrenamiento, public.entrenamientos to authenticated;
revoke execute on function public.registrar_entreno(uuid, smallint[], smallint, text, boolean) from public, anon;
revoke execute on function public.es_mi_entrenador(uuid) from public, anon;
grant execute on function public.registrar_entreno(uuid, smallint[], smallint, text, boolean) to authenticated;
grant execute on function public.es_mi_entrenador(uuid) to authenticated;
