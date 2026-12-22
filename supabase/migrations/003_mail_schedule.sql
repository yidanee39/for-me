-- 003 메일 예약 발송 (docs/DESIGN.md 5장)
-- 먼저 Supabase 대시보드의 Vault에 두 값을 넣어 주세요. 저장소에는 쓰지 않아요.
--   project_url  예: https://<프로젝트 ID>.supabase.co
--   cron_secret  Edge Function의 CRON_SECRET과 같은 값

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('deliver-letters', '*/5 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/deliver-letters',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000)
$$);
