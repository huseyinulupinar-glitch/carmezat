-- Apply only to the approved development project first. No production data seeded.
begin;
create table public.cm_membership_policy (
  id smallint primary key check(id=1),
  terms_version text not null,
  kvkk_version text not null
);
alter table public.cm_membership_policy enable row level security;
revoke all on public.cm_membership_policy from anon, authenticated;
grant select on public.cm_membership_policy to authenticated;
create policy cm_policy_read on public.cm_membership_policy for select to authenticated using (id=1);

create table public.cm_membership_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check(char_length(name) between 2 and 100),
  terms_version text not null,
  kvkk_version text not null,
  accepted_at timestamptz not null
);
alter table public.cm_membership_profiles enable row level security;
revoke all on public.cm_membership_profiles from anon, authenticated;
grant select on public.cm_membership_profiles to authenticated;
create policy cm_profile_self on public.cm_membership_profiles for select to authenticated using ((select auth.uid())=id);

create table public.cm_membership_acceptances (
  member_id uuid not null references auth.users(id) on delete cascade,
  terms_version text not null,
  kvkk_version text not null,
  accepted_at timestamptz not null,
  primary key(member_id,terms_version,kvkk_version)
);
alter table public.cm_membership_acceptances enable row level security;
revoke all on public.cm_membership_acceptances from anon, authenticated;
-- No client access to audit records; deletion/retention handled under the approved policy.

create or replace function public.cm_complete_membership(p_name text,p_terms_version text,p_kvkk_version text)
returns void
language plpgsql security definer set search_path=''
as $$
declare
  u uuid := auth.uid();
  nm text := btrim(p_name);
  tv text;
  kv text;
  now_at timestamptz := pg_catalog.clock_timestamp();
begin
  if u is null or nm is null or char_length(nm)<2 or char_length(nm)>100 then
    raise exception 'Invalid membership';
  end if;
  select terms_version,kvkk_version into tv,kv
    from public.cm_membership_policy where id=1;
  if tv is null or kv is null or tv is distinct from p_terms_version or kv is distinct from p_kvkk_version then raise exception 'Membership not released'; end if;
  insert into public.cm_membership_acceptances(member_id,terms_version,kvkk_version,accepted_at)
    values(u,tv,kv,now_at) on conflict do nothing;
  insert into public.cm_membership_profiles(id,name,terms_version,kvkk_version,accepted_at)
    values(u,nm,tv,kv,now_at)
    on conflict(id) do update set name=excluded.name,terms_version=excluded.terms_version,
      kvkk_version=excluded.kvkk_version,accepted_at=excluded.accepted_at;
end; $$;
revoke all on function public.cm_complete_membership(text,text,text) from public, anon;
grant execute on function public.cm_complete_membership(text,text,text) to authenticated;
commit;
-- Insert id=1 with the reviewed actual agreement and notice versions only after approval.
