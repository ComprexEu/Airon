import {
  best1RMPerWorkout, bestSet, chartableExercises, chartEndDates, estimate1RM, isDip, isPlateau, monthRange, monthShort, visibleOptions,
} from '../progress';

describe('estimate1RM', () => {
  it('80 kg × 8 is about 101.5 kg', () => {
    expect(estimate1RM(80, 8)).toBe(101.5);
  });
  it('one rep is the weight itself', () => {
    expect(estimate1RM(100, 1)).toBe(100);
  });
  it('zero reps or zero kg gives 0', () => {
    expect(estimate1RM(0, 5)).toBe(0);
    expect(estimate1RM(80, 0)).toBe(0);
  });
  it('more than 12 reps does not count', () => {
    expect(estimate1RM(40, 15)).toBe(0);
    expect(estimate1RM(60, 12)).toBe(84);
  });
});

describe('best1RMPerWorkout', () => {
  it('takes the best set of each workout and sorts oldest first', () => {
    const points = best1RMPerWorkout([
      { session_id: 'b', weight: 80, reps: 8, created_at: '2026-10-10T10:00:00' },
      { session_id: 'a', weight: 70, reps: 8, created_at: '2026-10-03T10:00:00' },
      { session_id: 'b', weight: 85, reps: 5, created_at: '2026-10-10T10:05:00' },
    ]);
    expect(points.length).toBe(2);
    expect(points[0].date).toBe('2026-10-03');
    expect(points[1].value).toBe(101.5);
  });
  it('makes two workouts on the same day two points', () => {
    const points = best1RMPerWorkout([
      { session_id: 'morning', weight: 60, reps: 8, created_at: '2026-10-10T08:00:00' },
      { session_id: 'evening', weight: 65, reps: 8, created_at: '2026-10-10T19:00:00' },
    ]);
    expect(points.map((p) => p.value)).toEqual([76, 82.5]);
  });
  it('skips a workout with no set that counts', () => {
    expect(best1RMPerWorkout([{ session_id: 'a', weight: 0, reps: 20, created_at: '2026-10-10T08:00:00' }]))
      .toEqual([]);
  });
});

describe('bestSet', () => {
  it('returns the set with the highest estimated 1RM', () => {
    const best = bestSet([
      { session_id: 'x', weight: 70, reps: 8, created_at: '2026-10-03T10:00:00' },
      { session_id: 'x', weight: 80, reps: 8, created_at: '2026-10-10T10:00:00' },
      { session_id: 'x', weight: 85, reps: 5, created_at: '2026-10-10T10:05:00' },
    ]);
    expect(best?.weight).toBe(80);
    expect(best?.reps).toBe(8);
  });
  it('returns null when no set counts', () => {
    expect(bestSet([{ session_id: 'x', weight: 30, reps: 20, created_at: '2026-10-03T10:00:00' }])).toBeNull();
  });
});

describe('isPlateau', () => {
  const p = (values: number[]) => values.map((value, i) => ({ date: `2026-10-${10 + i}`, value }));

  it('rising results are not a plateau', () => {
    expect(isPlateau(p([90, 95, 100, 101.5]))).toBe(false);
  });
  it('three workouts without a new best is a plateau', () => {
    expect(isPlateau(p([95, 101.5, 101.5, 100, 101.5]))).toBe(true);
  });
  it('too little data is not a plateau', () => {
    expect(isPlateau(p([100, 100]))).toBe(false);
  });
});

describe('chartableExercises', () => {
  const s = (exercise_id: string, weight: number, reps: number, day: string) =>
    ({ exercise_id, session_id: day, weight, reps, created_at: `2026-10-${day}T10:00:00` });

  it('keeps weighted exercises from at least 2 workouts, most trained first', () => {
    const ids = chartableExercises([
      s('bench', 80, 8, '01'), s('bench', 80, 8, '04'), s('bench', 82, 6, '08'),
      s('squat', 100, 5, '02'), s('squat', 100, 5, '06'),
      s('pushup', 0, 20, '01'), s('pushup', 0, 20, '03'),   // bodyweight: no kg
      s('curl', 12, 15, '01'), s('curl', 12, 15, '05'),     // only high-rep sets
      s('row', 60, 10, '02'),                               // only one workout
    ]);
    expect(ids).toEqual(['bench', 'squat']);
  });
});

describe('visibleOptions', () => {
  const options = [
    { id: 'b', name: 'Barbell Bench Press', chartable: true },
    { id: 's', name: 'Back Squat', chartable: true },
    { id: 'c', name: 'Dumbbell Curl', chartable: false },
  ];

  it('empty search shows only exercises with a chart', () => {
    expect(visibleOptions(options, '', 'b').map((o) => o.id)).toEqual(['b', 's']);
  });
  it('search finds any logged exercise, ignoring letter case', () => {
    expect(visibleOptions(options, 'CURL', 'b').map((o) => o.id)).toEqual(['b', 'c']);
    expect(visibleOptions(options, 'curl', 'c').map((o) => o.id)).toEqual(['c']);
  });
});

describe('months', () => {
  it('short month name', () => {
    expect(monthShort('2026-08-03')).toBe('Aug');
  });
  it('range of the chart', () => {
    expect(monthRange([{ date: '2026-08-03', value: 1 }, { date: '2026-10-20', value: 2 }])).toBe('Aug – Oct');
    expect(monthRange([{ date: '2026-10-03', value: 1 }, { date: '2026-10-20', value: 2 }])).toBe('Oct');
  });
});

describe('chartEndDates', () => {
  const p = (...dates: string[]) => dates.map((date) => ({ date, value: 100 }));

  it('gives the first and the last date', () => {
    expect(chartEndDates(p('2026-11-03', '2026-11-20', '2026-12-07'))).toEqual({ start: '3 Nov', end: '7 Dec' });
  });
  it('adds the year when the chart crosses a new year', () => {
    expect(chartEndDates(p('2025-12-29', '2026-01-05'))).toEqual({ start: '29 Dec 2025', end: '5 Jan 2026' });
  });
  it('gives one date when all workouts were on one day', () => {
    expect(chartEndDates(p('2026-12-07', '2026-12-07'))).toEqual({ start: '7 Dec', end: null });
  });
  it('gives nothing without points', () => expect(chartEndDates([])).toBeNull());
});

describe('isDip', () => {
  const p = (...values: number[]) => values.map((value, i) => ({ date: `2026-10-${10 + i}`, value }));

  it('marks a point lower than the one before', () => {
    expect(isDip(p(99, 102, 99, 105))).toEqual([false, false, true, false]);
  });
  it('an equal result is not a dip', () => expect(isDip(p(100, 100))).toEqual([false, false]));
  it('the first point is never a dip', () => expect(isDip(p(50))).toEqual([false]));
});
