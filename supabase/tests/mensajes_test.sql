-- =============================================================================
-- Tests de privacidad de los MENSAJES entre entrenador y cliente.
-- Se ejecutan con:  npx supabase test db
--
-- Escenario: entrenador (1111...), Berta (3333..., con acceso al portal),
-- Ana (2222..., con cuenta enlazada pero SIN acceso) e intruso (4444..., con
-- cuenta y sin ficha). Comprobamos que cada uno solo ve y escribe en su
-- conversación, que nadie se hace pasar por otro y que nadie edita mensajes.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------- Preparación (como administrador, sin reglas) ----------
insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'ana@ejemplo.com', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated', 'berta@ejemplo.com', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'intruso@ejemplo.com', now(), '{}', now(), now());

insert into public.clientes (id, entrenador_id, usuario_id, acceso_portal, nombre, sexo, fecha_nacimiento, altura_cm, peso_inicial_kg, objetivo)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', false, 'Ana', 'mujer', '1990-01-01', 165, 65, 'perdida_grasa'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', true, 'Berta', 'mujer', '1992-01-01', 170, 70, 'mantenimiento');

-- Un mensaje del entrenador a cada una (escrito como administrador)
insert into public.mensajes (cliente_id, texto) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'hola Ana'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'hola Berta');
update public.mensajes set de_entrenador = true, autor_id = '11111111-1111-1111-1111-111111111111';

create function pg_temp.como(p_usuario uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_usuario, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- ---------- Berta (con acceso) ----------
select pg_temp.como('33333333-3333-3333-3333-333333333333');
select is((select count(*) from public.mensajes), 1::bigint, 'Berta solo ve su conversación');
select is((select texto from public.mensajes), 'hola Berta', 'y es la suya');
select lives_ok(
  $$ insert into public.mensajes (cliente_id, texto, tema, fecha) values ('bbbbbbbb-0000-0000-0000-000000000002', 'el jueves se me complica', 'dia', '2026-12-03') $$,
  'Berta puede escribir a su entrenador');
select throws_ok(
  $$ insert into public.mensajes (cliente_id, texto) values ('aaaaaaaa-0000-0000-0000-000000000001', 'me cuelo') $$,
  '42501', null, 'Berta no puede escribir en la conversación de Ana');
-- Intenta hacerse pasar por el entrenador: la base de datos lo corrige
insert into public.mensajes (cliente_id, texto, de_entrenador, autor_id, leido_at)
values ('bbbbbbbb-0000-0000-0000-000000000002', 'soy el entrenador', true, '11111111-1111-1111-1111-111111111111', now());
select is((select de_entrenador from public.mensajes where texto = 'soy el entrenador'), false, 'Berta no puede firmar como entrenador');
select is((select autor_id from public.mensajes where texto = 'soy el entrenador'), '33333333-3333-3333-3333-333333333333'::uuid, 'el autor lo pone la base de datos');
select is((select leido_at from public.mensajes where texto = 'soy el entrenador'), null, 'un mensaje nuevo nunca nace leído');
select throws_ok(
  $$ update public.mensajes set texto = 'cambiado' $$,
  '42501', null, 'nadie puede editar mensajes');
with d as (delete from public.mensajes returning 1)
select is((select count(*) from d), 0::bigint, 'Berta no puede borrar mensajes');
select public.marcar_mensajes_leidos('bbbbbbbb-0000-0000-0000-000000000002');
select ok((select leido_at is not null from public.mensajes where texto = 'hola Berta'), 'Berta marca como leído lo que le escribe el entrenador');
select ok((select bool_and(leido_at is null) from public.mensajes where not de_entrenador), 'pero no puede marcar como leído lo suyo');
select throws_ok(
  $$ select public.marcar_mensajes_leidos('aaaaaaaa-0000-0000-0000-000000000001') $$,
  'P0001', 'No autorizado', 'Berta no puede tocar la conversación de Ana');
reset role;

-- ---------- Ana (cuenta enlazada pero SIN acceso al portal) ----------
select pg_temp.como('22222222-2222-2222-2222-222222222222');
select is((select count(*) from public.mensajes), 0::bigint, 'sin acceso: Ana no ve mensajes');
select throws_ok(
  $$ insert into public.mensajes (cliente_id, texto) values ('aaaaaaaa-0000-0000-0000-000000000001', 'hola') $$,
  '42501', null, 'sin acceso: Ana no puede escribir');
reset role;

-- ---------- Intruso ----------
select pg_temp.como('44444444-4444-4444-4444-444444444444');
select is((select count(*) from public.mensajes), 0::bigint, 'el intruso no ve ningún mensaje');
reset role;

-- ---------- Anónimo ----------
set local role anon;
select throws_ok($$ select count(*) from public.mensajes $$, '42501', null, 'un anónimo no puede leer mensajes');
reset role;

-- ---------- Entrenador ----------
select pg_temp.como('11111111-1111-1111-1111-111111111111');
select is((select count(*) from public.mensajes), 4::bigint, 'el entrenador ve las conversaciones de sus clientes');
insert into public.mensajes (cliente_id, texto) values ('bbbbbbbb-0000-0000-0000-000000000002', 'perfecto, lo movemos');
select is((select de_entrenador from public.mensajes where texto = 'perfecto, lo movemos'), true, 'lo que escribe el entrenador queda como suyo');
select is((select count(*) from public.mensajes where not de_entrenador and leido_at is null), 2::bigint, 'tiene 2 mensajes de Berta sin leer');
select public.marcar_mensajes_leidos('bbbbbbbb-0000-0000-0000-000000000002');
select is((select count(*) from public.mensajes where not de_entrenador and leido_at is null), 0::bigint, 'al abrir la conversación quedan leídos');
select is((select leido_at from public.mensajes where texto = 'perfecto, lo movemos'), null, 'sus propios mensajes siguen sin leer para Berta');
with d as (delete from public.mensajes where texto = 'soy el entrenador' returning 1)
select is((select count(*) from d), 1::bigint, 'el entrenador puede borrar un mensaje');
reset role;

-- ---------- Borrar la ficha borra la conversación (RGPD) ----------
delete from public.clientes where id = 'bbbbbbbb-0000-0000-0000-000000000002';
select is((select count(*) from public.mensajes where cliente_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 0::bigint, 'al borrar la ficha se borran sus mensajes');

select * from finish();
rollback;
