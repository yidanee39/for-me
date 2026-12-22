-- 001 편지 (docs/DESIGN.md 2~4장)
-- 표에는 아무도 직접 접근할 수 없고 아래 함수로만 읽고 써요.
-- 그래서 개봉일 전에는 쓴 사람도 API로 내용을 꺼내 볼 수 없어요.

begin;

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  created_dt timestamptz not null default now(),
  updated_dt timestamptz not null default now()
);

create table public.letters (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  body            text not null check (char_length(body) between 1 and 3000),
  from_name       text not null default '' check (char_length(from_name) <= 20),
  paper           text not null check (paper    ~ '^[a-z]{1,20}$'),
  font            text not null check (font     ~ '^[a-z]{1,20}$'),
  envelope        text not null check (envelope ~ '^[a-z]{1,20}$'),
  sticker         text not null check (sticker  ~ '^[a-z]{1,20}$'),
  open_at         timestamptz not null,
  opened_at       timestamptz,
  share_token     uuid unique,
  -- 메일 알림(선택). 주소는 보낸 직후, 또는 끝내 실패했을 때 지워요.
  email           text check (char_length(email) <= 254),
  mail_status     text check (mail_status in ('waiting', 'sending', 'sent', 'failed')),
  mail_attempts   smallint not null default 0,
  mail_next_at    timestamptz,
  mail_error      text,
  created_dt      timestamptz not null default now(),
  updated_dt      timestamptz not null default now(),
  check ((email is not null) = (coalesce(mail_status, '') in ('waiting', 'sending')))
);

create index letters_user_idx on public.letters (user_id, open_at);
create index letters_mail_idx on public.letters (mail_next_at) where mail_status in ('waiting', 'sending');

create function public.set_audit_columns() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.created_dt := case when tg_op = 'INSERT' then now() else old.created_dt end;
  new.updated_dt := now();
  return new;
end;
$$;
create trigger set_audit before insert or update on public.profiles for each row execute function public.set_audit_columns();
create trigger set_audit before insert or update on public.letters  for each row execute function public.set_audit_columns();

alter table public.profiles enable row level security;
alter table public.letters  enable row level security;
revoke all on public.profiles, public.letters from anon, authenticated;

-- 로그인 확인. profiles 행이 없으면 만들고, 같은 사람의 동시 요청을 줄 세워요.
create function public._require_login() returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (select 1 from auth.users where id = v_uid) then
    raise exception 'LOGIN_REQUIRED';
  end if;
  insert into public.profiles (id) values (v_uid) on conflict (id) do nothing;
  return v_uid;
end;
$$;

-- 화면에 넘길 모양. 개봉일 전이면 body는 null이에요. 이메일 주소는 본인에게도 돌려주지 않아요.
create function public._letter_json(l public.letters) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', l.id, 'fromName', l.from_name,
    'paper', l.paper, 'font', l.font, 'envelope', l.envelope, 'sticker', l.sticker,
    'createdAt', l.created_dt, 'openAt', l.open_at, 'openedAt', l.opened_at,
    'shareToken', l.share_token, 'mail', l.mail_status,
    'body', case when l.open_at <= now() then l.body end
  );
$$;

