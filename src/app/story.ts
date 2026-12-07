import { type MarbleStyle, marble } from '../art/marble';
import { makeRng, shuffle } from '../core/random';
import { type TextKey, t } from './i18n';
import { store } from './storage';

/**
 * Das Büchlein „Wie Murmelbild entstanden ist“, wie in der App (dort `StoryBook.swift` und `StoryBookView.swift`,
 * Werkstatt-Job #32; Yogi, 07.12.2026: „Dein Vorschlag mit dem Büchlein ist gut, gerne so und ohne Fotos“). Yogis Text
 * auf neun Seiten, über jedem Absatz ein kleines Murmelbild aus 12 × 12 Murmeln. Beim Aufschlagen einer Seite liegen
 * die Murmeln durcheinander und rollen an ihren Platz; bei „Bewegung reduzieren“ liegen sie gleich richtig. Das Buch
 * hängt unter dem letzten Thema an der Wand und geht nie von selbst auf.
 */

/** Ein kleines Bild aus Murmeln: je Zeile ein Zeichen je Murmel, jedes Zeichen eine Farbe. */
interface MarblePicture {
  rows: readonly string[];
  colors: Readonly<Record<string, string>>;
}

interface Page {
  lead: TextKey;
  rest: TextKey;
  picture: MarblePicture;
}

// Ruhige Farben aus den Motiven, wie auf den Kärtchen der Anleitung
const GROUND = '#ddd1b8'; // Papierton: die Murmeln rund um das Bild
const PAGE = '#fbf6ea'; // Buchseite
const LINES = '#b9ab92'; // Zeilen auf der Buchseite
const SPINE = '#5a4a3c'; // Buchrücken
const COVER = '#a5523a'; // Einband
const INK = '#2c3f86'; // dunkles Blau
const BLUE = '#3f78b5';
const CORAL = '#c8553d';
const YELLOW = '#e0b13a';
const GREEN = '#5c9a58';
const TEAL = '#35978a';
const VIOLET = '#7a5c9e';
const WOOD = '#b98a5a';
const FRAME = '#3b3640';
const SCREEN = '#e6ecee';
const SKY = '#a9c7de';

/** Umschlag: Kopfhörer über einem aufgeschlagenen Buch, das ganze Büchlein in einem Bild */
const COVER_PICTURE: MarblePicture = {
  rows: [
    '............',
    '...hhhhhh...',
    '..h......h..',
    '.h........h.',
    '.h........h.',
    'cc........cc',
    'cc........cc',
    '............',
    'wwwwwkkwwwww',
    'wlllwkkwlllw',
    'wwwwwkkwwwww',
    'eeeeeeeeeeee',
  ],
  colors: { '.': GROUND, h: INK, c: CORAL, w: PAGE, l: LINES, k: SPINE, e: COVER },
};

