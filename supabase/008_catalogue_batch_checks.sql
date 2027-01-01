-- Read-only: after 002, 003, 005 and 007.
select count(*) as records, count(distinct brand) as brands,
 count(distinct (brand,model)) as models,
 count(*) filter(where source_status='verified') as verified,
 count(*) filter(where source_status='legacy') as legacy,
 count(*)=550 and count(*) filter(where source_status='verified')=249 and count(*) filter(where source_status='legacy')=301 as counts_ok,
 (select relrowsecurity from pg_class where oid='cm_catalogue.vehicles'::regclass) as rls_enabled,
 not(has_schema_privilege('anon','cm_catalogue','USAGE')
 or has_schema_privilege('authenticated','cm_catalogue','USAGE')
 or has_table_privilege('anon','cm_catalogue.vehicles','SELECT,INSERT,UPDATE,DELETE')
 or has_table_privilege('authenticated','cm_catalogue.vehicles','SELECT,INSERT,UPDATE,DELETE')) as direct_access_blocked,
 public.cm_catalogue_choices('{"brand":"Fiat","year":"2025","model":"Egea","fuel":"Benzin","engine":"1.4 Fire 95 HP"}') = '{"step":"trans","options":["Manuel"]}'::jsonb as egea_manual_ok,
 public.cm_catalogue_choices('{"brand":"Fiat","year":"2025","model":"Egea","fuel":"Benzin","engine":"1.4 Fire 95 HP","trans":"Manuel","pack":"Urban Plus"}')->'vehicle' = 'null'::jsonb as invalid_trim_blocked,
 public.cm_catalogue_choices('{"brand":"Volkswagen","year":"2026","model":"T-Roc","fuel":"Hibrit","engine":"1.5 eTSI 150 HP","trans":"Otomatik"}')->'options' @> '["Life","Style","R-Line"]'::jsonb as troc_ok,
 public.cm_catalogue_choices('{"brand":"Opel","year":"2026","model":"Grandland","fuel":"Elektrik","engine":"239 kW 325 HP","trans":"Otomatik","pack":"GS"}')->'vehicle'->>'drive' = '4x4' as grandland_awd_ok,
 to_regclass('public.cm_membership_profiles') is not null as membership_table_preserved
 from cm_catalogue.vehicles;
