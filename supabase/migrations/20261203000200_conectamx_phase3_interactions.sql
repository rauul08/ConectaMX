-- Add auditable privacy consent and a safe report result for authenticated users.

begin;

alter table public.profiles
  add column if not exists privacy_consent_at timestamptz;

alter table public.businesses
  add column if not exists privacy_consent_at timestamptz;

create or replace function public.submit_content_report(
  p_item_type text,
  p_item_id uuid,
  p_reason text
)
returns table (already_reported boolean, content_hidden boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  inserted_rows integer;
  item_status text;
begin
  if current_user_id is null then
    raise exception using
      message = 'Debes iniciar sesión para enviar un reporte.',
      errcode = '42501';
  end if;

  if p_item_type is null
    or p_item_id is null
    or p_item_type not in ('businesses', 'jobs', 'programs', 'resources')
    or p_reason is null
    or length(btrim(p_reason)) = 0
    or length(btrim(p_reason)) > 500 then
    raise exception using
      message = 'El tipo de contenido y el motivo son obligatorios.',
      errcode = '22023';
  end if;

  insert into public.reports (user_id, item_type, item_id, reason)
  values (current_user_id, p_item_type, p_item_id, btrim(p_reason))
  on conflict (user_id, item_type, item_id) do nothing;

  get diagnostics inserted_rows = row_count;

  case p_item_type
    when 'businesses' then
      select status into item_status from public.businesses where id = p_item_id;
    when 'jobs' then
      select status into item_status from public.jobs where id = p_item_id;
    when 'programs' then
      select status into item_status from public.programs where id = p_item_id;
    when 'resources' then
      select status into item_status from public.resources where id = p_item_id;
  end case;

  already_reported := inserted_rows = 0;
  content_hidden := item_status = 'hidden';
  return next;
end;
$$;

revoke all on function public.submit_content_report(text, uuid, text) from public, anon;
grant execute on function public.submit_content_report(text, uuid, text) to authenticated;

commit;