/** Die neun Seiten. Die Absätze sind Yogis, wie im Werkstatt-Job #32; der Dank ohne Audible (Yogi, 07.12.2026). */
const PAGES: readonly Page[] = [
  // Kopfhörer: Hörbücher statt Lesen
  {
    lead: 'story_1_lead',
    rest: 'story_1_rest',
    picture: {
      rows: [
        '............',
        '............',
        '....hhhh....',
        '..hh....hh..',
        '.h........h.',
        '.h........h.',
        '.h........h.',
        'cc........cc',
        'cc........cc',
        'cc........cc',
        'cc........cc',
        '............',
      ],
      colors: { '.': GROUND, h: INK, c: CORAL },
    },
  },
  // ein iPad, darauf ein kleines Murmelbild
  {
    lead: 'story_2_lead',
    rest: 'story_2_rest',
    picture: {
      rows: [
        '............',
        '............',
        'kkkkkkkkkkkk',
        'kssssssssssk',
        'ksbbsyysccsk',
        'ksbbsyysccsk',
        'kssssssssssk',
        'ksccsbbsyysk',
        'ksccsbbsyysk',
        'kssssssssssk',
        'kkkkkkkkkkkk',
        '............',
      ],
      colors: { '.': GROUND, k: FRAME, s: SCREEN, b: BLUE, y: YELLOW, c: CORAL },
    },
  },
  // Tills Murmelbahn: Holzschienen im Zickzack, zwei Murmeln unterwegs
  {
    lead: 'story_3_lead',
    rest: 'story_3_rest',
    picture: {
      rows: [
        '............',
        '.m..........',
        'hhhhhhhh....',
        '.......h....',
        '............',
        '....hhhhhhhh',
        '....h...n...',
        '............',
        'hhhhhhhh....',
        '.......h....',
        '............',
        '....hhhhhhhh',
      ],
      colors: { '.': GROUND, h: WOOD, m: BLUE, n: CORAL },
    },
  },
  // zwei Murmeln, eine große und eine kleine: zwei Generationen
  {
    lead: 'story_4_lead',
    rest: 'story_4_rest',
    picture: {
      rows: [
        '............',
        '............',
        '..aaaa......',
        '.awaaaa.....',
        '.aaaaaa.....',
        '.aaaaaa..bb.',
        '.aaaaaa.bwbb',
        '..aaaa..bbbb',
        '.........bb.',
        '............',
        '............',
        '............',
      ],
      colors: { '.': GROUND, a: BLUE, b: CORAL, w: PAGE },
    },
  },
  // bunte Murmeln, durcheinander
  {
    lead: 'story_5_lead',
    rest: 'story_5_rest',
    picture: {
      rows: [
        'rybgpbrygbpr',
        'gpryybgprbyg',
        'bygprgbyrpgb',
        'yrbgpybrgypr',
        'pgyrbrpygbry',
        'rbpgyybrpgyb',
        'gyrbpgrbyrpg',
        'bpygrbygpbrg',
        'yrgbpryrgbpy',
        'pbryggpbyrgb',
        'rgybprgyypbr',
        'ybprgbrpgyrp',
      ],
      colors: { r: CORAL, y: YELLOW, b: BLUE, g: GREEN, p: VIOLET },
    },
  },
  // der erste Entwurf: links schon ein Bild (Sonne über dem Wasser), rechts noch durcheinander
  {
    lead: 'story_6_lead',
    rest: 'story_6_rest',
    picture: {
      rows: [
        'ssssssybsbsy',
        'ssyyssbbsyss',
        'syyyysbsysbs',
        'syyyysysbbss',
        'ssyyssbsysyb',
        'sssssssbybss',
        'ssssssbysbsb',
        'bbbbbbsbbysb',
        'bbbbbbbsbybs',
        'bbbbbbybsbbs',
        'bbbbbbsbbsby',
        'bbbbbbbsybsb',
      ],
      colors: { s: SKY, y: YELLOW, b: BLUE },
    },
  },
  // Ordnung: ruhige Streifen, die Farbe für Farbe aufeinander folgen
  {
    lead: 'story_7_lead',
    rest: 'story_7_rest',
    picture: {
      rows: [
        'pppbbbtttggg',
        'ppbbbtttgggp',
        'pbbbtttgggpp',
        'bbbtttgggppp',
        'bbtttgggpppb',
        'btttgggpppbb',
        'tttgggpppbbb',
        'ttgggpppbbbt',
        'tgggpppbbbtt',
        'gggpppbbbttt',
        'ggpppbbbtttg',
        'gpppbbbtttgg',
      ],
      colors: { p: VIOLET, b: BLUE, t: TEAL, g: GREEN },
    },
  },
  // die gemeinsame Zeit: ein Herz
  {
    lead: 'story_8_lead',
    rest: 'story_8_rest',
    picture: {
      rows: [
        '............',
        '............',
        '..hh....hh..',
        '.hhhh..hhhh.',
        'hhhhhhhhhhhh',
        'hhhhhhhhhhhh',
        '.hhhhhhhhhh.',
        '..hhhhhhhh..',
        '...hhhhhh...',
        '....hhhh....',
        '.....hh.....',
        '............',
      ],
      colors: { '.': GROUND, h: CORAL },
    },
  },
  // ein aufgeschlagenes Buch: die Geschichten der Hörbücher
  {
    lead: 'story_9_lead',
    rest: 'story_9_rest',
    picture: {
      rows: [
        '............',
        '............',
        '.wwww..wwww.',
        'wwwwwkkwwwww',
        'wlllwkkwlllw',
        'wwwwwkkwwwww',
        'wlllwkkwlllw',
        'wwwwwkkwwwww',
        'wlllwkkwlllw',
        'wwwwwkkwwwww',
        'eeeeeeeeeeee',
        '............',
      ],
      colors: { '.': GROUND, w: PAGE, l: LINES, k: SPINE, e: COVER },
    },
  },
];

/** Umschlag und neun Seiten */
export const STORY_SHEETS = PAGES.length + 1;

// MARK: Die Murmeln rollen an ihren Platz (wie `StoryBook.Roll` in der App)

/** Halbmesser einer Murmel in Feldern, wie auf dem Spielbrett */
const RADIUS = 0.46;
/**
 * Bremsung beim Ausrollen, in Feldern je Sekunde²: gleichmäßig, wie Rollreibung auf Papier. Die weiteste Murmel
 * braucht damit 1,4 Sekunden.
 */
const DECELERATION = 15;

