create schema if not exists private;

create or replace function private.calculate_becas_exam_result(
  p_answers jsonb,
  p_disqualified boolean default false
)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $function$
declare
  v_correct_answers integer[] := array[
    2,2,2,1,3,2,
    2,1,2,1,2,2,
    1,1,3,1,2,1,
    1,2,1,2,1,2,
    2,1,2,2,1,2
  ];
  v_section_scores integer[] := array[0,0,0,0,0];
  v_index integer;
  v_answer text;
  v_score integer := 0;
  v_percentage integer;
  v_tier text;
  v_label text;
  v_sections jsonb;
begin
  for v_index in 0..29 loop
    v_answer := coalesce(p_answers, '{}'::jsonb) ->> v_index::text;
    if v_answer ~ '^[0-3]$'
       and v_answer::integer = v_correct_answers[v_index + 1] then
      v_score := v_score + 1;
      v_section_scores[(v_index / 6) + 1] := v_section_scores[(v_index / 6) + 1] + 1;
    end if;
  end loop;

  if coalesce(p_disqualified, false) then
    v_score := 0;
    v_section_scores := array[0,0,0,0,0];
  end if;

  if v_score >= 27 then
    v_percentage := 80; v_tier := 'gold'; v_label := 'Beca del 80%';
  elsif v_score >= 23 then
    v_percentage := 60; v_tier := 'silver'; v_label := 'Beca del 60%';
  elsif v_score >= 18 then
    v_percentage := 40; v_tier := 'bronze'; v_label := 'Beca del 40%';
  elsif v_score >= 13 then
    v_percentage := 20; v_tier := 'green'; v_label := 'Beca del 20%';
  else
    v_percentage := 0; v_tier := 'none'; v_label := 'No aplica para beca en esta convocatoria';
  end if;

  v_sections := jsonb_build_object(
    'logical', jsonb_build_object('correct',v_section_scores[1],'total',6,'name','Razonamiento logico','icon','L','color','#1D6F78'),
    'numeric', jsonb_build_object('correct',v_section_scores[2],'total',6,'name','Razonamiento numerico','icon','N','color','#A06A3B'),
    'verbal', jsonb_build_object('correct',v_section_scores[3],'total',6,'name','Razonamiento verbal','icon','V','color','#486A8F'),
    'analytic', jsonb_build_object('correct',v_section_scores[4],'total',6,'name','Razonamiento analitico','icon','A','color','#6E5A8A'),
    'abstract', jsonb_build_object('correct',v_section_scores[5],'total',6,'name','Patrones y razonamiento abstracto','icon','P','color','#3D8067')
  );

  return jsonb_build_object(
    'score', v_score,
    'total', 30,
    'percentage', v_percentage,
    'tier', v_tier,
    'label', v_label,
    'fullScholarshipCandidate', v_score = 30,
    'sectionResults', v_sections
  );
end;
$function$;

revoke all on function private.calculate_becas_exam_result(jsonb,boolean) from public, anon, authenticated;

update public.exam_attempts
set scholarship_percentage = 80,
    scholarship_label = 'Beca del 80%'
where scholarship_percentage > 80;

alter table public.exam_attempts
  drop constraint if exists exam_attempts_scholarship_percentage_max_80;
alter table public.exam_attempts
  add constraint exam_attempts_scholarship_percentage_max_80
  check (scholarship_percentage between 0 and 80);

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
  v_result jsonb;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('ok', false, 'code', 'AUTH_REQUIRED', 'message', 'Tu sesion vencio. Ingresa nuevamente.');
  end if;

  select id into v_lead_id
  from public.leads
  where auth_user_id = (select auth.uid())
    and lower(email) = lower(trim(p_email))
    and exam_access_token = p_access_token
    and status in ('registered', 'exam_started')
  for update;

  if v_lead_id is null then
    return jsonb_build_object('ok', false, 'code', 'ACCESS_DENIED', 'message', 'Esta evaluacion no esta disponible para tu cuenta.');
  end if;

  v_result := private.calculate_becas_exam_result(coalesce(p_answers, '{}'::jsonb), coalesce(p_disqualified, false));

  insert into public.exam_attempts (
    lead_id, score, total, scholarship_percentage, scholarship_tier,
    scholarship_label, violations, disqualified, answers, section_results
  ) values (
    v_lead_id,
    (v_result ->> 'score')::integer,
    (v_result ->> 'total')::integer,
    (v_result ->> 'percentage')::integer,
    v_result ->> 'tier',
    v_result ->> 'label',
    greatest(coalesce(p_violations, 0), 0),
    coalesce(p_disqualified, false),
    coalesce(p_answers, '{}'::jsonb),
    v_result -> 'sectionResults'
  ) returning id into v_attempt_id;

  update public.leads set status = 'exam_completed', updated_at = now() where id = v_lead_id;
  update public.applications set stage = 'program_pending', progress = 25, updated_at = now() where lead_id = v_lead_id;

  return jsonb_build_object(
    'ok', true,
    'attemptId', v_attempt_id,
    'score', v_result -> 'score',
    'total', v_result -> 'total',
    'scholarshipPercentage', v_result -> 'percentage',
    'fullScholarshipCandidate', v_result -> 'fullScholarshipCandidate'
  );
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'code', 'EXAM_ALREADY_COMPLETED', 'message', 'Esta cuenta ya completo la evaluacion.');
end;
$function$;

revoke all on function public.save_authenticated_exam_result(text,uuid,integer,integer,integer,text,text,integer,boolean,jsonb,jsonb) from public, anon;
grant execute on function public.save_authenticated_exam_result(text,uuid,integer,integer,integer,text,text,integer,boolean,jsonb,jsonb) to authenticated;
