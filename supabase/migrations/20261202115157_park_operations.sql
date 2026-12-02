create table public.catalog (
 id text primary key check(length(trim(id)) between 1 and 80),
 kind text not null check(kind in ('Unit','Category')),
 description text not null check(length(description) between 1 and 160)
);
insert into public.catalog values
('t/year','Unit','Annual mass'),('kg/day','Unit','Daily mass'),('m³/year','Unit','Annual volume'),
('m³/h','Unit','Volumetric flow rate'),('MWh/year','Unit','Annual energy'),('kW','Unit','Power'),('°C','Unit','Temperature'),
('Water','Category','Water and wastewater'),('Heat','Category','Thermal energy'),('Electricity','Category','Electrical energy'),
('Gas','Category','Gaseous streams'),('Solids','Category','Solid materials');
alter table public.catalog enable row level security;
revoke all on public.catalog from public,anon,authenticated;
grant select on public.catalog to anon,authenticated;
create policy read_catalog on public.catalog for select using(true);
create trigger notify_changes after insert or update on public.catalog for each statement execute function private.changed();

create function public.save_catalog(entry text,entry_kind text,description text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.park_admin() then raise exception 'Administrator required';end if;
 insert into public.catalog values(trim(entry),entry_kind,trim(description))
 on conflict(id) do update set description=excluded.description where catalog.kind=excluded.kind;
 if not found then raise exception 'Catalog entry has another kind';end if;
end $$;
create function private.check_catalog() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from public.catalog where id=new.unit and kind='Unit') then raise exception 'Unknown unit';end if;
 if nullif(new.spec->>'Category','') is not null and not exists(select from public.catalog where id=new.spec->>'Category' and kind='Category') then raise exception 'Unknown resource category';end if;
 return new;
end $$;
create trigger validate_post_catalog before insert or update on public.posts for each row execute function private.check_catalog();
alter table public.posts drop constraint posts_unit_check;

create function private.check_route_plan() returns trigger language plpgsql security definer set search_path='' as $$
declare pt jsonb;
begin
 for pt in select * from jsonb_array_elements(new.waypoints) loop
  if jsonb_typeof(pt)<>'array' or jsonb_array_length(pt)<>2 or jsonb_typeof(pt->0)<>'number' or jsonb_typeof(pt->1)<>'number' or (pt->>0)!~'^[0-9]+$' or (pt->>1)!~'^[0-9]+$' then raise exception 'Use whole-number corridor coordinates';end if;
 end loop;
 if new.status='Confirmed' and (new.capacity is null or new.capacity < (select coalesce(sum(e.quantity),0) from public.route_links k join public.exchanges e on e.id=k.exchange_id where k.route_id=new.id and e.status='Confirmed')) then raise exception 'Confirmed load exceeds route capacity';end if;
 return new;
end $$;
create trigger check_route_plan before insert or update on public.routes for each row execute function private.check_route_plan();

create function public.cancel_route(route uuid,expected int) returns void language plpgsql security definer set search_path='' as $$
declare r public.routes;
begin
 select * into strict r from public.routes where id=route and version=expected for update;
 if not(private.permitted(r.supplier,true) or private.permitted(r.receiver,true)) then raise exception 'Party administrator required';end if;
 update public.routes set status='Cancelled',version=version+1,supplier_ok=false,receiver_ok=false where id=route;
end $$;

create table private.company_events(id bigint generated always as identity primary key,at timestamptz not null default now(),company text not null references public.companies,actor uuid default auth.uid(),action text not null,subject text not null);
alter table private.company_events enable row level security;
create index company_events_lookup on private.company_events(company,id desc);
create function private.company_event() returns trigger language plpgsql security definer set search_path='' as $$
declare row_data jsonb:=to_jsonb(new);co text;
begin
 for co in select distinct value from unnest(array[case when tg_table_name='companies' then row_data->>'id' else row_data->>'company_id' end,row_data->>'supplier',row_data->>'receiver']) value where value is not null loop
 insert into private.company_events(company,action,subject) values(co,tg_op||' '||tg_table_name,row_data->>'id');
 end loop;
 return null;
end $$;
do $$declare t text;begin foreach t in array array['companies','posts','comments','exchanges','routes','ledger'] loop execute format('create trigger company_activity after insert or update on public.%I for each row execute function private.company_event()',t);end loop;end$$;
create function public.company_history(company text) returns table(at timestamptz,action text,subject text) language sql stable security definer set search_path='' as $$
 select e.at,e.action,e.subject from private.company_events e where e.company=company_history.company and private.permitted(company_history.company,true) order by e.id desc limit 100
$$;
create function public.company_team(company text) returns table(member_id uuid,display_name text,role text,active boolean) language sql stable security definer set search_path='' as $$
 select m.user_id,m.display_name,m.role,m.active from private.members m where m.company_id=company and private.permitted(company,true) and m.role<>'park_admin' order by m.display_name,m.user_id
$$;
create function public.update_team_role(company text,student uuid,assigned_role text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.permitted(company,true) or assigned_role not in ('company_admin','company_member') or student=auth.uid() then raise exception 'Company administrator required';end if;
 update private.members set role=assigned_role where user_id=student and company_id=company and active and role<>'park_admin';
 if not found then raise exception 'Active company member required';end if;
 insert into private.audit(action,subject) values('company role updated',student::text);
end $$;
revoke all on function private.check_catalog(),private.check_route_plan(),private.company_event() from public,anon,authenticated;
revoke all on function public.save_catalog(text,text,text),public.cancel_route(uuid,int),public.company_history(text),public.company_team(text),public.update_team_role(text,uuid,text) from public,anon;
grant execute on function public.save_catalog(text,text,text),public.cancel_route(uuid,int),public.company_history(text),public.company_team(text),public.update_team_role(text,uuid,text) to authenticated;
create index posts_company on public.posts(company_id);
create index comments_post on public.comments(post_id);
create index exchanges_offer on public.exchanges(offer_id);
create index route_links_exchange on public.route_links(exchange_id);
create index private_members_company on private.members(company_id);
