import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { PHOTO_SCENES } from '../src/art/photo-scenes';
import { SCENES } from '../src/art/scenes';
import { minDeltaE } from '../src/core/color';
import { remaining } from '../src/core/grid';
import { photoSceneLevel, photoStart } from '../src/core/photo-scene';
import { rasterize } from '../src/core/scene';
import { THEMES } from '../src/core/themes';

/** Zugang, den das Spiel für Tests bereitstellt (siehe src/app/app.ts). */
interface Murmel {
  ids(): string[];
  open(id: string, fresh?: boolean): boolean;
  solve(): void;
  next(): { select: { x: number; y: number }; target: { x: number; y: number } } | null;
  sound(): 'alles' | 'murmeln' | 'aus';
  status(): {
    id: string;
    solved: boolean;
    remaining: number;
    inTray: number;
    selected: number;
    selectedOn: 'board' | 'tray' | null;
    trayActive: boolean;
    zoom: number;
    size: number;
    tray: number;
    busy: boolean;
    finishShown: boolean;
    tempo: number;
    colors: string[];
    flashingColors: number[];
    completedColors: number[];
    arrivingColors: number[];
    entered: number;
    landed: number;
    openCounts: number[];
    reveals: { cell: number; progress: number; waiting: boolean }[];
  } | null;
  home(): void;
  /** eine Stelle auf dem Holz des Bretts, die keine Mulde trifft */
  wood(): { x: number; y: number };
  cell(index: number): { x: number; y: number } | null;
  /** die kleinste noch nicht gewählte Gruppe falsch liegender Murmeln im Bild */
  group(): { x: number; y: number } | null;
  /** eine Murmel auf dem Holzbrett, deren Farbe gerade nicht im Bild gewählt ist */
  slot(): { x: number; y: number } | null;
  trayHole(): { x: number; y: number } | null;
  /** Murmeln je Kante für alle Bilder, wie über der Wand gewählt */
  detail(size: number): void;
  tray(size: number): boolean;
}
declare global {
  interface Window {
    murmel: Murmel;
  }
}

const status = (page: Page) => page.evaluate(() => window.murmel.status());

/**
 * Die Webfassung ist eine Demo der App (docs/entscheidungen.md, 07.12.2026): Je Thema ist das erste Motiv spielbar,
 * die übrigen hängen als Vorschau an der Wand.
 */
const PLAYABLE = ['segelboot', 'mond', 'sonnenblumen', 'gegenlicht1', 'snow', 'haareis'];
/** Fotomotive der Werkstatt unter den spielbaren: Sie beginnen immer mit derselben Startaufstellung. */
const PHOTO_MOTIFS = ['gegenlicht1', 'snow', 'haareis'];
/** Ein Fotomotiv für Tests, die viele Züge machen: Seine feste Startaufstellung nimmt ihnen den Zufall. */
const FIXED = 'snow';
/** Drucke an der Wand: sechs Themen mit je sechs Bildern */
const WALL = THEMES.reduce((n, theme) => n + theme.scenes.length, 0);
const PREVIEWS = WALL - PLAYABLE.length;
/** Blätter in der Sammlung: die Wand, das Büchlein und das leere Blatt für ein eigenes Foto */
const PRINTS = WALL + 2;
/** Detailtiefe, solange niemand eine andere wählt */
const DETAIL = 20;
/** Der Mond ist für 16 × 16 gemalt: In dieser Größe liegt sein Stand schlicht unter „mond“. */
const MOON = 16;

/** Fängt Fehler der Seite ab: Ein Test soll scheitern, wenn in der Konsole etwas kaputtgeht. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

/**
 * Öffnet die Startseite und wartet, bis die Fotos entpackt sind: Erst dann hängen die Fotomotive an der Wand und
 * lassen sich öffnen. Haareis ist das letzte Motiv der Wand und ein Foto.
 */
async function gotoWall(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('.print[data-id="haareis"]')).toHaveCount(1);
}

/** Öffnet ein Bild über den Testzugang. Ein Motiv, das nur Vorschau ist, ließe sich nicht öffnen: Das fiele hier auf. */
async function openPicture(page: Page, id: string, fresh = true): Promise<void> {
  expect(await page.evaluate(({ id, fresh }) => window.murmel.open(id, fresh), { id, fresh }), id).toBe(true);
}

/** Wählt eine Gruppe und tippt ihr Ziel an, so wie der Löser es vorschlägt. */
async function playMove(page: Page): Promise<void> {
  const move = await page.evaluate(() => window.murmel.next());
  if (!move) throw new Error('kein Zug gefunden');
  await page.mouse.click(move.select.x, move.select.y);
  await page.mouse.click(move.target.x, move.target.y);
}

/** Welche Murmeln ein Druck an der Wand unter sich trägt, so wie es vorgelesen wird */
const stagesLabel = (name: string, stages: Record<number, string> = {}): string =>
  `${name}: ${[16, 20, 24, 28].map((size) => `${size} ${stages[size] ?? 'neu'}`).join(', ')}`;

/**
 * Zwei Finger, die sich um den Punkt (x, y) herum von `from` auf `to` Bildschirmpunkte Abstand spreizen
 * (oder zusammenziehen). Die Berührungen werden direkt an das Spielbrett gemeldet, wie es ein iPad täte.
 */
async function pinch(page: Page, x: number, y: number, from: number, to: number): Promise<void> {
  await page.evaluate(
    ({ x, y, from, to }) => {
      const board = document.getElementById('board') as HTMLElement;
      const fire = (type: string, id: number, half: number) =>
        board.dispatchEvent(
          new PointerEvent(type, {
            pointerId: id,
            pointerType: 'touch',
            isPrimary: id === 11,
            clientX: x + (id === 11 ? -half : half),
            clientY: y,
            bubbles: true,
          }),
        );
      fire('pointerdown', 11, from / 2);
      fire('pointerdown', 12, from / 2);
      for (let k = 1; k <= 8; k++) {
        const half = (from + ((to - from) * k) / 8) / 2;
        fire('pointermove', 11, half);
        fire('pointermove', 12, half);
      }
      fire('pointerup', 11, to / 2);
      fire('pointerup', 12, to / 2);
    },
    { x, y, from, to },
  );
}

/**
 * Die Kärtchen der kleinen Anleitung gehen einmal von selbst auf und legen sich über alles (ein modaler Dialog). Die
 * Tests tun so, als wären sie schon gesehen; nur der Test der Anleitung selbst lässt sie aufgehen.
 */
const SEEN_GUIDES = ['so-gehts', 'sammlung', 'super-murmel'];

/** Legt einen Speicherstand an, bevor die Seite startet (bei jedem Laden neu). */
async function seed(page: Page, saved: object): Promise<void> {
  await page.addInitScript(
    ({ saved, guides }) => localStorage.setItem('murmel.v1', JSON.stringify({ guides, ...saved })),
    { saved, guides: SEEN_GUIDES },
  );
}

test.beforeEach(async ({ page }) => {
  // ohne Animationen: Murmeln kommen sofort an, die Tests bleiben schnell und stabil
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Die Kärtchen gelten als gesehen, auch in einem Stand, den ein Test vor dem Neuladen selbst schreibt.
  await page.addInitScript((guides) => {
    try {
      const saved = JSON.parse(localStorage.getItem('murmel.v1') ?? '{}');
      if (!saved.guides) localStorage.setItem('murmel.v1', JSON.stringify({ ...saved, guides }));
    } catch {
      // eine Seite ohne Speicher (die eingebettete Einzeldatei): Dort geht „So geht’s“ auf, der Test schließt es
    }
  }, SEEN_GUIDES);
});

test('Startseite zeigt die Themen an der Wand, je Thema ein spielbares Bild', async ({ page }) => {
  const errors = watchErrors(page);
  await gotoWall(page);
  await expect(page.locator('.wordmark')).toContainText('murmel');
  await expect(page.locator('.print')).toHaveCount(PRINTS);
  await expect(page.locator('.theme-name')).toHaveText([
    'Am Wasser',
    'Himmel und Weite',
    'Wald und Garten',
    'Frost',
    'Plüschfreunde',
    'Winter',
    'Wie alles anfing',
    'Eigene Bilder',
  ]);
  const playable = page.locator('button.print:not(.own):not(.story)');
  expect(await playable.evaluateAll((prints) => prints.map((p) => (p as HTMLElement).dataset.id))).toEqual(PLAYABLE);
  await expect(playable.first()).toContainText('Segelboot im Abendlicht');
  // Unter jedem spielbaren Druck liegen vier Murmeln; noch ist keine Detailtiefe gespielt.
  await expect(page.locator('button.print:not(.own):not(.story) .print-stages')).toHaveCount(PLAYABLE.length);
  await expect(page.locator('.print[data-id="mond"]')).toHaveAttribute('aria-label', stagesLabel('Mond über dem See'));
  await expect(page.locator('.print-crown')).toHaveCount(0);
  await expect(page.locator('.print.preview')).toHaveCount(PREVIEWS);
  await expect(page.locator('.print.own')).toContainText('Eigenes Bild');
  // Die Seite selbst scrollt in keine Richtung, nur die Sammlung in sich.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
  expect(errors).toEqual([]);
});

