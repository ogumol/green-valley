-- Includes Auth accounts without a membership. Never return their private data.
create function public.admin_import_check(addresses text[], committing boolean default false)
returns boolean[] language plpgsql security definer set search_path='' as $$
declare flags boolean[];
begin
 if not private.park_admin() then raise exception 'Administrator required'; end if;
 if coalesce(cardinality(addresses),0) not between 1 and 50 then raise exception 'Invalid batch'; end if;
 select array_agg(exists(select from auth.users u where lower(u.email)=lower(trim(a)) ) order by pos)
 into flags from unnest(addresses) with ordinality as x(a,pos);
 if committing then
 insert into private.audit(action,subject) values('global admin import attempted',format('%s requested, %s existing',cardinality(addresses),cardinality(array_positions(flags,true))));
 end if;
 return flags;
end $$;
revoke all on function public.admin_import_check(text[],boolean) from public,anon;
grant execute on function public.admin_import_check(text[],boolean) to authenticated;

-- Only the Auth Admin API can set app_metadata. Never trust user_metadata.
-- Insert membership and audit in the same transaction as the NEW Auth account.
create function private.on_admin_enrollment() returns trigger
language plpgsql security definer set search_path='' as $$
declare request jsonb; operator_id uuid;
begin
 -- Auth writes app_metadata after INSERT in the same transaction.
 select raw_app_meta_data->'green_valley_admin_import' into request
 from auth.users where id=new.id and email=new.email;
 if request is null then return new; end if;
 operator_id:=(request->>'actor')::uuid;
 perform 1 from private.members where user_id=operator_id and active and role='park_admin' for share;
 if not found or request->>'role' is distinct from 'park_admin'
    or request->>'email' is distinct from lower(new.email)
    or coalesce(length(trim(request->>'name')),0) not between 1 and 100
 then raise exception 'Invalid administrator enrollment'; end if;
 insert into private.members(user_id,company_id,role,display_name)
 values(new.id,null,'park_admin',trim(request->>'name'));
 insert into private.audit(actor,action,subject) values(operator_id,'global admin created',new.id::text);
 return new;
end $$;
revoke all on function private.on_admin_enrollment() from public,anon,authenticated;
create constraint trigger global_admin_enrollment after insert on auth.users
deferrable initially deferred for each row
execute function private.on_admin_enrollment();
