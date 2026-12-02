-- The user's own instructions for the agent (Account → Agent instructions).
-- The agent function adds them to its system prompt.
alter table public.profiles
    add column agent_instructions text not null default ''
        check (char_length(agent_instructions) <= 1000);