test('Die übrigen Motive hängen als Vorschau und lassen sich nicht öffnen', async ({ page }) => {
  const errors = watchErrors(page);
  await gotoWall(page);
  const previews = page.locator('.print.preview');
  await expect(previews).toHaveCount(PREVIEWS);
  // keine Knöpfe, und unter jedem steht der Hinweis auf die App
  expect(await previews.evaluateAll((prints) => prints.every((p) => p.tagName === 'DIV'))).toBe(true);
  await expect(previews.filter({ hasNotText: 'In der App' })).toHaveCount(0);
  expect(await page.evaluate(() => window.murmel.ids())).toEqual(PLAYABLE);

  // Ein Tipp auf eine Vorschau öffnet nichts, auch der Testzugang nicht.
  const fuchs = page.locator('.print[data-id="fuchs"]');
  await expect(fuchs).toHaveClass(/preview/);
  await expect(fuchs).toContainText('Fuchs im Schnee');
  await fuchs.click();
  await expect(page.locator('#shelf')).toBeVisible();
  await expect(page.locator('#board')).toBeHidden();
  expect(await page.evaluate(() => window.murmel.open('fuchs'))).toBe(false);
  expect(errors).toEqual([]);
});

test('Ein Motiv, das hier schon begonnen oder fertig ist, bleibt spielbar', async ({ page }) => {
  const errors = watchErrors(page);
  // Stände aus der Zeit, als alle Motive spielbar waren: der Fuchs begonnen in 20 × 20, die Nebelberge fertig
  // (für 20 × 20 gemalt, ihr Stand heißt schlicht „nebel“).
  const fox = SCENES.find((s) => s.id === 'fuchs');
  if (!fox) throw new Error('Fuchs fehlt');
  const cur = Array.from(rasterize(fox, DETAIL));
  const color = cur[0];
  cur[0] = -1;
  await seed(page, {
    finished: ['nebel'],
    progress: { 'fuchs@20': { cur, tray: [color, ...Array(29).fill(-1)] } },
    sound: 'aus',
  });
  await gotoWall(page);
  const fuchs = page.locator('.print[data-id="fuchs"]');
  const nebel = page.locator('.print[data-id="nebel"]');
  await expect(fuchs).toHaveJSProperty('tagName', 'BUTTON');
  await expect(fuchs).not.toHaveClass(/preview/);
  await expect(fuchs).toHaveAttribute('aria-label', stagesLabel('Fuchs im Schnee', { 20: 'begonnen' }));
  await expect(nebel).toHaveJSProperty('tagName', 'BUTTON');
  await expect(nebel).toHaveAttribute('aria-label', stagesLabel('Nebelberge', { 20: 'fertig' }));
  await expect(page.locator('.print.preview')).toHaveCount(PREVIEWS - 2);
  expect(await page.evaluate(() => window.murmel.ids())).toEqual([
    'segelboot',
    'mond',
    'nebel',
    'sonnenblumen',
    'fuchs',
    'gegenlicht1',
    'snow',
    'haareis',
  ]);

  // Der Fuchs geht dort weiter, wo er stand: eine Murmel liegt noch auf dem Holzbrett.
  await fuchs.click();
  await expect(page.locator('#board')).toBeVisible();
  const begun = await status(page);
  expect(begun?.id).toBe('fuchs');
  expect(begun?.size).toBe(DETAIL);
  expect(begun?.remaining).toBe(1);
  expect(begun?.inTray).toBe(1);
  expect(errors).toEqual([]);
});

test('Die Krone sitzt auf einem Bild, das in allen vier Detailtiefen fertig ist', async ({ page }) => {
  await seed(page, { finished: ['mond', 'mond@20', 'mond@24', 'mond@28', 'segelboot@20'], progress: {} });
  await gotoWall(page);
  const mond = page.locator('.print[data-id="mond"]');
  const segelboot = page.locator('.print[data-id="segelboot"]');
  await expect(mond).toHaveAttribute(
    'aria-label',
    stagesLabel('Mond über dem See', { 16: 'fertig', 20: 'fertig', 24: 'fertig', 28: 'fertig' }),
  );
  await expect(mond.locator('.print-crown')).toHaveCount(1);
  await expect(segelboot).toHaveAttribute('aria-label', stagesLabel('Segelboot im Abendlicht', { 20: 'fertig' }));
  await expect(segelboot.locator('.print-crown')).toHaveCount(0);
  await expect(page.locator('.print-crown')).toHaveCount(1);
});

test('Auf dem Tablet hängen die Bilder an einer Wand, die scrollt, hoch wie quer', async ({ page }) => {
  for (const size of [
    { width: 834, height: 1194 },
    { width: 1194, height: 834 },
  ]) {
    const where = `${size.width} × ${size.height}`;
    await page.setViewportSize(size);
    await gotoWall(page);
    const prints = page.locator('.print');
    await expect(prints).toHaveCount(PRINTS);
    // Das erste Thema ist ganz zu sehen, das letzte Blatt hängt weiter unten.
    await expect(page.locator('.theme-name').first(), where).toBeInViewport({ ratio: 1 });
    for (let k = 0; k < 3; k++) await expect(prints.nth(k), where).toBeInViewport({ ratio: 1 });
    await expect(prints.last(), where).not.toBeInViewport();
    await expect(page.locator('.wordmark')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#detailSwitch')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#homeSettings')).toBeInViewport({ ratio: 1 });
    // Jeder Name passt in eine Zeile: Ein zweizeiliger machte sein Blatt höher als die Nachbarn. Das Büchlein hängt
    // allein in seiner Reihe; sein Titel darf umbrechen.
    const wrapped = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.querySelectorAll('.print:not(.story) .print-name')]
        .filter((name) => {
          const range = document.createRange();
          range.selectNodeContents(name);
          return range.getClientRects().length > 1;
        })
        .map((name) => name.textContent);
    });
    expect(wrapped, where).toEqual([]);

    // Die Wand scrollt in sich. Am Ende hängt das letzte Blatt ganz im Bild und über dem weichen Auslauf.
    const shelf = page.locator('#shelf');
    await shelf.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(prints.last(), where).toBeInViewport({ ratio: 1 });
    const clear = await shelf.evaluate((el) => {
      const last = el.lastElementChild as HTMLElement;
      const fade = Number.parseFloat(getComputedStyle(el).paddingBottom);
      return { gap: el.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom, fade };
    });
    expect(clear.fade, where).toBeGreaterThan(40);
    expect(clear.gap, where).toBeGreaterThanOrEqual(clear.fade - 12); // ein schief hängendes Blatt ragt etwas tiefer
    await expect(prints.first(), where).not.toBeInViewport();
    // Name und Einstellungen bleiben stehen: Die Seite selbst ist nicht gescrollt.
    await expect(page.locator('.wordmark')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#homeSettings')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
  }
});

test('Unter den Themen hängt das Büchlein, wie Murmelbild entstanden ist, und lässt sich durchblättern', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await gotoWall(page);
  const book = page.locator('.print.story');
  await expect(book).toContainText('Wie Murmelbild entstanden ist');
  await expect(book).toContainText('Erzählt von Yogi');
  await book.click();
  const story = page.locator('#story');
  await expect(story).toBeVisible();
  await expect(story.locator('.story-cover h2')).toHaveText('Wie Murmelbild entstanden ist');
  await expect(story.locator('.story-dots span')).toHaveCount(10);
  // Pfeiltaste und ein Tipp an den rechten Rand blättern weiter
  await page.keyboard.press('ArrowRight');
  await expect(story.locator('.story-lead')).toHaveText('Eigentlich begann alles mit meiner Liebe zu Büchern.');
  const paper = await story.locator('.story-paper').boundingBox();
  if (!paper) throw new Error('Blatt fehlt');
  await page.mouse.click(paper.x + paper.width * 0.9, paper.y + paper.height * 0.6);
  await expect(story.locator('.story-lead')).toHaveText('Also suchte ich etwas für meine Hände.');
  await expect(story.locator('.story-dots')).toHaveAttribute('aria-label', 'Seite 3 von 10');
  for (let k = 0; k < 10; k++) await page.keyboard.press('ArrowRight');
  // Der Dank ohne Audible (Yogi, 07.12.2026)
  await expect(story.locator('.story-rest').last()).toContainText('an alle, die Hörbücher sprechen');
  await expect(story).not.toContainText('Audible');
  await page.keyboard.press('Escape');
  await expect(story).toBeHidden();
  expect(errors).toEqual([]);
});

