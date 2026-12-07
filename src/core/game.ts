import { deal } from './deal';
import { isMisplaced, isSolved } from './grid';
import {
  cloneJar,
  colorRuns as colorRunsOf,
  emptyJar,
  JAR_CAPACITY,
  type MarbleJar,
  SUPER_MARBLE,
  superSlots,
} from './jar';
import { cloneState, EMPTY, type Level, newState, type State } from './level';
import {
  hasFreeHole,
  largestPart,
  nearest,
  park,
  place,
  type Refusal,
  type Roll,
  remainder,
  type Selection,
  selectCell,
  selectColor,
} from './moves';
import { makeRng, type Rng } from './random';

/** Was ein Tipp bewirkt hat. Die Darstellung reagiert darauf mit Bewegung und Klang. */
export type Outcome =
  | { readonly type: 'gewählt'; readonly selection: Selection; readonly hatLoch: boolean }
  | { readonly type: 'abgewählt' }
  | { readonly type: 'ablage-gewählt' }
  | {
      readonly type: 'gerollt';
      readonly ziel: 'bild' | 'ablage';
      readonly color: number;
      readonly rolls: readonly Roll[];
      readonly fertig: boolean;
      readonly exactFit?: true;
      /** Was von der Auswahl nicht mitrollen konnte. Es bleibt gewählt. */
      readonly rest: Selection | null;
      /** Was der Treffer ins Glas gelegt hat, in dieser Reihenfolge */
      readonly collected?: readonly number[];
    }
  | { readonly type: 'abgelehnt'; readonly reason: Refusal | 'nichts-gewählt' }
  | { readonly type: 'liegt-richtig'; readonly cell: number }
  | { readonly type: 'nichts' };

const NOTHING: Outcome = { type: 'nichts' };

/**
 * Spielsteuerung. Ein Zug hat zwei Schritte: erst eine Gruppe wählen, dann ein Ziel antippen
 * (ein freies Loch derselben Farbe oder die Ablage). Ein Tipp auf das Holzbrett wählt alle Farben darauf. Passt die Gruppe nicht ganz ins Ziel, bleibt der Rest gewählt.
 * Es wird nichts gezählt und nichts bewertet.
 */
export class Game {
  readonly level: Level;
  state: State;
  selection: Selection | null = null;
  private history: { state: State; jar: MarbleJar }[] = [];
  private traySelected = false;
  /** Murmelglas und Super-Murmel (aus der App, Werkstatt-Job #26) */
  jar: MarbleJar;
  /** Die gewählte Super-Murmel (`SuperMarble.id`); dann ist `selection` sie allein. */
  selectedSuper: number | null = null;
  /**
   * Super-Murmeln, die gerade noch aus dem Glas zum Holzbrett unterwegs sind. Man sieht sie dort erst, wenn sie
   * angekommen sind; so lange lassen sie sich nicht wählen.
   */
  supersInFlight = new Set<number>();

  constructor(level: Level, start: State, jar: MarbleJar = emptyJar()) {
    this.level = level;
    this.state = start;
    this.jar = jar;
    this.refreshSuper();
  }

  /** Neues Spiel mit frischer Startaufstellung. */
  static start(level: Level, rng: Rng, traySize: number): Game {
    return new Game(level, newState(deal(level, rng), traySize));
  }

  /** Ist minus Soll je Farbe. Freie Löcher und leere Mulden enthalten keine Murmel. */
  colorBalance(): number[] {
    const delta = new Array<number>(this.level.palette.length).fill(0);
    for (const cell of this.level.cells) {
      delta[this.level.target[cell]]--;
      const color = this.state.cur[cell];
      if (color !== EMPTY) delta[color] = (delta[color] ?? 0) + 1;
    }
    for (const color of this.state.tray) {
      if (color !== EMPTY) delta[color] = (delta[color] ?? 0) + 1;
    }
    return delta;
  }

  get solved(): boolean {
    return isSolved(this.level, this.state.cur);
  }

  get canUndo(): boolean {
    return this.history.length > 0;
  }

  get vacuumAvailable(): boolean {
    let misplaced = 0;
    for (const cell of this.level.cells) {
      if (isMisplaced(this.level, this.state.cur, cell)) misplaced++;
      if (misplaced * 2 > this.level.cells.length) return false;
    }
    return misplaced > 0;
  }

