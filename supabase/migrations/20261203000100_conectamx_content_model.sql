-- Add ConectaMX marketplace content without removing the existing service tables.
-- Admin roles must be assigned through trusted SQL, never by a client-side form.

begin;

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'admin' check (role = 'admin'),
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists user_roles_select_own_or_admin on public.user_roles;
create policy user_roles_select_own_or_admin
  on public.user_roles
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  category text not null check (length(btrim(category)) > 0),
  municipality text not null check (length(btrim(municipality)) > 0),
  contact text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'published', 'expired', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists businesses_public_lookup_idx
  on public.businesses (municipality, category, created_at desc)
  where status = 'published';

alter table public.businesses enable row level security;
grant select on public.businesses to anon, authenticated;
grant insert, update on public.businesses to authenticated;

drop policy if exists businesses_select_public_owner_admin on public.businesses;
create policy businesses_select_public_owner_admin
  on public.businesses
  for select
  to anon, authenticated
  using (status = 'published' or owner_id = auth.uid() or public.is_admin());

drop policy if exists businesses_insert_owner on public.businesses;
create policy businesses_insert_owner
  on public.businesses
  for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists businesses_update_owner on public.businesses;
create policy businesses_update_owner
  on public.businesses
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists businesses_admin_manage on public.businesses;
create policy businesses_admin_manage
  on public.businesses
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.require_business_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Keep the automatic report hiding from being reset to pending by this trigger.
  if current_setting('conectamx.hide_reported_content', true) = 'on' then
    new.updated_at := now();
    return new;
  end if;

  if auth.uid() is null or auth.role() = 'service_role' or public.is_admin() then
    new.updated_at := now();
    return new;
  end if;

  if tg_op = 'UPDATE' and new.owner_id is distinct from old.owner_id then
    raise exception using
      message = 'No puedes cambiar el propietario del negocio.',
      errcode = '42501';
  end if;

  new.status := 'pending';
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists businesses_require_review on public.businesses;
create trigger businesses_require_review
  before insert or update on public.businesses
  for each row execute function public.require_business_review();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) > 0),
  company text not null check (length(btrim(company)) > 0),
  municipality text not null check (length(btrim(municipality)) > 0),
  source text not null check (length(btrim(source)) > 0),
  expiration_date date not null,
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'published', 'expired', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists jobs_public_lookup_idx
  on public.jobs (municipality, expiration_date, created_at desc)
  where status = 'published';

drop trigger if exists jobs_set_updated_at on public.jobs;
create trigger jobs_set_updated_at
  before update on public.jobs
  for each row execute function public.set_updated_at();

alter table public.jobs enable row level security;
grant select on public.jobs to anon, authenticated;
grant insert, update on public.jobs to authenticated;

drop policy if exists jobs_select_public_admin on public.jobs;
create policy jobs_select_public_admin
  on public.jobs
  for select
  to anon, authenticated
  using (
    (status = 'published' and expiration_date >= current_date)
    or public.is_admin()
  );

drop policy if exists jobs_admin_manage on public.jobs;
create policy jobs_admin_manage
  on public.jobs
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  agency text not null check (length(btrim(agency)) > 0),
  requirements text not null default '',
  url text not null check (url ~ '^https?://'),
  expiration_date date not null,
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'published', 'expired', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists programs_public_lookup_idx
  on public.programs (expiration_date, created_at desc)
  where status = 'published';

drop trigger if exists programs_set_updated_at on public.programs;
create trigger programs_set_updated_at
  before update on public.programs
  for each row execute function public.set_updated_at();

alter table public.programs enable row level security;
grant select on public.programs to anon, authenticated;
grant insert, update on public.programs to authenticated;

drop policy if exists programs_select_public_admin on public.programs;
create policy programs_select_public_admin
  on public.programs
  for select
  to anon, authenticated
  using (
    (status = 'published' and expiration_date >= current_date)
    or public.is_admin()
  );

drop policy if exists programs_admin_manage on public.programs;
create policy programs_admin_manage
  on public.programs
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) > 0),
  topic text not null default '',
  url text not null check (url ~ '^https?://'),
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'published', 'expired', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists resources_public_lookup_idx
  on public.resources (topic, created_at desc)
  where status = 'published';

drop trigger if exists resources_set_updated_at on public.resources;
create trigger resources_set_updated_at
  before update on public.resources
  for each row execute function public.set_updated_at();

alter table public.resources enable row level security;
grant select on public.resources to anon, authenticated;
grant insert, update on public.resources to authenticated;

drop policy if exists resources_select_public_admin on public.resources;
create policy resources_select_public_admin
  on public.resources
  for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists resources_admin_manage on public.resources;
