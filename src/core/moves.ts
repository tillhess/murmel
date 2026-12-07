import { around, flood, groupAt, isMisplaced, neighbors, regionAt } from './grid';
import { EMPTY, type Level, type State } from './level';

/** Ein Platz für eine Murmel: ein Feld auf dem Brett oder eine Mulde der Ablage. */
export type Spot = { readonly cell: number } | { readonly slot: number };

/** Der Weg einer einzelnen Murmel. `via` führt vom Einstieg (dem angetippten Loch bzw. der ersten Mulde) bis zum Ziel. */
export interface Roll {
  readonly travelColor?: number;
  readonly color: number;
  readonly from: Spot;
  readonly to: Spot;
  readonly via: readonly Spot[];
}

/** Was gerade ausgewählt ist: eine Gruppe auf dem Brett oder alle Murmeln einer Farbe in der Ablage. */
export type Selection =
  | { readonly source: 'board'; readonly color: number; readonly cells: readonly number[]; readonly anchor?: number }
  | { readonly source: 'tray'; readonly color: number; readonly slots: readonly number[] };

export type Refusal = 'kein-loch' | 'falsche-farbe' | 'ablage-voll' | 'liegt-schon-in-ablage';

/**
 * Ergebnis eines Zugs. `rolls` steht in Kettenreihenfolge: Die erste Murmel rollt voran und am weitesten,
 * die letzte bleibt im Einstieg liegen.
 */
/**
 * Ab so vielen Murmeln ist eine Gruppe aus dem Bild, die ihren freien Zielbereich genau füllt, ein Treffer und leuchtet
 * auf. Wie in der App seit Werkstatt-Job #26 (bis dahin vier, Pull Request 14): Yogi wollte es nicht zu selten.
 */
export const EXACT_FIT_MIN = 2;

export type MoveResult =
  | { readonly ok: true; readonly color: number; readonly rolls: readonly Roll[]; readonly exactFit?: true }
  | { readonly ok: false; readonly reason: Refusal };

export const selectionSize = (sel: Selection): number => (sel.source === 'board' ? sel.cells.length : sel.slots.length);

/**
 * Was von einer Auswahl übrig ist, nachdem die Murmeln aus `rolls` losgerollt sind. Dieser Rest bleibt gewählt:
 * Passt eine Gruppe nicht ganz in ihr Ziel, kann man gleich das nächste Ziel antippen.
 */
/**
 * Zerfällt der Rest einer Auswahl im Bild in mehrere Bereiche, bleibt nur der größte gewählt; bei gleicher Größe der,
 * der dem ursprünglichen Tipp am nächsten liegt. Zusammenhängend heißt wie beim Antippen auch über Eck. Wie in der App
 * (Werkstatt-Job #31, Yogi, 07.12.2026: „Teilt sich ein markierter Bereich wird der kleinere Bereich entmarkiert.“).
 * Sonst zählt die abgetrennte Gruppe mit, wenn man den einen Bereich in sein Ziel schickt.
 */
export function largestPart(level: Level, sel: Selection): Selection {
  if (sel.source !== 'board' || sel.cells.length < 2) return sel;
  const chosen = new Set(sel.cells);
  const seen = new Uint8Array(level.target.length);
  const parts: number[][] = [];
  for (const cell of sel.cells) {
    if (!seen[cell]) parts.push(flood(level, cell, (j) => chosen.has(j), seen, around));
  }
  if (parts.length < 2) return sel;
  const tapped = sel.anchor ?? sel.cells[0];
  const distance = (part: readonly number[]): number =>
    Math.min(
      ...part.map((c) => {
        const dx = (c % level.w) - (tapped % level.w);
        const dy = Math.floor(c / level.w) - Math.floor(tapped / level.w);
        return dx * dx + dy * dy;
      }),
    );
  // Bei gleicher Größe und gleichem Abstand gewinnt der Bereich, der in der Auswahl zuerst kommt.
  let best = parts[0];
  for (const part of parts.slice(1)) {
    if (part.length > best.length || (part.length === best.length && distance(part) < distance(best))) best = part;
  }
  const keep = new Set(best);
  const cells = sel.cells.filter((c) => keep.has(c));
  return cells[0] === tapped ? { ...sel, cells } : { ...sel, cells, anchor: tapped };
}

