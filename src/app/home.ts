import { marble } from '../art/marble';
import { PAPER } from '../art/materials';
import { mix, rgba } from '../core/color';
import { crowned, type Stage, stageColors } from '../core/detail-stages';
import { DETAIL_SIZES } from '../core/scene';
import { t } from './i18n';
import type { Picture, Preview, Shelf } from './library';
import { store } from './storage';
import { drawStoryCover } from './story';

/** Zeichnet die Vorschau eines Bildes: blass, wenn es neu ist; teils farbig, wenn begonnen; ganz, wenn fertig. */
function drawPreview(canvas: HTMLCanvasElement, picture: Picture): Stage {
  const px = 480;
  canvas.width = canvas.height = px;
  const x = canvas.getContext('2d') as CanvasRenderingContext2D;
  x.imageSmoothingQuality = 'high';
  if (store.isFinished(picture.key)) {
    x.drawImage(picture.thumb, 0, 0, px, px);
    return 'fertig';
  }
  x.fillStyle = PAPER;
  x.fillRect(0, 0, px, px);
  x.globalAlpha = 0.36;
  x.drawImage(picture.thumb, 0, 0, px, px);
  x.globalAlpha = 1;
  const saved = store.progress(picture.key);
  if (!saved) return 'neu';
  // was schon liegt, in voller Farbe
  const { w, h, target } = picture.level;
  const sw = picture.thumb.width / w;
  const sh = picture.thumb.height / h;
  const cw = px / w;
  const ch = px / h;
  let any = false;
  for (let i = 0; i < target.length; i++) {
    if (target[i] < 0 || saved.cur[i] !== target[i]) continue;
    any = true;
    const cx = i % w;
    const cy = Math.floor(i / w);
    x.drawImage(picture.thumb, cx * sw, cy * sh, sw, sh, cx * cw, cy * ch, cw + 0.5, ch + 0.5);
  }
  return any ? 'begonnen' : 'neu';
}

const TILTS = [-1.6, 1.1, -0.7, 1.5, -1.2, 0.8];

export interface HomeHandlers {
  open(picture: Picture): void;
  choosePhoto(): void;
  /** nimmt ein eigenes Bild aus der Sammlung */
  remove(picture: Picture): void;
  /** schlägt das Büchlein auf, wie Murmelbild entstanden ist */
  story(): void;
}

/** Stand eines Bildes in jeder der vier Detailtiefen */
function stagesOf(picture: Picture): Stage[] {
  return DETAIL_SIZES.map((size) => {
    const { key } = picture.atSize(size);
    return store.isFinished(key) ? 'fertig' : store.progress(key) ? 'begonnen' : 'neu';
  });
}

/** Die vier Murmeln unter einem Druck: je Detailtiefe eine flache Mulde im Papier, darin eine ganze, halbe oder keine. */
export function drawStages(canvas: HTMLCanvasElement, stages: readonly Stage[], colors: readonly string[]): void {
  const r = 20;
  const pitch = r * 2.7;
  canvas.width = Math.round(r * (2.7 * (stages.length - 1) + 2.6));
  canvas.height = Math.round(r * 2.6);
  const x = canvas.getContext('2d') as CanvasRenderingContext2D;
  stages.forEach((stage, k) => {
    const cx = r * 1.3 + k * pitch;
    const cy = canvas.height / 2;
    // eine gedruckte Mulde, leiser als die Mulden des Holzbretts: Das Papier ist hell
    const g = x.createRadialGradient(cx + r * 0.2, cy + r * 0.25, 0, cx, cy, r);
    g.addColorStop(0, mix(PAPER, '#000000', 0.05));
    g.addColorStop(0.75, mix(PAPER, '#000000', 0.1));
    g.addColorStop(1, mix(PAPER, '#000000', 0.16));
    x.fillStyle = g;
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fill();
    x.lineWidth = r * 0.1;
    x.strokeStyle = rgba('#10142a', 0.14);
    x.beginPath();
    x.arc(cx, cy, r, Math.PI * 1.02, Math.PI * 1.78);
    x.stroke();
    x.strokeStyle = rgba('#ffffff', 0.7);
    x.beginPath();
    x.arc(cx, cy, r, Math.PI * 0.02, Math.PI * 0.78);
    x.stroke();
    if (stage === 'neu') return;
    x.save();
    if (stage === 'begonnen') {
      x.beginPath();
      x.rect(cx - r * 1.6, cy - r * 1.6, r * 1.6, r * 3.2);
      x.clip();
    }
    marble(x, cx, cy, r * 0.92, colors[k % colors.length], 0.6);
    x.restore();
  });
}

