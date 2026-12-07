import { EMPTY, type Level, makeLevel } from './level';
import type { Mood } from './scene';

/**
 * Ein mitgeliefertes Motiv aus einem Foto der Murmel-Werkstatt (in der App seit 04.12.2026). Anders als die
 * Papierschnitte entsteht es nicht aus Formen: Zielraster und Startaufstellung hat die Werkstatt je Detailtiefe
 * festgelegt, das Gemälde ist das Foto als Druck, wie bei eigenen Fotos.
 */
export interface PhotoScene {
  readonly id: string;
  /** Name aus der Werkstatt, falls eine Sprache das Motiv nicht kennt */
  readonly name: string;
  /** Kantenlänge, für die das Motiv gedacht ist */
  readonly size: number;
  readonly palette: readonly string[];
  readonly mood: Mood;
  readonly grids: readonly PhotoGrid[];
}

/**
 * Ein Raster der Werkstatt in einer Detailtiefe, Zeile für Zeile, ein Zeichen je Feld: 0–9, dann a–z.
 * „.“ ist im Ziel ein Feld, das nicht zum Bild gehört, in der Startaufstellung ein leeres Loch.
 */
export interface PhotoGrid {
  readonly size: number;
  readonly target: readonly string[];
  readonly start?: readonly string[];
}

export function photoCells(rows: readonly string[]): Int16Array {
  const out: number[] = [];
  for (const ch of rows.join('')) {
    if (ch === '.') out.push(EMPTY);
    else if (ch.trim()) out.push(Number.parseInt(ch, 36));
  }
  return Int16Array.from(out);
}

/** Das Raster in einer Detailtiefe. Hat die Werkstatt dafür keins geliefert, gilt das in der eigenen Größe. */
export function photoGrid(scene: PhotoScene, size = scene.size): PhotoGrid {
  return scene.grids.find((g) => g.size === size) ?? scene.grids.find((g) => g.size === scene.size) ?? scene.grids[0];
}

/** Das Fotomotiv als Spielbrett */
export function photoSceneLevel(scene: PhotoScene, size = scene.size): Level {
  const grid = photoGrid(scene, size);
  return makeLevel(scene.name, grid.size, grid.size, scene.palette, photoCells(grid.target));
}

/** Die Startaufstellung der Werkstatt, falls sie eine festgelegt hat und sie zum Raster passt */
export function photoStart(scene: PhotoScene, size = scene.size): Int16Array | null {
  const grid = photoGrid(scene, size);
  if (!grid.start) return null;
  const start = photoCells(grid.start);
  return start.length === grid.size * grid.size ? start : null;
}