export function remainder(sel: Selection, rolls: readonly Roll[]): Selection | null {
  if (sel.source === 'board') {
    const gone = new Set(rolls.map((r) => ('cell' in r.from ? r.from.cell : -1)));
    const cells = sel.cells.filter((c) => !gone.has(c));
    if (!cells.length) return null;
    const anchor = sel.anchor ?? sel.cells[0];
    return cells[0] === anchor ? { ...sel, cells } : { ...sel, cells, anchor };
  }
  const gone = new Set(rolls.map((r) => ('slot' in r.from ? r.from.slot : -1)));
  const slots = sel.slots.filter((s) => !gone.has(s));
  return slots.length ? { source: 'tray', color: sel.color, slots } : null;
}

/** Tippt man eine falsch liegende Murmel an, ist sie samt allen angrenzenden Murmeln derselben Farbe gewählt. */
export function selectCell(level: Level, state: State, cell: number): Selection | null {
  if (!isMisplaced(level, state.cur, cell)) return null;
  return { source: 'board', color: state.cur[cell], cells: groupAt(level, state.cur, cell) };
}

/** Alle Murmeln einer Farbe in der Ablage, oder null, wenn dort keine liegt. */
export function selectColor(state: State, color: number): Selection | null {
  const slots: number[] = [];
  for (let s = 0; s < state.tray.length; s++) if (state.tray[s] === color) slots.push(s);
  return slots.length ? { source: 'tray', color, slots } : null;
}

/** Alle Murmeln in der Ablage, die dieselbe Farbe haben wie die in Mulde `slot`. */
export function selectSlot(state: State, slot: number): Selection | null {
  const color = state.tray[slot];
  if (color === undefined || color === EMPTY) return null;
  return selectColor(state, color);
}

export function freeSlots(state: State): number[] {
  const out: number[] = [];
  for (let s = 0; s < state.tray.length; s++) if (state.tray[s] === EMPTY) out.push(s);
  return out;
}

export function trayCount(state: State): number {
  let n = 0;
  for (const c of state.tray) if (c !== EMPTY) n++;
  return n;
}

/** Gibt es irgendwo ein freies Loch, in das diese Farbe gehört? */
export function hasFreeHole(level: Level, state: State, color: number): boolean {
  for (const i of level.cells) if (state.cur[i] === EMPTY && level.target[i] === color) return true;
  return false;
}

/** Die n Felder aus `cells`, die dem Punkt (x, y) im Raster am nächsten liegen, nächstes zuerst. */
export function nearest(level: Level, cells: readonly number[], x: number, y: number, n: number): number[] {
  const d = (i: number) => ((i % level.w) - x) ** 2 + (Math.floor(i / level.w) - y) ** 2;
  return cells
    .map((cell, order) => ({ cell, order, dist: d(cell) }))
    .sort((a, b) => a.dist - b.dist || a.order - b.order)
    .slice(0, n)
    .map((e) => e.cell);
}

function cellsForMove(level: Level, sel: Extract<Selection, { source: 'board' }>, n: number): number[] {
  const anchor = sel.anchor ?? sel.cells[0];
  const ordered = nearest(level, sel.cells, anchor % level.w, Math.floor(anchor / level.w), sel.cells.length);
  const selected = new Set(sel.cells);
  const seen = new Uint8Array(level.target.length);
  const cells: number[] = [];
  for (const seed of [anchor, ...ordered]) {
    if (seen[seed]) continue;
    const block = flood(level, seed, (i) => level.target[i] === level.target[seed], seen, around);
    const candidates = block.filter((i) => selected.has(i));
    cells.push(...nearest(level, candidates, anchor % level.w, Math.floor(anchor / level.w), n - cells.length));
    if (cells.length === n) break;
  }
  return cells;
}

/**
 * Die Auswahl rollt in den Bereich freier Löcher rund um `hole`. Gefüllt wird nur dieser zusammenhängende Bereich
 * (zusammenhängend auch über Eck): Passen nicht alle hinein, bleiben die übrigen Murmeln liegen. Die Murmeln starten blockweise vom ursprünglichen Tipp aus.
 */