  vacuumTap(cell: number | null): Outcome | null {
    if (cell === null || !this.vacuumAvailable || this.level.target[cell] < 0) return null;
    const group = selectCell(this.level, this.state, cell);
    if (group?.source !== 'board' || group.cells.length > 3) return null;
    this.select(group);
    return this.tapTray(null);
  }

  tapCell(cell: number): Outcome {
    const { level, state } = this;
    if (level.target[cell] === undefined || level.target[cell] < 0) return this.tapOutside();
    const here = state.cur[cell];
    if (here === EMPTY && this.selectedSuper !== null) {
      const chosen = this.jar.supers.find((m) => m.id === this.selectedSuper);
      if (chosen?.color === level.target[cell]) return this.superMove(cell);
    }
    if (here === EMPTY) {
      const selection = this.selection;
      if (selection && selection.color === level.target[cell]) {
        return this.roll('bild', selection, (s) => place(level, s, selection, cell));
      }
      // Nur ein ausdrücklich gewähltes Holzbrett darf die Quelle eines Zieltipps sein.
      const fromTray = this.trayActive ? selectColor(state, level.target[cell]) : null;
      if (fromTray) return this.roll('bild', fromTray, (s) => place(level, s, fromTray, cell), true);
      if (this.trayActive) {
        const slot = state.tray.findIndex((color) => color !== EMPTY);
        // Mit einem einzigen freien Ziel und sonst richtigem Bild liegt die letzte Murmel auf dem Holz.
        if (
          slot >= 0 &&
          state.tray.every((color, index) => index === slot || color === EMPTY) &&
          level.cells.every((i) => i === cell || state.cur[i] === level.target[i])
        ) {
          const corrected: Selection = { source: 'tray', slots: [slot], color: level.target[cell] };
          const original = state.tray[slot];
          return this.roll(
            'bild',
            corrected,
            (s) => {
              const result = place(level, s, corrected, cell);
              if (!result.ok) return result;
              return { ...result, rolls: result.rolls.map((roll) => ({ ...roll, travelColor: original })) };
            },
            true,
          );
        }
      }
      return { type: 'abgelehnt', reason: selection ? 'falsche-farbe' : 'nichts-gewählt' };
    }
    if (here === level.target[cell]) return { type: 'liegt-richtig', cell };
    if (this.selection?.source === 'board' && this.selection.cells.includes(cell)) return this.deselect();
    return this.select(selectCell(level, state, cell));
  }

  /**
   * Tipp auf die Ablage. `slot` ist die getroffene Mulde oder null für das Brett daneben.
   *
   * Ohne Auswahl im Bild schaltet ein Tipp die Auswahl des Holzbretts um. Sonst legt ein Tipp die Gruppe ab,
   * außer auf einer Murmel anderer Farbe: Dieser Tipp wechselt zum Holzbrett.
   */
  tapTray(slot: number | null): Outcome {
    const { level, state } = this;
    const selection = this.selection;
    // Die Super-Murmel wählt man für sich allein; ein zweiter Tipp legt sie wieder ab. Auch eine Gruppe im Bild in
    // anderer Farbe hält sie nicht auf: Wer auf sie tippt, meint sie (Till, 06.12.2026). Nur eine Gruppe ihrer Farbe
    // legt der Tipp ab, denn mitten in ihre Farbe tippt man zum Ablegen.
    const id = slot === null ? null : this.superAt(slot);
    if (
      slot !== null &&
      id !== null &&
      (!selection || selection.source === 'tray' || selection.color !== state.tray[slot])
    ) {
      return this.selectedSuper === id ? this.deselect() : this.selectSuper(id, slot);
    }
    // Mit gewählter Super-Murmel wechselt ein Tipp auf eine Mulde ohne Super-Murmel zum ganzen Holzbrett.
    if (this.selectedSuper !== null) return this.selectTray();
    if (!selection) {
      if (this.trayActive) return this.deselect();
      return state.tray.some((c) => c !== EMPTY) ? this.selectTray() : NOTHING;
    }
    const here = slot === null ? EMPTY : (state.tray[slot] ?? EMPTY);
    if (here !== EMPTY && here !== selection.color) return this.selectTray();
    return this.roll('ablage', selection, (s) => park(level, s, selection));
  }

  get trayActive(): boolean {
    return this.traySelected;
  }

