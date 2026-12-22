-- 002 개인정보 덜어내기와 회원 탈퇴 (docs/DESIGN.md 4장). kbo-calendar의 003, 006과 같은 방식이에요.
--
-- 카카오 어드민 키는 여기에 쓰지 마세요. 이 저장소는 누구나 볼 수 있어요.
-- Supabase 대시보드의 Vault에 이름 kakao_admin_key로 넣어 두면 함수가 꺼내 써요.

create extension if not exists http with schema extensions;

begin;

-- 카카오에서 받은 닉네임·프로필 사진·이메일을 저장하기 직전에 지워요. 회원을 구분하는 번호만 남겨요.
create function public.strip_user_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.raw_user_meta_data := jsonb_strip_nulls(jsonb_build_object(
    'sub',         new.raw_user_meta_data -> 'sub',
    'provider_id', new.raw_user_meta_data -> 'provider_id',
    'iss',         new.raw_user_meta_data -> 'iss'
  ));
  new.email := null;
  return new;
end;
$$;
create trigger strip_user_profile before insert or update on auth.users
  for each row execute function public.strip_user_profile();

create function public.strip_identity_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.identity_data := jsonb_strip_nulls(jsonb_build_object(
    'sub',         new.identity_data -> 'sub',
    'provider_id', new.identity_data -> 'provider_id',
    'iss',         new.identity_data -> 'iss'
  ));
  return new;
end;
$$;
create trigger strip_identity_profile before insert or update on auth.identities
  for each row execute function public.strip_identity_profile();

update auth.users set raw_user_meta_data = raw_user_meta_data;
update auth.identities set identity_data = identity_data;

-- 카카오 연결 끊기. 성공하면(이미 끊긴 경우 포함) true. 오류를 던지지 않아요.
create function public._kakao_unlink(p_kakao_id text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_key text;
  v_res record;
begin
  if p_kakao_id is null or p_kakao_id !~ '^\d+$' then return false; end if;
  select btrim(s.decrypted_secret, E' \t\r\n') into v_key
    from vault.decrypted_secrets s where s.name = 'kakao_admin_key' limit 1;
  if coalesce(v_key, '') = '' then
    raise warning 'kakao unlink: vault에 kakao_admin_key가 없어요';
    return false;
  end if;
  select r.status, r.content into v_res
    from extensions.http((
      'POST', 'https://kapi.kakao.com/v1/user/unlink',
      array[('Authorization', 'KakaoAK ' || v_key)::extensions.http_header],
      'application/x-www-form-urlencoded;charset=utf-8',
      'target_id_type=user_id&target_id=' || p_kakao_id
    )::extensions.http_request) r;
  -- -101: 앱과 연결되지 않은 사용자(이미 끊음)
  return v_res.status = 200 or (v_res.status = 400 and v_res.content ~ '"code"\s*:\s*-101\M');
exception when others then
  raise warning 'kakao unlink: %', sqlerrm;
  return false;
end;
$$;

-- 회원 탈퇴: 로그인한 본인만 지울 수 있어요. 편지는 모두 함께 지워져요.
create function public.delete_my_account() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_login();
  v_kakao_id text;
begin
  select i.provider_id into v_kakao_id from auth.identities i
   where i.user_id = v_uid and i.provider = 'kakao' limit 1;
  delete from auth.users u where u.id = v_uid;
  return jsonb_build_object('kakao_unlinked', public._kakao_unlink(v_kakao_id));
end;
$$;

revoke execute on function public.strip_user_profile(), public.strip_identity_profile(),
  public._kakao_unlink(text), public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;

commit;
