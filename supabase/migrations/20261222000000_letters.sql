-- 미래의 나에게 보내는 편지
-- 표에는 아무도 직접 접근할 수 없고, 아래 함수로만 읽고 씁니다.
-- 덕분에 개봉일 전에는 작성자 본인도 API로 내용을 꺼내 볼 수 없습니다.

create table public.letters (
  id              uuid primary key default gen_random_uuid(),
  -- 이메일 주소는 발송 직후 지웁니다(finish_letter). 계정이 지워져도 편지는 메일 링크로 열 수 있게 남깁니다.
  user_id         uuid references auth.users (id) on delete set null,
  email           text,
  body            text not null check (char_length(body) between 1 and 3000),
  from_name       text not null default '' check (char_length(from_name) <= 20),
  paper           text not null check (paper    ~ '^[a-z]{1,20}$'),
  font            text not null check (font     ~ '^[a-z]{1,20}$'),
  envelope        text not null check (envelope ~ '^[a-z]{1,20}$'),
  stamp           text not null check (stamp    ~ '^[a-z]{1,20}$'),
  created_at      timestamptz not null default now(),
  open_at         timestamptz not null,
  opened_at       timestamptz,
  -- 메일 속 링크용 비밀 값 / 공개 링크용 값 (공개를 켰을 때만 생김)
  mail_token      uuid not null unique default gen_random_uuid(),
  share_token     uuid unique,
  -- 발송 상태
  status          text not null default 'sealed' check (status in ('sealed', 'sending', 'sent', 'failed')),
  attempts        int  not null default 0,
  next_attempt_at timestamptz not null,
  sent_at         timestamptz,
  last_error      text,
  check (email is not null or status = 'sent')
);

create index letters_user_idx on public.letters (user_id, open_at);
create index letters_due_idx  on public.letters (next_attempt_at) where status in ('sealed', 'sending');

alter table public.letters enable row level security;
revoke all on public.letters from anon, authenticated;

-- 화면에 넘길 모양. 개봉일 전이면 body는 null.
create function public.letter_json(l public.letters) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', l.id, 'fromName', l.from_name,
    'paper', l.paper, 'font', l.font, 'envelope', l.envelope, 'stamp', l.stamp,
    'createdAt', l.created_at, 'openAt', l.open_at, 'openedAt', l.opened_at,
    'shareToken', l.share_token,
    'body', case when l.open_at <= now() then l.body end
  )
$$;

-- 편지 봉인. 받는 주소는 인증을 마친 본인 이메일로만 정해집니다(타인에게 스팸 발송 방지).
create function public.seal_letter(
  p_body text, p_from_name text, p_open_at timestamptz,
  p_paper text, p_font text, p_envelope text, p_stamp text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_email text;
  v_row   public.letters;
begin
  select u.email into v_email from auth.users u
   where u.id = v_uid and u.email_confirmed_at is not null
   for update; -- 같은 사용자의 동시 요청을 줄 세워 하루 한도를 지킵니다
  if v_email is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_open_at is null or p_open_at <= now() or p_open_at > now() + interval '30 years 2 days' then
    raise exception 'BAD_DATE';
  end if;
  if btrim(coalesce(p_body, ''), E' \n\r\t') = '' or char_length(p_body) > 3000 then raise exception 'BAD_BODY'; end if;
  if (select count(*) from public.letters
       where user_id = v_uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'DAILY_LIMIT';
  end if;

  insert into public.letters
    (user_id, email, body, from_name, open_at, next_attempt_at, paper, font, envelope, stamp)
  values
    (v_uid, v_email, p_body, btrim(coalesce(p_from_name, '')), p_open_at, p_open_at,
     p_paper, p_font, p_envelope, p_stamp)
  returning * into v_row;
  return public.letter_json(v_row);
end $$;

-- 내 편지함 (목록에는 내용을 싣지 않음)
create function public.list_letters() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.letter_json(l) || '{"body": null}'::jsonb order by l.open_at), '[]'::jsonb)
    from public.letters l where l.user_id = auth.uid()
$$;

