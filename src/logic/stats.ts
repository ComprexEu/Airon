// Account statistics – pure functions, easy to test.

/** Monday 00:00 (phone's local time) of the week the date falls in. */
export function weekStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const sinceMonday = (d.getDay() + 6) % 7; // getDay(): Sunday = 0
  d.setDate(d.getDate() - sinceMonday);
  return d;
}

/**
 * Week streak: how many weeks in a row (Monday–Sunday) have at least one workout.
 * The current week without a workout yet does not break the streak – it still has days left –
 * so then the count starts from last week.
 */
export function weekStreak(workoutDates: string[], today: Date = new Date()): number {
  const weeks = new Set(workoutDates.map((iso) => weekStart(new Date(iso)).getTime()));
  const week = weekStart(today);
  if (!weeks.has(week.getTime())) week.setDate(week.getDate() - 7);

  let streak = 0;
  while (weeks.has(week.getTime())) {
    streak++;
    week.setDate(week.getDate() - 7); // setDate keeps the local midnight, also across a DST change
  }
  return streak;
}