/** Gold der Krone: ein warmes, nicht grelles Messing */
const GOLD = '#d9a630';

/** Die Krone aus goldenen Murmeln: ein goldenes Band mit drei Zacken, auf jeder eine goldene Murmel. */
export function drawCrown(canvas: HTMLCanvasElement): void {
  const s = 2;
  const w = 72;
  const h = 44;
  canvas.width = w * s;
  canvas.height = h * s;
  const x = canvas.getContext('2d') as CanvasRenderingContext2D;
  x.scale(s, s);
  const base = h - 4;
  x.beginPath();
  x.moveTo(10, base);
  x.lineTo(8, base - 16);
  x.lineTo(22, base - 8);
  x.lineTo(w / 2, base - 22);
  x.lineTo(w - 22, base - 8);
  x.lineTo(w - 8, base - 16);
  x.lineTo(w - 10, base);
  x.closePath();
  const g = x.createLinearGradient(0, base - 22, 0, base);
  g.addColorStop(0, mix(GOLD, '#ffffff', 0.35));
  g.addColorStop(0.6, GOLD);
  g.addColorStop(1, mix(GOLD, '#000000', 0.35));
  x.fillStyle = g;
  x.fill();
  x.lineWidth = 1;
  x.strokeStyle = rgba(mix(GOLD, '#000000', 0.5), 0.6);
  x.stroke();
  marble(x, 9, base - 19, 6, GOLD, 0.4);
  marble(x, w - 9, base - 19, 6, GOLD, 1.2);
  marble(x, w / 2, base - 27, 7.5, GOLD, 0.8);
}

/** Ein Motiv, das es nur in der App gibt: gedruckt, aber blass, mit dem Hinweis darunter. Es lässt sich nicht öffnen. */
function previewCard(preview: Preview, tilt: number): HTMLElement {
  const card = document.createElement('div');
  card.className = 'print preview';
  card.dataset.id = preview.id;
  card.style.setProperty('--tilt', `${tilt}deg`);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 480;
  const x = canvas.getContext('2d') as CanvasRenderingContext2D;
  x.imageSmoothingQuality = 'high';
  x.fillStyle = PAPER;
  x.fillRect(0, 0, 480, 480);
  // Leiser als ein spielbares Bild, das noch niemand begonnen hat: kaum Farbe, wie ein Abzug zur Ansicht
  x.filter = 'grayscale(0.85)';
  x.globalAlpha = 0.32;
  x.drawImage(preview.thumb, 0, 0, 480, 480);
  x.filter = 'none';
  const name = document.createElement('span');
  name.className = 'print-name';
  name.textContent = preview.name;
  const label = document.createElement('span');
  label.className = 'print-state';
  label.textContent = t('demo_in_app');
  card.append(canvas, name, label);
  return card;
}

/** Ein spielbares Bild: der Druck, darunter die vier Murmeln, bei allen vier fertig die Krone obenauf. */
function pictureCard(picture: Picture, tilt: number, handlers: HomeHandlers): HTMLButtonElement {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'print';
  card.dataset.id = picture.id;
  card.style.setProperty('--tilt', `${tilt}deg`);
  const canvas = document.createElement('canvas');
  drawPreview(canvas, picture);
  const name = document.createElement('span');
  name.className = 'print-name';
  name.textContent = picture.name;
  const stages = stagesOf(picture);
  const row = document.createElement('canvas');
  row.className = 'print-stages';
  drawStages(row, stages, stageColors(picture.atSize(DETAIL_SIZES[0]).level));
  card.setAttribute(
    'aria-label',
    `${picture.name}: ${stages.map((s, k) => `${DETAIL_SIZES[k]} ${t(s === 'fertig' ? 'state_finished' : s === 'begonnen' ? 'state_started' : 'state_new')}`).join(', ')}`,
  );
  card.append(canvas, name, row);
  if (crowned(stages)) {
    const crown = document.createElement('canvas');
    crown.className = 'print-crown';
    drawCrown(crown);
    card.append(crown);
  }
  card.addEventListener('click', () => handlers.open(picture));
  return card;
}