interface Marble {
  x: number;
  y: number;
  color: string;
}

/** Mittelpunkt und Farbe jeder Murmel, in Feldern (die Murmel oben links liegt bei 0,5 | 0,5) */
function marblesOf(picture: MarblePicture): Marble[] {
  return picture.rows.flatMap((row, y) =>
    [...row].map((c, x) => ({ x: x + 0.5, y: y + 0.5, color: picture.colors[c] ?? '#8a8f9c' })),
  );
}

/** Eine Murmel auf dem Weg an ihren Platz: gerade, mit gleichmäßig abnehmendem Tempo, bis sie ruht. */
interface Roll {
  color: string;
  from: Marble;
  to: Marble;
  distance: number;
  /** Zeit bis zur Ruhe, aus s = a·T²/2 */
  duration: number;
}

/** Wo die Murmel zur Zeit `t` (Sekunden) liegt und wie weit sie schon gerollt ist */
function rollState(roll: Roll, t: number): { x: number; y: number; rolled: number } {
  const T = roll.duration;
  if (T <= 0 || t >= T) return { x: roll.to.x, y: roll.to.y, rolled: roll.distance };
  const u = Math.max(0, t) / T;
  // s(t) = d·(1 − (1 − t/T)²): Anfangstempo 2d/T, gleichmäßig gebremst bis 0
  const s = roll.distance * (1 - (1 - u) * (1 - u));
  const k = s / roll.distance;
  return { x: roll.from.x + (roll.to.x - roll.from.x) * k, y: roll.from.y + (roll.to.y - roll.from.y) * k, rolled: s };
}

/** Die Murmeln eines Bildes, durcheinander: Jede beginnt auf dem Platz einer anderen. Gleiche Saat, gleiche Unordnung. */
function rollsOf(picture: MarblePicture, seed: number): Roll[] {
  const marbles = marblesOf(picture);
  const starts = shuffle(makeRng(seed), marbles.slice());
  return marbles.map((to, k) => {
    const from = starts[k];
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    return { color: to.color, from, to, distance, duration: Math.sqrt((2 * distance) / DECELERATION) };
  });
}

/** Zeichnet das Bild zur Zeit `t`; ohne `rolls` liegt alles an seinem Platz. `cell` Bildpunkte je Feld. */
function drawPicture(
  x: CanvasRenderingContext2D,
  picture: MarblePicture,
  rolls: Roll[] | null,
  t: number,
  cell: number,
  style: MarbleStyle,
): void {
  x.clearRect(0, 0, x.canvas.width, x.canvas.height);
  const r = RADIUS * cell;
  if (!rolls) {
    for (const m of marblesOf(picture)) marble(x, m.x * cell, m.y * cell, r, m.color, 0, style);
    return;
  }
  // Ruhende Murmeln zuerst, rollende darüber: Was noch unterwegs ist, liegt obenauf.
  const ordered = rolls
    .slice()
    .sort((a, b) => Number(a.duration > t) - Number(b.duration > t) || a.duration - b.duration);
  for (const roll of ordered) {
    const at = rollState(roll, t);
    // Sie rollt, ohne zu gleiten: Drehung = Weg / Halbmesser
    marble(x, at.x * cell, at.y * cell, r, roll.color, at.rolled / RADIUS, style);
  }
}

const marbleStyle = (): MarbleStyle => store.marbles ?? 'glas';

/** Der Umschlag als Bild für den Druck an der Wand */
export function drawStoryCover(canvas: HTMLCanvasElement): void {
  canvas.width = canvas.height = 480;
  const x = canvas.getContext('2d') as CanvasRenderingContext2D;
  drawPicture(x, COVER_PICTURE, null, 0, 40, marbleStyle());
}

const pictureOf = (sheet: number): MarblePicture => (sheet === 0 ? COVER_PICTURE : PAGES[sheet - 1].picture);

/**
 * Das Blatt über der Wand. Umgeblättert wird mit einem Wisch, einem Tipp an den Rand (rechts weiter, links zurück)
 * oder mit den Pfeiltasten; ein Tipp neben das Blatt, das Kreuz oder Escape schließt es.
 */
export class StoryBook {
  private sheet = 0;
  private frame = 0;
  private readonly reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly paper: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly words: HTMLElement;
  private readonly dots: HTMLElement;
  private readonly closeButton: HTMLButtonElement;

