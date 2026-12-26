-- Additive staging. Existing clients retain their original assignments until
-- the owner explicitly calls private.switch_layout(true) in maintenance.
alter table public.settings add column official_layout boolean not null default false;
insert into public.plots(id,row_no,col_no)
 select 100+n, 6, n from generate_series(1,17) n;
alter policy public_read on public.plots using
 ((id between 101 and 117) = (select official_layout from public.settings where id=1));

create table private.location_log (
 seq bigint generated always as identity primary key,
 changed_at timestamptz not null default clock_timestamp(), actor uuid,
 company text not null, plot int, reason text, official boolean not null
);
alter table private.location_log enable row level security;
revoke all on private.location_log from public, anon, authenticated;
create table private.route_layouts (
 route uuid, official boolean, points jsonb not null, kind text not null, primary key(route, official)
);
alter table private.route_layouts enable row level security;
revoke all on private.route_layouts from public, anon, authenticated;

create or replace function public.claim_plot(company text, plot int) returns void
language plpgsql security definer set search_path='' as $$
begin
 if (select official_layout from public.settings where id=1 for share) or
    not private.permitted(company,true) or (plot is not null and plot not between 1 and 25) then
    raise exception 'Invalid legacy assignment'; end if;
 update public.companies set plot_id=plot where id=company;
end $$;

create function public.assign_site(company text, plot int, reason text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not (select official_layout from public.settings where id=1 for share)
    or not private.permitted(company,true) or (plot is not null and plot not between 101 and 117)
    then raise exception 'Invalid assignment or permission'; end if;
 if plot is not null and (
    (company='C2' and plot not in (110,112,115)) or
    (company in ('C2','B2','A4') and plot in (101,102,104)) or
    (company='C3' and plot not in (107,108,109)))
    and coalesce(reason,'') !~ '[^[:space:]]'
 then raise exception 'Justification required'; end if;
 if length(reason)>2000 then raise exception 'Justification too long'; end if;
 update public.companies set plot_id=plot where id=company;
 if not found then raise exception 'Unknown company'; end if;
 insert into private.location_log(actor,company,plot,reason,official)
 values(auth.uid(),company,plot,nullif(trim(reason),''),true);
end $$;
revoke all on function public.assign_site(text,int,text) from public,anon;
grant execute on function public.assign_site(text,int,text) to authenticated;

alter table public.routes drop constraint routes_kind_check,
 add constraint routes_kind_check check (kind in ('water','wastewater','heat','low_heat','high_heat','gas','electric','co2','solid'));

create function private.validate_junctions() returns trigger
language plpgsql security definer set search_path='' as $$
declare pt jsonb; official boolean;
begin
 select official_layout into official from public.settings where id=1;
 if not official and new.kind in ('high_heat','low_heat') then raise exception 'Official layout required'; end if;
 for pt in select * from jsonb_array_elements(new.waypoints) loop
   if (pt->>0)::int not between 0 and (case when official then 1 else 5 end) or
      (pt->>1)::int not between 0 and (case when official then 2 else 5 end) then
      raise exception 'Invalid junction'; end if;
 end loop;
 return new;
end $$;
create trigger validate_junctions before insert or update of waypoints,kind on public.routes
for each row execute function private.validate_junctions();

-- Restricted to the database owner. The switch is transactional in both directions.
create function private.switch_layout(target boolean) returns void
language plpgsql set search_path='' as $$
declare current_layout boolean;
begin
 if target is null then raise exception 'Choose layout'; end if;
 select official_layout into strict current_layout from public.settings where id=1 for update;
 if current_layout=target then raise exception 'Layout already active'; end if;
 lock table public.companies, public.routes in access exclusive mode;
 insert into private.location_log(company,plot,official)
 select id,plot_id,current_layout from public.companies;
 insert into private.route_layouts(route,official,points,kind)
 select id,current_layout,waypoints,kind from public.routes
 on conflict(route,official) do update set points=excluded.points,kind=excluded.kind;
 update public.settings set official_layout=target where id=1;
 update public.companies set plot_id=null where plot_id is not null;
 update public.companies c set plot_id=prev.plot
 from (select distinct on (company) company,plot from private.location_log
       where official=target order by company,seq desc) prev
 where c.id=prev.company and prev.plot is not null;
 update public.routes r set
 kind=case when not target and r.kind in ('low_heat','high_heat') then 'heat'
           when target and r.kind='heat' then coalesce(
              (select kind from private.route_layouts where route=r.id and official and kind in ('high_heat','low_heat')),r.kind)
           else r.kind end,
 waypoints=coalesce(
 (select points from private.route_layouts where route=r.id and official=target),'[]'::jsonb),
 status=case when status='Cancelled' then status else 'Under negotiation' end,
 supplier_ok=false,receiver_ok=false,version=version+1;
end $$;
revoke all on function private.switch_layout(boolean) from public,anon,authenticated;
