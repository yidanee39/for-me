-- 004 도착 알림 방법: 메일, 카톡 나에게 보내기 (docs/DESIGN.md 4·5장)
-- 001~003을 실행한 뒤에 실행하고, 함수(deliver-letters, kakao-connect)를 새로 올려요.
-- 캘린더에 추가는 기기에서만 해서 DB에 남지 않아요.

begin;

-- 카톡을 고른 사람의 카카오 토큰. Edge Function이 암호화한 값만 들어와요(열쇠는 DB에 없음).
-- 기다리는 카톡 알림이 없어지면 지워요.
create table public.kakao_links (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  token_enc  text not null,
  issued_dt  timestamptz not null default now(), -- 토큰을 받은 때. 두 달이 지나면 못 써요
  renew_at   timestamptz not null default now() + interval '1 day',
  created_dt timestamptz not null default now(),
  updated_dt timestamptz not null default now()
);
create trigger set_audit before insert or update on public.kakao_links for each row execute function public.set_audit_columns();
alter table public.kakao_links enable row level security;
revoke all on public.kakao_links from anon, authenticated;

alter table public.letters add column channel text check (channel in ('email', 'kakao'));
update public.letters set channel = 'email' where mail_status is not null;
alter table public.letters drop constraint letters_check;
alter table public.letters add constraint letters_notify_check check (
  (channel is null) = (mail_status is null)
  and (email is not null) = (coalesce(channel, '') = 'email' and coalesce(mail_status, '') in ('waiting', 'sending'))
);

create or replace function public._letter_json(l public.letters) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', l.id, 'fromName', l.from_name,
    'paper', l.paper, 'font', l.font, 'envelope', l.envelope, 'sticker', l.sticker,
    'createdAt', l.created_dt, 'openAt', l.open_at, 'openedAt', l.opened_at,
    'shareToken', l.share_token, 'channel', l.channel, 'mail', l.mail_status,
    'body', case when l.open_at <= now() then l.body end
  );
$$;