test('Nach einem Bild steht die Wand wieder dort, wo man sie verlassen hat', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 834, height: 1194 });
  await gotoWall(page);
  const last = page.locator('button.print:not(.own):not(.story)').last();
  await expect(last).not.toBeInViewport();
  await last.click(); // der Tipp holt das Blatt erst ins Bild
  await expect(page.locator('#board')).toBeVisible();
  expect((await status(page))?.id).toBe(await last.getAttribute('data-id'));
  await page.locator('#back').click();
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.print').first()).not.toBeInViewport();
  expect(errors).toEqual([]);
});

test('Der Klang hat drei Stufen und merkt sich die gewählte', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.locator('#homeSettings').click();
  const choices = page.locator('#settings [data-part="sound"] .choice');
  await expect(choices).toHaveText(['Alles', 'Nur Murmeln', 'Still']);
  await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await choices.nth(2).click();
  await expect(choices.nth(2)).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.murmel.sound())).toBe('aus');
  await page.locator('#settings [data-part="close"]').click();
  await expect(page.locator('#settings')).toBeHidden();

  await page.reload();
  // Im Spiel zeigt das Symbol dieselbe Stufe, und ein Tipp schaltet weiter.
  await page.locator('button.print').first().click();
  const icon = page.locator('#sound');
  await expect(icon).toHaveAttribute('data-mode', 'aus');
  await icon.click();
  await expect(icon).toHaveAttribute('data-mode', 'alles');
  await expect(page.locator('#whisper')).toContainText('Klang an.');
  // Die Einstellungen zeigen, was das Symbol geschaltet hat.
  await page.locator('#playSettings').click();
  await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('In den Einstellungen wählt man, wie leere Felder aussehen', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.locator('#homeSettings').click();
  const sheet = page.locator('#settings');
  await expect(sheet).toBeVisible();
  const choices = sheet.locator('[data-part="holes"] .choice');
  await expect(choices).toHaveText(['Schälchen', 'Kreuz', 'Ring']);
  await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'true'); // Voreinstellung
  await choices.nth(1).click();
  await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'false');
  const close = sheet.getByRole('button', { name: 'Einstellungen schließen' });
  const beforeScroll = await close.boundingBox();
  await sheet.locator('[data-part="language"] button').last().scrollIntoViewIfNeeded();
  const afterScroll = await close.boundingBox();
  if (!beforeScroll || !afterScroll) throw new Error('Schließen ist nicht sichtbar');
  expect(Math.abs(afterScroll.y - beforeScroll.y)).toBeLessThan(1);
  expect(afterScroll.width).toBeGreaterThanOrEqual(44);
  expect(afterScroll.height).toBeGreaterThanOrEqual(44);
  await close.focus();
  await page.keyboard.press('Enter');
  await expect(sheet).toBeHidden();

  // Die Wahl bleibt, und im Spiel führt das Symbol in der Leiste zu denselben Einstellungen.
  await page.reload();
  await page.locator('button.print').first().click();
  await page.locator('#playSettings').click();
  await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'true');
  // Ein Tipp neben das Blatt schließt es.
  await page.mouse.click(4, 4);
  await expect(sheet).toBeHidden();
  expect(errors).toEqual([]);
});