  constructor(private readonly dialog: HTMLDialogElement) {
    dialog.replaceChildren();
    this.paper = document.createElement('div');
    this.paper.className = 'story-paper';
    this.closeButton = document.createElement('button');
    this.closeButton.type = 'button';
    this.closeButton.className = 'story-close';
    this.closeButton.textContent = '×';
    this.closeButton.addEventListener('click', (e) => {
      e.stopPropagation();
      dialog.close();
    });
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'story-picture';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.words = document.createElement('div');
    this.words.className = 'story-words';
    this.words.setAttribute('aria-live', 'polite');
    this.dots = document.createElement('div');
    this.dots.className = 'story-dots';
    this.dots.setAttribute('role', 'img');
    this.paper.append(this.closeButton, this.canvas, this.words, this.dots);
    dialog.append(this.paper);

    // ein Tipp neben das Blatt schließt; ein Tipp an den Rand blättert, wie bei einem Buch
    dialog.addEventListener('click', (e) => {
      if (!this.paper.contains(e.target as Node)) {
        dialog.close();
        return;
      }
      const box = this.paper.getBoundingClientRect();
      const u = (e.clientX - box.left) / box.width;
      if (u > 0.62) this.turn(1);
      else if (u < 0.38) this.turn(-1);
    });
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') this.turn(1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') this.turn(-1);
      else return;
      e.preventDefault();
    });
    let startX: number | null = null;
    this.paper.addEventListener('pointerdown', (e) => {
      startX = e.clientX;
    });
    this.paper.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) < 40) return;
      // Ein Wisch blättert; der Klick, der ihm folgt, soll nicht noch einmal blättern.
      this.turn(dx < 0 ? 1 : -1);
      this.dialog.addEventListener('click', (c) => c.stopImmediatePropagation(), { capture: true, once: true });
    });
    dialog.addEventListener('close', () => cancelAnimationFrame(this.frame));
  }

  open(): void {
    this.sheet = 0;
    this.dialog.setAttribute('aria-label', t('story_title'));
    this.closeButton.setAttribute('aria-label', t('story_close'));
    if (!this.dialog.open) this.dialog.showModal();
    this.show();
  }

  private turn(step: number): void {
    const next = this.sheet + step;
    if (next < 0 || next >= STORY_SHEETS) return;
    this.sheet = next;
    this.show();
  }

  private show(): void {
    this.words.replaceChildren(this.sheet === 0 ? this.coverWords() : this.pageWords(PAGES[this.sheet - 1]));
    this.words.scrollTop = 0;
    this.dots.replaceChildren(
      ...Array.from({ length: STORY_SHEETS }, (_, k) => {
        const dot = document.createElement('span');
        if (k === this.sheet) dot.className = 'on';
        return dot;
      }),
    );
    this.dots.setAttribute('aria-label', t('story_page', { n: String(this.sheet + 1), total: String(STORY_SHEETS) }));
    this.roll();
  }

  /** Die Murmeln der aufgeschlagenen Seite rollen an ihren Platz; ruhen alle, wird nicht mehr gezeichnet. */
  private roll(): void {
    cancelAnimationFrame(this.frame);
    const picture = pictureOf(this.sheet);
    const side = this.canvas.clientWidth || 240;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = this.canvas.height = Math.round(side * dpr);
    const x = this.canvas.getContext('2d') as CanvasRenderingContext2D;
    const cell = this.canvas.width / picture.rows.length;
    const style = marbleStyle();
    if (this.reduceMotion) {
      drawPicture(x, picture, null, 0, cell, style);
      return;
    }
    const rolls = rollsOf(picture, this.sheet + 1);
    const end = Math.max(...rolls.map((r) => r.duration));
    const start = performance.now();
    const frame = (now: number): void => {
      const t = (now - start) / 1000;
      drawPicture(x, picture, t < end ? rolls : null, t, cell, style);
      if (t < end) this.frame = requestAnimationFrame(frame);
    };
    this.frame = requestAnimationFrame(frame);
  }

  /** Umschlag: Titel, wer erzählt, und wie man blättert */
  private coverWords(): HTMLElement {
    const box = document.createElement('div');
    box.className = 'story-cover';
    const title = document.createElement('h2');
    title.textContent = t('story_title');
    const by = document.createElement('p');
    by.className = 'story-by';
    by.textContent = t('story_by');
    const hint = document.createElement('p');
    hint.className = 'story-turn';
    hint.textContent = t('story_turn');
    box.append(title, by, hint);
    return box;
  }

  /** Eine Seite: der erste Satz groß und kursiv, der Rest darunter */
  private pageWords(page: Page): HTMLElement {
    const box = document.createElement('div');
    const lead = document.createElement('p');
    lead.className = 'story-lead';
    lead.textContent = t(page.lead);
    box.append(lead);
    for (const part of t(page.rest).split('\n\n')) {
      const rest = document.createElement('p');
      rest.className = 'story-rest';
      rest.textContent = part;
      box.append(rest);
    }
    return box;
  }
}