create policy resources_admin_manage
  on public.resources
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_type text not null check (item_type in ('businesses', 'jobs', 'programs', 'resources')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

create index if not exists favorites_user_idx
  on public.favorites (user_id, created_at desc);

alter table public.favorites enable row level security;
grant select, insert, delete on public.favorites to authenticated;

drop policy if exists favorites_select_own on public.favorites;
create policy favorites_select_own
  on public.favorites
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists favorites_insert_own on public.favorites;
create policy favorites_insert_own
  on public.favorites
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists favorites_delete_own on public.favorites;
create policy favorites_delete_own
  on public.favorites
  for delete
  to authenticated
  using (user_id = auth.uid());

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_type text not null check (item_type in ('businesses', 'jobs', 'programs', 'resources')),
  item_id uuid not null,
  reason text not null check (length(btrim(reason)) > 0),
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

create index if not exists reports_item_idx
  on public.reports (item_type, item_id);

alter table public.reports enable row level security;
grant select, insert on public.reports to authenticated;

drop policy if exists reports_select_own_or_admin on public.reports;
create policy reports_select_own_or_admin
  on public.reports
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own
  on public.reports
  for insert
  to authenticated
  with check (user_id = auth.uid());

create or replace function public.validate_content_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_exists boolean := false;
begin
  case new.item_type
    when 'businesses' then
      select exists (select 1 from public.businesses where id = new.item_id)
        into target_exists;
    when 'jobs' then
      select exists (select 1 from public.jobs where id = new.item_id)
        into target_exists;
    when 'programs' then
      select exists (select 1 from public.programs where id = new.item_id)
        into target_exists;
    when 'resources' then
      select exists (select 1 from public.resources where id = new.item_id)
        into target_exists;
  end case;

  if not target_exists then
    raise exception using
      message = 'El contenido seleccionado ya no existe.',
      errcode = '23503';
  end if;
  return new;
end;
$$;

drop trigger if exists favorites_validate_target on public.favorites;
create trigger favorites_validate_target
  before insert or update on public.favorites
  for each row execute function public.validate_content_reference();

drop trigger if exists reports_validate_target on public.reports;
create trigger reports_validate_target
  before insert or update on public.reports
  for each row execute function public.validate_content_reference();

create or replace function public.hide_content_after_three_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  report_count integer;
begin
  case new.item_type
    when 'businesses' then
      perform 1 from public.businesses where id = new.item_id for update;
    when 'jobs' then
      perform 1 from public.jobs where id = new.item_id for update;
    when 'programs' then
      perform 1 from public.programs where id = new.item_id for update;
    when 'resources' then
      perform 1 from public.resources where id = new.item_id for update;
  end case;

  select count(*)
    into report_count
    from public.reports
    where item_type = new.item_type
      and item_id = new.item_id;

  if report_count >= 3 then
    -- This transaction-local flag lets this trigger hide a business without resubmitting it.
    perform set_config('conectamx.hide_reported_content', 'on', true);

    case new.item_type
      when 'businesses' then
        update public.businesses set status = 'hidden', updated_at = now()
          where id = new.item_id;
      when 'jobs' then
        update public.jobs set status = 'hidden', updated_at = now()
          where id = new.item_id;
      when 'programs' then
        update public.programs set status = 'hidden', updated_at = now()
          where id = new.item_id;
      when 'resources' then
        update public.resources set status = 'hidden', updated_at = now()
          where id = new.item_id;
    end case;
  end if;
  return new;
end;
$$;

drop trigger if exists reports_hide_content_after_three on public.reports;
create trigger reports_hide_content_after_three
  after insert on public.reports
  for each row execute function public.hide_content_after_three_reports();

alter table public.job_requests
  add column if not exists accepted_by uuid references public.profiles (id) on delete set null;

create index if not exists job_requests_accepted_by_idx
  on public.job_requests (accepted_by);

drop policy if exists job_requests_update_authed on public.job_requests;
drop policy if exists job_requests_update_own on public.job_requests;
create policy job_requests_update_own
  on public.job_requests
  for update
  to authenticated
  using (client_id = auth.uid() and accepted_by is null)
  with check (
    client_id = auth.uid()
    and accepted_by is null
    and status = 'requested'
  );

create or replace function public.accept_job_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null or not exists (
    select 1
    from public.profiles
    where id = current_user_id
      and role = 'worker'
  ) then
    raise exception using
      message = 'Solo las cuentas de trabajadores pueden aceptar solicitudes.',
      errcode = '42501';
  end if;

  update public.job_requests
    set status = 'ongoing',
        accepted_by = current_user_id
    where id = p_request_id
      and status = 'requested'
      and accepted_by is null
      and client_id <> current_user_id;

  if not found then
    raise exception using
      message = 'La solicitud ya no está disponible.',
      errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.accept_job_request(uuid) from public, anon;
grant execute on function public.accept_job_request(uuid) to authenticated;

commit;
