create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
create table public.settings(id int primary key check(id=1), plot_metres numeric check(plot_metres between 1 and 10000));
insert into public.settings values(1,null);
create table public.plots(id int primary key, row_no int not null, col_no int not null, unique(row_no,col_no));
insert into public.plots select (r-1)*5+c,r,c from generate_series(1,5) r, generate_series(1,5) c;
create table public.companies(id text primary key check(id ~ '^[A-Z0-9_-]{1,12}$'),name text not null check(length(name) between 1 and 100),activity text not null,description text not null default '',logo_url text check(logo_url like 'https://%'),plot_id int unique references public.plots);
insert into public.companies(id,name,activity) values ('A1','Fruit & Vegetables','Fruit and vegetable processing'),('A2','Brewery','Beer production'),('A3','Greenhouses','Protected horticulture'),('A4','Animal Feed','Animal feed production'),('B1','Machining','Metal machining'),('B2','Ceramics','Ceramic manufacturing'),('B3','Plastics','Plastics processing'),('C1','Textiles','Textile manufacturing'),('C2','ITERUM','Water treatment and nutrient recovery'),('C3','Data Centre','Data processing');
create table private.members(user_id uuid primary key references auth.users on delete cascade,company_id text references public.companies,role text not null check(role in ('company_member','company_admin','park_admin')), active boolean not null default true,display_name text not null default '',check(role='park_admin' or company_id is not null));
create table private.audit(id bigint generated always as identity primary key,at timestamptz not null default now(),actor uuid default auth.uid(),action text not null,subject text not null);
create table public.revisions(id int primary key check(id=1), version bigint not null default 0);
insert into public.revisions values(1,0);
alter publication supabase_realtime add table public.revisions;
create function private.changed() returns trigger language plpgsql security definer set search_path='' as $$
begin update public.revisions set version=version+1 where id=1; insert into private.audit(action,subject) values(tg_op,tg_table_name); return null; end $$;
create function private.park_admin() returns boolean language sql stable security definer set search_path='' as $$select exists(select from private.members where user_id=auth.uid() and role='park_admin' and active)$$;
create function private.permitted(co text, admin_only boolean default false) returns boolean language sql stable security definer set search_path='' as $$select exists(select from private.members where user_id=auth.uid() and active and (role='park_admin' or (company_id=co and (not admin_only or role='company_admin'))))$$;
create function public.my_membership() returns table(company_id text,role text) language sql stable security definer set search_path='' as $$ select company_id,role from private.members where active and user_id=auth.uid() $$;
create function public.student_directory() returns table(email text,company_id text,role text,display_name text,active boolean) language plpgsql stable security definer set search_path='' as $$begin if not private.park_admin() then raise exception 'Administrator required';end if;return query select u.email::text,m.company_id,m.role,m.display_name,m.active from private.members m join auth.users u on u.id=m.user_id order by u.email;end $$;
create function public.manage_student(address text,company text,new_role text,display text,enabled boolean,replace_existing boolean) returns text language plpgsql security definer set search_path='' as $$
declare uid uuid; old private.members;
begin if not private.park_admin() then raise exception 'Administrator required';end if;
if new_role not in ('company_admin','company_member') or company is null or length(display)>100 then raise exception 'Invalid membership';end if;
select id into strict uid from auth.users where lower(email)=lower(trim(address)) for update;
select * into old from private.members where user_id=uid;
if found then
 if old.role='park_admin' then raise exception 'Protected administrator';end if;
 if (old.role,old.company_id,old.display_name,old.active) is not distinct from (new_role,company,display,enabled) then return 'unchanged';end if;
 if not replace_existing then raise exception 'Explicit update required';end if;
end if;
insert into private.members values(uid,company,new_role,enabled,display) on conflict(user_id) do update set company_id=excluded.company_id,role=excluded.role,active=excluded.active,display_name=excluded.display_name;
insert into private.audit(action,subject) values('membership updated',uid::text);
return 'saved';end $$;
create function public.edit_company(company text,title text,sector text,details text,logo text default null) returns void language plpgsql security definer set search_path='' as $$begin
if not private.permitted(company,true) or length(details)>5000 or length(sector)>200 then raise exception 'Permission or content invalid';end if;
if private.park_admin() then insert into public.companies(id,name,activity,description,logo_url) values(company,title,sector,details,logo) on conflict(id) do update set name=excluded.name,activity=excluded.activity,description=excluded.description,logo_url=excluded.logo_url;
else update public.companies set name=title,activity=sector,description=details,logo_url=logo where id=company;end if;end $$;
create function public.claim_plot(company text,plot int) returns void language plpgsql security definer set search_path='' as $$begin if not private.permitted(company,true) then raise exception 'Company administrator required';end if;update public.companies set plot_id=plot where id=company;end $$;
create function public.set_plot_scale(metres numeric) returns void language plpgsql security definer set search_path='' as $$begin if not private.park_admin() then raise exception 'Administrator required';end if; update public.settings set plot_metres=metres where id=1;end $$;
create function public.audit_history() returns table(at timestamptz,action text,subject text) language sql stable security definer set search_path='' as $$ select at,action,subject from private.audit where private.park_admin() order by id desc limit 200 $$;
do $$declare t text;begin foreach t in array array['settings','plots','companies','revisions'] loop
execute format('alter table public.%I enable row level security',t);
execute format('revoke all on public.%I from public, anon, authenticated',t);
execute format('grant select on public.%I to anon,authenticated',t);
execute format('create policy public_read on public.%I for select using(true)',t);
if t<>'revisions' then execute format('create trigger notify_changes after insert or update or delete on public.%I for each statement execute function private.changed()',t); end if;
end loop;end $$;
revoke all on all functions in schema private from public,anon,authenticated;
revoke execute on all functions in schema public from public,anon;
grant execute on function public.my_membership(),public.student_directory(),public.manage_student(text,text,text,text,boolean,boolean),public.claim_plot(text,int),public.edit_company(text,text,text,text,text),public.set_plot_scale(numeric),public.audit_history() to authenticated;
