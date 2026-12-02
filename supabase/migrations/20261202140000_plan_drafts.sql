-- "New plan" opens the editor on a draft: the editor saves every change right away, so the plan
-- must exist, but it becomes a real plan only after "Create plan".
alter table public.plans add column is_draft boolean not null default false;

-- A draft is visible only to its owner, even if it is already marked public
drop policy "plans: read" on public.plans;
create policy "plans: read" on public.plans
    for select to authenticated
    using (owner_id = auth.uid() or ((visibility = 'public' or is_featured) and not is_draft));
