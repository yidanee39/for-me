-- 008 카톡 동의는 한 번만 받기 (docs/DESIGN.md 4·5장)
-- 전에는 기다리는 카톡 알림이 없어지면 카카오 토큰을 지워서, 다음에 카톡을 고르면 다시 연결해야 했어요.
-- 이제 탈퇴하거나 카카오에서 연결을 끊거나 토큰이 만료될 때까지 둬요. 함수가 31일마다 새로 받아 둬요.
-- 006을 실행한 뒤에 실행해요. 함수(Edge Function)는 다시 올리지 않아도 돼요.

begin;

create or replace function public.delete_letter(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._require_login();
begin
  delete from public.letters where id = p_id and user_id = v_uid;
end;
$$;

create or replace function public.finish_notice(p_id uuid, p_error text, p_fatal boolean default false) returns void
language sql security definer set search_path = '' as $$
  update public.letters set
    mail_status  = case when p_error is null then 'sent' when p_fatal or mail_attempts >= 6 then 'failed' else 'waiting' end,
    mail_error   = left(p_error, 300),
    mail_next_at = now() + interval '10 minutes' * power(2, mail_attempts)
  where id = p_id and mail_status = 'sending';
$$;

-- 토큰은 두 달짜리이고 한 달 남았을 때부터 새로 받을 수 있어요. 31일이 지난 것을 돌려줘요.
create or replace function public.claim_kakao_renewals(p_limit int) returns jsonb
language sql security definer set search_path = '' as $$
  with due as (
    select user_id from public.kakao_links where renew_at <= now() order by renew_at limit p_limit for update skip locked
  ), c as (
    update public.kakao_links k
       set renew_at = greatest(now() + interval '1 day', k.issued_dt + interval '31 days')
      from due where k.user_id = due.user_id
    returning k.user_id, k.token_enc, k.issued_dt
  )
  select coalesce(jsonb_agg(jsonb_build_object('userId', user_id, 'tokenEnc', token_enc)), '[]'::jsonb)
    from c where issued_dt <= now() - interval '31 days';
$$;

drop function public._drop_idle_kakao(uuid);

commit;
