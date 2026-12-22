-- 006 이메일 알림 없애기 (docs/DESIGN.md 4·5장)
-- 도착 알림은 카톡(나에게 보내기)과 캘린더만 남겨요. 저장된 이메일 주소도 모두 지워요.
-- 이메일로 받기로 했던 편지는 그대로 남고 알림만 없어져요.
-- 실행한 뒤 함수(deliver-letters)를 다시 올려요.

begin;

alter table public.letters drop constraint letters_notify_check;
alter table public.letters drop constraint letters_channel_check;
update public.letters set channel = null, mail_status = null, mail_next_at = null, mail_error = null where channel = 'email';
alter table public.letters drop column email;
alter table public.letters add constraint letters_channel_check check (channel = 'kakao');
alter table public.letters add constraint letters_notify_check check ((channel is null) = (mail_status is null));

-- p_email이 없어졌어요. 나머지 규칙은 004와 같아요.
drop function public.seal_letter(text, text, timestamptz, text, text, text, text, text, text);
create function public.seal_letter(
  p_body text, p_from_name text, p_open_at timestamptz,
  p_paper text, p_font text, p_envelope text, p_sticker text, p_channel text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := public._require_login();
  v_last date := ((now() at time zone 'Asia/Seoul')::date + interval '6 months')::date;
  v_row  public.letters;
begin
  if p_open_at is null or p_open_at <= now() or (p_open_at at time zone 'Asia/Seoul')::date > v_last then
    raise exception 'BAD_DATE';
  end if;
  if btrim(coalesce(p_body, ''), E' \n\r\t') = '' or char_length(p_body) > 3000 then
    raise exception 'BAD_BODY';
  end if;

  perform 1 from public.profiles where id = v_uid for update;
  if p_channel = 'kakao' and not exists (select 1 from public.kakao_links where user_id = v_uid) then
    raise exception 'KAKAO_REQUIRED';
  end if;
  if (select count(*) from public.letters where user_id = v_uid and created_dt > now() - interval '1 day') >= 10 then
    raise exception 'DAILY_LIMIT';
  end if;

  insert into public.letters
    (user_id, body, from_name, paper, font, envelope, sticker, open_at, channel, mail_status, mail_next_at)
  values
    (v_uid, p_body, btrim(coalesce(p_from_name, '')), p_paper, p_font, p_envelope, p_sticker, p_open_at,
     p_channel, case when p_channel is not null then 'waiting' end, case when p_channel is not null then p_open_at end)
  returning * into v_row;
  return public._letter_json(v_row);
end;
$$;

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
    returning l.id, l.user_id
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'userId', c.user_id, 'tokenEnc', k.token_enc)), '[]'::jsonb)
    from c left join public.kakao_links k on k.user_id = c.user_id;
$$;

create or replace function public.finish_notice(p_id uuid, p_error text, p_fatal boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare v_row public.letters;
begin
  update public.letters set
    mail_status  = case when p_error is null then 'sent' when p_fatal or mail_attempts >= 6 then 'failed' else 'waiting' end,
    mail_error   = left(p_error, 300),
    mail_next_at = now() + interval '10 minutes' * power(2, mail_attempts)
  where id = p_id and mail_status = 'sending'
  returning * into v_row;
  if v_row.mail_status in ('sent', 'failed') then
    perform public._drop_idle_kakao(v_row.user_id);
  end if;
end;
$$;

revoke execute on function public.seal_letter(text, text, timestamptz, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.seal_letter(text, text, timestamptz, text, text, text, text, text) to authenticated;

commit;