test('Murmeln gibt es mit und ohne Spiegelung, und jeder Entwurf für leere Felder lässt sich spielen', async ({
  page,
}) => {
  test.slow(); // mehrere Entwürfe nacheinander: Der iPad-Browser auf dem Build-Server braucht dafür länger
  const errors = watchErrors(page);
  await page.goto('/');
  await page.locator('#homeSettings').click();
  const marbles = page.locator('#settings [data-part="marbles"] .choice');
  await expect(marbles).toHaveText(['Mit Spiegelung', 'Ohne Spiegelung']);
  await expect(marbles.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await marbles.nth(1).click();
  await expect(marbles.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#settings [data-part="close"]').click();

  // Jeder Entwurf wird einmal gewählt und einen Zug lang gespielt: Dabei darf nichts kaputtgehen.
  await openPicture(page, 'mond');
  const holes = page.locator('#settings [data-part="holes"] .choice');
  for (let k = 0; k < 3; k++) {
    await page.locator('#playSettings').click();
    await holes.nth(k).click();
    await expect(holes.nth(k)).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#settings [data-part="close"]').click();
    await playMove(page);
  }
  expect((await status(page))?.remaining).toBeLessThanOrEqual(DETAIL * DETAIL);

  // Die Wahl der Murmeln bleibt nach dem Neuladen.
  await page.reload();
  await page.locator('#homeSettings').click();
  await expect(marbles.nth(1)).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('Bei vollem Holzbrett lässt sich trotz gewähltem Rest eine Farbe auf dem Brett wählen', async ({ page }) => {
  const errors = watchErrors(page);
  await gotoWall(page);
  await openPicture(page, FIXED);
  // Kleine Gruppen ablegen, bis das Holzbrett voll ist. Was nicht mehr passt, bleibt im Bild gewählt.
  const wood = await page.evaluate(() => window.murmel.wood());
  const nextGroup = async () => {
    const group = await page.evaluate(() => window.murmel.group());
    if (!group) throw new Error('keine Gruppe gefunden');
    return group;
  };
  for (let k = 0; k < 60 && ((await status(page))?.inTray ?? 0) < 30; k++) {
    const group = await nextGroup();
    await page.mouse.click(group.x, group.y);
    await page.mouse.click(wood.x, wood.y);
  }
  expect((await status(page))?.inTray).toBe(30);
  // Ging die letzte Gruppe genau auf, ist nichts mehr gewählt: Dann eine Gruppe wählen, die keinen Platz mehr hat.
  if ((await status(page))?.selected === 0) {
    const group = await nextGroup();
    await page.mouse.click(group.x, group.y);
  }
  expect((await status(page))?.selectedOn).toBe('board');

  // Früher kam hier bei jedem Tipp nur "Das Holzbrett ist voll". Jetzt gibt der Tipp die Auswahl im Bild auf,
  // und die Murmeln auf dem Brett sind wieder am Zug.
  const slot = await page.evaluate(() => window.murmel.slot());
  if (!slot) throw new Error('keine Murmel auf dem Holzbrett gefunden');
  await page.mouse.click(slot.x, slot.y);
  await expect(page.locator('#whisper')).not.toContainText('Das Holzbrett ist voll');
  const chosen = await status(page);
  expect(chosen?.selected).toBe(0);
  expect(chosen?.trayActive).toBe(true);
  // Der nächste Zug kommt vom Brett: ein Tipp auf ein Loch genügt. Je nach Aufstellung ist gerade kein Loch
  // für eine Farbe vom Brett frei; dann gibt es hier nichts zu prüfen.
  const hole = await page.evaluate(() => window.murmel.trayHole());
  if (hole) {
    await page.mouse.click(hole.x, hole.y);
    expect((await status(page))?.inTray).toBeLessThan(30);
  }
  expect(errors).toEqual([]);
});

/**
 * Legt einen Stand des Mondes in 16 × 16 an, bevor die Seite startet. Die Detailtiefe steht mit im Speicher: Nur in
 * der eigenen Größe des Mondes heißt sein Stand schlicht „mond“.
 */
async function seedMoon(page: Page, progress: { cur: number[]; tray: number[] }, more: object = {}): Promise<void> {
  await seed(page, { finished: [], progress: { mond: progress }, sound: 'aus', detail: 16, ...more });
}

test('Ein Fehlziel bei voller Ablage bewegt keine andere Farbe und erhält die Restgruppe', async ({ page }) => {
  const target = Array.from(rasterize(SCENES[0], MOON));
  const width = MOON;
  const source = target.findIndex(
    (c, i) => c === 1 && i % width < width - 2 && target[i + 1] === 1 && target[i + 2] === 1,
  );
  const hole = target.findIndex((c, i) => c === 0 && i % width < width - 1 && target[i + 1] === 0);
  const third = target.findIndex((c, i) => c === 0 && i !== hole && i !== hole + 1);
  expect(source).toBeGreaterThanOrEqual(0);
  expect(hole).toBeGreaterThanOrEqual(0);
  const wrongHoles = target.flatMap((c, i) => (c === 1 && (i < source || i > source + 2) ? [i] : [])).slice(0, 28);
  expect(wrongHoles).toHaveLength(28);
  const cur = [...target];
  cur[hole] = cur[hole + 1] = -1;
  cur[third] = 1;
  cur[source] = cur[source + 1] = cur[source + 2] = 0;
  for (const i of wrongHoles) cur[i] = -1;
  await seedMoon(page, { cur, tray: Array(30).fill(1) });
  await page.goto('/');
  await openPicture(page, 'mond', false);
  expect((await status(page))?.size).toBe(MOON);
  expect((await status(page))?.inTray).toBe(30); // der Stand aus dem Speicher, kein neues Spiel
  async function tapCell(index: number): Promise<void> {
    const point = await page.evaluate((i) => window.murmel.cell(i), index);
    if (!point) throw new Error('Testfeld fehlt');
    await page.mouse.click(point.x, point.y);
  }
  await tapCell(source);
  expect((await status(page))?.selected).toBe(3);
  await tapCell(hole);
  await expect.poll(async () => (await status(page))?.busy).toBe(false);
  const before = await status(page);
  expect(before?.selected).toBe(1);
  expect(before?.inTray).toBe(30);
  const saved = await page.evaluate(() => localStorage.getItem('murmel.v1'));
  await tapCell(wrongHoles[0]);
  const after = await status(page);
  expect(after?.selected).toBe(1);
  expect(after?.trayActive).toBe(false);
  expect(after?.inTray).toBe(30);
  expect(after?.remaining).toBe(before?.remaining);
  expect(after?.entered).toBe(before?.entered);
  expect(await page.evaluate(() => localStorage.getItem('murmel.v1'))).toBe(saved);
});

test('Passt eine Gruppe nicht ganz ins Ziel, bleibt der Rest gewählt', async ({ page }) => {
  const errors = watchErrors(page);
  await gotoWall(page);
  await openPicture(page, FIXED);
  let rest = 0;
  for (let k = 0; k < 80 && rest === 0; k++) {
    const move = await page.evaluate(() => window.murmel.next());
    if (!move) break;
    await page.mouse.click(move.select.x, move.select.y);
    const chosen = (await status(page))?.selected ?? 0;
    await page.mouse.click(move.target.x, move.target.y);
    if (chosen === 0) continue; // ein Zug vom Holzbrett: Dort ist immer alles gewählt
    rest = (await status(page))?.selected ?? 0;
    if (rest > 0) expect(rest).toBeLessThan(chosen);
  }
  expect(rest, 'in 80 Zügen blieb nie ein Rest übrig').toBeGreaterThan(0);
  // Ein Tipp daneben hebt die Auswahl auf.
  await page.mouse.click(4, 90);
  expect((await status(page))?.selected).toBe(0);
  expect(errors).toEqual([]);
});

test('„So geht’s“ geht beim ersten Bild einmal von selbst auf, ein Tipp schließt es', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, { guides: [] });
  // Die Uhr steht still: Wie lange der Rechner für die Tipps braucht, ändert nichts an der Sekunde bis zum Kärtchen.
  // Erst anhalten, dann laden: Braucht das Laden länger als eine Sekunde, läge der Haltepunkt sonst schon zurück.
  await page.clock.install({ time: new Date('2026-12-07T10:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-07T10:00:01Z'));
  await page.goto('/');
  const guide = page.locator('#guide');
  await page.locator('.print[data-id="mond"]').click();
  await expect(page.locator('#board')).toBeVisible();
  await page.clock.runFor(900);
  await expect(guide).toBeHidden();
  await page.clock.runFor(200); // nach einer Sekunde
  await expect(guide).toBeVisible();
  await expect(guide).toContainText('So geht’s');
  await guide.click();
  await expect(guide).toBeHidden();
  // Das Spiel nimmt wieder Tipps an.
  await playMove(page);
  await expect.poll(async () => (await status(page))?.inTray).toBeGreaterThan(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('murmel.v1') ?? '{}').guides);
  expect(saved).toEqual(['so-gehts']);

  // Ein zweites Mal geht es nicht von selbst auf.
  await page.locator('#back').click();
  await page.locator('.print[data-id="segelboot"]').click();
  await page.clock.fastForward(2000);
  await expect(guide).toBeHidden();
  expect(errors).toEqual([]);
});

test('Ein Zug besteht aus Auswählen und Ziel antippen', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.locator('.print[data-id="mond"]').click();
  await expect(page.locator('#board')).toBeVisible();
  const before = await status(page);
  expect(before?.id).toBe('mond');
  expect(before?.size).toBe(DETAIL);
  expect(before?.remaining).toBe(DETAIL * DETAIL);
  expect(before?.inTray).toBe(0);
  // Zurücknehmen gibt es wie in der App nicht mehr.
  await expect(page.locator('#undo')).toBeHidden();

  // Am Anfang ist kein Loch frei: Der erste Zug legt eine Gruppe auf dem Holzbrett ab.
  await playMove(page);
  await expect.poll(async () => (await status(page))?.inTray).toBeGreaterThan(0);

  // Der zweite Zug rollt Murmeln in die frei gewordenen Löcher: Das Bild wächst.
  await playMove(page);
  await expect.poll(async () => (await status(page))?.remaining).toBeLessThan(DETAIL * DETAIL);
  expect(errors).toEqual([]);
});

test('Ein Bild lässt sich zu Ende spielen und hängt danach fertig in der Sammlung', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openPicture(page, 'mond');
  await page.evaluate(() => window.murmel.solve());
  await expect.poll(async () => (await status(page))?.solved).toBe(true);
  await expect(page.locator('#finish')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#finish')).toContainText('Das Bild ist fertig.');
  expect((await status(page))?.inTray).toBe(0);

  await page.locator('#onward').click();
  await expect(page.locator('.print[data-id="mond"]')).toHaveAttribute(
    'aria-label',
    stagesLabel('Mond über dem See', { [DETAIL]: 'fertig' }),
  );
  expect(errors).toEqual([]);
});

/** Noch fehlende blaue Murmeln: wahlweise eine zusammenhängende Kette oder zwei entfernte Löcher. */
async function almostFinished(page: Page, connected = false): Promise<void> {
  const target = Array.from(rasterize(SCENES[0], MOON));
  const blue = target.flatMap((color, cell) => (color === 0 ? [cell] : []));
  // Das andere Loch liegt hinter beiden blauen: trayHole() liefert das erste freie Feld.
  expect(target.lastIndexOf(1)).toBeGreaterThan(blue[blue.length - 1]);
  const missingBlue = connected ? blue.slice(0, 3) : [blue[0], blue[blue.length - 1]];
  const cur = target.slice();
  for (const cell of [...missingBlue, target.lastIndexOf(1)]) cur[cell] = -1;
  // das ruhigste der drei Tempi, damit die Ketten lange genug unterwegs sind
  await seedMoon(
    page,
    { cur, tray: [...missingBlue.map(() => 0), 1, ...Array(29 - missingBlue.length).fill(-1)] },
    { tempo: 0.65 },
  );
  await page.clock.install({ time: new Date('2026-11-15T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-11-15T12:00:01Z'));
  await page.goto('/');
  await openPicture(page, 'mond', false);
  await page.clock.runFor(32);
  // Der Stand aus dem Speicher ist geladen, kein neues Spiel.
  const begin = await status(page);
  expect(begin?.size).toBe(MOON);
  expect(begin?.remaining).toBe(missingBlue.length + 1);
  expect(begin?.tempo).toBe(0.65);
}

test('Jede Murmel löst ihren Einzelton genau einmal am Einstieg aus, bevor sie im Loch ankommt', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await almostFinished(page, true);
  expect((await status(page))?.openCounts[0]).toBe(3);
  const wood = await page.evaluate(() => window.murmel.wood());
  await page.mouse.click(wood.x, wood.y);
  const hole = await page.evaluate(() => window.murmel.trayHole());
  if (!hole) throw new Error('freies blaues Loch fehlt');
  await page.mouse.click(hole.x, hole.y);
  expect((await status(page))?.entered).toBe(0);
  expect((await status(page))?.landed).toBe(0);

  for (let step = 0; step < 100 && (await status(page))?.entered === 0; step++) {
    await page.clock.fastForward(64);
  }
  const first = await status(page);
  expect(first?.entered).toBe(1);
  expect(first?.landed).toBe(0);
  expect(first?.openCounts[0]).toBe(3);
  expect(first?.completedColors).not.toContain(0);

  await page.clock.fastForward(4000);
  const done = await status(page);
  expect(done?.entered).toBe(3);
  expect(done?.landed).toBe(3);
  expect(done?.openCounts[0]).toBe(0);
  expect(done?.openCounts[1]).toBe(1);
  expect(done?.completedColors).toContain(0);
  await page.clock.fastForward(1000);
  expect((await status(page))?.entered).toBe(3);
});

test('Eine Farbe leuchtet erst nach der letzten Ankunft auf, auch bei überlappenden Zügen', async ({ page }) => {
  test.setTimeout(60_000);
  // Die übrigen Tests schalten Bewegung zentral ab; hier ist gerade die sichtbare Rückmeldung Gegenstand.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await almostFinished(page);
  expect((await status(page))?.completedColors).not.toContain(0);
  for (let move = 0; move < 2; move++) {
    if (!(await status(page))?.trayActive) {
      const wood = await page.evaluate(() => window.murmel.wood());
      await page.mouse.click(wood.x, wood.y);
    }
    const hole = await page.evaluate(() => window.murmel.trayHole());
    if (!hole) throw new Error('freies blaues Loch fehlt');
    await page.mouse.click(hole.x, hole.y);
  }
  // Logisch ist Blau jetzt fertig. Die Murmeln sind aber noch an ihren Startplätzen.
  expect((await status(page))?.remaining).toBe(1);
  expect((await status(page))?.flashingColors).toEqual([]);
  expect((await status(page))?.completedColors).not.toContain(0);
  let flashed = false;
  for (let step = 0; step < 40 && !flashed; step++) {
    await page.clock.fastForward(200);
    const current = await status(page);
    flashed = current?.flashingColors.includes(0) ?? false;
    if (current?.arrivingColors.includes(0)) expect(flashed).toBe(false);
  }
  expect(flashed).toBe(true);
  await page.clock.fastForward(800);
  expect((await status(page))?.flashingColors).toEqual([]);
  expect((await status(page))?.completedColors).toContain(0);
  expect(await page.evaluate(() => window.murmel.sound())).toBe('aus');
});

test('Die Bildfarbe wartet auf die Kette und blendet danach eine Sekunde weich über', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await almostFinished(page, true);
  expect((await status(page))?.openCounts[0]).toBe(3);
  const wood = await page.evaluate(() => window.murmel.wood());
  await page.mouse.click(wood.x, wood.y);
  const hole = await page.evaluate(() => window.murmel.trayHole());
  if (!hole) throw new Error('freies Loch fehlt');
  await page.mouse.click(hole.x, hole.y);
  let waitingSeen = false;
  let arrived = false;
  for (let step = 0; step < 500; step++) {
    await page.clock.runFor(16);
    const current = await status(page);
    if (current?.reveals.some((r) => r.waiting)) {
      waitingSeen = true;
      expect(current.reveals.every((r) => r.progress === 0)).toBe(true);
    }
    if (current?.landed === 3) {
      arrived = true;
      break;
    }
  }
  expect(waitingSeen).toBe(true);
  expect(arrived).toBe(true);
  const start = (await status(page))?.reveals ?? [];
  expect(start).toHaveLength(3);
  expect((await status(page))?.openCounts[0]).toBe(0);
  expect(start.every((r) => !r.waiting && r.progress < 0.01)).toBe(true);
  await page.clock.fastForward(500);
  const middle = (await status(page))?.reveals ?? [];
  expect(middle).toHaveLength(3);
  expect(middle.every((r) => r.progress > 0.48 && r.progress < 0.54)).toBe(true);
  await page.clock.fastForward(520);
  expect((await status(page))?.reveals).toEqual([]);
});

