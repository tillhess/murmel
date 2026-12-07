import { describe, expect, it } from 'vitest';
import { crowned, stageColors } from './detail-stages';
import { makeLevel } from './level';

describe('Murmeln unter dem Druck', () => {
  it('nimmt die häufigsten Farben, die häufigste zuerst, und wiederholt sie bei wenigen Farben', () => {
    const level = makeLevel('t', 3, 2, ['#111111', '#222222', '#333333'], Int16Array.of(1, 1, 1, 2, 2, -1));
    expect(stageColors(level)).toEqual(['#222222', '#333333', '#222222', '#333333']);
  });

  it('krönt nur ein Bild, das in allen vier Detailtiefen fertig ist', () => {
    expect(crowned(['fertig', 'fertig', 'fertig', 'fertig'])).toBe(true);
    expect(crowned(['fertig', 'fertig', 'begonnen', 'fertig'])).toBe(false);
  });
});
