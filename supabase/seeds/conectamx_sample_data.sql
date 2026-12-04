-- Demo records for previewing public ConectaMX screens.
-- These are examples, not current job offers or confirmation of program eligibility.

begin;

insert into public.jobs (
  id, title, company, municipality, source, expiration_date, status
)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'Asistente de ventas (demostración)',
    'Comercial de prueba',
    'Oaxaca de Juárez',
    'https://www.empleo.gob.mx/',
    '2027-12-31',
    'published'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'Auxiliar de almacén (demostración)',
    'Distribuidora de prueba',
    'Mérida',
    'https://www.empleo.gob.mx/',
    '2027-12-31',
    'published'
  )
on conflict (id) do update
set title = excluded.title,
    company = excluded.company,
    municipality = excluded.municipality,
    source = excluded.source,
    expiration_date = excluded.expiration_date,
    status = excluded.status;

insert into public.programs (
  id, name, agency, requirements, url, expiration_date, status
)
values
  (
    '20000000-0000-4000-8000-000000000001',
    'Jóvenes Construyendo el Futuro (dato de demostración)',
    'Secretaría del Trabajo y Previsión Social',
    'Consulta los requisitos y periodos vigentes en el portal oficial.',
    'https://jovenesconstruyendoelfuturo.stps.gob.mx/',
    '2027-12-31',
    'published'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Programas para el Bienestar (dato de demostración)',
    'Secretaría de Bienestar',
    'Los requisitos dependen del programa; confirma la información con la dependencia.',
    'https://programasparaelbienestar.gob.mx/',
    '2027-12-31',
    'published'
  )
on conflict (id) do update
set name = excluded.name,
    agency = excluded.agency,
    requirements = excluded.requirements,
    url = excluded.url,
    expiration_date = excluded.expiration_date,
    status = excluded.status;

insert into public.resources (id, title, topic, url, status)
values
  (
    '30000000-0000-4000-8000-000000000001',
    'Introducción a las finanzas personales (curso de demostración)',
    'Finanzas y emprendimiento',
    'https://aprende.org/',
    'published'
  ),
  (
    '30000000-0000-4000-8000-000000000002',
    'Herramientas digitales para aprender (recurso de demostración)',
    'Tecnología y educación',
    'https://aprende.org/',
    'published'
  )
on conflict (id) do update
set title = excluded.title,
    topic = excluded.topic,
    url = excluded.url,
    status = excluded.status;

do $$
declare
  seed_owner_id uuid;
begin
  select id
    into seed_owner_id
    from public.profiles
    order by created_at
    limit 1;

  if seed_owner_id is null then
    raise exception 'Crea primero una cuenta en la aplicación para asignar los negocios de demostración.';
  end if;

  insert into public.businesses (
    id, owner_id, name, category, municipality, contact, status
  )
  values
    (
      '40000000-0000-4000-8000-000000000001',
      seed_owner_id,
      'Abarrotes La Noria (negocio de prueba)',
      'Abarrotes',
      'Puebla',
      '+52 222 123 4567',
      'published'
    ),
    (
      '40000000-0000-4000-8000-000000000002',
      seed_owner_id,
      'Taller El Roble (negocio de prueba)',
      'Servicio automotriz',
      'Mérida',
      '+52 999 123 4567',
      'published'
    )
  on conflict (id) do update
  set owner_id = excluded.owner_id,
      name = excluded.name,
      category = excluded.category,
      municipality = excluded.municipality,
      contact = excluded.contact,
      status = excluded.status;
end;
$$;

commit;
