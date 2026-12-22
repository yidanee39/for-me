-- 5분마다 발송 함수를 부르는 예약 작업.
-- Supabase 대시보드 > SQL Editor 에서 아래 두 값을 바꾼 뒤 한 번 실행하세요.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('https://프로젝트ID.supabase.co', 'project_url');
select vault.create_secret('여기에_CRON_SECRET과_같은_값', 'cron_secret');

select cron.schedule('deliver-letters', '*/5 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/deliver-letters',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000)
$$);
