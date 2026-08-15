create table if not exists public.program_catalog (
  id text primary key,
  area_id text not null check (area_id in ('salud','negocios','tecnologia','educacion','arte','marketing')),
  title text not null,
  provider text not null,
  country_code text not null check (country_code in ('ES','US')),
  country_label text not null,
  country_flag text not null,
  modality text not null default '100% online',
  description text not null,
  official_url text,
  sort_order smallint not null default 100,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.program_catalog enable row level security;
grant select on public.program_catalog to authenticated;
drop policy if exists program_catalog_select_active on public.program_catalog;
create policy program_catalog_select_active on public.program_catalog for select to authenticated using (active=true);

insert into public.program_catalog (id,area_id,title,provider,country_code,country_label,country_flag,description,official_url,sort_order) values
('uci','salud','Máster en Enfermería UCI','Medicarama / OISOGlobal','ES','España','🇪🇸','Profundiza en la valoración, monitorización y cuidado integral del paciente crítico.','https://postgrados.oisoglobal.com/',10),
('gestion_salud','salud','Máster en Dirección y Gestión Sanitaria','Medicarama / OISOGlobal','ES','España','🇪🇸','Integra dirección, planificación y liderazgo aplicados a instituciones sanitarias.','https://postgrados.oisoglobal.com/',11),
('urgencias','salud','Máster en Urgencias y Emergencias','Medicarama / OISOGlobal','ES','España','🇪🇸','Desarrolla competencias para la estabilización y atención segura de pacientes.','https://postgrados.oisoglobal.com/',12),
('mba_salud','salud','MBA con Orientación en Salud','MTA University','US','EE.UU.','🇺🇸','MBA especializado en la gestión de hospitales, clínicas y sistemas de salud.','https://mta.university/',13),
('mba_eobs','negocios','Máster en Alta Dirección Empresarial (MBA)','European Open Business School','ES','España','🇪🇸','Gestión estratégica, finanzas, marketing, organización y liderazgo.','https://www.europeanopen.es/alta-direccion-empresarial-european-open/',20),
('mba_mebs','negocios','Máster en Administración de Empresas (MBA+)','MEBS','ES','España','🇪🇸','MBA con enfoque en competencias digitales, IA y gestión estratégica.','https://mebs.es/',21),
('mba_mta','negocios','Maestría en Administración de Empresas','MTA University','US','EE.UU.','🇺🇸','MBA 100% online con validez en Estados Unidos para formar líderes globales.','https://mta.university/',22),
('data_science','tecnologia','Máster en Analítica y Big Data','MEBS','ES','España','🇪🇸','Visualización de datos, KPIs, Business Intelligence y toma de decisiones.','https://mebs.es/',30),
('digital_business','tecnologia','Máster en Digital Business','MEBS','ES','España','🇪🇸','Dirección estratégica de negocios digitales, startups e innovación.','https://mebs.es/',31),
('ciberseguridad','tecnologia','Máster en Ciberseguridad','MEBS','ES','España','🇪🇸','Seguridad ofensiva y defensiva, hacking ético y gestión de incidentes.','https://mebs.es/',32),
('mba_ia','tecnologia','MBA en Inteligencia Artificial','MTA University','US','EE.UU.','🇺🇸','Doble titulación que integra herramientas de IA en la estrategia empresarial.','https://mta.university/',33),
('educacion_mta','educacion','Maestría en Ciencias de la Educación','MTA University','US','EE.UU.','🇺🇸','Pedagogía, diseño curricular, liderazgo educativo y tecnologías aplicadas.','https://mta.university/',40),
('bellas_artes','arte','Maestría en Bellas Artes (MFA)','MTA University','US','EE.UU.','🇺🇸','Desarrollo artístico contemporáneo con titulación válida en EE.UU.','https://mta.university/',50),
('mkt_mebs','marketing','Máster en Marketing Digital','MEBS','ES','España','🇪🇸','SEO, SEM, redes sociales, analítica web y estrategia digital de marca.','https://mebs.es/',60),
('mkt_mta','marketing','Maestría en Marketing','MTA University','US','EE.UU.','🇺🇸','Comportamiento del consumidor, marketing digital y gestión integral de marca.','https://mta.university/',61)
on conflict (id) do update set area_id=excluded.area_id,title=excluded.title,provider=excluded.provider,country_code=excluded.country_code,country_label=excluded.country_label,country_flag=excluded.country_flag,description=excluded.description,official_url=excluded.official_url,sort_order=excluded.sort_order,active=true,updated_at=now();

alter table public.leads add column if not exists program_id text;
do $block$ begin
  if not exists (select 1 from pg_constraint where conname='leads_program_id_fkey' and conrelid='public.leads'::regclass) then
    alter table public.leads add constraint leads_program_id_fkey foreign key (program_id) references public.program_catalog(id);
  end if;
end $block$;
create index if not exists leads_program_id_idx on public.leads(program_id);

create or replace function public.select_my_program(p_program_id text) returns jsonb language plpgsql security definer set search_path='' as $function$
declare
  v_user_id uuid := (select auth.uid()); v_lead_id uuid; v_program public.program_catalog%rowtype; v_required_docs integer;
begin
  if v_user_id is null then return jsonb_build_object('ok',false,'code','AUTH_REQUIRED','message','Tu sesión venció. Ingresa nuevamente.'); end if;
  select l.id into v_lead_id from public.leads l
  where l.auth_user_id=v_user_id
    and exists (select 1 from public.exam_attempts e where e.lead_id=l.id and e.disqualified=false)
    and exists (select 1 from public.applications a where a.lead_id=l.id and a.stage in ('program_pending','documents_pending','documents_review'))
  for update;
  if v_lead_id is null then return jsonb_build_object('ok',false,'code','PROGRAM_SELECTION_LOCKED','message','La selección de maestría no está disponible en esta etapa.'); end if;
  select * into v_program from public.program_catalog where id=trim(p_program_id) and active=true;
  if v_program.id is null then return jsonb_build_object('ok',false,'code','PROGRAM_NOT_FOUND','message','El programa seleccionado ya no está disponible.'); end if;
  update public.leads set program_id=v_program.id,area_id=v_program.area_id,area_label=v_program.title,
    area_icon=case v_program.area_id when 'salud' then '🩺' when 'negocios' then '📈' when 'tecnologia' then '💻' when 'educacion' then '📚' when 'arte' then '🎨' when 'marketing' then '📣' else '🎓' end,
    destination_code=v_program.country_code,destination_label=v_program.country_label,destination_flag=v_program.country_flag,program_selected_at=now(),updated_at=now()
  where id=v_lead_id;
  select count(distinct d.document_type) into v_required_docs from public.documents d where d.lead_id=v_lead_id and d.document_type in ('identity','degree','cv') and d.status in ('pending','approved');
  update public.applications set stage=case when v_required_docs=3 then 'documents_review' else 'documents_pending' end,progress=case when v_required_docs=3 then 55 else 40 end,updated_at=now() where lead_id=v_lead_id;
  return jsonb_build_object('ok',true,'programId',v_program.id,'programTitle',v_program.title);
end;$function$;
revoke all on function public.select_my_program(text) from public,anon;
grant execute on function public.select_my_program(text) to authenticated;

create or replace function public.update_my_profile(p_first_name text,p_last_name text,p_country text,p_phone text) returns jsonb language plpgsql security definer set search_path='' as $function$
declare
  v_user_id uuid := (select auth.uid()); v_first_name text:=nullif(trim(p_first_name),''); v_last_name text:=nullif(trim(p_last_name),''); v_country text:=nullif(trim(p_country),''); v_phone text:=nullif(trim(p_phone),'');
begin
  if v_user_id is null then return jsonb_build_object('ok',false,'code','AUTH_REQUIRED','message','Tu sesión venció. Ingresa nuevamente.'); end if;
  if v_first_name is null or v_last_name is null then return jsonb_build_object('ok',false,'code','NAME_REQUIRED','message','Ingresa tus nombres y apellidos.'); end if;
  if length(v_first_name)>80 or length(v_last_name)>80 or length(coalesce(v_country,''))>80 or length(coalesce(v_phone,''))>30 then return jsonb_build_object('ok',false,'code','INVALID_PROFILE','message','Revisa la longitud de tus datos.'); end if;
  update public.profiles set first_name=v_first_name,last_name=v_last_name,country=v_country,phone=v_phone,updated_at=now() where id=v_user_id and role='applicant';
  update public.leads set first_name=v_first_name,last_name=v_last_name,country=coalesce(v_country,''),phone=coalesce(v_phone,''),updated_at=now() where auth_user_id=v_user_id;
  return jsonb_build_object('ok',true);
end;$function$;
revoke all on function public.update_my_profile(text,text,text,text) from public,anon;
grant execute on function public.update_my_profile(text,text,text,text) to authenticated;

create or replace function public.sync_application_document_stage() returns trigger language plpgsql security definer set search_path='' as $function$
declare v_required_docs integer; v_program_selected boolean;
begin
  select l.program_selected_at is not null into v_program_selected from public.leads l where l.id=new.lead_id;
  if not coalesce(v_program_selected,false) then return new; end if;
  select count(distinct d.document_type) into v_required_docs from public.documents d where d.lead_id=new.lead_id and d.document_type in ('identity','degree','cv') and d.status in ('pending','approved');
  update public.applications set stage=case when v_required_docs=3 then 'documents_review' else 'documents_pending' end,progress=case when v_required_docs=3 then 55 else 40 end,updated_at=now() where lead_id=new.lead_id and stage in ('documents_pending','documents_review');
  return new;
end;$function$;
revoke all on function public.sync_application_document_stage() from public,anon,authenticated;
drop trigger if exists documents_sync_application_stage on public.documents;
create trigger documents_sync_application_stage after insert or update of status on public.documents for each row execute function public.sync_application_document_stage();