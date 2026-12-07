import { weekStart, weekStreak } from '../stats';

// Local dates, so the tests do not depend on the machine's time zone
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).toISOString();
const today = new Date(2026, 11, 9, 12); // Wednesday, 9 Dec 2026

describe('weekStart', () => {
  it('goes back to Monday', () => expect(weekStart(new Date(2026, 11, 9))).toEqual(new Date(2026, 11, 7)));
  it('treats Sunday as the end of the week', () =>
    expect(weekStart(new Date(2026, 11, 13, 23))).toEqual(new Date(2026, 11, 7)));
  it('keeps Monday', () => expect(weekStart(new Date(2026, 11, 7, 6))).toEqual(new Date(2026, 11, 7)));
});

describe('weekStreak', () => {
  it('is 0 without workouts', () => expect(weekStreak([], today)).toBe(0));

  it('counts consecutive weeks including this one', () => {
    expect(weekStreak([at(2026, 12, 8), at(2026, 12, 1), at(2026, 11, 24)], today)).toBe(3);
  });

  it('counts several workouts in one week once', () => {
    expect(weekStreak([at(2026, 12, 7), at(2026, 12, 8), at(2026, 12, 9)], today)).toBe(1);
  });

  it('does not break when this week has no workout yet', () => {
    expect(weekStreak([at(2026, 12, 1), at(2026, 11, 24)], today)).toBe(2);
  });

  it('stops at a week without a workout', () => {
    expect(weekStreak([at(2026, 12, 8), at(2026, 11, 24)], today)).toBe(1);
  });

  it('is 0 when the last workout was two weeks ago', () => {
    expect(weekStreak([at(2026, 11, 24)], today)).toBe(0);
  });
});