-- 편지 봉하기. 개봉일은 최대 6개월 뒤까지예요(src/config.js의 MAX_MONTHS와 함께 고쳐요).
create function public.seal_letter(
  p_body text, p_from_name text, p_open_at timestamptz,
  p_paper text, p_font text, p_envelope text, p_sticker text, p_email text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := public._require_login();
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_last  date := ((now() at time zone 'Asia/Seoul')::date + interval '6 months')::date;
  v_row   public.letters;
begin
  if p_open_at is null or p_open_at <= now() or (p_open_at at time zone 'Asia/Seoul')::date > v_last then
    raise exception 'BAD_DATE';
  end if;
  if btrim(coalesce(p_body, ''), E' \n\r\t') = '' or char_length(p_body) > 3000 then
    raise exception 'BAD_BODY';
  end if;
  if v_email is not null and v_email !~ '^[^@\s<>,;"]+@[^@\s<>,;"]+\.[^@\s<>,;"]+$' then
    raise exception 'BAD_EMAIL';
  end if;

  perform 1 from public.profiles where id = v_uid for update;
  if (select count(*) from public.letters where user_id = v_uid and created_dt > now() - interval '1 day') >= 10 then
    raise exception 'DAILY_LIMIT';
  end if;

  insert into public.letters
    (user_id, body, from_name, paper, font, envelope, sticker, open_at, email, mail_status, mail_next_at)
  values
    (v_uid, p_body, btrim(coalesce(p_from_name, '')), p_paper, p_font, p_envelope, p_sticker, p_open_at,
     v_email, case when v_email is not null then 'waiting' end, case when v_email is not null then p_open_at end)
  returning * into v_row;
  return public._letter_json(v_row);
end;
$$;

-- 내 편지함. 목록에는 내용을 싣지 않아요.
create function public.list_letters() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._require_login();
begin
  return (select coalesce(jsonb_agg(public._letter_json(l) || '{"body": null}'::jsonb order by l.open_at), '[]'::jsonb)
            from public.letters l where l.user_id = v_uid);
end;
$$;

create function public.open_letter(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_login();
  v_row public.letters;
begin
  select * into v_row from public.letters where id = p_id and user_id = v_uid;
  if not found then return null; end if;
  if v_row.open_at <= now() and v_row.opened_at is null then
    update public.letters set opened_at = now() where id = v_row.id returning * into v_row;
  end if;
  return public._letter_json(v_row);
end;
$$;

-- 공개 링크 켜기·끄기. 열린 편지만 돼요. 껐다 켜면 새 주소가 돼요.
create function public.share_letter(p_id uuid, p_on boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := public._require_login();
  v_token uuid;
begin
  update public.letters
     set share_token = case when p_on then coalesce(share_token, gen_random_uuid()) end
   where id = p_id and user_id = v_uid and open_at <= now()
  returning share_token into v_token;
  if not found then raise exception 'NOT_FOUND'; end if;
  return v_token;
end;
$$;

-- 공개 링크로 읽기(로그인 없이). 편지 id와 메일 상태는 내보내지 않아요.
create function public.read_shared_letter(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public._letter_json(l) - 'id' - 'mail' - 'openedAt'
    from public.letters l where l.share_token = p_token and l.open_at <= now();
$$;

create function public.delete_letter(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._require_login();
begin
  delete from public.letters where id = p_id and user_id = v_uid;
end;
$$;

-- ── 메일 함수(Edge Function) 전용 ─────────────────────────────

-- 보낼 때가 된 것을 가져가며 '보내는 중'으로 표시해요. 동시에 실행돼도 겹치지 않아요.
-- 보내다 멈춘 것은 15분 뒤에 다시 집어 가요. 편지 내용은 넘기지 않아요.
create function public.claim_due_mails(p_limit int) returns jsonb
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
    returning l.id, l.email
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email)), '[]'::jsonb) from c;
$$;

-- 보냈거나 6번 모두 실패하면 이메일 주소를 지워요. 그 전에는 간격을 늘려 가며 다시 보내요.
create function public.finish_mail(p_id uuid, p_error text) returns void
language sql security definer set search_path = '' as $$
  update public.letters set
    mail_status  = case when p_error is null then 'sent' when mail_attempts >= 6 then 'failed' else 'waiting' end,
    email        = case when p_error is null or mail_attempts >= 6 then null else email end,
    mail_error   = left(replace(p_error, email, '(주소)'), 300),
    mail_next_at = now() + interval '10 minutes' * power(2, mail_attempts)
  where id = p_id and mail_status = 'sending';
$$;

-- ── 권한 ──────────────────────────────────────────────────────

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.seal_letter(text, text, timestamptz, text, text, text, text, text),
  public.list_letters(), public.open_letter(uuid), public.share_letter(uuid, boolean), public.delete_letter(uuid)
to authenticated;
grant execute on function public.read_shared_letter(uuid) to anon, authenticated;
grant execute on function public.claim_due_mails(int), public.finish_mail(uuid, text) to service_role;

commit;
