-- Read-only, after 002 + 003 + 005.
select count(*) as records, count(distinct brand) as brands,
 count(distinct (brand,model)) as models,
 count(*) filter(where source_status='verified') as verified,
 count(*) filter(where source_status='legacy') as legacy,
 count(*)=443 and count(*) filter(where source_status='verified')=133 as counts_ok,
 (select relrowsecurity from pg_class where oid='cm_catalogue.vehicles'::regclass) as rls_enabled,
 not(has_schema_privilege('anon','cm_catalogue','USAGE')
 or has_schema_privilege('authenticated','cm_catalogue','USAGE')
 or has_table_privilege('anon','cm_catalogue.vehicles','SELECT,INSERT,UPDATE,DELETE')
 or has_table_privilege('authenticated','cm_catalogue.vehicles','SELECT,INSERT,UPDATE,DELETE')) as direct_access_blocked,
 public.cm_catalogue_choices('{"brand":"Volkswagen","year":"2025","model":"Taigo","fuel":"Benzin","engine":"1.0 TSI 95 HP","trans":"Manuel"}') = '{"step":"pack","options":["Life"]}'::jsonb as taigo_ok,
 public.cm_catalogue_choices('{"brand":"Renault","year":"2025","model":"Duster","fuel":"Hibrit","engine":"1.2 Mild Hybrid 130 HP","trans":"Manuel","pack":"Techno"}')->'vehicle'->>'drive' = '4x4' as duster_ok,
 public.cm_catalogue_choices('{"brand":"Skoda","year":"2025","model":"Octavia","fuel":"Hibrit","engine":"1.5 TSI mHEV 150 HP","trans":"Manuel","pack":"Elite"}')->'vehicle' = 'null'::jsonb as invalid_trim_blocked,
 to_regclass('public.cm_membership_profiles') is not null as membership_table_preserved
 from cm_catalogue.vehicles;
