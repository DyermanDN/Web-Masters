create or replace function public.get_my_portal_data()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when (select auth.uid()) is null then null
    else (
      select to_jsonb(l)
        || jsonb_build_object(
          'exam_attempts',
          coalesce((
            select jsonb_agg(to_jsonb(e) order by e.completed_at desc)
            from public.exam_attempts e
            where e.lead_id = l.id
          ), '[]'::jsonb),
          'applications',
          coalesce((
            select jsonb_agg(to_jsonb(a) order by a.created_at desc)
            from public.applications a
            where a.lead_id = l.id
          ), '[]'::jsonb),
          'documents',
          coalesce((
            select jsonb_agg(to_jsonb(d) order by d.uploaded_at desc)
            from public.documents d
            where d.lead_id = l.id
          ), '[]'::jsonb)
        )
      from public.leads l
      where l.auth_user_id = (select auth.uid())
      limit 1
    )
  end;
$function$;

revoke all on function public.get_my_portal_data() from public, anon;
grant execute on function public.get_my_portal_data() to authenticated;