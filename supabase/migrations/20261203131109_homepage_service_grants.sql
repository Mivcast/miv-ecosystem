-- Remove inherited default grants from the backend role; keep only the operations used by the API.
revoke all on public.homepage_settings from service_role;
grant select, update on public.homepage_settings to service_role;