  tapOutside(): Outcome {
    return this.selection || this.trayActive ? this.deselect() : NOTHING;
  }

  /**
   * Ändert die Zahl der Mulden auf dem Holzbrett. Größer geht immer: Die Murmeln bleiben, wo sie liegen, neue
   * Mulden kommen hinten dazu. Kleiner geht nur, solange alle Murmeln noch Platz haben; sie rücken dann zusammen.
   * Danach lässt sich nichts mehr zurücknehmen, denn frühere Stände hatten eine andere Brettgröße.
   */
  resizeTray(size: number): boolean {
    const old = this.state.tray;
    if (size === old.length) return true;
    const marbles = Array.from(old).filter((c) => c !== EMPTY);
    if (size < 1 || marbles.length > size) return false;
    const tray = new Int16Array(size).fill(EMPTY);
    if (size > old.length) tray.set(old);
    else tray.set(marbles);
    this.state = { cur: this.state.cur, tray };
    this.history = [];
    return true;
  }

  undo(): boolean {
    const previous = this.history.pop();
    if (!previous) return false;
    this.state = previous.state;
    this.jar = previous.jar;
    this.deselect();
    this.refreshSuper();
    return true;
  }

  private select(selection: Selection | null): Outcome {
    if (!selection) return NOTHING;
    this.selection = selection;
    this.traySelected = false;
    this.selectedSuper = null;
    return { type: 'gewählt', selection, hatLoch: hasFreeHole(this.level, this.state, selection.color) };
  }

  private selectTray(): Outcome {
    this.selection = null;
    this.traySelected = true;
    this.selectedSuper = null;
    return { type: 'ablage-gewählt' };
  }

  private deselect(): Outcome {
    this.selection = null;
    this.traySelected = false;
    this.selectedSuper = null;
    return { type: 'abgewählt' };
  }

  private roll(
    ziel: 'bild' | 'ablage',
    selection: Selection,
    move: (s: State) => ReturnType<typeof place>,
    keep = false,
  ): Outcome {
    const before = { state: cloneState(this.state), jar: cloneJar(this.jar) };
    const result = move(this.state);
    if (!result.ok) return { type: 'abgelehnt', reason: result.reason };
    this.history.push(before);
    if (this.history.length > 200) this.history.shift();
    const collected = result.exactFit && ziel === 'bild' ? this.collect(result.rolls) : [];
    this.selectedSuper = null;
    this.refreshSuper();
    // Was nicht mitrollen konnte, bleibt gewählt, im Bild nur sein größter zusammenhängender Teil (wie in der App).
    // Bei gewähltem Holzbrett bleibt dessen gemeinsame Auswahl für weitere Farben aktiv.
    const left = keep ? null : remainder(selection, result.rolls);
    const rest = left ? largestPart(this.level, left) : null;
    if (!keep) this.selection = rest;
    if (this.traySelected && !this.state.tray.some((c) => c !== EMPTY)) this.traySelected = false;
    return {
      type: 'gerollt',
      ziel,
      color: result.color,
      rolls: result.rolls,
      fertig: this.solved,
      rest,
      ...(result.exactFit ? { exactFit: true } : {}),
      ...(collected.length ? { collected } : {}),
    };
  }

  // ---------- Murmelglas und Super-Murmel ----------

  /** Die Mulden der Super-Murmeln, in der Reihenfolge von `jar.supers` */
  get superSlots(): (number | null)[] {
    return superSlots(this.jar, this.state.tray);
  }

  /** Die Super-Murmel in Mulde `slot`, wenn man sie dort sieht */
  private superAt(slot: number): number | null {
    const slots = this.superSlots;
    const i = this.jar.supers.findIndex((m, k) => slots[k] === slot && !this.supersInFlight.has(m.id));
    return i >= 0 ? this.jar.supers[i].id : null;
  }

  private selectSuper(id: number, slot: number): Outcome {
    const selection: Selection = { source: 'tray', color: this.state.tray[slot], slots: [slot] };
    this.selection = selection;
    this.traySelected = false;
    this.selectedSuper = id;
    return { type: 'gewählt', selection, hatLoch: hasFreeHole(this.level, this.state, selection.color) };
  }