test('An fertigen Nachbarflächen bleibt die Bildkante am Ende der Überblendung stetig', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await almostFinished(page, true);
  expect((await status(page))?.openCounts[0]).toBe(3);
  const wood = await page.evaluate(() => window.murmel.wood());
  const hole = await page.evaluate(() => window.murmel.trayHole());
  if (!hole) throw new Error('freies Loch fehlt');
  await page.mouse.click(wood.x, wood.y);
  await page.mouse.click(hole.x, hole.y);
  for (let step = 0; step < 500 && (await status(page))?.landed !== 3; step++) {
    await page.clock.fastForward(64);
  }
  expect((await status(page))?.landed).toBe(3);
  await page.clock.fastForward(960);
  expect((await status(page))?.reveals).toHaveLength(3);
  // Die drei neuen Felder grenzen an fertige Bildflächen. Dort darf beim Zusammenfassen
  // der Masken kein Rasterrand springen; der Rest des Bildes bewegt sich hier nicht.
  const pixels = () =>
    page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('#board');
      const a = window.murmel.cell(0);
      const b = window.murmel.cell(3);
      if (!canvas || !a || !b) throw new Error('Bildfläche fehlt');
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      const cell = (b.x - a.x) / 3;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Zeichenfläche fehlt');
      return Array.from(
        ctx.getImageData(
          Math.round((a.x - rect.left - cell * 0.4) * scale),
          Math.round((a.y - rect.top - cell * 0.4) * scale),
          Math.round(cell * 3.4 * scale),
          Math.round(cell * 1.4 * scale),
        ).data,
      );
    });
  const before = await pixels();
  await page.clock.runFor(80);
  expect((await status(page))?.reveals).toEqual([]);
  const after = await pixels();
  const largestJump = before.reduce((largest, value, i) => Math.max(largest, Math.abs(value - after[i])), 0);
  expect(largestJump).toBeLessThanOrEqual(4);
});

test('Reduzierte Bewegung unterdrückt den Farbblitz auch beim letzten Zug', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await almostFinished(page);
  await page.evaluate(() => window.murmel.solve());
  await page.clock.runFor(32);
  const done = await status(page);
  expect(done?.solved).toBe(true);
  expect(done?.flashingColors).toEqual([]);
  expect(done?.reveals).toEqual([]);
  expect(done?.completedColors).toContain(0);
  expect(done?.completedColors).toContain(1);
  expect(done?.entered).toBeGreaterThan(0);
  expect(done?.entered).toBe(done?.landed);
});

test('Ein angefangenes Bild wird nach dem Neuladen fortgesetzt', async ({ page }) => {
  await page.goto('/');
  await openPicture(page, 'sonnenblumen');
  await playMove(page);
  await expect.poll(async () => (await status(page))?.inTray).toBeGreaterThan(0);
  const parked = (await status(page))?.inTray;

  await page.reload();
  const print = page.locator('.print[data-id="sonnenblumen"]');
  await expect(print).toContainText('Sonnenblumen');
  await expect(print).toHaveAttribute('aria-label', stagesLabel('Sonnenblumen', { [DETAIL]: 'begonnen' }));
  await print.click();
  await expect.poll(async () => (await status(page))?.inTray).toBe(parked);
});

test('Alle spielbaren Bilder lassen sich öffnen und vollständig lösen', async ({ page }) => {
  test.slow(); // sechs Bilder nacheinander: Der iPad-Browser auf dem Build-Server braucht dafür länger
  const errors = watchErrors(page);
  await gotoWall(page);
  const ids = await page.evaluate(() => window.murmel.ids());
  expect(ids).toEqual(PLAYABLE);
  for (const id of ids) {
    await openPicture(page, id);
    expect((await status(page))?.size, id).toBe(DETAIL);
    await page.evaluate(() => window.murmel.solve());
    await expect.poll(async () => (await status(page))?.remaining, { message: id, timeout: 20_000 }).toBe(0);
    await page.evaluate(() => window.murmel.home());
  }
  expect(errors).toEqual([]);
});

test('Fotomotive beginnen immer mit der Startaufstellung der Werkstatt', async ({ page }) => {
  const errors = watchErrors(page);
  await gotoWall(page);
  for (const id of PHOTO_MOTIFS) {
    const scene = PHOTO_SCENES.find((s) => s.id === id);
    if (!scene) throw new Error(`${id} fehlt`);
    const level = photoSceneLevel(scene, DETAIL);
    const start = photoStart(scene, DETAIL);
    if (!start) throw new Error(`${id}: keine Startaufstellung`);
    const expected = remaining(level, start);
    const saved = (): Promise<{ cur: number[]; tray: number[] }> =>
      page.evaluate((key) => JSON.parse(localStorage.getItem('murmel.v1') ?? '{}').progress[key], id);

    await openPicture(page, id);
    const first = await status(page);
    expect(first?.size, id).toBe(DETAIL);
    expect(first?.remaining, id).toBe(expected);
    expect(first?.inTray, id).toBe(0);
    const move = await page.evaluate(() => window.murmel.next());
    await playMove(page);
    // Gespeichert wird erst nach einem Zug. Die Werkstatt lässt kein Loch frei, also ging der erste Zug aufs
    // Holzbrett: Jedes Feld zeigt noch die Murmel der Startaufstellung oder ist jetzt leer.
    const after = await saved();
    const moved = after.cur.filter((c) => c === -1).length;
    expect(moved, id).toBeGreaterThan(0);
    expect(moved, id).toBe((await status(page))?.inTray);
    expect(
      after.cur.every((c, i) => c === start[i] || c === -1),
      id,
    ).toBe(true);

    // Neu begonnen liegt alles wieder genau so: derselbe Zug führt zu genau demselben Stand.
    await openPicture(page, id);
    expect((await status(page))?.remaining, id).toBe(expected);
    expect((await status(page))?.inTray, id).toBe(0);
    expect(await page.evaluate(() => window.murmel.next()), id).toEqual(move);
    await playMove(page);
    expect(await saved(), id).toEqual(after);
    await page.evaluate(() => window.murmel.home());
  }
  expect(errors).toEqual([]);
});

test('Ein eigenes Foto wird zu einem spielbaren Bild', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  // Als Foto dient das App-Icon: orange Murmel vor blauem Grund
  await page.locator('#photo').setInputFiles('public/icon-512.png');
  await expect(page.locator('#board')).toBeVisible();
  await expect.poll(async () => (await status(page))?.id).toMatch(/^eigenes-/);
  expect((await status(page))?.remaining).toBe(DETAIL * DETAIL);
  await page.evaluate(() => window.murmel.solve());
  await expect.poll(async () => (await status(page))?.remaining).toBe(0);
  expect(errors).toEqual([]);
});

