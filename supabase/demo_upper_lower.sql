-- supabase/demo_upper_lower.sql – an Upper / Lower plan with 12 days of history (run in the SQL Editor)
--
-- Creates the plan "Upper / Lower" (rotation: Upper, Lower, Rest), sets it as active and logs 4 cycles:
--   11 days ago .. today:  Upper, Lower, Rest  ×4
--   today's Rest is already logged, so the app shows Upper as the next day (tomorrow)
-- Progress is uneven, like real training: small dips, stalls and jumps. It ends at an estimated
-- 1RM (Epley, the app's formula) of about 105 kg bench press (90 × 5), 140 kg back squat (120 × 5)
-- and 180 kg deadlift (150 × 6). Overhead press goes down, so the app shows its "No progress" warning.
--
-- Can be run again: it first removes the plan it made before, with that plan's workouts.
do $$
declare
    v_email text := 'demo@airon.app';  -- ← your account e-mail
    -- true = also delete ALL your other logged workouts (e.g. test sets like 450 kg),
    -- so the charts show only this history. false = keep them.
    v_wipe_other_history boolean := false;
    v_cycles int := 4;  -- Upper, Lower, Rest this many times; must match the length of the arrays below

    v_user uuid;
    v_plan uuid;
    v_upper uuid;
    v_lower uuid;
    v_rest uuid;
    v_today timestamptz := date_trunc('day', now());
    v_first int;       -- days ago of the first logged day
    v_session uuid;
    v_start timestamptz;
    v_day_id uuid;
    v_day_name text;
    v_day_pos int;
    v_round int;       -- which cycle (1 .. v_cycles), the index into the arrays
    v_reps int;
    v_set_at timestamptz;
    ex record;
    d int;
    s int;
begin
    select id into v_user from auth.users where email = v_email;
    if v_user is null then raise exception 'No user with e-mail %', v_email; end if;

    -- start over: the plan made by an earlier run, with its workouts (sets go with their sessions)
    delete from public.workout_sessions
    where user_id = v_user and plan_id in (
        select id from public.plans where owner_id = v_user and description = 'Demo history: Upper, Lower, Rest.');
    delete from public.plans where owner_id = v_user and description = 'Demo history: Upper, Lower, Rest.';
    if v_wipe_other_history then
        delete from public.workout_sessions where user_id = v_user;
    end if;

    -- the plan
    insert into public.plans (owner_id, name, description, goal, level, schedule_type)
    values (v_user, 'Upper / Lower', 'Demo history: Upper, Lower, Rest.', 'strength', 'intermediate', 'rotation')
    returning id into v_plan;
    insert into public.plan_days (plan_id, position, name) values (v_plan, 0, 'Upper') returning id into v_upper;
    insert into public.plan_days (plan_id, position, name) values (v_plan, 1, 'Lower') returning id into v_lower;
    insert into public.plan_days (plan_id, position, name, is_rest) values (v_plan, 2, 'Rest', true) returning id into v_rest;

    -- weight and reps of the top sets in each of the 4 workouts (estimated 1RM in the comment)
    create temporary table demo_exercises (
        day text, pos int, name text, sets int, reps_min int, reps_max int, weights numeric[], reps int[]
    ) on commit drop;
    insert into demo_exercises values
        -- 99 -> 102 -> 99 (a bad day) -> 105
        ('Upper', 0, 'Barbell Bench Press',  3, 5, 8,   array[85, 87.5, 87.5, 90],    array[5, 5, 4, 5]),
        -- stalls, then jumps
        ('Upper', 1, 'Barbell Row',          3, 6, 10,  array[60, 62.5, 62.5, 67.5],  array[8, 8, 8, 8]),
        -- 63 -> 60 -> 61.5 -> 57: none of the last 3 beat the first, so the app warns about it
        ('Upper', 2, 'Overhead Press',       3, 5, 8,   array[52.5, 50, 52.5, 47.5],  array[6, 6, 5, 6]),
        ('Upper', 3, 'Lat Pulldown',         3, 8, 12,  array[57.5, 60, 60, 62.5],    array[10, 10, 12, 10]),
        ('Upper', 4, 'Dumbbell Curl',        3, 8, 12,  array[14, 14, 16, 16],        array[10, 12, 8, 10]),
        ('Upper', 5, 'Triceps Pushdown',     3, 10, 15, array[25, 27.5, 25, 30],      array[12, 12, 12, 10]),
        -- 128.5 -> 134 -> 135 (more reps, less weight) -> 140
        ('Lower', 0, 'Back Squat',           3, 5, 8,   array[110, 115, 112.5, 120],  array[5, 5, 6, 5]),
        -- 163.5 -> 168 -> 175 -> 180
        ('Lower', 1, 'Deadlift',             3, 5, 8,   array[140, 140, 150, 150],    array[5, 6, 5, 6]),
        ('Lower', 2, 'Leg Press',            3, 8, 12,  array[180, 190, 190, 200],    array[10, 10, 12, 10]),
        ('Lower', 3, 'Leg Curl',             3, 8, 12,  array[40, 40, 42.5, 45],      array[10, 12, 10, 10]),
        ('Lower', 4, 'Standing Calf Raise',  3, 10, 15, array[80, 85, 85, 90],        array[12, 12, 10, 12]);

    insert into public.plan_day_exercises (plan_day_id, exercise_id, position, sets, reps_min, reps_max)
    select case when de.day = 'Upper' then v_upper else v_lower end, e.id, de.pos, de.sets, de.reps_min, de.reps_max
    from demo_exercises de
    join public.exercises e on e.name = de.name and e.created_by is null;  -- the built-in library exercise

    v_first := v_cycles * 3 - 1;

    -- active plan, counted from the first logged day; the cycle moves on after each logged workout
    insert into public.user_active_plans (user_id, plan_id, started_on, advance_mode)
    values (v_user, v_plan, (v_today - v_first * interval '1 day')::date, 'completion')
    on conflict (user_id) do update
        set plan_id = excluded.plan_id, started_on = excluded.started_on, advance_mode = excluded.advance_mode;

    -- d = days ago: v_first .. 0. The cycle position is (v_first - d) % 3: 0 Upper, 1 Lower, 2 Rest.
    for d in reverse v_first..0 loop
        v_day_pos := (v_first - d) % 3;
        v_day_id := case v_day_pos when 0 then v_upper when 1 then v_lower else v_rest end;
        v_day_name := case v_day_pos when 0 then 'Upper' when 1 then 'Lower' else 'Rest' end;
        v_round := (v_first - d) / 3 + 1;
        -- past days at 17:00 UTC, today's rest one hour ago, so it is already logged
        v_start := case when d = 0 then now() - interval '1 hour'
                        else v_today - d * interval '1 day' + interval '17 hours' end;

        insert into public.workout_sessions (user_id, plan_id, plan_day_id, day_position, day_name, started_at, finished_at)
        values (v_user, v_plan, v_day_id, v_day_pos, v_day_name, v_start,
                v_start + case when v_day_pos = 2 then interval '0' else interval '1 hour' end)
        returning id into v_session;

        continue when v_day_pos = 2;  -- a rest day is logged without sets, like "Rested – next" in the app

        v_set_at := v_start;
        for ex in
            select de.*, e.id as exercise_id
            from demo_exercises de
            join public.exercises e on e.name = de.name and e.created_by is null
            where de.day = v_day_name
            order by de.pos
        loop
            v_reps := ex.reps[v_round];
            for s in 1..ex.sets loop
                v_set_at := v_set_at + interval '3 minutes';
                insert into public.workout_sets (session_id, user_id, exercise_id, set_number, weight, reps, created_at)
                values (v_session, v_user, ex.exercise_id, s, ex.weights[v_round],
                        -- the last set of a heavy exercise is one rep short, like a real one
                        case when s = ex.sets and v_reps <= 6 then v_reps - 1 else v_reps end,
                        v_set_at);
            end loop;
        end loop;
    end loop;

    raise notice 'Done: plan "Upper / Lower" with % days of history for %', v_first + 1, v_email;
end $$;
