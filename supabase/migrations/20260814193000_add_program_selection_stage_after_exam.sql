alter table public.applications drop constraint applications_stage_check;
alter table public.applications add constraint applications_stage_check
check (stage = any (array[
  'exam_pending'::text, 'program_pending'::text, 'documents_pending'::text,
  'documents_review'::text, 'payment_pending'::text, 'admission_review'::text,
  'admitted'::text, 'rejected'::text
]));

update public.applications a
set stage = 'program_pending', progress = 25, updated_at = now()
where a.stage = 'documents_pending'
  and exists (select 1 from public.exam_attempts e where e.lead_id = a.lead_id)
  and exists (select 1 from public.leads l where l.id = a.lead_id and l.program_selected_at is null);

create or replace function public.save_authenticated_exam_result(
  p_email text, p_access_token uuid, p_score integer, p_total integer,
  p_scholarship_percentage integer, p_scholarship_tier text,
  p_scholarship_label text, p_violations integer, p_disqualified boolean,
  p_answers jsonb, p_section_results jsonb
)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_lead_id uuid;
  v_attempt_id uuid;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('ok', false, 'code', 'AUTH_REQUIRED', 'message', 'Tu sesión venció. Ingresa nuevamente.');
  end if;

  select id into v_lead_id
  from public.leads
  where auth_user_id = (select auth.uid())
    and lower(email) = lower(trim(p_email))
    and exam_access_token = p_access_token
    and status in ('registered', 'exam_started')
  for update;

  if v_lead_id is null then
    return jsonb_build_object('ok', false, 'code', 'ACCESS_DENIED', 'message', 'Esta evaluación no está disponible para tu cuenta.');
  end if;

  insert into public.exam_attempts (
    lead_id, score, total, scholarship_percentage, scholarship_tier,
    scholarship_label, violations, disqualified, answers, section_results
  ) values (
    v_lead_id, p_score, p_total, p_scholarship_percentage, p_scholarship_tier,
    p_scholarship_label, p_violations, p_disqualified,
    coalesce(p_answers, '{}'::jsonb), coalesce(p_section_results, '{}'::jsonb)
  ) returning id into v_attempt_id;

  update public.leads set status = 'exam_completed', updated_at = now() where id = v_lead_id;
  update public.applications set stage = 'program_pending', progress = 25, updated_at = now() where lead_id = v_lead_id;
  return jsonb_build_object('ok', true, 'attemptId', v_attempt_id);
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'code', 'EXAM_ALREADY_COMPLETED', 'message', 'Esta cuenta ya completó la evaluación.');
end;
$function$;

revoke all on function public.save_authenticated_exam_result(text,uuid,integer,integer,integer,text,text,integer,boolean,jsonb,jsonb) from public, anon;
grant execute on function public.save_authenticated_exam_result(text,uuid,integer,integer,integer,text,text,integer,boolean,jsonb,jsonb) to authenticated;
revoke all on function public.register_lead(text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.save_exam_result(text,uuid,integer,integer,integer,text,text,integer,boolean,jsonb,jsonb) from public, anon;
revoke all on function public.verify_exam_access(text,uuid) from public, anon;