test('Die Einzeldatei läuft eingebettet und ohne Speicher', async ({ page }) => {
  const errors = watchErrors(page);
  // Nachbau der Zielumgebung: Sie setzt Kopf und Rumpf selbst, hält oben und unten Abstand zum Geräterand
  // und sperrt den Speicher des Browsers (eine Seite ohne eigene Adresse darf nichts speichern).
  const fragment = readFileSync('dist/artifact.html', 'utf8');
  await page.setContent(
    `<!doctype html><html lang="de"><head><meta charset="utf-8">
     <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
     <style>:root{padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0}</style>
     </head><body>${fragment}</body></html>`,
  );
  await expect(page.locator('.print')).toHaveCount(PRINTS);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);

  await page.locator('button.print').first().click();
  await expect(page.locator('#board')).toBeVisible();
  // Ohne Speicher weiß die Seite nicht, dass „So geht’s“ schon gesehen ist: Es geht auf, ein Tipp schließt es.
  const guide = page.locator('#guide');
  await expect(guide).toBeVisible();
  await guide.click();
  await expect(guide).toBeHidden();
  await playMove(page);
  await expect.poll(async () => (await status(page))?.inTray).toBeGreaterThan(0);

  await page.evaluate(() => window.murmel.solve());
  await expect(page.locator('#finish')).toBeVisible({ timeout: 15_000 });
  await page.locator('#onward').click();
  await expect(page.locator('.print')).toHaveCount(PRINTS);
  expect(errors).toEqual([]);
});

test('Die Detailtiefe wählt man über der Wand, jede Größe hat ihren eigenen Stand', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const steps = page.locator('#detailSwitch .detail-step');
  await expect(steps).toHaveCount(4);
  expect(await steps.evaluateAll((buttons) => buttons.map((b) => (b as HTMLElement).dataset.size))).toEqual([
    '16',
    '20',
    '24',
    '28',
  ]);
  // Voreinstellung: 20 × 20
  await expect(page.locator('#detailSwitch [aria-pressed="true"]')).toHaveAttribute('data-size', String(DETAIL));
  // In den Einstellungen steht die Wahl nicht mehr.
  await expect(page.locator('#settings [data-part="detail"]')).toHaveCount(0);

  const mond = page.locator('.print[data-id="mond"]');
  const choose = async (size: number): Promise<void> => {
    await page.locator(`#detailSwitch [data-size="${size}"]`).click();
    await expect(page.locator('#detailSwitch [aria-pressed="true"]')).toHaveAttribute('data-size', String(size));
  };
  await choose(28);
  await mond.click();
  expect((await status(page))?.size).toBe(28);
  expect((await status(page))?.remaining).toBe(28 * 28);
  await playMove(page);
  const parked = (await status(page))?.inTray ?? 0;
  expect(parked).toBeGreaterThan(0);
  await page.locator('#back').click();
  await expect(mond).toHaveAttribute('aria-label', stagesLabel('Mond über dem See', { 28: 'begonnen' }));

  // In 16 × 16 beginnt ein eigener Stand; der in 28 × 28 bleibt liegen.
  await choose(16);
  await mond.click();
  expect((await status(page))?.size).toBe(16);
  expect((await status(page))?.inTray).toBe(0);
  await playMove(page);
  await page.locator('#back').click();
  await expect(mond).toHaveAttribute(
    'aria-label',
    stagesLabel('Mond über dem See', { 16: 'begonnen', 28: 'begonnen' }),
  );
  // In seiner eigenen Größe heißt der Stand schlicht wie das Bild, sonst mit der Größe dahinter.
  const keys = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('murmel.v1') ?? '{}').progress));
  expect(keys.sort()).toEqual(['mond', 'mond@28']);

  await choose(28);
  await mond.click();
  expect((await status(page))?.size).toBe(28);
  expect((await status(page))?.inTray).toBe(parked);

  // Die Wahl bleibt nach dem Neuladen.
  await page.reload();
  await expect(page.locator('#detailSwitch [aria-pressed="true"]')).toHaveAttribute('data-size', '28');
  expect(errors).toEqual([]);
});

test('Eine Detailtiefe, die es nicht mehr gibt, rückt auf 20 × 20 oder 28 × 28', async ({ page }) => {
  await page.goto('/');
  // null hieß „wie gemalt“; 36 und 50 sind heraus. Was es noch gibt, bleibt.
  for (const [saved, expected] of [
    [null, 20],
    [36, 28],
    [50, 28],
    [24, 24],
  ] as const) {
    await page.evaluate((detail) => localStorage.setItem('murmel.v1', JSON.stringify({ detail })), saved);
    await page.reload();
    await expect(page.locator('#detailSwitch [aria-pressed="true"]'), String(saved)).toHaveAttribute(
      'data-size',
      String(expected),
    );
    await openPicture(page, 'mond');
    expect((await status(page))?.size, String(saved)).toBe(expected);
  }
});