/** Das Büchlein an der Wand: der Umschlag als Druck, darunter Titel und wer erzählt */
function storyCard(tilt: number, handlers: HomeHandlers): HTMLButtonElement {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'print story';
  card.style.setProperty('--tilt', `${tilt}deg`);
  const canvas = document.createElement('canvas');
  drawStoryCover(canvas);
  const name = document.createElement('span');
  name.className = 'print-name';
  name.textContent = t('story_title');
  const by = document.createElement('span');
  by.className = 'print-state';
  by.textContent = t('story_by');
  card.append(canvas, name, by);
  card.addEventListener('click', () => handlers.story());
  return card;
}

/** Baut die Sammlung auf der Startseite neu auf: je Thema eine Überschrift und seine sechs Bilder, dann die eigenen. */
export function renderShelf(
  shelf: HTMLElement,
  themes: readonly Shelf[],
  ownList: Picture[],
  handlers: HomeHandlers,
): void {
  const at = { left: shelf.scrollLeft, top: shelf.scrollTop };
  shelf.replaceChildren();
  let k = 0;
  for (const theme of themes) {
    const head = document.createElement('h2');
    head.className = 'theme-name';
    head.textContent = theme.name;
    shelf.append(head);
    for (const item of theme.items) {
      const tilt = TILTS[k++ % TILTS.length];
      shelf.append('picture' in item ? pictureCard(item.picture, tilt, handlers) : previewCard(item.preview, tilt));
    }
  }
  // Unter dem letzten Thema, von Anfang an: das Büchlein, wie alles anfing (wie in der App, Werkstatt-Job #32)
  const storyHead = document.createElement('h2');
  storyHead.className = 'theme-name';
  storyHead.textContent = t('story_section');
  shelf.append(storyHead, storyCard(TILTS[k++ % TILTS.length], handlers));
  const head = document.createElement('h2');
  head.className = 'theme-name';
  head.textContent = t('own_shelf');
  shelf.append(head);
  const list = ownList;
  list.forEach((picture) => {
    const card = pictureCard(picture, TILTS[k++ % TILTS.length], handlers);
    // Ein eigenes Bild lässt sich wieder entfernen. Der erste Tipp fragt nach, erst der zweite entfernt.
    const wrap = document.createElement('div');
    wrap.className = 'print-wrap';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'print-remove';
    remove.setAttribute('aria-label', t('remove_label', { name: picture.name }));
    remove.textContent = '×';
    let asked = 0;
    remove.addEventListener('click', () => {
      if (!remove.classList.contains('asking')) {
        remove.classList.add('asking');
        remove.textContent = t('remove_ask');
        asked = window.setTimeout(() => {
          remove.classList.remove('asking');
          remove.textContent = '×';
        }, 3200);
        return;
      }
      clearTimeout(asked);
      handlers.remove(picture);
    });
    wrap.append(card, remove);
    shelf.append(wrap);
  });

  // leeres Blatt: ein eigenes Foto
  const own = document.createElement('button');
  own.type = 'button';
  own.className = 'print own';
  own.style.setProperty('--tilt', `${TILTS[k % TILTS.length]}deg`);
  const blank = document.createElement('canvas');
  blank.width = blank.height = 480;
  const x = blank.getContext('2d') as CanvasRenderingContext2D;
  x.fillStyle = PAPER;
  x.fillRect(0, 0, 480, 480);
  x.strokeStyle = 'rgba(43,39,51,0.45)';
  x.lineWidth = 3;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(240, 196);
  x.lineTo(240, 284);
  x.moveTo(196, 240);
  x.lineTo(284, 240);
  x.stroke();
  const name = document.createElement('span');
  name.className = 'print-name';
  name.textContent = t(list.some((p) => p.own) ? 'own_more' : 'own_first');
  const label = document.createElement('span');
  label.className = 'print-state';
  label.textContent = t('own_choose');
  own.append(blank, name, label);
  own.addEventListener('click', () => handlers.choosePhoto());
  shelf.append(own);
  shelf.scrollTo(at.left, at.top);
}

/**
 * Eine Stufe der Detailtiefe als kleines Feld voller Punkte: `n` je Kante, je feiner, desto mehr und kleinere. So
 * sieht man die Stufe, ohne Zahlen zu lesen (wie über der Wand der App).
 */
export function drawDetailDots(canvas: HTMLCanvasElement, n: number): void {
  const px = 64;
  canvas.width = canvas.height = px;
  const x = canvas.getContext('2d') as CanvasRenderingContext2D;
  const step = px / n;
  const r = step * 0.36;
  x.fillStyle = 'rgb(246 241 230 / 0.9)';
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      x.beginPath();
      x.arc((col + 0.5) * step, (row + 0.5) * step, r, 0, Math.PI * 2);
      x.fill();
    }
  }
}
