-- =====================================================================
--  استبيانات «الإدارة البيئية المستدامة في الزراعة» — مشروع mishkatapps-budget
--  شغّل الملف كاملًا مرة واحدة من SQL Editor. لا يغيّر أي جدول موجود، ويمكن تكراره.
--  يعتمد على الدالة الموجودة public.is_app_owner(). الاستبانتان مغلقتان حتى تفتحهما من صفحة النتائج.
-- =====================================================================
create table if not exists public.survey_settings (
  form text primary key check (form in ('emp', 'stu')),
  is_open boolean not null default false,
  phase text not null default 'pilot' check (phase in ('pilot', 'main')),
  target int not null default 100 check (target between 1 and 100000),
  min_cohort int check (min_cohort between 1 and 1000),
  updated_at timestamptz not null default now());
insert into public.survey_settings (form, target) values ('emp', 70), ('stu', 385) on conflict (form) do nothing;

create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  form text not null references public.survey_settings(form),
  cid uuid not null,                       -- معرّف عشوائي يمنع تكرار الإرسال، ولا يدل على الشخص
  answers jsonb not null,
  source text, secs int, version int, phase text not null,
  at timestamptz not null default now(),
  excluded boolean not null default false,
  unique (form, cid));
create index if not exists survey_responses_at_idx on public.survey_responses (at desc);

-- دعوات الجهات: نعرف أن الرمز استُخدم، ولا نحفظه مع الإجابة
create table if not exists public.survey_invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, org text not null, sector text,
  created_at timestamptz not null default now(), sent_at timestamptz, answered_on date);

alter table public.survey_settings  enable row level security;
alter table public.survey_responses enable row level security;
alter table public.survey_invites   enable row level security;
revoke all on public.survey_settings, public.survey_responses, public.survey_invites from anon, authenticated;

create or replace function public.survey_status(p_form text, p_code text default null)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('open', coalesce((select is_open from survey_settings where form = p_form), false),
    'used', p_form = 'emp' and exists (select 1 from survey_invites where code = upper(p_code) and answered_on is not null));
$$;

create or replace function public.survey_submit(p_form text, p_cid uuid, p_answers jsonb, p_src text default null,
  p_code text default null, p_secs int default null, p_version int default null)
returns json language plpgsql security definer set search_path = public as $$
declare v survey_settings; i survey_invites;
begin
  select * into v from survey_settings where form = p_form;
  if v.form is null or not v.is_open then return json_build_object('ok', false, 'reason', 'closed'); end if;
  if p_cid is null or p_answers is null or jsonb_typeof(p_answers) <> 'object' or p_answers = '{}'::jsonb or length(p_answers::text) > 20000 then
    return json_build_object('ok', false, 'reason', 'invalid'); end if;
  perform pg_advisory_xact_lock(hashtext('survey_submit'));
  if exists (select 1 from survey_responses where form = p_form and cid = p_cid) then return json_build_object('ok', true); end if;
  -- حد عام يمنع الإغراق الآلي
  if (select count(*) from survey_responses where at > now() - interval '10 minutes') >= 300 then return json_build_object('ok', false, 'reason', 'busy'); end if;
  if p_form = 'emp' and p_code is not null then
    select * into i from survey_invites where code = upper(p_code) for update;
    if i.answered_on is not null then return json_build_object('ok', false, 'reason', 'used'); end if;
    if i.id is not null and v.phase = 'main' then update survey_invites set answered_on = current_date where id = i.id; end if;
  end if;
  insert into survey_responses (form, cid, answers, source, secs, version, phase)
    values (p_form, p_cid, p_answers, left(p_src, 20), greatest(0, least(p_secs, 86400)), p_version, v.phase);
  return json_build_object('ok', true);
end $$;

create or replace function public.survey_admin_get()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  return json_build_object(
    'settings', (select json_agg(s order by s.form) from survey_settings s),
    'responses', coalesce((select json_agg(r order by r.at desc) from (select id, form, answers, source, secs, version, phase, at, excluded from survey_responses) r), '[]'::json),
    'invites', coalesce((select json_agg(i order by i.created_at desc, i.org) from survey_invites i), '[]'::json));
end $$;

create or replace function public.survey_admin_set(p_form text, p_open boolean, p_phase text, p_target int, p_cohort int default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  update survey_settings set is_open = p_open, phase = p_phase, target = p_target, min_cohort = p_cohort, updated_at = now() where form = p_form;
  return found;
end $$;

create or replace function public.survey_admin_exclude(p_id uuid, p_excluded boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  update survey_responses set excluded = p_excluded where id = p_id; return found;
end $$;

create or replace function public.survey_invite_add(p_rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  insert into survey_invites (code, org, sector)
    select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)), left(trim(x->>'org'), 160), left(x->>'sector', 80)
    from jsonb_array_elements(p_rows) x where length(trim(coalesce(x->>'org', ''))) > 0;
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.survey_invite_sent(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  update survey_invites set sent_at = now() where id = p_id; return found;
end $$;

create or replace function public.survey_invite_delete(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_app_owner(), false) then raise exception 'not_owner'; end if;
  delete from survey_invites where id = p_id; return found;
end $$;

revoke execute on function public.survey_admin_get(), public.survey_admin_set(text, boolean, text, int, int), public.survey_admin_exclude(uuid, boolean),
  public.survey_invite_add(jsonb), public.survey_invite_sent(uuid), public.survey_invite_delete(uuid) from public, anon;
grant execute on function public.survey_status(text, text), public.survey_submit(text, uuid, jsonb, text, text, int, int) to anon, authenticated;
grant execute on function public.survey_admin_get(), public.survey_admin_set(text, boolean, text, int, int), public.survey_admin_exclude(uuid, boolean),
  public.survey_invite_add(jsonb), public.survey_invite_sent(uuid), public.survey_invite_delete(uuid) to authenticated;
