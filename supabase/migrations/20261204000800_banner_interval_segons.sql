-- ════════════════════════════════════════════════════════════════
-- Sorli · Migració 8: l'interval del banner passa de minuts a segons
-- (de 5 segons a 1 dia). Els valors existents es converteixen.
-- ════════════════════════════════════════════════════════════════
alter table public.site_banner drop constraint site_banner_interval_minutes_check;
alter table public.site_banner rename column interval_minutes to interval_seconds;
alter table public.site_banner alter column interval_seconds set default 300;
update public.site_banner set interval_seconds = interval_seconds * 60;
alter table public.site_banner add constraint site_banner_interval_seconds_check
  check (interval_seconds between 5 and 86400);
