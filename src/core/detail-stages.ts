import type { Level } from './level';
import { DETAIL_SIZES } from './scene';

/**
 * Vier Murmeln unter jedem Druck an der Wand, von grob nach fein (16, 20, 24, 28), und die Krone für ein Bild, das in
 * allen vier Detailtiefen fertig ist. Übernommen aus der App (Werkstatt-Job #29, Yogi, 07.12.2026: „Ich sehe in der
 * Sammlung nicht, in welchen der maximal vier Detail-Auflösungen ich ein Motiv schon erfolgreich gespielt habe.“).
 * Eine ganze Murmel heißt fertig, eine halbe begonnen, eine leere Mulde noch nicht gespielt.
 */
export type Stage = 'neu' | 'begonnen' | 'fertig';

/**
 * Die Farben der vier Murmeln: die häufigsten Farben des Bildes im gröbsten Raster, die häufigste zuerst. So sehen
 * sie aus wie Murmeln aus diesem Bild. Hat es weniger Farben, wiederholen sie sich.
 */
export function stageColors(level: Level): string[] {
  const count = new Array<number>(level.palette.length).fill(0);
  for (const i of level.cells) count[level.target[i]]++;
  const order = count
    .map((n, c) => ({ n, c }))
    .filter((e) => e.n > 0)
    .sort((a, b) => b.n - a.n || a.c - b.c)
    .map((e) => e.c);
  if (!order.length) return DETAIL_SIZES.map(() => '#8a8f9c');
  return DETAIL_SIZES.map((_, k) => level.palette[order[k % order.length]]);
}

/** Ist das Bild in jeder Detailtiefe fertig? Dann bekommt es die Krone. */
export const crowned = (stages: readonly Stage[]): boolean =>
  stages.length === DETAIL_SIZES.length && stages.every((s) => s === 'fertig');
