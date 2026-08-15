create or replace function private.handle_new_auth_user() returns trigger language plpgsql security definer set search_path='' as $function$
declare
  v_full_name text:=coalesce(nullif(new.raw_user_meta_data->>'full_name',''),nullif(new.raw_user_meta_data->>'name',''),'');
  v_first_name text;
  v_last_name text;
  v_country text:=nullif(left(trim(coalesce(new.raw_user_meta_data->>'country','')),80),'');
  v_phone text:=nullif(left(trim(coalesce(new.raw_user_meta_data->>'phone','')),30),'');
begin
  v_first_name:=coalesce(nullif(new.raw_user_meta_data->>'first_name',''),nullif(new.raw_user_meta_data->>'given_name',''),nullif(split_part(v_full_name,' ',1),''));
  v_last_name:=coalesce(nullif(new.raw_user_meta_data->>'last_name',''),nullif(new.raw_user_meta_data->>'family_name',''),nullif(trim(regexp_replace(v_full_name,'^[^ ]+[ ]*','')),''));
  if v_phone is not null and v_phone !~ '^[0-9+ ()-]{7,30}$' then v_phone:=null; end if;
  insert into public.profiles(id,email,first_name,last_name,country,phone) values(new.id,lower(new.email),v_first_name,v_last_name,v_country,v_phone)
  on conflict(id) do update set email=excluded.email,first_name=coalesce(public.profiles.first_name,excluded.first_name),last_name=coalesce(public.profiles.last_name,excluded.last_name),country=coalesce(public.profiles.country,excluded.country),phone=coalesce(public.profiles.phone,excluded.phone),updated_at=now();
  update public.leads set auth_user_id=new.id,country=coalesce(nullif(public.leads.country,''),v_country,''),phone=coalesce(nullif(public.leads.phone,''),v_phone,''),updated_at=now() where lower(email)=lower(new.email) and auth_user_id is null;
  return new;
end;$function$;
revoke all on function private.handle_new_auth_user() from public,anon,authenticated;

create or replace function public.complete_my_signup_contact(p_country text,p_phone text) returns jsonb language plpgsql security definer set search_path='' as $function$
declare v_user_id uuid:=(select auth.uid()); v_country text:=nullif(trim(p_country),''); v_phone text:=nullif(trim(p_phone),'');
begin
  if v_user_id is null then return jsonb_build_object('ok',false,'code','AUTH_REQUIRED','message','Tu sesión venció. Ingresa nuevamente.'); end if;
  if v_country is null or length(v_country)>80 then return jsonb_build_object('ok',false,'code','COUNTRY_REQUIRED','message','Selecciona tu país.'); end if;
  if v_phone is null or length(v_phone)>30 or v_phone !~ '^[0-9+ ()-]{7,30}$' then return jsonb_build_object('ok',false,'code','INVALID_PHONE','message','Ingresa un número de WhatsApp válido.'); end if;
  update public.profiles set country=v_country,phone=v_phone,updated_at=now() where id=v_user_id and role='applicant';
  if not found then return jsonb_build_object('ok',false,'code','APPLICANT_PROFILE_REQUIRED','message','No encontramos un perfil de postulante.'); end if;
  update public.leads set country=v_country,phone=v_phone,updated_at=now() where auth_user_id=v_user_id;
  return jsonb_build_object('ok',true);
end;$function$;
revoke all on function public.complete_my_signup_contact(text,text) from public,anon;
grant execute on function public.complete_my_signup_contact(text,text) to authenticated;