create table private.pending_enrollment(email text primary key,expires_at timestamptz not null);
alter table private.pending_enrollment enable row level security;
create function public.allow_enrollment(address text) returns void language plpgsql security definer set search_path='' as $$begin if not private.park_admin() then raise exception 'Administrator required';end if;
delete from private.pending_enrollment where expires_at<now();
insert into private.pending_enrollment values(lower(trim(address)),now()+interval '10 minutes') on conflict(email) do update set expires_at=excluded.expires_at;end$$;
create function private.check_enrollment() returns trigger language plpgsql security definer set search_path='' as $$begin
if tg_op='UPDATE' and new.email is not distinct from old.email then return new;end if;
delete from private.pending_enrollment where email=lower(new.email) and expires_at>now();
if not found then raise exception 'Prior enrollment required';end if;return new;end$$;
create trigger require_enrollment before insert or update of email on auth.users for each row execute function private.check_enrollment();
revoke all on function private.check_enrollment() from public,anon,authenticated;
revoke all on function public.allow_enrollment(text) from public,anon;
grant execute on function public.allow_enrollment(text) to authenticated;