export function place(level: Level, state: State, sel: Selection, hole: number): MoveResult {
  if (level.target[hole] === undefined || level.target[hole] < 0 || state.cur[hole] !== EMPTY) {
    return { ok: false, reason: 'kein-loch' };
  }
  if (level.target[hole] !== sel.color) return { ok: false, reason: 'falsche-farbe' };

  const region = regionAt(level, state.cur, hole); // Reihenfolge: Abstand vom angetippten Loch
  const n = Math.min(selectionSize(sel), region.length);
  const dests = region.slice(0, n);
  const exactFit = sel.source === 'board' && n >= EXACT_FIT_MIN && n === selectionSize(sel) && n === region.length;

  // Wege im Zielbereich: Baum der Breitensuche ab dem Einstieg. So rollt jede Murmel nur über Löcher dieses Bereichs.
  // Unter gleich kurzen Wegen gewinnt der, der geradeaus führt; über Eck rollt eine Murmel nur, wo es sein muss.
  const index = new Map<number, number>();
  dests.forEach((cell, k) => {
    index.set(cell, k);
  });
  const parent = new Int32Array(n).fill(-1);
  const depth = new Int32Array(n);
  for (let k = 1; k < n; k++) {
    const straight = new Set(neighbors(level, dests[k]));
    let best = -1;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const j of around(level, dests[k])) {
      const q = index.get(j);
      if (q === undefined || q >= k) continue;
      const score = depth[q] * 2 + (straight.has(j) ? 0 : 1);
      if (score < bestScore) {
        bestScore = score;
        best = q;
      }
    }
    parent[k] = best;
    depth[k] = depth[best] + 1;
  }
  const pathTo = (k: number): Spot[] => {
    const cells: number[] = [];
    for (let q = k; q >= 0; q = parent[q]) {
      cells.push(dests[q]);
      if (q === 0) break;
    }
    return cells.reverse().map((cell) => ({ cell }));
  };

  let from: Spot[];
  if (sel.source === 'board') {
    const cells = cellsForMove(level, sel, n);
    for (const c of cells) state.cur[c] = EMPTY;
    from = cells.map((cell) => ({ cell }));
  } else {
    const slots = sel.slots.slice(0, n);
    for (const s of slots) state.tray[s] = EMPTY;
    from = slots.map((slot) => ({ slot }));
  }
  for (const d of dests) state.cur[d] = sel.color;

  // Die vorderste Murmel rollt ins hinterste Loch, die letzte bleibt im Einstieg.
  const rolls = from.map((f, k): Roll => {
    const q = n - 1 - k;
    return { color: sel.color, from: f, to: { cell: dests[q] }, via: pathTo(q) };
  });
  return { ok: true, color: sel.color, rolls, ...(exactFit ? { exactFit: true as const } : {}) };
}

/**
 * Die Auswahl rollt in die Ablage. Dabei ordnet sich das Brett nach Farben: Gleiche Farben liegen immer
 * beieinander, lückenlos von vorn. Die neuen Murmeln kommen zu ihrer Farbe; gibt es die noch nicht, ans Ende.
 * Murmeln, die schon lagen, rücken dafür still zusammen. Die Murmeln starten blockweise vom ursprünglichen Tipp aus. Passt nur ein Teil ins Holz, bleibt der Rest gewählt.
 */
export function park(level: Level, state: State, sel: Selection): MoveResult {
  if (sel.source === 'tray') return { ok: false, reason: 'liegt-schon-in-ablage' };
  const n = Math.min(sel.cells.length, freeSlots(state).length);
  if (n === 0) return { ok: false, reason: 'ablage-voll' };

  // Farben in der Reihenfolge, in der sie bisher auf dem Brett liegen; die neue Farbe notfalls hinten an
  const order: number[] = [];
  const count = new Map<number, number>();
  for (const c of state.tray) {
    if (c === EMPTY) continue;
    if (!count.has(c)) order.push(c);
    count.set(c, (count.get(c) ?? 0) + 1);
  }
  if (!count.has(sel.color)) order.push(sel.color);
  const before = count.get(sel.color) ?? 0;
  count.set(sel.color, before + n);

  state.tray.fill(EMPTY);
  const slots: number[] = [];
  let at = 0;
  for (const c of order) {
    const k = count.get(c) ?? 0;
    for (let j = 0; j < k; j++) {
      state.tray[at] = c;
      // die letzten n Plätze dieser Farbe sind die neuen
      if (c === sel.color && j >= before) slots.push(at);
      at++;
    }
  }

  const cells = cellsForMove(level, sel, n);
  for (const c of cells) state.cur[c] = EMPTY;

  const rolls = cells.map((cell, k): Roll => {
    const q = n - 1 - k;
    return {
      color: sel.color,
      from: { cell },
      to: { slot: slots[q] },
      via: slots.slice(0, q + 1).map((slot) => ({ slot })),
    };
  });
  return { ok: true, color: sel.color, rolls };
}
