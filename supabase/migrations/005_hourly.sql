-- 005 도착 알림을 매시 정각에 보내기 (docs/DESIGN.md 5장)
-- 003을 실행했든 안 했든 이 파일만 실행하면 돼요. 같은 이름의 예약이 있으면 바꿔요.
-- 먼저 Vault에 project_url과 cron_secret이 있어야 해요(003 설명 참고).

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('deliver-letters', '0 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/deliver-letters',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 140000)
$$);