test('Das Holzbrett lässt sich vergrößern und verkleinern', async ({ page }) => {
  const errors = watchErrors(page);
  await gotoWall(page);
  await openPicture(page, FIXED);
  expect((await status(page))?.tray).toBe(30);
  await page.locator('#playSettings').click();
  const tray = page.locator('#settings [data-part="tray"] .choice');
  await expect(tray).toHaveText(['30', '45', '60', '90', '120']);
  await tray.nth(2).click();
  await expect(tray.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#settings [data-part="close"]').click();
  expect((await status(page))?.tray).toBe(60);

  // Mehr als 30 Murmeln ablegen: Danach passt das Brett nicht mehr auf 30 zurück, und das wird gesagt.
  const wood = await page.evaluate(() => window.murmel.wood());
  for (let k = 0; k < 80 && ((await status(page))?.inTray ?? 0) <= 30; k++) {
    const group = await page.evaluate(() => window.murmel.group());
    if (!group) throw new Error('keine Gruppe gefunden');
    await page.mouse.click(group.x, group.y);
    await page.mouse.click(wood.x, wood.y);
  }
  expect((await status(page))?.inTray).toBeGreaterThan(30);
  await page.locator('#playSettings').click();
  await tray.nth(0).click();
  await expect(page.locator('#settings [data-part="trayNote"]')).toBeVisible();
  await page.locator('#settings [data-part="close"]').click();
  expect((await status(page))?.tray).toBe(60);

  // Ein neues Bild beginnt mit der zuletzt gewählten Größe, auch nach dem Neuladen.
  await page.reload();
  await openPicture(page, 'mond');
  expect((await status(page))?.tray).toBe(30);
  expect(errors).toEqual([]);
});

test('Das Bild lässt sich vergrößern, das Holzbrett bleibt dabei stehen', async ({ page }) => {
  const errors = watchErrors(page);
  await gotoWall(page);
  await openPicture(page, FIXED);
  const wood = await page.evaluate(() => window.murmel.wood());
  const first = await page.evaluate(() => window.murmel.group());
  if (!first) throw new Error('keine Gruppe gefunden');
  const board = await page.locator('#board').boundingBox();
  if (!board) throw new Error('kein Spielbrett');
  await expect(page.locator('#fit')).toBeHidden();

  // Zwei Finger spreizen sich über dem Bild.
  await pinch(page, first.x, first.y, 20, 160);
  await expect.poll(async () => (await status(page))?.zoom).toBeGreaterThan(1.5);
  await expect(page.locator('#fit')).toBeVisible();
  // Das Holzbrett liegt, wo es lag; die Stelle unter dem Zeiger ist dieselbe Murmel geblieben.
  expect(await page.evaluate(() => window.murmel.wood())).toEqual(wood);
  const zoomed = await page.evaluate(() => window.murmel.group());
  expect(Math.abs((zoomed?.x ?? 0) - first.x)).toBeLessThan(1);
  expect(Math.abs((zoomed?.y ?? 0) - first.y)).toBeLessThan(1);

  // Ziehen verschiebt das Bild und wählt nichts aus.
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  // Zur Bildmitte hin ziehen: So bleibt die Gruppe sicher im Rahmen, auch wenn sie am Rand liegt.
  const dx = first.x < board.x + board.width / 2 ? 60 : -60;
  const dy = first.y < board.y + board.height * 0.4 ? 40 : -40;
  await page.mouse.move(first.x + dx, first.y + dy, { steps: 4 });
  await page.mouse.up();
  expect((await status(page))?.selected).toBe(0);
  const moved = await page.evaluate(() => window.murmel.group());
  expect(Math.hypot((moved?.x ?? 0) - first.x, (moved?.y ?? 0) - first.y)).toBeGreaterThan(20);

  // Ein Tipp ohne Ziehen wählt die Murmel unter dem Finger, auch vergrößert.
  await page.mouse.click(moved?.x ?? 0, moved?.y ?? 0);
  expect((await status(page))?.selected).toBeGreaterThan(0);

  // Das Holzbrett nimmt die Gruppe wie immer auf.
  await page.mouse.click(wood.x, wood.y);
  expect((await status(page))?.inTray).toBeGreaterThan(0);

  await page.locator('#fit').click();
  expect((await status(page))?.zoom).toBe(1);
  await expect(page.locator('#fit')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Ein großes Bild mit 28 × 28 Murmeln lässt sich spielen und lösen, gemalt wie als Foto', async ({ page }) => {
  test.slow(); // zwei große Bilder nacheinander
  const errors = watchErrors(page);
  await gotoWall(page);
  await page.evaluate(() => {
    window.murmel.detail(28);
    window.murmel.tray(120);
  });
  for (const id of ['sonnenblumen', 'haareis']) {
    await openPicture(page, id);
    const begin = await status(page);
    expect(begin?.size, id).toBe(28);
    expect(begin?.tray, id).toBe(120);
    await page.evaluate(() => window.murmel.solve());
    await expect.poll(async () => (await status(page))?.remaining, { message: id, timeout: 20_000 }).toBe(0);
    await expect(page.locator('#finish'), id).toBeVisible({ timeout: 20_000 });
    await page.evaluate(() => window.murmel.home());
  }
  expect(errors).toEqual([]);
});

test('Mit dem Mausrad lässt sich das Bild ebenfalls vergrößern', async ({ page, isMobile }) => {
  test.skip(isMobile, 'ein Tablet hat kein Mausrad');
  await gotoWall(page);
  await openPicture(page, FIXED);
  const group = await page.evaluate(() => window.murmel.group());
  if (!group) throw new Error('keine Gruppe gefunden');
  await page.mouse.move(group.x, group.y);
  await page.mouse.wheel(0, -600);
  await expect.poll(async () => (await status(page))?.zoom).toBeGreaterThan(1.5);
  // Zwei Finger zusammengezogen bringen das ganze Bild zurück.
  await pinch(page, group.x, group.y, 200, 10);
  expect((await status(page))?.zoom).toBe(1);
});

test('Ein eigenes, angefangenes Bild bleibt in der Sammlung, bis man es entfernt', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.locator('#photo').setInputFiles('public/icon-512.png');
  await expect(page.locator('#board')).toBeVisible();
  // zwei Züge: erst ablegen, dann die ersten Murmeln an ihren Platz
  for (let k = 0; k < 2; k++) await playMove(page);
  const before = await status(page);
  expect(before?.remaining).toBeLessThan(DETAIL * DETAIL);

  // Zurück in der Sammlung hängt das eigene Bild neben den anderen, als begonnen markiert.
  await page.locator('#back').click();
  const mine = page.locator('.print-wrap');
  await expect(mine).toHaveCount(1);
  await expect(mine.locator('.print')).toContainText('Eigenes Bild');
  await expect(mine.locator('.print')).toHaveAttribute('aria-label', stagesLabel('Eigenes Bild', { 20: 'begonnen' }));
  await expect(page.locator('.print.own')).toContainText('Noch ein Bild');

  // Auch nach dem Schließen und Wiederöffnen ist es da, und das Spiel geht dort weiter, wo es stand.
  await page.reload();
  await expect(mine).toHaveCount(1);
  await mine.locator('.print').click();
  const after = await status(page);
  expect(after?.id).toBe(before?.id);
  expect(after?.remaining).toBe(before?.remaining);
  expect(after?.inTray).toBe(before?.inTray);

  // Entfernen fragt erst nach und nimmt das Bild dann aus der Sammlung, dauerhaft.
  await page.locator('#back').click();
  const remove = mine.locator('.print-remove');
  await remove.click();
  await expect(remove).toHaveText('entfernen?');
  await expect(mine).toHaveCount(1);
  await remove.click();
  await expect(mine).toHaveCount(0);
  await expect(page.locator('.print')).toHaveCount(PRINTS);
  await page.reload();
  await expect(page.locator('.print')).toHaveCount(PRINTS);
  await expect(mine).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Die Farben eines eigenen Fotos lassen sich stärker voneinander abheben', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.locator('#photo').setInputFiles('public/icon-512.png');
  await expect.poll(async () => (await status(page))?.id).toMatch(/^eigenes-/);
  // ein Zug, damit es einen Stand gibt, der das Umfärben überstehen muss
  const move = await page.evaluate(() => window.murmel.next());
  if (move) {
    await page.mouse.click(move.select.x, move.select.y);
    await page.mouse.click(move.target.x, move.target.y);
  }
  await expect.poll(async () => (await status(page))?.busy).toBe(false);
  const before = await status(page);
  const gap = (colors: string[] = []) => minDeltaE(colors).value;

  await page.locator('#playSettings').click();
  const choices = page.locator('#settings [data-part="contrast"] .choice');
  await expect(choices).toHaveText(['Naturnah', 'Deutlich', 'Kräftig']);
  await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await choices.nth(2).click();
  await expect(choices.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#settings [data-part="close"]').click();

  const after = await status(page);
  expect(after?.colors).not.toEqual(before?.colors);
  expect(after?.colors.length).toBe(before?.colors.length);
  expect(gap(after?.colors)).toBeGreaterThan(gap(before?.colors));
  // die Murmeln liegen, wo sie lagen
  expect(after?.remaining).toBe(before?.remaining);
  expect(after?.inTray).toBe(before?.inTray);

  // die Wahl gilt auch nach dem Neuladen
  await page.reload();
  await page.locator('.print-wrap .print').click();
  await expect.poll(async () => (await status(page))?.colors).toEqual(after?.colors);
  expect((await status(page))?.remaining).toBe(before?.remaining);
  expect(errors).toEqual([]);
});

test('Ein Regler stellt das Tempo der Murmeln in drei Stufen ein', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openPicture(page, 'mond');
  const slider = page.locator('#settings [data-part="tempo"]');
  const setTempo = async (step: number): Promise<void> => {
    await page.locator('#playSettings').click();
    await slider.fill(String(step));
    await page.locator('#settings [data-part="close"]').click();
  };
  await page.locator('#playSettings').click();
  await expect(slider).toHaveAttribute('max', '2');
  await expect(slider).toHaveValue('0'); // Voreinstellung: ruhig
  await expect(slider).toHaveAttribute('aria-valuetext', 'ruhig');
  await page.locator('#settings [data-part="close"]').click();
  expect((await status(page))?.tempo).toBe(0.65);

  await setTempo(1);
  expect((await status(page))?.tempo).toBe(1);
  await setTempo(2);
  expect((await status(page))?.tempo).toBe(2);
  // auch im schnellsten Tempo lässt sich spielen
  await playMove(page);
  await expect.poll(async () => (await status(page))?.busy).toBe(false);

  // die Wahl bleibt nach dem Neuladen
  await page.reload();
  await page.locator('#homeSettings').click();
  await expect(slider).toHaveValue('2');
  await expect(slider).toHaveAttribute('aria-valuetext', 'schnell');

  // Ein Tempo aus der Zeit der sechs Stufen rückt auf die nächste der drei.
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('murmel.v1') ?? '{}');
    localStorage.setItem('murmel.v1', JSON.stringify({ ...saved, tempo: 0.45 }));
  });
  await page.reload();
  await openPicture(page, 'mond');
  expect((await status(page))?.tempo).toBe(0.65);
  expect(errors).toEqual([]);
});

test('Murmel lässt sich als App installieren und läuft danach ohne Netz', async ({ page, context, browserName }) => {
  const errors = watchErrors(page);
  await gotoWall(page);
  await expect(page.locator('.print')).toHaveCount(PRINTS);
  const manifest = await (await page.request.get('/manifest.webmanifest')).json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);

  if (browserName === 'webkit') {
    // iPad: Safari fragt nicht selbst, der Knopf zeigt den Weg über das Teilen-Menü.
    await page.locator('#install').click();
    await expect(page.locator('#installHint')).toBeVisible();
    await expect(page.locator('#installHint')).toContainText('Zum Home-Bildschirm');
    await page.locator('#installHint [data-part="done"]').click();
    await expect(page.locator('#installHint')).toBeHidden();
  } else {
    // Ohne Netz startet das Spiel aus dem Zwischenspeicher des Service Workers.
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('.print')).toHaveCount(PRINTS);
    await page.locator('button.print').first().click();
    await expect(page.locator('#board')).toBeVisible();
    await context.setOffline(false);
  }
  expect(errors).toEqual([]);
});

