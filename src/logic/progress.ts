// Calculations for the Progress screen – pure functions, easy to test.

import { MAX_WEIGHT } from './limits';

export type LoggedSet = { session_id: string; weight: number; reps: number; created_at: string };
export type Point = { date: string; value: number }; // date: 'YYYY-MM-DD'

/** Above this many reps the formula is too inaccurate, so such sets are skipped. */
export const MAX_REPS_FOR_1RM = 12;

/**
 * Is this set usable for the 1RM chart? It needs a weight and at most 12 reps.
 * A weight above MAX_WEIGHT is a typo saved before the limits existed, and would squash the chart.
 */
export function countsFor1RM(weight: number, reps: number): boolean {
  return weight > 0 && weight <= MAX_WEIGHT && reps > 0 && reps <= MAX_REPS_FOR_1RM;
}

/** Estimated one-rep max (Epley formula), rounded to 0.5 kg. 0 when the set does not count. */
export function estimate1RM(weight: number, reps: number): number {
  if (!countsFor1RM(weight, reps)) return 0;
  if (reps === 1) return weight;
  const raw = weight * (1 + reps / 30);
  return Math.round(raw * 2) / 2;
}

/** 'YYYY-MM-DD' date in the phone's local time. */
export function localDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Best estimated 1RM from each workout, oldest first. One workout = one point, so two
 * workouts on the same day (a rotation plan done twice, morning and evening) are two points.
 */
export function best1RMPerWorkout(sets: LoggedSet[]): Point[] {
  const best = new Map<string, { at: string; value: number }>();
  for (const s of sets) {
    const value = estimate1RM(s.weight, s.reps);
    if (value === 0) continue;
    const cur = best.get(s.session_id);
    best.set(s.session_id, {
      at: cur && cur.at < s.created_at ? cur.at : s.created_at, // when the workout started
      value: Math.max(value, cur?.value ?? 0),
    });
  }
  return [...best.values()]
    .sort((a, b) => a.at.localeCompare(b.at))
    .map(({ at, value }) => ({ date: localDate(at), value }));
}

/** The set with the best estimated 1RM, for the line "best set 80 kg × 8". */
export function bestSet(sets: LoggedSet[]): (LoggedSet & { value: number }) | null {
  let best: (LoggedSet & { value: number }) | null = null;
  for (const s of sets) {
    const value = estimate1RM(s.weight, s.reps);
    if (value > 0 && (!best || value > best.value)) best = { ...s, value };
  }
  return best;
}

/**
 * Plateau: none of the last `window` workouts beat the best result
 * from before them. Not enough data → false.
 */
export function isPlateau(points: Point[], window = 3): boolean {
  if (points.length < window + 1) return false;
  const before = Math.max(...points.slice(0, -window).map((p) => p.value));
  const recent = Math.max(...points.slice(-window).map((p) => p.value));
  return recent <= before;
}

/**
 * Exercises worth a chart: at least `minWorkouts` workouts with sets that count for 1RM.
 * Sorted by the number of workouts, most trained first.
 */
export function chartableExercises<T extends LoggedSet & { exercise_id: string }>(
  sets: T[],
  minWorkouts = 2,
): string[] {
  const workouts = new Map<string, Set<string>>();
  for (const s of sets) {
    if (!countsFor1RM(s.weight, s.reps)) continue;
    if (!workouts.has(s.exercise_id)) workouts.set(s.exercise_id, new Set());
    workouts.get(s.exercise_id)!.add(s.session_id);
  }
  return [...workouts]
    .filter(([, w]) => w.size >= minWorkouts)
    .sort((a, b) => b[1].size - a[1].size)
    .map(([id]) => id);
}

export type ExerciseOption = { id: string; name: string; chartable: boolean };

/**
 * Chips under the search box. Empty search: the chartable exercises (up to `limit`).
 * With text: every logged exercise whose name contains it, ignoring letter case.
 * The selected exercise always stays visible, so the user sees what the chart shows.
 */
export function visibleOptions(
  options: ExerciseOption[],
  query: string,
  selectedId: string | null,
  limit = 8,
): ExerciseOption[] {
  const q = query.trim().toLowerCase();
  const list = q
    ? options.filter((o) => o.name.toLowerCase().includes(q))
    : options.filter((o) => o.chartable).slice(0, limit);
  const selected = options.find((o) => o.id === selectedId);
  return selected && !list.some((o) => o.id === selected.id) ? [selected, ...list] : list;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Short month name of a 'YYYY-MM-DD' date, e.g. 'Aug'. */
export function monthShort(date: string): string {
  return MONTHS[Number(date.slice(5, 7)) - 1];
}

/** '2026-12-07' -> '7 Dec', or '7 Dec 2025' with the year. */
export function shortDate(date: string, withYear = false): string {
  const day = `${Number(date.slice(8, 10))} ${monthShort(date)}`;
  return withYear ? `${day} ${date.slice(0, 4)}` : day;
}

/**
 * Dates under the two ends of the chart: the first and the last workout. Fits any number of points,
 * where a label under every point would not. The year is added when the chart crosses a new year.
 * One date (all workouts on one day) -> only `start`.
 */
export function chartEndDates(points: Point[]): { start: string; end: string | null } | null {
  if (points.length === 0) return null;
  const first = points[0].date;
  const last = points[points.length - 1].date;
  const withYear = first.slice(0, 4) !== last.slice(0, 4);
  return { start: shortDate(first, withYear), end: first === last ? null : shortDate(last, withYear) };
}

/** Month range shown above the chart, e.g. 'Aug – Oct' (or just 'Oct'). */
export function monthRange(points: Point[]): string {
  if (points.length === 0) return '';
  const first = monthShort(points[0].date);
  const last = monthShort(points[points.length - 1].date);
  return first === last ? last : `${first} – ${last}`;
}

/** For each point: is it lower than the one before? Such a point is drawn hollow, a step back. */
export function isDip(points: Point[]): boolean[] {
  return points.map((p, i) => i > 0 && p.value < points[i - 1].value);
}
