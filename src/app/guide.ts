import { logoMarble } from '../art/marble';
import { drawCrown, drawStages } from './home';
import { type TextKey, t } from './i18n';
import { store } from './storage';

/**
 * Die kleine Anleitung, wie in der App (dort `Guide.swift` und `GuideCard.swift`, Yogi, 07.12.2026): Kärtchen aus
 * Papier, die das Spiel, die Sammlung und die Super-Murmel erklären. Jedes geht einmal von selbst auf, wenn es etwas
 * zu zeigen hat; danach steht es in den Einstellungen unter „Kleine Anleitung“. Das Kärtchen zum Sauger fehlt: Der
 * Sauger der Webfassung ist ein eigener Knopf, nicht die Lampe der App, und erklärt sich selbst.
 */
export type Guide = 'so-gehts' | 'sammlung' | 'super-murmel';

/** in der Reihenfolge der Einstellungen */
export const GUIDES: readonly Guide[] = ['so-gehts', 'sammlung', 'super-murmel'];

interface GuideText {
  title: TextKey;
  text: TextKey;
  /** wie man das Kärtchen später wieder aufruft */
  again: TextKey;
  /** wie es zugeht: „weiterzuspielen“ passt nur mitten im Spiel */
  close: TextKey;
}

const TEXTS: Record<Guide, GuideText> = {
  'so-gehts': {
    title: 'guide_play_title',
    text: 'guide_play_text',
    again: 'guide_play_again',
    close: 'guide_play_close',
  },
  sammlung: {
    title: 'guide_collection_title',
    text: 'guide_collection_text',
    again: 'guide_collection_again',
    close: 'guide_close_card',
  },
  'super-murmel': {
    title: 'guide_super_title',
    text: 'guide_super_text',
    again: 'guide_super_again',
    close: 'guide_close',
  },
};

// ruhige Farben aus den Motiven, nur für die kleinen Bilder auf den Kärtchen (wie in der App)
const RED = '#c8553d';
const YELLOW = '#e0b13a';
const BLUE = '#3f78b5';
const GREEN = '#5c9a58';

/** Das kleine Bild links auf dem Kärtchen */
function picture(guide: Guide): HTMLElement {
  const box = document.createElement('div');
  box.className = 'guide-picture';
  box.setAttribute('aria-hidden', 'true');
  if (guide === 'so-gehts') {
    // eine Murmel neben einem freien Loch ihrer Farbe: das ganze Spiel in einem Bild
    const row = document.createElement('canvas');
    drawStages(row, ['fertig', 'neu'], [BLUE, BLUE]);
    row.className = 'guide-row';
    box.append(row);
  } else if (guide === 'sammlung') {
    // die vier Murmeln unter einem Druck, darüber die Krone, wie an der Wand
    const crown = document.createElement('canvas');
    drawCrown(crown);
    crown.className = 'guide-crown';
    const row = document.createElement('canvas');
    drawStages(row, ['fertig', 'fertig', 'begonnen', 'neu'], [RED, YELLOW, BLUE, GREEN]);
    row.className = 'guide-row';
    box.append(crown, row);
  } else {
    const ball = document.createElement('canvas');
    const size = 46 * 3;
    ball.width = size;
    ball.height = size;
    const x = ball.getContext('2d');
    if (x) logoMarble(x, size / 2, size / 2, size * 0.42);
    ball.className = 'guide-ball';
    box.append(ball);
  }
  return box;
}

/** Ein Kärtchen. `inPlay`: aufgegangen über Brett oder Wand, dann steht darunter, wie man es wieder aufruft. */
export function guideCard(guide: Guide, inPlay: boolean): HTMLElement {
  const text = TEXTS[guide];
  const card = document.createElement('div');
  card.className = 'guide-card';
  const words = document.createElement('div');
  words.className = 'guide-words';
  const title = document.createElement('h3');
  title.className = 'guide-title';
  title.textContent = t(text.title);
  const body = document.createElement('p');
  body.className = 'guide-text';
  body.textContent = t(text.text);
  words.append(title, body);
  if (inPlay) {
    const again = document.createElement('p');
    again.className = 'guide-again';
    again.textContent = `${t(text.again)} ${t(text.close)}`;
    words.append(again);
  }
  card.append(picture(guide), words);
  return card;
}

/** Das Kärtchen über Brett oder Wand. Ein Tipp irgendwohin schließt es, ebenso Escape. */
export class GuideOverlay {
  constructor(private readonly dialog: HTMLDialogElement) {
    dialog.addEventListener('click', () => dialog.close());
  }

  get open(): boolean {
    return this.dialog.open;
  }

  show(guide: Guide): void {
    this.dialog.replaceChildren(guideCard(guide, true));
    this.dialog.setAttribute('aria-label', t(TEXTS[guide].title));
    if (!this.dialog.open) this.dialog.showModal();
  }

  /**
   * Zeigt das Kärtchen, wenn es noch nie von selbst aufgegangen ist und gerade nichts anderes offen ist.
   * Meldet, ob es aufging; sonst darf der kurze Hinweis oben einspringen.
   */
  showFirstTime(guide: Guide): boolean {
    if (store.guideShown(guide) || this.dialog.open || document.querySelector('dialog[open]')) return false;
    store.markGuideShown(guide);
    this.show(guide);
    return true;
  }
}
