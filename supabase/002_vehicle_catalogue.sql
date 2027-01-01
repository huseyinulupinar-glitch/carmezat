-- Carmezat: catalogue only. Apply to approved development database first.
-- Additive migration: no membership, authentication or listing changes.
begin;

create schema cm_catalogue;
revoke all on schema cm_catalogue from public, anon, authenticated;

create table cm_catalogue.vehicles (
  id bigint generated always as identity primary key,
  market text not null default 'TR' check (market = 'TR'),
  brand text not null check (char_length(btrim(brand)) between 1 and 180 and brand=btrim(brand)),
  year smallint not null check (year between 1886 and 2100),
  model text not null check (char_length(btrim(model)) between 1 and 180 and model=btrim(model)),
  fuel text not null check (fuel in ('Benzin','Dizel','Hibrit','Elektrik','LPG','Benzin & LPG')),
  engine text not null check (char_length(btrim(engine)) between 1 and 180 and engine=btrim(engine)),
  trans text not null check (trans in ('Manuel','Otomatik','Yarı otomatik')),
  pack text not null check (char_length(btrim(pack)) between 1 and 180 and pack=btrim(pack)),
  cc integer check (cc between 1 and 20000),
  hp integer not null check (hp between 1 and 5000),
  body text not null check (body in ('Sedan','HB','SUV','Station Wagon','Coupe','Cabrio','MPV','Pickup')),
  drive text not null check (drive in ('Önden Çekiş','Arkadan İtiş','4x4')),
  source_status text not null check (source_status in ('legacy','verified')),
  sources jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((fuel='Elektrik' and cc is null) or (fuel<>'Elektrik' and cc is not null)),
  check (jsonb_typeof(sources)='array' and jsonb_array_length(sources)<=10),
  check (source_status='legacy' or jsonb_array_length(sources)>0),
  -- One combination maps to one exact spec. Conflicting imports must be resolved manually.
  unique(market,brand,year,model,fuel,engine,trans,pack)
);
alter table cm_catalogue.vehicles enable row level security;
revoke all on all tables in schema cm_catalogue from public, anon, authenticated;
revoke all on all sequences in schema cm_catalogue from public, anon, authenticated;
-- Prefix index for the wizard's ordered path. The unique constraint also protects exact selections.
create index cm_catalogue_active_choices on cm_catalogue.vehicles
  (brand,year,model,fuel,engine,trans,pack) where active;

-- A deliberately narrow read-only RPC. It never returns the complete file or source metadata.
-- All seven keys must form an ordered prefix; no wildcard search or arbitrary SQL.
create function public.cm_catalogue_choices(p_prefix jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  keys constant text[] := array['brand','year','model','fuel','engine','trans','pack'];
  n integer;
  i integer;
  k text;
  answer jsonb;
  chosen_year smallint;
begin
  if p_prefix is null or jsonb_typeof(p_prefix)<>'object' then
    raise exception 'Invalid catalogue prefix' using errcode='22023';
  end if;
  select count(*) into n from jsonb_object_keys(p_prefix);
  if n>7 then raise exception 'Invalid catalogue prefix' using errcode='22023'; end if;
  for i in 1..n loop
    k := keys[i];
    if not (p_prefix ? k) or jsonb_typeof(p_prefix->k)<>'string' or
      char_length(p_prefix->>k) not between 1 and 180 or btrim(p_prefix->>k)<>p_prefix->>k
    then raise exception 'Invalid catalogue prefix' using errcode='22023'; end if;
  end loop;
  if n>=2 then
    if (p_prefix->>'year') !~ '^[0-9]{4}$' then raise exception 'Invalid model year' using errcode='22023'; end if;
    chosen_year := (p_prefix->>'year')::smallint;
    if chosen_year not between 1886 and 2100 then raise exception 'Invalid model year' using errcode='22023'; end if;
  end if;
  if n=7 then
    select jsonb_build_object(
      'id',v.id::text,'brand',v.brand,'year',v.year::text,'model',v.model,'fuel',v.fuel,
      'engine',v.engine,'trans',v.trans,'pack',v.pack,'cc',v.cc,'hp',v.hp,'body',v.body,'drive',v.drive
    ) into answer
    from cm_catalogue.vehicles v
    where v.market='TR' and v.active and v.brand=p_prefix->>'brand' and v.year=chosen_year
      and v.model=p_prefix->>'model' and v.fuel=p_prefix->>'fuel' and v.engine=p_prefix->>'engine'
      and v.trans=p_prefix->>'trans' and v.pack=p_prefix->>'pack';
    return jsonb_build_object('step','vehicle','vehicle',answer);
  end if;
  k := keys[n+1];
  select coalesce(jsonb_agg(q.value order by
    case when k='year' then q.value else null end desc,
    case when k<>'year' then q.value else null end asc), '[]'::jsonb) into answer
  from (
    select distinct case k
      when 'brand' then v.brand when 'year' then v.year::text when 'model' then v.model
      when 'fuel' then v.fuel when 'engine' then v.engine when 'trans' then v.trans when 'pack' then v.pack
    end as value
    from cm_catalogue.vehicles v
    where v.market='TR' and v.active
      and (n<1 or v.brand=p_prefix->>'brand')
      and (n<2 or v.year=chosen_year)
      and (n<3 or v.model=p_prefix->>'model')
      and (n<4 or v.fuel=p_prefix->>'fuel')
      and (n<5 or v.engine=p_prefix->>'engine')
      and (n<6 or v.trans=p_prefix->>'trans')
  ) q;
  return jsonb_build_object('step',k,'options',answer);
end;
$$;
revoke all on function public.cm_catalogue_choices(jsonb) from public, anon, authenticated;
grant execute on function public.cm_catalogue_choices(jsonb) to anon, authenticated;
commit;
