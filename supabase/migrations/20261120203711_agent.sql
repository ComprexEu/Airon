-- Agent chat history
create table public.agent_messages (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
    role text not null check (role in ('user', 'assistant')),
    content text not null,
    created_at timestamptz not null default now()
);

-- Plans proposed by the agent, kept as JSON until the user accepts them
create table public.plan_proposals (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
    plan_id uuid references public.plans (id) on delete cascade, -- null = proposal for a new plan
    proposed_plan jsonb not null,
    status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
    created_at timestamptz not null default now()
);

-- the message that carries a proposal (added once plan_proposals exists)
alter table public.agent_messages
    add column proposal_id uuid references public.plan_proposals (id) on delete set null;

create index on public.agent_messages (user_id, created_at);

alter table public.agent_messages enable row level security;

alter table public.plan_proposals enable row level security;

create policy "agent messages: own" on public.agent_messages
    for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "plan proposals: own" on public.plan_proposals
    for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