  /**
   * Ist das Glas voll und liegt eine Murmel auf dem Holzbrett, wird sie zur Super-Murmel, und das Glas ist wieder
   * leer (seit 06.12.2026; Till: „später beim Abräumen am Ende des Levels gut helfen, weil ich dann zwei oder drei
   * Supermurmeln starten könnte“). Liegt keine Murmel auf dem Holz, wartet das volle Glas. Jede Super-Murmel braucht
   * eine eigene Murmel ihrer Farbe auf dem Holz; rollte die ins Bild, geht die Rolle an eine andere.
   */
  private refreshSuper(): void {
    const { jar, state } = this;
    if (jar.marbles.length >= JAR_CAPACITY && state.tray.some((c) => c !== EMPTY)) {
      jar.marbles = [];
      jar.supers.push({ id: jar.made, color: null });
      jar.made++;
    }
    const spare = new Map<number, number>();
    for (const c of state.tray) if (c !== EMPTY) spare.set(c, (spare.get(c) ?? 0) + 1);
    const homeless: number[] = [];
    jar.supers.forEach((m, i) => {
      if (m.color !== null && (spare.get(m.color) ?? 0) > 0) spare.set(m.color, (spare.get(m.color) ?? 0) - 1);
      else homeless.push(i);
    });
    for (const i of homeless) {
      const color = this.pickSuperColor(spare);
      jar.supers[i].color = color;
      if (color !== null) spare.set(color, (spare.get(color) ?? 0) - 1);
      if (jar.supers[i].id === this.selectedSuper) this.deselect();
    }
  }