create or replace function public.read_shared_letter(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public._letter_json(l) - 'id' - 'channel' - 'mail' - 'openedAt'
    from public.letters l where l.share_token = p_token and l.open_at <= now();
$$;

-- 알림 방법(p_channel)이 늘었어요. 나머지 규칙은 001과 같아요.
drop function public.seal_letter(text, text, timestamptz, text, text, text, text, text);
create function public.seal_letter(
  p_body text, p_from_name text, p_open_at timestamptz,
  p_paper text, p_font text, p_envelope text, p_sticker text,
  p_channel text default null, p_email text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := public._require_login();
  v_email text := case when p_channel = 'email' then lower(btrim(coalesce(p_email, ''))) end;
  v_last  date := ((now() at time zone 'Asia/Seoul')::date + interval '6 months')::date;
  v_row   public.letters;
begin
  if p_open_at is null or p_open_at <= now() or (p_open_at at time zone 'Asia/Seoul')::date > v_last then
    raise exception 'BAD_DATE';
  end if;
  if btrim(coalesce(p_body, ''), E' \n\r\t') = '' or char_length(p_body) > 3000 then
    raise exception 'BAD_BODY';
  end if;
  if p_channel = 'email' and v_email !~ '^[^@\s<>,;"]+@[^@\s<>,;"]+\.[^@\s<>,;"]+$' then
    raise exception 'BAD_EMAIL';
  end if;

  perform 1 from public.profiles where id = v_uid for update;
  if p_channel = 'kakao' and not exists (select 1 from public.kakao_links where user_id = v_uid) then
    raise exception 'KAKAO_REQUIRED';
  end if;
  if (select count(*) from public.letters where user_id = v_uid and created_dt > now() - interval '1 day') >= 10 then
    raise exception 'DAILY_LIMIT';
  end if;

  insert into public.letters
    (user_id, body, from_name, paper, font, envelope, sticker, open_at, channel, email, mail_status, mail_next_at)
  values
    (v_uid, p_body, btrim(coalesce(p_from_name, '')), p_paper, p_font, p_envelope, p_sticker, p_open_at,
     p_channel, v_email, case when p_channel is not null then 'waiting' end, case when p_channel is not null then p_open_at end)
  returning * into v_row;
  return public._letter_json(v_row);
end;
$$;

-- 기다리는 카톡 알림이 없으면 토큰을 지워요. 편지를 봉하는 중이면 끝날 때까지 기다려요.
create function public._drop_idle_kakao(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profiles where id = p_user for update;
  delete from public.kakao_links k where k.user_id = p_user and not exists (
    select 1 from public.letters l
     where l.user_id = p_user and l.channel = 'kakao' and l.mail_status in ('waiting', 'sending'));
end;
$$;

create or replace function public.delete_letter(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._require_login();
begin
  delete from public.letters where id = p_id and user_id = v_uid and channel = 'kakao';
  if found then perform public._drop_idle_kakao(v_uid); return; end if;
  delete from public.letters where id = p_id and user_id = v_uid;
end;
$$;

-- ── Edge Function 전용 ────────────────────────────────────────

drop function public.claim_due_mails(int);
drop function public.finish_mail(uuid, text);

create function public.claim_due_notices(p_limit int) returns jsonb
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
    returning l.id, l.user_id, l.channel, l.email
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'userId', c.user_id, 'channel', c.channel, 'email', c.email, 'tokenEnc', k.token_enc)), '[]'::jsonb)
    from c left join public.kakao_links k on c.channel = 'kakao' and k.user_id = c.user_id;
$$;

-- p_fatal: 다시 해도 안 되는 실패(카톡 연결이 끊김). 바로 끝내요.
create function public.finish_notice(p_id uuid, p_error text, p_fatal boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare v_row public.letters;
begin
  update public.letters set
    mail_status  = case when p_error is null then 'sent' when p_fatal or mail_attempts >= 6 then 'failed' else 'waiting' end,
    email        = case when p_error is null or p_fatal or mail_attempts >= 6 then null else email end,
    mail_error   = left(replace(p_error, coalesce(email, '(없음)'), '(주소)'), 300),
    mail_next_at = now() + interval '10 minutes' * power(2, mail_attempts)
  where id = p_id and mail_status = 'sending'
  returning * into v_row;
  if v_row.channel = 'kakao' and v_row.mail_status in ('sent', 'failed') then
    perform public._drop_idle_kakao(v_row.user_id);
  end if;
end;
$$;

create function public.save_kakao_link(p_user uuid, p_token_enc text) returns void
language sql security definer set search_path = '' as $$
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  insert into public.kakao_links (user_id, token_enc) values (p_user, p_token_enc)
  on conflict (user_id) do update set token_enc = excluded.token_enc, issued_dt = now(), renew_at = now() + interval '1 day';
$$;

-- 토큰은 두 달짜리이고 한 달 남았을 때부터 새로 받을 수 있어요. 31일이 지난 것을 돌려줘요.
-- 하루가 지나도 카톡 알림을 봉하지 않은 연결은 지워요.
create function public.claim_kakao_renewals(p_limit int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid;
  v_out  jsonb;
begin
  for v_user in select user_id from public.kakao_links where renew_at <= now() order by renew_at limit p_limit loop
    perform public._drop_idle_kakao(v_user);
  end loop;
  with due as (
    select user_id from public.kakao_links where renew_at <= now() order by renew_at limit p_limit for update skip locked
  ), c as (
    update public.kakao_links k
       set renew_at = greatest(now() + interval '1 day', k.issued_dt + interval '31 days')
      from due where k.user_id = due.user_id
    returning k.user_id, k.token_enc, k.issued_dt
  )
  select coalesce(jsonb_agg(jsonb_build_object('userId', user_id, 'tokenEnc', token_enc)), '[]'::jsonb) into v_out
    from c where issued_dt <= now() - interval '31 days';
  return v_out;
end;
$$;

create function public.finish_kakao_renewal(p_user uuid, p_token_enc text) returns void
language sql security definer set search_path = '' as $$
  update public.kakao_links set token_enc = p_token_enc, issued_dt = now(), renew_at = now() + interval '31 days'
   where user_id = p_user;
$$;

-- 사용자가 카카오에서 연결을 끊었거나 토큰이 만료됨. 기다리던 카톡 알림을 '실패'로 바꿔 편지함에서 알려 줘요.
create function public.drop_kakao_link(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  update public.letters set mail_status = 'failed', mail_error = 'kakao disconnected'
   where user_id = p_user and channel = 'kakao' and mail_status in ('waiting', 'sending');
  delete from public.kakao_links where user_id = p_user;
$$;

revoke execute on function
  public.seal_letter(text, text, timestamptz, text, text, text, text, text, text),
  public._drop_idle_kakao(uuid), public.claim_due_notices(int), public.finish_notice(uuid, text, boolean),
  public.save_kakao_link(uuid, text), public.claim_kakao_renewals(int),
  public.finish_kakao_renewal(uuid, text), public.drop_kakao_link(uuid)
from public, anon, authenticated;
grant execute on function public.seal_letter(text, text, timestamptz, text, text, text, text, text, text) to authenticated;
grant execute on function
  public.claim_due_notices(int), public.finish_notice(uuid, text, boolean), public.save_kakao_link(uuid, text),
  public.claim_kakao_renewals(int), public.finish_kakao_renewal(uuid, text), public.drop_kakao_link(uuid)
to service_role;

commit;