-- p_key: 메일 링크의 비밀 값, 또는 로그인한 본인의 편지 id
create function public.open_letter(p_key uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_row public.letters;
begin
  select * into v_row from public.letters
   where mail_token = p_key or (id = p_key and user_id = auth.uid());
  if not found then return null; end if;
  if v_row.open_at <= now() and v_row.opened_at is null then
    update public.letters set opened_at = now() where id = v_row.id returning * into v_row;
  end if;
  return public.letter_json(v_row);
end $$;

-- 공개 링크 켜기/끄기. 열린 편지만 가능.
create function public.share_letter(p_key uuid, p_on boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_token uuid;
begin
  update public.letters
     set share_token = case when p_on then coalesce(share_token, gen_random_uuid()) end
   where (mail_token = p_key or (id = p_key and user_id = auth.uid()))
     and open_at <= now()
  returning share_token into v_token;
  if not found then raise exception 'NOT_FOUND'; end if;
  return v_token;
end $$;

-- 공개 링크로 읽기 (편지 id는 내보내지 않음)
create function public.read_shared_letter(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.letter_json(l) || jsonb_build_object('id', '')
    from public.letters l where l.share_token = p_token and l.open_at <= now()
$$;

create function public.delete_letter(p_id uuid) returns boolean
language sql security definer set search_path = '' as $$
  with d as (delete from public.letters where id = p_id and user_id = auth.uid() returning 1)
  select exists (select 1 from d)
$$;

-- ▼ 발송 함수(Edge Function) 전용 ------------------------------------------

-- 보낼 때가 된 편지를 가져가며 '보내는 중'으로 표시. 동시에 실행돼도 겹치지 않음.
-- 도중에 멈춘 발송은 15분 뒤 다시 집어 갑니다.
create function public.claim_due_letters(p_limit int) returns jsonb
language sql security definer set search_path = '' as $$
  with due as (
    select id from public.letters
     where status in ('sealed', 'sending') and next_attempt_at <= now()
     order by next_attempt_at limit p_limit
     for update skip locked
  ), c as (
    update public.letters l
       set status = 'sending', attempts = attempts + 1, next_attempt_at = now() + interval '15 minutes'
      from due where l.id = due.id
    returning l.*
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'email', email, 'body', body, 'fromName', from_name,
    'createdAt', created_at, 'token', mail_token)), '[]'::jsonb) from c
$$;

-- 성공: 편지에서 이메일 주소를 지우고, 기다리는 편지가 더 없으면 로그인 계정(이메일)도 지웁니다.
-- 실패: 간격을 늘려 가며 6번까지 다시 시도합니다.
create function public.finish_letter(p_id uuid, p_error text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid;
begin
  if p_error is not null then
    update public.letters set
      status = case when attempts >= 6 then 'failed' else 'sealed' end,
      last_error = left(p_error, 500),
      next_attempt_at = now() + interval '10 minutes' * power(2, attempts)
    where id = p_id and status = 'sending';
    return;
  end if;

  update public.letters
     set status = 'sent', sent_at = now(), email = null, last_error = null
   where id = p_id
  returning user_id into v_uid;

  -- 같은 사용자가 지금 새 편지를 봉하는 중이면 끝날 때까지 기다린 뒤 확인합니다.
  perform 1 from auth.users where id = v_uid for update;
  delete from auth.users u
   where u.id = v_uid
     and not exists (select 1 from public.letters l where l.user_id = v_uid and l.status <> 'sent');
end $$;

-- 권한: 기본으로 열려 있는 실행 권한을 모두 닫고 필요한 것만 엽니다.
revoke execute on function
  public.letter_json(public.letters),
  public.seal_letter(text, text, timestamptz, text, text, text, text),
  public.list_letters(), public.open_letter(uuid), public.share_letter(uuid, boolean),
  public.read_shared_letter(uuid), public.delete_letter(uuid),
  public.claim_due_letters(int), public.finish_letter(uuid, text)
from public, anon, authenticated;

grant execute on function
  public.seal_letter(text, text, timestamptz, text, text, text, text),
  public.list_letters(), public.delete_letter(uuid)
to authenticated;
grant execute on function
  public.open_letter(uuid), public.share_letter(uuid, boolean), public.read_shared_letter(uuid)
to anon, authenticated;
grant execute on function public.claim_due_letters(int), public.finish_letter(uuid, text) to service_role;
