create table if not exists public.program_assessments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null unique references public.leads(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  recommended_program_ids text[] not null default '{}'::text[],
  completed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists program_assessments_lead_id_idx on public.program_assessments(lead_id);
alter table public.program_assessments enable row level security;
revoke all on table public.program_assessments from public, anon;
grant select on table public.program_assessments to authenticated;

drop policy if exists program_assessments_select_own on public.program_assessments;
create policy program_assessments_select_own on public.program_assessments for select to authenticated
using ((select auth.uid()) is not null and exists (select 1 from public.leads l where l.id=program_assessments.lead_id and l.auth_user_id=(select auth.uid())));

create or replace function public.save_my_program_assessment(p_answers jsonb,p_recommended_program_ids text[]) returns jsonb language plpgsql security definer set search_path='' as $function$
declare v_user_id uuid:=(select auth.uid()); v_lead_id uuid; v_valid_count integer; v_requested_count integer;
begin
  if v_user_id is null then return jsonb_build_object('ok',false,'code','AUTH_REQUIRED','message','Tu sesión venció. Ingresa nuevamente.'); end if;
  if p_answers is null or jsonb_typeof(p_answers)<>'object' or not (p_answers ?& array['degree','area','goal','experience','country']) then return jsonb_build_object('ok',false,'code','INVALID_ASSESSMENT','message','Completa todas las preguntas de orientación.'); end if;
  select l.id into v_lead_id from public.leads l where l.auth_user_id=v_user_id and exists(select 1 from public.exam_attempts e where e.lead_id=l.id and e.disqualified=false) and exists(select 1 from public.applications a where a.lead_id=l.id and a.stage in ('program_pending','documents_pending','documents_review')) for update;
  if v_lead_id is null then return jsonb_build_object('ok',false,'code','ASSESSMENT_LOCKED','message','La orientación se habilita después de completar una evaluación válida.'); end if;
  v_requested_count:=coalesce(array_length(p_recommended_program_ids,1),0);
  select count(*) into v_valid_count from (select distinct unnest(p_recommended_program_ids) id) r join public.program_catalog pc on pc.id=r.id and pc.active=true;
  if v_requested_count<1 or v_requested_count>3 or v_valid_count<>v_requested_count then return jsonb_build_object('ok',false,'code','INVALID_RECOMMENDATIONS','message','No pudimos validar las recomendaciones. Inténtalo nuevamente.'); end if;
  insert into public.program_assessments(lead_id,answers,recommended_program_ids,completed_at,updated_at) values(v_lead_id,p_answers,p_recommended_program_ids,now(),now()) on conflict(lead_id) do update set answers=excluded.answers,recommended_program_ids=excluded.recommended_program_ids,completed_at=now(),updated_at=now();
  return jsonb_build_object('ok',true,'recommendedProgramIds',to_jsonb(p_recommended_program_ids));
end;$function$;
revoke all on function public.save_my_program_assessment(jsonb,text[]) from public,anon;
grant execute on function public.save_my_program_assessment(jsonb,text[]) to authenticated;

create or replace function public.get_my_portal_data() returns jsonb language sql stable security definer set search_path='' as $function$
select case when (select auth.uid()) is null then null else (select to_jsonb(l)||jsonb_build_object('exam_attempts',coalesce((select jsonb_agg(to_jsonb(e) order by e.completed_at desc) from public.exam_attempts e where e.lead_id=l.id),'[]'::jsonb),'applications',coalesce((select jsonb_agg(to_jsonb(a) order by a.created_at desc) from public.applications a where a.lead_id=l.id),'[]'::jsonb),'documents',coalesce((select jsonb_agg(to_jsonb(d) order by d.uploaded_at desc) from public.documents d where d.lead_id=l.id),'[]'::jsonb),'program_assessment',(select to_jsonb(pa) from public.program_assessments pa where pa.lead_id=l.id limit 1)) from public.leads l where l.auth_user_id=(select auth.uid()) limit 1) end;$function$;
revoke all on function public.get_my_portal_data() from public,anon;
grant execute on function public.get_my_portal_data() to authenticated;

create or replace function public.select_my_program(p_program_id text) returns jsonb language plpgsql security definer set search_path='' as $function$
declare v_user_id uuid:=(select auth.uid()); v_lead_id uuid; v_program public.program_catalog%rowtype; v_required_docs integer;
begin
  if v_user_id is null then return jsonb_build_object('ok',false,'code','AUTH_REQUIRED','message','Tu sesión venció. Ingresa nuevamente.'); end if;
  select l.id into v_lead_id from public.leads l where l.auth_user_id=v_user_id and exists(select 1 from public.exam_attempts e where e.lead_id=l.id and e.disqualified=false) and exists(select 1 from public.applications a where a.lead_id=l.id and a.stage in ('program_pending','documents_pending','documents_review')) and exists(select 1 from public.program_assessments pa where pa.lead_id=l.id) for update;
  if v_lead_id is null then return jsonb_build_object('ok',false,'code','PROGRAM_SELECTION_LOCKED','message','Completa primero la orientación académica para elegir una maestría.'); end if;
  select * into v_program from public.program_catalog where id=trim(p_program_id) and active=true;
  if v_program.id is null then return jsonb_build_object('ok',false,'code','PROGRAM_NOT_FOUND','message','El programa seleccionado ya no está disponible.'); end if;
  update public.leads set program_id=v_program.id,area_id=v_program.area_id,area_label=v_program.title,area_icon=case v_program.area_id when 'salud' then '🩺' when 'negocios' then '📈' when 'tecnologia' then '💻' when 'educacion' then '📚' when 'arte' then '🎨' when 'marketing' then '📣' else '🎓' end,destination_code=v_program.country_code,destination_label=v_program.country_label,destination_flag=v_program.country_flag,program_selected_at=now(),updated_at=now() where id=v_lead_id;
  select count(distinct d.document_type) into v_required_docs from public.documents d where d.lead_id=v_lead_id and d.document_type in ('identity','degree','cv') and d.status in ('pending','approved');
  update public.applications set stage=case when v_required_docs=3 then 'documents_review' else 'documents_pending' end,progress=case when v_required_docs=3 then 55 else 40 end,updated_at=now() where lead_id=v_lead_id;
  return jsonb_build_object('ok',true,'programId',v_program.id,'programTitle',v_program.title);
end;$function$;
revoke all on function public.select_my_program(text) from public,anon;
grant execute on function public.select_my_program(text) to authenticated;