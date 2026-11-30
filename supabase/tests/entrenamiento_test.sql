-- =============================================================================
-- Tests de privacidad del entrenamiento. Se ejecutan con:  npx supabase test db
--
-- Escenario:
--   * Entrenador (el del seed, 1111...).
--   * Otro entrenador (6666...) con su propia plantilla y ejercicio.
--   * Berta (3333...): cliente CON acceso al portal.
--   * Ana (2222...): cliente con cuenta enlazada pero SIN acceso.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'ana@ejemplo.com', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated', 'berta@ejemplo.com', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '66666666-6666-6666-6666-666666666666', 'authenticated', 'authenticated', 'otro@ejemplo.com', now(), '{}', now(), now());
-- El segundo "entrenador" se marca a mano (el registro normal solo crea clientes)
update public.perfiles set rol = 'entrenador' where id = '66666666-6666-6666-6666-666666666666';

insert into public.clientes (id, entrenador_id, usuario_id, acceso_portal, nombre, sexo, fecha_nacimiento, altura_cm, peso_inicial_kg, objetivo)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', false, 'Ana', 'mujer', '1990-01-01', 165, 65, 'perdida_grasa'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', true, 'Berta', 'mujer', '1992-01-01', 170, 70, 'mantenimiento');

insert into public.entrenamientos (id, cliente_id, fecha, titulo, ejercicios)
values
  ('eeeeeeee-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-12-01', 'Pierna A', '[{"tipo":"fuerza"}]'),
  ('eeeeeeee-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000002', '2026-12-01', 'Torso A', '[{"tipo":"fuerza"},{"tipo":"fuerza"}]');
insert into public.plantillas_entrenamiento (entrenador_id, titulo) values
  ('11111111-1111-1111-1111-111111111111', 'Plantilla mía'),
  ('66666666-6666-6666-6666-666666666666', 'Plantilla del otro');
insert into public.ejercicios_propios (entrenador_id, nombre, grupo) values
  ('11111111-1111-1111-1111-111111111111', 'Sentadilla con pausa', 'cuadriceps'),
  ('66666666-6666-6666-6666-666666666666', 'Ejercicio del otro', 'pecho');

create function pg_temp.como(p_usuario uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_usuario, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- ---------- Entrenador ----------
select pg_temp.como('11111111-1111-1111-1111-111111111111');
select is((select count(*) from public.entrenamientos), 2::bigint, 'el entrenador ve los entrenos de sus clientes');
select is((select count(*) from public.plantillas_entrenamiento), 1::bigint, 'el entrenador solo ve SUS plantillas');
select is((select count(*) from public.ejercicios_propios), 1::bigint, 'el entrenador solo ve SUS ejercicios');
select lives_ok(
  $$ insert into public.entrenamientos (cliente_id, fecha, titulo) values ('bbbbbbbb-0000-0000-0000-000000000002', '2026-12-03', 'Cardio') $$,
  'el entrenador puede poner entrenos a su cliente');
reset role;

-- ---------- Otro entrenador ----------
select pg_temp.como('66666666-6666-6666-6666-666666666666');
select is((select count(*) from public.entrenamientos), 0::bigint, 'otro entrenador no ve entrenos ajenos');
select throws_ok(
  $$ insert into public.entrenamientos (cliente_id, fecha, titulo) values ('bbbbbbbb-0000-0000-0000-000000000002', '2026-12-04', 'Intruso') $$,
  '42501', null, 'otro entrenador no puede poner entrenos a clientes ajenos');
reset role;

-- ---------- Berta (con acceso) ----------
select pg_temp.como('33333333-3333-3333-3333-333333333333');
select is((select count(*) from public.entrenamientos), 2::bigint, 'Berta ve solo SUS entrenos (2)');
select is((select count(*) from public.entrenamientos where cliente_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0::bigint, 'Berta no ve los de Ana');
select is((select count(*) from public.plantillas_entrenamiento), 0::bigint, 'Berta no ve las plantillas del entrenador');
select is((select array_agg(nombre) from public.ejercicios_propios), array['Sentadilla con pausa'], 'Berta ve los ejercicios propios de SU entrenador (para las fotos y pasos)');

update public.entrenamientos set titulo = 'Cambiado por Berta' where id = 'eeeeeeee-0000-0000-0000-000000000002';
select is((select titulo from public.entrenamientos where id = 'eeeeeeee-0000-0000-0000-000000000002'), 'Torso A', 'Berta no puede cambiar el entreno que le ha puesto el entrenador');
delete from public.entrenamientos where id = 'eeeeeeee-0000-0000-0000-000000000002';
select is((select count(*) from public.entrenamientos where id = 'eeeeeeee-0000-0000-0000-000000000002'), 1::bigint, 'Berta no puede borrar su entreno');
select throws_ok(
  $$ insert into public.entrenamientos (cliente_id, fecha, titulo) values ('bbbbbbbb-0000-0000-0000-000000000002', '2026-12-05', 'Me lo pongo yo') $$,
  '42501', null, 'Berta no puede crearse entrenos');

select lives_ok(
  $$ select public.registrar_entreno('eeeeeeee-0000-0000-0000-000000000002', array[0,1]::smallint[], 4::smallint, 'Bien, subo peso', true) $$,
  'Berta apunta lo que ha hecho');
select results_eq(
  $$ select hechos, sensacion, comentario_cliente, completado_en is not null from public.entrenamientos where id = 'eeeeeeee-0000-0000-0000-000000000002' $$,
  $$ values (array[0,1]::smallint[], 4::smallint, 'Bien, subo peso'::text, true) $$,
  'se guardan ejercicios hechos, sensación, comentario y fecha de terminado');
select throws_ok(
  $$ select public.registrar_entreno('eeeeeeee-0000-0000-0000-000000000001', array[0]::smallint[], 5::smallint, 'hackeo', true) $$,
  'P0001', 'No autorizado', 'Berta no puede registrar el entreno de Ana');
reset role;

-- ---------- Ana (sin acceso) ----------
select pg_temp.como('22222222-2222-2222-2222-222222222222');
select is((select count(*) from public.entrenamientos), 0::bigint, 'sin acceso: Ana no ve sus entrenos');
select is((select count(*) from public.ejercicios_propios), 0::bigint, 'sin acceso: Ana no ve los ejercicios del entrenador');
select throws_ok(
  $$ select public.registrar_entreno('eeeeeeee-0000-0000-0000-000000000001', array[0]::smallint[], 3::smallint, '', true) $$,
  'P0001', 'No autorizado', 'sin acceso: Ana no puede registrar');
reset role;

-- ---------- Anónimo ----------
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok($$ select count(*) from public.entrenamientos $$, '42501', null, 'sin sesión no se puede leer nada de entrenamiento');
reset role;

-- ---------- Borrado en cascada (RGPD) ----------
delete from public.clientes where id = 'bbbbbbbb-0000-0000-0000-000000000002';
select is((select count(*) from public.entrenamientos where cliente_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 0::bigint,
  'al borrar a la clienta se borran sus entrenos');

select * from finish();
rollback;
