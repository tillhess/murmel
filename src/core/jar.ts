import { EMPTY } from './level';

/**
 * Das Murmelglas am Holzbrett und die Super-Murmel, übernommen aus der App (Werkstatt-Job #26, Yogi, 05.12.2026).
 *
 * Wer eine Gruppe aus dem Bild so wählt, dass sie ihren freien Zielbereich genau füllt (Treffer, ab zwei Murmeln),
 * legt ihre Murmeln in ihren Farben ins Glas. Mit zehn Murmeln ist es voll; dann wird eine Murmel auf dem Holzbrett
 * zur Super-Murmel, und das Glas ist wieder leer. Schickt man sie in ein Loch ihrer Farbe, reißt sie die anderen
 * Murmeln vom Holzbrett mit, und jede sucht sich ein Loch ihrer Farbe. Yogi: Sie „erhöht den Reiz, aufs Ganze zu
 * blicken und nicht roboterartig Flächen abzumähen“.
 */
export interface MarbleJar {
  /** Farben der Murmeln im Glas, die älteste zuerst */
  marbles: number[];
  /** Die Super-Murmeln auf dem Holzbrett, die älteste zuerst */
  supers: SuperMarble[];
  /** Wie oft schon eine Farbe für eine Super-Murmel gewählt wurde; daraus wird die nächste Wahl */
  picks: number;
  /** Wie viele Super-Murmeln in diesem Bild schon entstanden sind; daraus kommt die Nummer der nächsten */
  made: number;
}

/** Eine Super-Murmel auf dem Holzbrett. Sie ist eine Murmel ihrer Farbe dort, mitten unter ihresgleichen. */
export interface SuperMarble {
  readonly id: number;
  /** Farbe der Murmel, die sie ist; null, solange keine Murmel auf dem Holz liegt, die es sein könnte */
  color: number | null;
}

/** Mit so vielen Murmeln ist das Glas voll (Yogi: „Mit 10 Murmeln muss das Glas voll sein“). */
export const JAR_CAPACITY = 10;

/**
 * Farbe, in der die Super-Murmel unterwegs zu sehen ist (`Roll.travelColor`): die Logo-Murmel, weiß mit drei
 * geschwungenen Bändern. Erst im Loch nimmt sie die Farbe an, für die sie dort liegt.
 */
export const SUPER_MARBLE = -2;

export const emptyJar = (): MarbleJar => ({ marbles: [], supers: [], picks: 0, made: 0 });

/** Nachsichtig gelesen: Was nicht passt, fällt auf ein leeres Glas zurück. */
export function readJar(raw: unknown): MarbleJar {
  if (!raw || typeof raw !== 'object') return emptyJar();
  const r = raw as Partial<MarbleJar>;
  const ints = (v: unknown): number[] => (Array.isArray(v) ? v.filter((n) => Number.isInteger(n)) : []);
  const supers = Array.isArray(r.supers)
    ? r.supers
        .filter((s): s is SuperMarble => !!s && Number.isInteger(s.id))
        .map((s) => ({ id: s.id, color: Number.isInteger(s.color) ? (s.color as number) : null }))
    : [];
  const made = Number.isInteger(r.made) ? (r.made as number) : supers.reduce((m, s) => Math.max(m, s.id + 1), 0);
  return { marbles: ints(r.marbles), supers, picks: Number.isInteger(r.picks) ? (r.picks as number) : 0, made };
}

export const cloneJar = (jar: MarbleJar): MarbleJar => ({
  marbles: [...jar.marbles],
  supers: jar.supers.map((s) => ({ ...s })),
  picks: jar.picks,
  made: jar.made,
});

/**
 * Reihen gleicher Farbe auf dem Holzbrett, in der Reihenfolge der Mulden. Wo die Mulden in eine zweite Reihe
 * umbrechen, hängt vom Bildschirm ab; das Spiel kennt ihn nicht und zählt über den Umbruch hinweg.
 */
export function colorRuns(tray: ArrayLike<number>): { color: number; start: number; count: number }[] {
  const runs: { color: number; start: number; count: number }[] = [];
  for (let i = 0; i < tray.length; i++) {
    const c = tray[i];
    if (c === EMPTY) continue;
    const last = runs[runs.length - 1];
    if (last && last.color === c && last.start + last.count === i) last.count++;
    else runs.push({ color: c, start: i, count: 1 });
  }
  return runs;
}

/**
 * Die Mulden der Super-Murmeln, in der Reihenfolge von `jar.supers`; null, wo eine noch auf eine Murmel auf dem Holz
 * wartet. Jede liegt mitten in einer Reihe ihrer Farbe. Yogi, 05.12.2026: „Die Supermurmel sollte sich immer inmitten
 * von Murmeln ihrer eigenen Farbe befinden auf dem Holz und nicht außen, sonst erkennt man nicht, zu welcher Farbe sie
 * selber gehört.“ Teilen sich mehrere eine Farbe, verteilen sie sich auf die längsten Reihen und dort gleichmäßig.
 */
export function superSlots(jar: MarbleJar, tray: ArrayLike<number>): (number | null)[] {
  const out: (number | null)[] = jar.supers.map(() => null);
  const runs = colorRuns(tray);
  const colors = [...new Set(jar.supers.map((s) => s.color).filter((c): c is number => c !== null))].sort(
    (a, b) => a - b,
  );
  for (const color of colors) {
    const mine = jar.supers.map((s, i) => (s.color === color ? i : -1)).filter((i) => i >= 0);
    const own = runs.filter((r) => r.color === color);
    if (!own.length) continue;
    // Jede Super-Murmel geht an die Reihe mit den meisten Murmeln je Super-Murmel, bei Gleichstand die frühere.
    const share = own.map(() => 0);
    for (const _ of mine) {
      let best = 0;
      let most = -1;
      own.forEach((run, r) => {
        if (run.count / (share[r] + 1) > most + 1e-12) {
          best = r;
          most = run.count / (share[r] + 1);
        }
      });
      share[best]++;
    }
    const places: number[] = [];
    own.forEach((run, r) => {
      for (let j = 0; j < share[r]; j++)
        places.push(run.start + Math.floor(((2 * j + 1) * run.count) / (2 * share[r])));
    });
    places.sort((a, b) => a - b);
    mine.forEach((i, k) => {
      if (k < places.length) out[i] = places[k];
    });
  }
  return out;
}
