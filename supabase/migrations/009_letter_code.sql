-- 009 편지마다 난수 주소 만들기 (docs/DESIGN.md 2·4·5장)
-- 카톡 알림에서 편지함을 거치지 않고 그 편지의 봉투로 바로 가요(/for-me/?l={코드}). 로그인하지 않아도 열려요.
-- 여는 날 전에는 코드를 알아도 내용을 주지 않아요. 이미 쓴 편지에도 코드가 생겨요.
-- 007을 실행한 뒤에 실행하고, 함수(deliver-letters)를 다시 올려요.

begin;

alter table public.letters add column code uuid not null default gen_random_uuid() unique;

-- 코드로 열기(로그인 없이). 편지 id, 알림 상태, 공개 링크는 내보내지 않아요.
create function public.open_letter_by_code(p_code uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_row public.letters;
begin
  select * into v_row from public.letters where code = p_code;
  if not found then return null; end if;
  if v_row.open_at <= now() and v_row.opened_at is null then
    update public.letters set opened_at = now() where id = v_row.id returning * into v_row;
  end if;
  return public._letter_json(v_row) - 'id' - 'channel' - 'mail' - 'openedAt' - 'shareToken';
end;
$$;
revoke execute on function public.open_letter_by_code(uuid) from public, anon, authenticated;
grant execute on function public.open_letter_by_code(uuid) to anon, authenticated;

-- 코드(code)를 함께 줘요. 나머지는 007과 같아요.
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
    returning l.id, l.user_id, l.created_dt, l.code
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'userId', c.user_id, 'tokenEnc', k.token_enc, 'code', c.code,
           'writtenOn', to_char(c.created_dt at time zone 'Asia/Seoul', 'YYYY"년 "FMMM"월 "FMDD"일"')
         )), '[]'::jsonb)
    from c left join public.kakao_links k on k.user_id = c.user_id;
$$;

commit;
