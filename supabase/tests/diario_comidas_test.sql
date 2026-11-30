-- =============================================================================
-- Tests de privacidad del diario de comidas.
-- Se ejecutan con:  npx supabase test db
--
-- Escenario: el entrenador del seed (1111...), dos clientes con cuenta y acceso
-- (Ana 2222... y Berta 3333...), y Carla (6666...) con cuenta pero SIN acceso.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------- Preparación (como administrador, sin reglas) ----------
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'ana.d@ejemplo.com', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated', 'berta.d@ejemplo.com', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '66666666-6666-6666-6666-666666666666', 'authenticated', 'authenticated', 'carla.d@ejemplo.com', '{}', now(), now());

insert into public.clientes (id, entrenador_id, usuario_id, acceso_portal, nombre, sexo, fecha_nacimiento, altura_cm, peso_inicial_kg, objetivo)
values
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', true, 'Ana', 'mujer', '1990-01-01', 165, 65, 'perdida_grasa'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', '11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', true, 'Berta', 'mujer', '1992-01-01', 170, 70, 'mantenimiento'),
  ('cccccccc-0000-0000-0000-00000000000c', '11111111-1111-1111-1111-111111111111', '66666666-6666-6666-6666-666666666666', false, 'Carla', 'mujer', '1995-01-01', 160, 60, 'mantenimiento');

insert into public.comidas_registradas (cliente_id, fecha, comida, nombre, gramos, kcal, proteina_g, carbohidratos_g, grasa_g)
values ('bbbbbbbb-0000-0000-0000-00000000000b', '2026-11-30', 'cena', 'Comida de Berta', 100, 500, 20, 50, 20),
       ('cccccccc-0000-0000-0000-00000000000c', '2026-11-30', 'cena', 'Comida de Carla', 100, 300, 20, 30, 10);

