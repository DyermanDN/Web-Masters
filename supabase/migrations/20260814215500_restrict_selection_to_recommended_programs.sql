create or replace function public.select_my_program(p_program_id text) returns jsonb language plpgsql security definer set search_path='' as $function$
declare v_user_id uuid:=(select auth.uid()); v_lead_id uuid; v_program public.program_catalog%rowtype; v_required_docs integer;
begin
  if v_user_id is null then return jsonb_build_object('ok',false,'code','AUTH_REQUIRED','message','Tu sesión venció. Ingresa nuevamente.'); end if;
  select l.id into v_lead_id from public.leads l where l.auth_user_id=v_user_id and exists(select 1 from public.exam_attempts e where e.lead_id=l.id and e.disqualified=false) and exists(select 1 from public.applications a where a.lead_id=l.id and a.stage in ('program_pending','documents_pending','documents_review')) and exists(select 1 from public.program_assessments pa where pa.lead_id=l.id and trim(p_program_id)=any(pa.recommended_program_ids)) for update;
  if v_lead_id is null then return jsonb_build_object('ok',false,'code','PROGRAM_SELECTION_LOCKED','message','Completa la orientación y elige una de las maestrías recomendadas.'); end if;
  select * into v_program from public.program_catalog where id=trim(p_program_id) and active=true;
  if v_program.id is null then return jsonb_build_object('ok',false,'code','PROGRAM_NOT_FOUND','message','El programa seleccionado ya no está disponible.'); end if;
  update public.leads set program_id=v_program.id,area_id=v_program.area_id,area_label=v_program.title,area_icon=case v_program.area_id when 'salud' then '🩺' when 'negocios' then '📈' when 'tecnologia' then '💻' when 'educacion' then '📚' when 'arte' then '🎨' when 'marketing' then '📣' else '🎓' end,destination_code=v_program.country_code,destination_label=v_program.country_label,destination_flag=v_program.country_flag,program_selected_at=now(),updated_at=now() where id=v_lead_id;
  select count(distinct d.document_type) into v_required_docs from public.documents d where d.lead_id=v_lead_id and d.document_type in ('identity','degree','cv') and d.status in ('pending','approved');
  update public.applications set stage=case when v_required_docs=3 then 'documents_review' else 'documents_pending' end,progress=case when v_required_docs=3 then 55 else 40 end,updated_at=now() where lead_id=v_lead_id;
  return jsonb_build_object('ok',true,'programId',v_program.id,'programTitle',v_program.title);
end;$function$;
revoke all on function public.select_my_program(text) from public,anon;
grant execute on function public.select_my_program(text) to authenticated;