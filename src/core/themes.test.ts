import { describe, expect, it } from 'vitest';
import { PHOTO_SCENES } from '../art/photo-scenes';
import { SCENES } from '../art/scenes';
import { DEMO_SCENES, isPlayable, THEMES, themeOf } from './themes';

describe('Themen und Demo', () => {
  it('hat sechs Themen mit je sechs verschiedenen Motiven', () => {
    expect(THEMES).toHaveLength(6);
    const all = THEMES.flatMap((theme) => theme.scenes);
    for (const theme of THEMES) expect(theme.scenes).toHaveLength(6);
    expect(new Set(all).size).toBe(36);
  });

  it('hängt jedes gemalte Motiv in ein Thema', () => {
    for (const scene of SCENES) expect(themeOf(scene.id)).toBeDefined();
  });

  it('spielt je Thema genau das erste Motiv, und für jedes gibt es Daten', () => {
    expect(DEMO_SCENES).toEqual(['segelboot', 'mond', 'sonnenblumen', 'gegenlicht1', 'snow', 'haareis']);
    const known = new Set([...SCENES, ...PHOTO_SCENES].map((s) => s.id));
    for (const id of DEMO_SCENES) expect(known.has(id)).toBe(true);
  });

  it('lässt ein schon gespieltes Motiv spielbar, auch wenn es sonst nur Vorschau ist', () => {
    expect(isPlayable('wal', () => false)).toBe(false);
    expect(isPlayable('wal', (id) => id === 'wal')).toBe(true);
    expect(isPlayable('mond', () => false)).toBe(true);
  });
});