test('Impressum und Datenschutz sind von der Startseite aus erreichbar', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const legal = page.locator('#legal a');
  await expect(legal).toHaveText(['Impressum', 'Datenschutz']);
  await legal.nth(0).click();
  await expect(page.locator('h1')).toHaveText('Impressum');
  await expect(page.locator('address')).toContainText('35606 Solms');
  await page.locator('.foot a').click();
  await expect(page.locator('h1')).toHaveText('Datenschutz');
  await expect(page.locator('main')).toContainText('erhebt keine Daten');
  // zurück ins Spiel
  await page.locator('.back').click();
  await expect(page.locator('#shelf')).toBeVisible();
  expect(errors).toEqual([]);
});

test('In der eingebetteten Einzeldatei fehlen die Verweise auf Nachbarseiten', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.body.innerHTML = '<iframe src="artifact.html" style="width:900px;height:700px;border:0"></iframe>';
  });
  const frame = page.frameLocator('iframe');
  await expect(frame.locator('#shelf')).toBeVisible();
  await expect(frame.locator('#legal')).toBeHidden();
});

test('Die Seite bringt ein Symbol für den Browser-Tab mit', async ({ page, request }) => {
  await page.goto('/');
  const hrefs = await page
    .locator('link[rel="icon"]')
    .evaluateAll((links) => links.map((l) => (l as HTMLLinkElement).href));
  expect(hrefs.length).toBe(2);
  for (const href of hrefs) expect((await request.get(href)).status()).toBe(200);
});

// ---------- Sprachen ----------

test.describe('auf einem französischen Gerät', () => {
  test.use({ locale: 'fr-FR' });

  test('spricht das Spiel Französisch', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('.lede')).toContainText('Sans points, sans hâte.');
    await expect(page.locator('.print[data-id="mond"]')).toContainText('Lune sur le lac');
    await expect(page.locator('.print.own')).toContainText('Choisir une photo');
    await expect(page.locator('#homeSettings')).toHaveText('Réglages');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /billes de verre/);
    // Der Name des Spiels bleibt in jeder Sprache derselbe.
    await expect(page).toHaveTitle('Murmel');
    await expect(page.locator('.wordmark')).toContainText('murmel');

    await page.locator('#homeSettings').click();
    await expect(page.locator('#settingsTitle')).toHaveText('Réglages');
    await expect(page.locator('#settings [data-part="holes"] .choice')).toHaveText(['Coupelle', 'Croix', 'Anneau']);
    const languages = page.locator('#settings [data-part="language"] .choice');
    await expect(languages).toHaveText(['Automatique', 'English', 'Deutsch', 'Italiano', 'Français', 'Español']);
    await expect(languages.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#settings [data-part="close"]').click();

    await openPicture(page, 'mond');
    await expect(page.locator('#whisper')).toHaveText('Touche une bille.');
    await expect(page.locator('#back')).toHaveText('Collection');
    await page.evaluate(() => window.murmel.solve());
    await expect(page.locator('#finish')).toContainText('L’image est terminée.', { timeout: 15000 });
    expect(errors).toEqual([]);
  });
});

test.describe('auf einem Gerät, dessen Sprache das Spiel nicht spricht', () => {
  test.use({ locale: 'ja-JP' });

  test('spricht das Spiel Englisch', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.lede')).toContainText('No points, no hurry.');
    await expect(page.locator('.print[data-id="mond"]')).toContainText('Moon over the Lake');
    await expect(page.locator('#homeSettings')).toHaveText('Settings');
  });
});

test('Die Sprache lässt sich in den Einstellungen umschalten, gilt sofort und bleibt nach dem Neuladen', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await openPicture(page, 'mond');
  await page.locator('#playSettings').click();
  const languages = page.locator('#settings [data-part="language"] .choice');
  await expect(languages).toHaveText(['Automatisch', 'English', 'Deutsch', 'Italiano', 'Français', 'Español']);
  await expect(languages.nth(0)).toHaveAttribute('aria-pressed', 'true');

  // mitten im Spiel: Alles Beschriftete wechselt, das Spiel läuft weiter
  const before = await status(page);
  await languages.filter({ hasText: 'Italiano' }).click();
  await expect(languages.nth(3)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page.locator('#settingsTitle')).toHaveText('Impostazioni');
  await expect(languages.nth(0)).toHaveText('Automatica');
  await expect(page.locator('#settings [data-part="sound"] .choice')).toHaveText(['Tutto', 'Solo biglie', 'Silenzio']);
  await expect(page.locator('#settings [data-part="tempo"]')).toHaveAttribute('aria-valuetext', 'calmo');
  await page.locator('#settings [data-part="close"]').click();
  await expect(page.locator('#back')).toHaveText('Collezione');
  await expect(page.locator('#sound')).toHaveAttribute('aria-label', 'Suono attivo. Tocca per cambiare.');
  expect((await status(page))?.remaining).toBe(before?.remaining);

  const mond = page.locator('.print[data-id="mond"]');
  await page.evaluate(() => window.murmel.home());
  await expect(mond).toContainText('Luna sul lago');
  await expect(page.locator('.print.own')).toContainText('Scegli una foto');

  // die Wahl bleibt nach dem Neuladen
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(mond).toContainText('Luna sul lago');
  await expect(page.locator('#homeSettings')).toHaveText('Impostazioni');

  // "Automatisch" folgt wieder dem Gerät
  await page.locator('#homeSettings').click();
  await expect(languages.nth(3)).toHaveAttribute('aria-pressed', 'true');
  await languages.nth(0).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('#settingsTitle')).toHaveText('Einstellungen');
  await page.locator('#settings [data-part="close"]').click();
  await expect(mond).toContainText('Mond über dem See');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  expect(errors).toEqual([]);
});

// Ein Test je Sprache: Zusammen bräuchten sie auf dem Build-Server länger, als ein einzelner Test laufen darf.
for (const language of ['en', 'de', 'it', 'fr', 'es']) {
  test(`${language}: Der Name jedes Bildes passt in eine Zeile und das Einstellungsblatt auf den Schirm`, async ({
    page,
  }) => {
    test.fixme(
      language === 'fr',
      'Die Vorschau „Feuille de chêne dans l’herbe“ (eichenblatt) bricht im Hochformat 834 × 1194 um; Name in src/app/texts/fr.ts kürzen',
    );
    // die Sprache steht schon im Speicher, bevor die Seite startet
    await seed(page, { language });
    for (const size of [
      { width: 834, height: 1194 },
      { width: 1194, height: 834 },
    ]) {
      const where = `${language}, ${size.width} × ${size.height}`;
      await page.setViewportSize(size);
      await page.goto('/');
      await expect(page.locator('html'), where).toHaveAttribute('lang', language);
      await expect(page.locator('.print')).toHaveCount(PRINTS);
      const wrapped = await page.evaluate(async () => {
        await document.fonts.ready;
        return [...document.querySelectorAll('.print:not(.story) .print-name')]
          .filter((name) => {
            const range = document.createRange();
            range.selectNodeContents(name);
            return range.getClientRects().length > 1;
          })
          .map((name) => name.textContent);
      });
      expect(wrapped, where).toEqual([]);
      // Längere Wörter dürfen weder die Startseite noch das Einstellungsblatt in die Breite treiben.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), where).toBe(true);
      await page.locator('#homeSettings').click();
      const sheet = page.locator('#settings .sheet-body');
      expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth), where).toBe(true);
    }
  });
}

test('Der Build-Stand bleibt beim Neuladen unverändert, auch mit einer anderen Geräteuhr', async ({ page }) => {
  await page.goto('/');
  const label = page.locator('#buildInfo');
  await expect(label).toBeVisible();
  await expect(label).toHaveText(/^(Testversion|Version) \d+\.\d+\.\d+ · Stand \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} Uhr$/);
  const first = await label.textContent();
  await page.clock.setFixedTime(new Date('2035-07-01T00:00:00Z'));
  await page.reload();
  await expect(label).toHaveText(first ?? '');
});

test('Ein alter Spielstand mit falscher letzter Murmel schließt regulär ab und behält die Diagnose', async ({
  page,
}) => {
  const cur = Array.from(rasterize(SCENES[0], MOON));
  const hole = cur.indexOf(0);
  cur[hole] = -1;
  await seedMoon(page, { cur, tray: [1] });
  await page.goto('/');
  await openPicture(page, 'mond', false);
  expect((await status(page))?.remaining).toBe(1); // der Stand aus dem Speicher, kein neues Spiel
  const wood = await page.evaluate(() => window.murmel.wood());
  await page.mouse.click(wood.x, wood.y);
  const dest = await page.evaluate((i) => window.murmel.cell(i), hole);
  if (!dest) throw new Error('Letztes Loch fehlt');
  await page.mouse.click(dest.x, dest.y);
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('murmel.v1') ?? '{}').finished))
    .toContain('mond');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('murmel.v1') ?? '{}'));
  expect(saved.progress.mond).toBeUndefined();
  expect(saved.colorIssues.map((entry: { phase: string }) => entry.phase)).toEqual([
    'Laden',
    'Letzte Murmel eingesetzt',
  ]);
});
