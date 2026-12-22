-- 007 카톡 알림에 편지 쓴 날짜 넣기 (docs/DESIGN.md 5장)
-- 보낼 알림을 가져갈 때 봉한 날짜(한국 시간)를 writtenOn으로 함께 줘요. 나머지는 006과 같아요.
-- 실행한 뒤 함수(deliver-letters)를 다시 올려요.

create or replace function public.claim_due_notices(p_limit int) returns jsonb
language sql security definer set search_path = '' as $$
  with due as (
    select id from public.letters
     where mail_status in ('waiting', 'sending') and mail_next_at <= now()
     order by mail_next_at limit p_limit
     for update skip locked
  ), c as (
    update public.letters l
       set mail_status = 'sending', mail_attempts = mail_attempts + 1, mail_next_at = now() + interval '15 minutes'
      from due where l.id = due.id
    returning l.id, l.user_id, l.created_dt
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'userId', c.user_id, 'tokenEnc', k.token_enc,
           'writtenOn', to_char(c.created_dt at time zone 'Asia/Seoul', 'YYYY"년 "FMMM"월 "FMDD"일"')
         )), '[]'::jsonb)
    from c left join public.kakao_links k on k.user_id = c.user_id;
$$;
