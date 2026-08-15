alter table public.applications
  alter column progress set default 0;

update public.applications a
set progress = 0,
    updated_at = now()
where a.stage = 'exam_pending'
  and not exists (
    select 1 from public.exam_attempts e where e.lead_id = a.lead_id
  );

alter table public.leads
  add column if not exists program_selected_at timestamptz;

-- A recommendation previa no equivale a una selección del postulante.
-- Se mantiene la firma por compatibilidad; los parámetros de programa se ignoran
-- hasta que exista un paso explícito de selección posterior a la evaluación.
create or replace function public.ensure_my_application(
  p_area_id text default null,
  p_area_label text default null,
  p_area_icon text default null,
  p_destination_code text default null,
  p_destination_label text default null,
  p_destination_flag text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_email text;
  v_first_name text;
  v_last_name text;
  v_country text;
  v_phone text;
  v_lead_id uuid;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'code', 'AUTH_REQUIRED', 'message', 'Tu sesión venció. Ingresa nuevamente.');
  end if;

  select p.email,
         coalesce(nullif(trim(p.first_name), ''), 'Postulante'),
         coalesce(nullif(trim(p.last_name), ''), 'OISO'),
         coalesce(p.country, ''),
         coalesce(p.phone, '')
  into v_email, v_first_name, v_last_name, v_country, v_phone
  from public.profiles p
  where p.id = v_user_id and p.role = 'applicant';

  if v_email is null then
    return jsonb_build_object('ok', false, 'code', 'APPLICANT_PROFILE_REQUIRED', 'message', 'No encontramos un perfil de postulante para tu cuenta.');
  end if;

  update public.leads
  set auth_user_id = v_user_id, updated_at = now()
  where lower(email) = lower(v_email) and auth_user_id is null
  returning id into v_lead_id;

  if v_lead_id is null then
    select id into v_lead_id from public.leads where auth_user_id = v_user_id;
  end if;

  if v_lead_id is null then
    insert into public.leads (auth_user_id, first_name, last_name, email, country, phone)
    values (v_user_id, v_first_name, v_last_name, lower(v_email), v_country, v_phone)
    returning id into v_lead_id;
  else
    update public.leads set updated_at = now() where id = v_lead_id;
  end if;

  insert into public.applications (lead_id) values (v_lead_id)
  on conflict (lead_id) do nothing;

  return jsonb_build_object('ok', true, 'leadId', v_lead_id);
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'code', 'ACCOUNT_LINK_CONFLICT', 'message', 'Este correo ya está vinculado con otra cuenta. Contacta a soporte.');
end;
$function$;

revoke all on function public.ensure_my_application(text,text,text,text,text,text) from public, anon;
grant execute on function public.ensure_my_application(text,text,text,text,text,text) to authenticated;