import { balanceLabel, dayLetter, fmt, num, shortDate, signed, signedKg, warningText } from './format';

describe('format', () => {
  it('formats numbers with separators and a dash for missing values', () => {
    expect(fmt(1650.4)).toBe('1,650');
    expect(fmt(18.06, 1)).toBe('18.1');
    expect(fmt(null)).toBe('—');
    expect(fmt(Number.NaN)).toBe('—');
  });

  it('signs changes with a real minus and never a signed zero', () => {
    expect(signed(385)).toBe('+385');
    expect(signed(-1047.4)).toBe('−1,047');
    expect(signed(-0.3)).toBe('0');
    expect(fmt(0.4611, 2)).toBe('0.46');
  });

  it('signs kilograms with one decimal and a real minus', () => {
    expect(signedKg(-0.46)).toBe('−0.5');
    expect(signedKg(0.3)).toBe('+0.3');
    expect(signedKg(-0.04)).toBe('0');
  });

  it('parses input values, empty as null', () => {
    expect(num('')).toBeNull();
    expect(num(' 12.5 ')).toBe(12.5);
    expect(num('abc')).toBeNull();
  });

  it('writes warnings in Hebrew', () => {
    expect(warningText({ code: 'over_max', macro: 'protein', value: 131.2, limit: 120 })).toBe('חלבון 131 גרם, מעל התקרה של 120 גרם');
    expect(warningText({ code: 'over_max', macro: 'kcal', value: 2400, limit: 2200 })).toBe('קלוריות 2,400, מעל התקרה של 2,200');
    expect(warningText({ code: 'below_bmr', value: 1500, limit: 1792.5 })).toBe('היעד היומי (1,500) נמוך מה-BMR (1,793): הקצב אגרסיבי מדי');
  });

  it('writes short Hebrew dates', () => {
    expect(dayLetter('2026-09-27')).toBe('א׳');
    expect(dayLetter('2026-10-03')).toBe('ש׳');
    expect(shortDate('2026-09-07')).toBe('7.9');
  });
});

describe('balanceLabel', () => {
  it('calls a negative deficit a surplus', () => {
    expect(balanceLabel(-958)).toBe('עודף מצטבר');
    expect(balanceLabel(900)).toBe('גירעון מצטבר');
    expect(balanceLabel(null)).toBe('גירעון מצטבר');
  });
});
