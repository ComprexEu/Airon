import {
  cleanIntInput, cleanWeightInput, isValidReps, isValidWeight, MAX_REPS, MAX_WEIGHT, parseWeight,
} from '../limits';

describe('cleanWeightInput', () => {
  it('drops a minus sign', () => expect(cleanWeightInput('-30')).toBe('30'));
  it('keeps a Polish decimal comma', () => expect(cleanWeightInput('82,5')).toBe('82,5'));
  it('ignores a second separator', () => expect(cleanWeightInput('8.2.5')).toBe('8.2'));
  it('allows at most 3 whole digits', () => expect(cleanWeightInput('1000000')).toBe('100'));
  it('allows at most 2 decimals', () => expect(cleanWeightInput('82.555')).toBe('82.55'));
  it('drops letters and spaces', () => expect(cleanWeightInput('8 0kg')).toBe('80'));
  it('keeps an empty field empty', () => expect(cleanWeightInput('')).toBe(''));
});

describe('cleanIntInput', () => {
  it('keeps digits only', () => expect(cleanIntInput('-1.2')).toBe('12'));
  it('cuts millions of reps down to 3 digits', () => expect(cleanIntInput('1000000')).toBe('100'));
  it('can allow fewer digits', () => expect(cleanIntInput('123', 2)).toBe('12'));
});

describe('parseWeight', () => {
  it('reads a comma', () => expect(parseWeight('82,5')).toBe(82.5));
  it('treats empty as bodyweight', () => expect(parseWeight('')).toBe(0));
});

describe('isValidWeight', () => {
  it('accepts 0 (bodyweight)', () => expect(isValidWeight(0)).toBe(true));
  it('accepts the maximum', () => expect(isValidWeight(MAX_WEIGHT)).toBe(true));
  it('rejects negative', () => expect(isValidWeight(-30)).toBe(false));
  it('rejects too heavy', () => expect(isValidWeight(MAX_WEIGHT + 1)).toBe(false));
});

describe('isValidReps', () => {
  it('accepts 1 and the maximum', () => {
    expect(isValidReps(1)).toBe(true);
    expect(isValidReps(MAX_REPS)).toBe(true);
  });
  it('rejects 0, too many and fractions', () => {
    expect(isValidReps(0)).toBe(false);
    expect(isValidReps(MAX_REPS + 1)).toBe(false);
    expect(isValidReps(2.5)).toBe(false);
  });
});