create function pg_temp.como(p_usuario uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_usuario, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- ---------- El entrenador crea un alimento (lo verán sus clientes) ----------
select pg_temp.como('11111111-1111-1111-1111-111111111111');
insert into public.alimentos_propios (nombre, kcal, proteina_g, carbohidratos_g, grasa_g)
values ('Tortitas de avena del entrenador', 380, 15, 60, 7);
reset role;

-- ---------- Ana apunta su comida ----------
select pg_temp.como('22222222-2222-2222-2222-222222222222');
insert into public.comidas_registradas (cliente_id, fecha, comida, nombre, gramos, kcal, proteina_g, carbohidratos_g, grasa_g, registrado_por)
values ('aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-30', 'comida', 'Arroz blanco (cocido)', 150, 195, 4.1, 42, 0.5, '11111111-1111-1111-1111-111111111111');
select is((select registrado_por from public.comidas_registradas where nombre = 'Arroz blanco (cocido)'),
  '22222222-2222-2222-2222-222222222222'::uuid, 'Ana apunta su comida y queda a su nombre aunque intente poner otro');
select is((select count(*) from public.comidas_registradas), 1::bigint, 'Ana solo ve su propio diario');
select throws_ok(
  $$ insert into public.comidas_registradas (cliente_id, fecha, comida, nombre, gramos, kcal, proteina_g, carbohidratos_g, grasa_g)
     values ('bbbbbbbb-0000-0000-0000-00000000000b', '2026-11-30', 'cena', 'intruso', 100, 1, 0, 0, 0) $$,
  '42501', null, 'Ana no puede apuntar en el diario de Berta');
delete from public.comidas_registradas where cliente_id = 'bbbbbbbb-0000-0000-0000-00000000000b';

insert into public.dias_diario (cliente_id, fecha, tipo_dia) values ('aaaaaaaa-0000-0000-0000-00000000000a', '2026-11-30', 'entreno');
select is((select tipo_dia from public.dias_diario), 'entreno', 'Ana marca su tipo de día');

-- Alimento propio: queda a su nombre y en su ficha, aunque intente otra cosa
insert into public.alimentos_propios (nombre, kcal, proteina_g, carbohidratos_g, grasa_g, entrenador_id, cliente_id)
values ('Barrita de Ana', 400, 20, 40, 15, '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-0000-0000-0000-00000000000b');
select results_eq(
  $$ select entrenador_id, cliente_id, creado_por from public.alimentos_propios where nombre = 'Barrita de Ana' $$,
  $$ values ('11111111-1111-1111-1111-111111111111'::uuid, 'aaaaaaaa-0000-0000-0000-00000000000a'::uuid, '22222222-2222-2222-2222-222222222222'::uuid) $$,
  'el alimento de Ana queda ligado a su ficha y a su entrenador');
select results_eq($$ select nombre from public.alimentos_propios order by nombre $$,
  $$ values ('Barrita de Ana'::text), ('Tortitas de avena del entrenador'::text) $$,
  'Ana ve sus alimentos y los de su entrenador');
reset role;
select is((select count(*) from public.comidas_registradas where cliente_id = 'bbbbbbbb-0000-0000-0000-00000000000b'), 1::bigint,
  'Ana no ha podido borrar la comida de Berta');

-- ---------- Berta no ve lo de Ana ----------
select pg_temp.como('33333333-3333-3333-3333-333333333333');
select results_eq($$ select nombre from public.comidas_registradas $$, $$ values ('Comida de Berta'::text) $$,
  'Berta solo ve su diario');
select results_eq($$ select nombre from public.alimentos_propios $$, $$ values ('Tortitas de avena del entrenador'::text) $$,
  'Berta no ve los alimentos que creó Ana');
select is((select count(*) from public.dias_diario), 0::bigint, 'Berta no ve los días de Ana');
reset role;

-- ---------- Carla, sin acceso al portal ----------
select pg_temp.como('66666666-6666-6666-6666-666666666666');
select is((select count(*) from public.comidas_registradas), 0::bigint, 'sin acceso, Carla no ve ni su propio diario');
select is((select count(*) from public.alimentos_propios), 0::bigint, 'sin acceso, Carla no ve alimentos');
select throws_ok(
  $$ insert into public.comidas_registradas (cliente_id, fecha, comida, nombre, gramos, kcal, proteina_g, carbohidratos_g, grasa_g)
     values ('cccccccc-0000-0000-0000-00000000000c', '2026-11-30', 'cena', 'x', 100, 1, 0, 0, 0) $$,
  '42501', null, 'sin acceso, Carla no puede apuntar comidas');
select throws_ok(
  $$ insert into public.alimentos_propios (nombre, kcal, proteina_g, carbohidratos_g, grasa_g) values ('x de Carla', 1, 0, 0, 0) $$,
  'P0001', 'No autorizado', 'sin acceso, Carla no puede crear alimentos');
reset role;

-- ---------- El entrenador ve el diario de todos sus clientes ----------
select pg_temp.como('11111111-1111-1111-1111-111111111111');
select is((select count(*) from public.comidas_registradas), 3::bigint, 'el entrenador ve el diario de sus clientes');
select is((select count(*) from public.alimentos_propios), 2::bigint, 'el entrenador ve los alimentos de sus clientes y los suyos');
reset role;

-- ---------- Visitante sin sesión ----------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select count(*) from public.comidas_registradas $$, '42501', null, 'sin sesión no se puede leer el diario');
reset role;

-- ---------- Borrar a Ana borra su diario y sus alimentos (RGPD) ----------
delete from public.clientes where id = 'aaaaaaaa-0000-0000-0000-00000000000a';
select is((select count(*) from public.comidas_registradas where cliente_id = 'aaaaaaaa-0000-0000-0000-00000000000a')
        + (select count(*) from public.dias_diario where cliente_id = 'aaaaaaaa-0000-0000-0000-00000000000a')
        + (select count(*) from public.alimentos_propios where nombre = 'Barrita de Ana'), 0::bigint,
  'al borrar la ficha se borra su diario y sus alimentos');

select * from finish();
rollback;
