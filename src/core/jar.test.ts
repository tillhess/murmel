import { describe, expect, it } from 'vitest';
import { Game } from './game';
import { JAR_CAPACITY, readJar, SUPER_MARBLE, superSlots } from './jar';
import { EMPTY, newState } from './level';
import { levelFromRows } from './testing';

/**
 * Ein Bild mit zwei Farben: oben eine Reihe A, unten eine Reihe B. Die ersten `holes` Felder oben sind frei, die
 * passenden A liegen falsch in der unteren Reihe, ganz rechts.
 */
function setup(holes: number) {
  const level = levelFromRows(['AAAAAAAAAAAA', 'BBBBBBBBBBBB']);
  const cur = level.target.slice();
  cur.fill(EMPTY, 0, holes);
  for (let k = 0; k < holes; k++) cur[23 - k] = 0;
  return { level, game: new Game(level, newState(cur, 12)) };
}

describe('Murmelglas', () => {
  it('nimmt die Murmeln eines Treffers aus dem Bild auf, ab zwei Murmeln', () => {
    const { game } = setup(3);
    // erst die falschen B aus dem Weg: Die A stehen auf B-Feldern, die B fehlen nicht (es liegt keine B falsch)
    game.tapCell(23);
    const out = game.tapCell(0);
    expect(out.type).toBe('gerollt');
    if (out.type !== 'gerollt') return;
    expect(out.exactFit).toBe(true);
    expect(out.collected).toEqual([0, 0, 0]);
    expect(game.jar.marbles).toEqual([0, 0, 0]);
  });

  it('macht bei vollem Glas eine Murmel auf dem Holz zur Super-Murmel und leert das Glas', () => {
    const { level } = setup(0);
    const cur = level.target.slice();
    cur.fill(EMPTY, 0, 2);
    const state = newState(cur, 12);
    state.tray.set([0, 0, 0]);
    const jar = readJar({ marbles: new Array(JAR_CAPACITY).fill(1), supers: [], picks: 0, made: 0 });
    const game = new Game(level, state, jar);
    expect(game.jar.marbles).toEqual([]);
    expect(game.jar.supers).toEqual([{ id: 0, color: 0 }]);
    // mitten in der Reihe ihrer Farbe
    expect(game.superSlots).toEqual([1]);
  });

  it('wartet voll, solange auf dem Holz keine Murmel liegt', () => {
    const { level } = setup(0);
    const jar = readJar({ marbles: new Array(JAR_CAPACITY).fill(1) });
    const game = new Game(level, newState(level.target.slice(), 12), jar);
    expect(game.jar.marbles).toHaveLength(JAR_CAPACITY);
    expect(game.jar.supers).toEqual([]);
  });

  it('verteilt zwei Super-Murmeln derselben Farbe auf ihre Reihen', () => {
    const jar = readJar({
      supers: [
        { id: 0, color: 0 },
        { id: 1, color: 0 },
      ],
    });
    expect(superSlots(jar, Int16Array.of(0, 0, 0, 1, 0, 0, 0, 0, 0))).toEqual([1, 6]);
  });
});

describe('Super-Murmel', () => {
  it('rollt als Logo-Murmel ins Loch und nimmt die Murmeln vom Holz mit, jede in ein Loch ihrer Farbe', () => {
    const level = levelFromRows(['AAAA', 'BBBB']);
    const cur = level.target.slice();
    cur.fill(EMPTY, 0, 3);
    cur[5] = EMPTY;
    const state = newState(cur, 8);
    state.tray.set([0, 0, 0, 1]);
    const game = new Game(level, state, readJar({ supers: [{ id: 0, color: 0 }] }));
    const slot = game.superSlots[0] as number;
    expect(game.tapTray(slot).type).toBe('gewählt');
    expect(game.selectedSuper).toBe(0);
    const out = game.tapCell(1);
    expect(out.type).toBe('gerollt');
    if (out.type !== 'gerollt') return;
    expect(out.rolls[0].travelColor).toBe(SUPER_MARBLE);
    expect(out.rolls).toHaveLength(4);
    expect(out.fertig).toBe(true);
    expect(game.jar.supers).toEqual([]);
    expect(Array.from(game.state.tray).every((c) => c === EMPTY)).toBe(true);
  });

  it('rollt am Ende von selbst in die letzten Löcher, wenn nur noch Super-Murmeln auf dem Holz liegen', () => {
    const level = levelFromRows(['AAAA', 'BBBB']);
    const cur = level.target.slice();
    cur[0] = EMPTY;
    cur[4] = EMPTY;
    const state = newState(cur, 8);
    state.tray.set([0, 1]);
    const game = new Game(
      level,
      state,
      readJar({
        supers: [
          { id: 0, color: 0 },
          { id: 1, color: 1 },
        ],
      }),
    );
    expect(game.supersCanFinish).toBe(true);
    const out = game.finishWithSupers();
    expect(out.type === 'gerollt' && out.fertig).toBe(true);
    expect(game.solved).toBe(true);
  });

  it('rollt mitten im Spiel nicht von selbst', () => {
    const level = levelFromRows(['AAAA', 'BBBB']);
    const cur = level.target.slice();
    cur[0] = EMPTY;
    cur[1] = 1;
    cur[5] = EMPTY;
    const state = newState(cur, 8);
    state.tray.set([0]);
    const game = new Game(level, state, readJar({ supers: [{ id: 0, color: 0 }] }));
    expect(game.supersCanFinish).toBe(false);
  });
});
