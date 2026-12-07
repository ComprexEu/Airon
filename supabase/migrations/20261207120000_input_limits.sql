-- The same limits as src/logic/limits.ts, so no client (an old app version, the agent) can save nonsense.
-- NOT VALID: checked for new and changed rows only, so rows typed before the limits existed do not block this migration.

alter table public.workout_sets
    add constraint workout_sets_weight_range check (weight >= 0 and weight <= 500) not valid,
    add constraint workout_sets_reps_range check (reps between 1 and 100) not valid;

alter table public.plan_day_exercises
    add constraint plan_day_exercises_sets_max check (sets <= 20) not valid,
    add constraint plan_day_exercises_reps_max check (reps_max <= 100) not valid;
