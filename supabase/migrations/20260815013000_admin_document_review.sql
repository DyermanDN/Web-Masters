alter table public.documents
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null;

update public.documents
set reviewer_notes = 'Motivo pendiente de completar por el equipo de admisiones.'
where status = 'rejected' and nullif(trim(reviewer_notes), '') is null;

do $block$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'documents_rejection_reason_required'
      and conrelid = 'public.documents'::regclass
  ) then
    alter table public.documents
      add constraint documents_rejection_reason_required
      check (status <> 'rejected' or char_length(trim(coalesce(reviewer_notes, ''))) between 3 and 1000);
  end if;
end
$block$;

create index if not exists documents_lead_uploaded_idx
  on public.documents (lead_id, uploaded_at desc);

create index if not exists documents_reviewed_by_idx
  on public.documents (reviewed_by)
  where reviewed_by is not null;

create or replace function public.prepare_document_review()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.status = 'rejected' and nullif(trim(new.reviewer_notes), '') is null then
    raise exception 'REJECTION_REASON_REQUIRED' using errcode = '22023';
  end if;

  if new.status = 'pending' then
    new.reviewer_notes := null;
    new.reviewed_at := null;
    new.reviewed_by := null;
  else
    new.reviewer_notes := nullif(trim(new.reviewer_notes), '');
    new.reviewed_at := now();
    new.reviewed_by := (select auth.uid());
  end if;

  return new;
end;
$function$;

revoke all on function public.prepare_document_review() from public, anon, authenticated;

drop trigger if exists documents_prepare_review on public.documents;
create trigger documents_prepare_review
before update of status, reviewer_notes on public.documents
for each row execute function public.prepare_document_review();

create or replace function public.sync_application_document_stage()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_submitted integer := 0;
  v_approved integer := 0;
  v_rejected integer := 0;
  v_program_selected boolean;
begin
  select l.program_selected_at is not null
  into v_program_selected
  from public.leads l
  where l.id = new.lead_id;

  if not coalesce(v_program_selected, false) then
    return new;
  end if;

  with latest as (
    select distinct on (d.document_type) d.document_type, d.status
    from public.documents d
    where d.lead_id = new.lead_id
      and d.document_type in ('identity', 'degree', 'cv')
    order by d.document_type, d.uploaded_at desc, d.id desc
  )
  select count(*)::integer,
         count(*) filter (where status = 'approved')::integer,
         count(*) filter (where status = 'rejected')::integer
  into v_submitted, v_approved, v_rejected
  from latest;

  update public.applications
  set stage = case
        when v_approved = 3 then 'payment_pending'
        when v_submitted = 3 and v_rejected = 0 then 'documents_review'
        else 'documents_pending'
      end,
      progress = case
        when v_approved = 3 then 70
        when v_submitted = 3 and v_rejected = 0 then 55
        else 40
      end,
      updated_at = now()
  where lead_id = new.lead_id
    and stage in ('documents_pending', 'documents_review', 'payment_pending');

  return new;
end;
$function$;

revoke all on function public.sync_application_document_stage() from public, anon, authenticated;

drop policy if exists application_documents_select_admin on storage.objects;
create policy application_documents_select_admin
on storage.objects for select
to authenticated
using (
  bucket_id = 'application-documents'
  and (select public.current_user_is_admin())
);

grant select, insert, update on table public.documents to authenticated;
