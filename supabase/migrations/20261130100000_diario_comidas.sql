-- =============================================================================
-- Diario de comidas del cliente.
--
--   * comidas_registradas: lo que apunta el cliente (o el entrenador) cada día,
--     con los gramos y las kcal/macros YA calculados en el momento de apuntarlo
--     (así el historial no cambia aunque luego se corrija un alimento).
--   * dias_diario: qué tipo de día fue (entreno / descanso / intenso), para
--     comparar con el objetivo correcto del plan.
--   * alimentos_propios: alimentos que crea el entrenador (los ven él y sus
--     clientes) o un cliente (los ve él y su entrenador). La base de alimentos
--     comunes vive en el código de la app (src/lib/alimentos/base.ts).
--
-- Privacidad (RLS): el entrenador ve y gestiona lo de SUS clientes; el cliente
-- solo lo suyo y solo con el acceso al portal activado (soy_cliente).
-- Borrar un cliente borra en cascada su diario y sus alimentos propios.
-- =============================================================================

-- Entrenador del cliente conectado (null si no es cliente con acceso)
create function public.mi_entrenador() returns uuid
language sql stable security definer set search_path = public as $$
  select entrenador_id from public.clientes where usuario_id = auth.uid() and acceso_portal limit 1;
$$;

-- ---------- Alimentos propios ----------
create table public.alimentos_propios (
  id uuid primary key default gen_random_uuid(),
  entrenador_id uuid not null references public.perfiles (id) on delete cascade,
  -- Si lo creó un cliente, su ficha (para borrarlo con él y exportarlo)
  cliente_id uuid references public.clientes (id) on delete cascade,
  creado_por uuid references auth.users (id) on delete set null,
  nombre text not null check (length(trim(nombre)) between 2 and 120),
  marca text,
  -- Por 100 g
  kcal numeric(6, 1) not null check (kcal between 0 and 950),
  proteina_g numeric(5, 1) not null check (proteina_g between 0 and 100),
  carbohidratos_g numeric(5, 1) not null check (carbohidratos_g between 0 and 100),
  grasa_g numeric(5, 1) not null check (grasa_g between 0 and 100),
  fibra_g numeric(5, 1) not null default 0 check (fibra_g between 0 and 100),
  -- Una medida casera opcional ("unidad", "ración", "bol"...)
  racion_nombre text,
  racion_g numeric(6, 1) check (racion_g > 0 and racion_g <= 2000),
  created_at timestamptz not null default now()
);
create index on public.alimentos_propios (entrenador_id);
create index on public.alimentos_propios (cliente_id);

-- Quién lo crea y de quién es lo pone siempre la base de datos
create function public.preparar_alimento_propio() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_cliente uuid;
  v_entrenador uuid;
begin
  if tg_op = 'INSERT' then
    new.creado_por := auth.uid();
    if public.es_entrenador() then
      new.entrenador_id := auth.uid();
      new.cliente_id := null;
    else
      select id, entrenador_id into v_cliente, v_entrenador
        from public.clientes where usuario_id = auth.uid() and acceso_portal limit 1;
      if v_cliente is null then
        raise exception 'No autorizado';
      end if;
      new.cliente_id := v_cliente;
      new.entrenador_id := v_entrenador;
    end if;
  else
    new.creado_por := old.creado_por;
    new.entrenador_id := old.entrenador_id;
    new.cliente_id := old.cliente_id;
  end if;
  return new;
end $$;

create trigger alimentos_propios_preparar before insert or update on public.alimentos_propios
  for each row execute function public.preparar_alimento_propio();

-- ---------- Tipo de día ----------
create table public.dias_diario (
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  fecha date not null,
  tipo_dia text not null check (tipo_dia in ('entreno', 'descanso', 'entreno_intenso')),
  primary key (cliente_id, fecha)
);

-- ---------- Comidas registradas ----------
create table public.comidas_registradas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  fecha date not null,
  comida text not null check (comida in ('desayuno', 'media_manana', 'comida', 'merienda', 'cena', 'otros')),
  -- "base:<clave>" (base de la app) o el id de alimentos_propios
  alimento_ref text,
  nombre text not null,
  gramos numeric(7, 1) not null check (gramos > 0 and gramos <= 5000),
  -- Cómo lo apuntó, p. ej. "2 × puñado (30 g)"; null si fue en gramos
  medida text,
  kcal numeric(7, 1) not null check (kcal >= 0),
  proteina_g numeric(6, 1) not null check (proteina_g >= 0),
  carbohidratos_g numeric(6, 1) not null check (carbohidratos_g >= 0),
  grasa_g numeric(6, 1) not null check (grasa_g >= 0),
  fibra_g numeric(6, 1) not null default 0 check (fibra_g >= 0),
  registrado_por uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.comidas_registradas (cliente_id, fecha);

create trigger comidas_registrado_por before insert or update on public.comidas_registradas
  for each row execute function public.poner_registrado_por();

-- =============================================================================
-- Reglas de acceso (RLS)
-- =============================================================================
alter table public.alimentos_propios enable row level security;
alter table public.dias_diario enable row level security;
alter table public.comidas_registradas enable row level security;

-- Alimentos propios: cada uno ve los suyos; el entrenador también los de sus
-- clientes; el cliente también los que crea su entrenador (no los de otros clientes).
create policy "ver alimentos propios" on public.alimentos_propios for select using (
  creado_por = auth.uid()
  or (public.es_entrenador() and entrenador_id = auth.uid())
  or (cliente_id is null and entrenador_id = public.mi_entrenador())
);
create policy "crear alimentos propios" on public.alimentos_propios for insert
  with check (creado_por = auth.uid());
create policy "editar alimentos propios" on public.alimentos_propios for update
  using (creado_por = auth.uid() or (public.es_entrenador() and entrenador_id = auth.uid()))
  with check (creado_por = auth.uid() or (public.es_entrenador() and entrenador_id = auth.uid()));
create policy "borrar alimentos propios" on public.alimentos_propios for delete
  using (creado_por = auth.uid() or (public.es_entrenador() and entrenador_id = auth.uid()));

-- Tipo de día y comidas: el entrenador todo; el cliente lo suyo
create policy "entrenador gestiona dias" on public.dias_diario for all
  using (public.es_mi_cliente(cliente_id)) with check (public.es_mi_cliente(cliente_id));
create policy "cliente gestiona sus dias" on public.dias_diario for all
  using (public.soy_cliente(cliente_id)) with check (public.soy_cliente(cliente_id));

create policy "entrenador gestiona comidas" on public.comidas_registradas for all
  using (public.es_mi_cliente(cliente_id)) with check (public.es_mi_cliente(cliente_id));
create policy "cliente gestiona sus comidas" on public.comidas_registradas for all
  using (public.soy_cliente(cliente_id)) with check (public.soy_cliente(cliente_id));

-- Permisos: los usuarios conectados (las reglas RLS deciden qué filas); los anónimos, nada
revoke all on public.alimentos_propios, public.dias_diario, public.comidas_registradas from anon;
grant select, insert, update, delete on public.alimentos_propios, public.dias_diario, public.comidas_registradas to authenticated;
revoke execute on function public.mi_entrenador() from public, anon;
grant execute on function public.mi_entrenador() to authenticated;