  /**
   * Die Farbe für eine neue Super-Murmel: mitten in ihre Farbe passt sie erst ab drei Murmeln in einer Reihe; gibt
   * es keine, ab zwei, sonst irgendwo. Farben, die schon eine Super-Murmel haben, kommen erst dran, wenn keine andere
   * bleibt, damit man sie auseinanderhält. Beliebig, aber gleich bei gleichem Spielstand.
   */
  private pickSuperColor(spare: Map<number, number>): number | null {
    const free = colorRunsOf(this.state.tray).filter((r) => (spare.get(r.color) ?? 0) > 0);
    const taken = new Set(this.jar.supers.map((m) => m.color));
    const fresh = free.filter((r) => !taken.has(r.color));
    const runs = fresh.length ? fresh : free;
    if (!runs.length) return null;
    const filled = Array.from(this.state.tray).filter((c) => c !== EMPTY).length;
    const longest = Math.max(...runs.map((r) => r.count));
    const candidates = runs.filter((r) => r.count >= Math.min(3, longest));
    const rng = makeRng(this.jar.picks * 7919 + filled * 31 + this.level.cells.length);
    this.jar.picks++;
    return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))].color;
  }

  /**
   * Ein Treffer legt seine Murmeln ins Glas, in ihren Farben, bis es voll ist. Was nicht mehr hineinpasst, zählt
   * nicht für das nächste Glas.
   */
  private collect(rolls: readonly Roll[]): number[] {
    if (this.jar.marbles.length >= JAR_CAPACITY) return [];
    const added = rolls.map((r) => r.color).slice(0, JAR_CAPACITY - this.jar.marbles.length);
    this.jar.marbles.push(...added);
    return added;
  }

  /**
   * Die Super-Murmel rollt in das angetippte Loch und reißt alle Murmeln vom Holzbrett mit, die ein freies Loch ihrer
   * Farbe finden: jede Farbe in den Bereich, der dem angetippten Loch am nächsten liegt, und weiter, bis von ihr nichts
   * mehr auf dem Brett liegt oder kein Loch mehr frei ist. Andere Super-Murmeln bleiben liegen.
   */
  private superMove(hole: number): Outcome {
    const { level } = this;
    const index = this.jar.supers.findIndex((m) => m.id === this.selectedSuper);
    const slots = this.superSlots;
    const color = index >= 0 ? this.jar.supers[index].color : null;
    const slot = index >= 0 ? slots[index] : null;
    if (color === null || slot === null) return NOTHING;
    const before = { state: cloneState(this.state), jar: cloneJar(this.jar) };
    const others = new Set(slots.filter((s, k): s is number => k !== index && s !== null));
    const lead = place(level, this.state, { source: 'tray', color, slots: [slot] }, hole);
    if (!lead.ok) return NOTHING;
    const rolls: Roll[] = lead.rolls.map((r) => ({ ...r, travelColor: SUPER_MARBLE }));
    const x = hole % level.w;
    const y = Math.floor(hole / level.w);
    let moved = true;
    while (moved) {
      moved = false;
      const colors: number[] = [];
      for (const c of this.state.tray) if (c !== EMPTY && !colors.includes(c)) colors.push(c);
      for (const c of colors) {
        const mine: number[] = [];
        this.state.tray.forEach((t, k) => {
          if (t === c && !others.has(k)) mine.push(k);
        });
        if (!mine.length) continue;
        const free = level.cells.filter((i) => this.state.cur[i] === EMPTY && level.target[i] === c);
        const target = nearest(level, free, x, y, 1)[0];
        if (target === undefined) continue;
        const more = place(level, this.state, { source: 'tray', color: c, slots: mine }, target);
        if (!more.ok) continue;
        rolls.push(...more.rolls);
        moved = true;
      }
    }
    this.history.push(before);
    if (this.history.length > 200) this.history.shift();
    this.jar.supers.splice(index, 1);
    this.deselect();
    this.refreshSuper();
    return { type: 'gerollt', ziel: 'bild', color, rolls, fertig: this.solved, rest: null };
  }

  /**
   * Liegen auf dem Holzbrett nur noch Super-Murmeln und liegt im Bild alles richtig, bleiben nur ihre Löcher frei.
   * Dann dürfen sie von selbst hinein (Werkstatt-Job #30). Mitten im Spiel nicht.
   */
  get supersCanFinish(): boolean {
    const { level, state } = this;
    if (this.solved || level.cells.some((i) => isMisplaced(level, state.cur, i))) return false;
    const filled = new Set<number>();
    state.tray.forEach((c, k) => {
      if (c !== EMPTY) filled.add(k);
    });
    if (level.cells.filter((i) => state.cur[i] === EMPTY).length !== filled.size) return false;
    const slots = this.superSlots;
    const ready = this.jar.supers
      .map((m, i) => (this.supersInFlight.has(m.id) ? null : slots[i]))
      .filter((s): s is number => s !== null);
    return filled.size > 0 && ready.length === filled.size && ready.every((s) => filled.has(s));
  }

  /**
   * Die letzten Super-Murmeln rollen in die letzten Löcher, jede in eines ihrer Farbe. Yogi, 06.12.2026: „Wenn nur noch
   * Supermurmeln im Holz liegen, dann dürfen diese automatisch in die letzten Ziele laufen.“ Fehlt einer Farbe ihr
   * Loch, nimmt die Super-Murmel wie die letzte Murmel die Farbe des Lochs an, das übrig ist.
   */
  finishWithSupers(): Outcome {
    if (!this.supersCanFinish) return NOTHING;
    const { level } = this;
    const before = { state: cloneState(this.state), jar: cloneJar(this.jar) };
    const slots = this.superSlots;
    const mine = slots.filter((s): s is number => s !== null).map((slot) => ({ slot, color: this.state.tray[slot] }));
    const rolls: Roll[] = [];
    const go = (slot: number, color: number, hole: number): boolean => {
      const more = place(level, this.state, { source: 'tray', color, slots: [slot] }, hole);
      if (!more.ok) return false;
      rolls.push(...more.rolls.map((r) => ({ ...r, travelColor: SUPER_MARBLE })));
      return true;
    };
    const astray: number[] = [];
    for (const m of mine) {
      const hole = level.cells.find((i) => this.state.cur[i] === EMPTY && level.target[i] === m.color);
      if (hole === undefined || !go(m.slot, m.color, hole)) astray.push(m.slot);
    }
    for (const slot of astray) {
      const hole = level.cells.find((i) => this.state.cur[i] === EMPTY);
      if (hole === undefined) break;
      this.state.tray[slot] = level.target[hole];
      go(slot, level.target[hole], hole);
    }
    if (!rolls.length) {
      this.state = before.state;
      return NOTHING;
    }
    this.history.push(before);
    const used = new Set(mine.map((m) => m.slot));
    this.jar.supers = this.jar.supers.filter((_, i) => slots[i] === null || !used.has(slots[i] as number));
    this.deselect();
    this.refreshSuper();
    return { type: 'gerollt', ziel: 'bild', color: rolls[0].color, rolls, fertig: this.solved, rest: null };
  }
}
