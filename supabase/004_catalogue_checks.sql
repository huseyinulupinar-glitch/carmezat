-- Run after 002 and 003; read-only tests, no real user data.
begin;
do $check$
declare x jsonb;
begin
  if (select count(*) from cm_catalogue.vehicles) <> 347 then raise exception 'Unexpected pilot count'; end if;
  if (select count(*) from cm_catalogue.vehicles where source_status='verified') <> 37 then raise exception 'Verified count'; end if;
  if has_schema_privilege('anon','cm_catalogue','USAGE') or has_schema_privilege('authenticated','cm_catalogue','USAGE') then raise exception 'Schema is exposed'; end if;
  if has_table_privilege('anon','cm_catalogue.vehicles','SELECT,INSERT,UPDATE,DELETE') or
     has_table_privilege('authenticated','cm_catalogue.vehicles','SELECT,INSERT,UPDATE,DELETE') then raise exception 'Table is exposed'; end if;
  if not has_function_privilege('anon','public.cm_catalogue_choices(jsonb)','EXECUTE') then raise exception 'Selection RPC unavailable'; end if;
  x := public.cm_catalogue_choices('{"brand":"Volkswagen","year":"2025","model":"Polo","fuel":"Benzin","engine":"1.0 TSI 95 HP","trans":"Manuel"}');
  if x->>'step' <> 'pack' or x->'options' <> '["Life"]'::jsonb then raise exception 'Invalid trim filter %',x; end if;
  x := public.cm_catalogue_choices('{"brand":"Toyota","year":"2024","model":"Yaris Cross","fuel":"Hibrit","engine":"1.5 Hybrid 130 HP","trans":"Otomatik","pack":"Passion X-Pack"}');
  if x->'vehicle'->>'hp'<>'130' or x->'vehicle'->>'cc'<>'1490' or (x->'vehicle' ? 'sources') then raise exception 'Invalid exact selection'; end if;
  x := public.cm_catalogue_choices('{"brand":"Toyota","year":"2024","model":"Yaris Cross","fuel":"Hibrit","engine":"1.5 Hybrid 130 HP","trans":"Otomatik","pack":"Dream"}');
  if x->'vehicle' is distinct from 'null'::jsonb then raise exception 'Invalid combination accepted'; end if;
  begin
    perform public.cm_catalogue_choices('{"model":"Golf"}');
    raise exception 'Invalid prefix accepted';
  exception when invalid_parameter_value then null; end;
end $check$;
set local role anon;
select public.cm_catalogue_choices('{"brand":"Volkswagen","year":"2025","model":"Polo"}') as anon_options;
reset role;
rollback;
select count(*) as records, count(distinct brand) as brands, count(distinct (brand,model)) as models,
       count(*) filter(where source_status='verified') as verified from cm_catalogue.vehicles;
