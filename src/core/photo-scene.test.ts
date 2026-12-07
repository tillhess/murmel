import { describe, expect, it } from 'vitest';
import { PHOTO_SCENES } from '../art/photo-scenes';
import { isSolved } from './grid';
import { EMPTY, newState } from './level';
import { photoCells, photoSceneLevel, photoStart } from './photo-scene';
import { DETAIL_SIZES } from './scene';
import { autoplay } from './solver';

describe('Fotomotive der Werkstatt', () => {
  it('liest Ziffern, Buchstaben und Punkte', () => {
    expect(Array.from(photoCells(['0a.', 'z9 ']))).toEqual([0, 10, EMPTY, 35, 9]);
  });

  for (const scene of PHOTO_SCENES) {
    for (const size of DETAIL_SIZES) {
      it(`${scene.id} in ${size} × ${size}: Raster, Farben und Startaufstellung passen zusammen`, () => {
        const level = photoSceneLevel(scene, size);
        expect(level.w).toBe(size);
        for (const i of level.cells) expect(level.target[i]).toBeLessThan(scene.palette.length);
        const start = photoStart(scene, size);
        if (!start) return;
        // Die Startaufstellung enthält höchstens so viele Murmeln je Farbe, wie das Bild Felder dieser Farbe hat.
        const need = new Array<number>(scene.palette.length).fill(0);
        const have = new Array<number>(scene.palette.length).fill(0);
        for (const i of level.cells) need[level.target[i]]++;
        for (const c of start) if (c !== EMPTY) have[c]++;
        for (let c = 0; c < need.length; c++) expect(have[c]).toBeLessThanOrEqual(need[c]);
        const state = newState(start, 30);
        autoplay(level, state);
        expect(isSolved(level, state.cur)).toBe(true);
      });
    }
  }
});
