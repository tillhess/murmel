import { HOLE_STYLES, type HoleStyle } from '../art/holes';
import { MARBLE_STYLES, type MarbleStyle, marble } from '../art/marble';
import { grainCanvas } from '../art/paint';
import { SOUND_MODES, Sound, type SoundMode } from '../audio/sound';
import type { PhotoContrast } from '../core/quantize';
import { DETAIL_SIZES, type Mood } from '../core/scene';
import { buildLabel } from './build';
import { GuideOverlay } from './guide';
import { drawDetailDots, renderShelf } from './home';
import { applyTexts, onLanguage, setLanguage, t } from './i18n';
import { isStandalone, isTopLevel, setupInstall } from './install';
import {
  addOwn,
  DEFAULT_MOOD,
  loadOwn,
  loadPhotos,
  ownPictures,
  type Picture,
  pictures,
  removeOwn,
  setPhotoContrast,
  shelves,
} from './library';
import { PlayScreen, TRAY_DEFAULT, TRAY_SIZES } from './play';
import { SettingsSheet } from './settings';
import { store } from './storage';
import { StoryBook } from './story';
import { nearestTempo, TEMPO_DEFAULT, TEMPOS } from './view';

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/** Färbt den Himmel hinter allem in der Stimmung des Bildes. Der alte Verlauf blendet langsam aus. */
function setMood(mood: Mood): void {
  const sky = el('sky');
  const old = sky.querySelector('.sky-layer') as HTMLElement | null;
  const next = document.createElement('div');
  next.className = 'sky-layer';
  next.style.background = `linear-gradient(180deg, ${mood.top}, ${mood.bottom})`;
  sky.prepend(next);
  if (old) {
    old.classList.add('leaving');
    window.setTimeout(() => old.remove(), 2000);
  }
  const root = document.documentElement.style;
  root.setProperty('--ink', mood.ink);
  root.setProperty('--sky-top', mood.top);
  root.setProperty('--sky-bottom', mood.bottom);
  document.body.style.background = mood.top;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mood.top);
}

export function startApp(): void {
  // Die Sprache steht fest, bevor irgendetwas beschriftet wird: die gewählte, sonst die des Geräts.
  setLanguage(store.language);
  applyTexts(document);
  el('buildInfo').textContent = buildLabel();

  const sound = new Sound(store.sound);
  const home = el('home');
  const shelf = el('shelf');
  const photo = el<HTMLInputElement>('photo');
  const playSound = el<HTMLButtonElement>('sound');

  document.documentElement.classList.toggle('standalone', isStandalone());
  store.keep();
  setupInstall(el<HTMLButtonElement>('install'), el<HTMLDialogElement>('installHint'));
  el('legal').hidden = !isTopLevel();

  // Papierkorn über dem Himmel und die Murmel als Schlusspunkt des Namens
  try {
    el('sky').style.setProperty('--grain', `url(${grainCanvas().toDataURL()})`);
  } catch {
    // ohne Korn geht es auch
  }
  const dot = el<HTMLCanvasElement>('dot').getContext('2d');
  if (dot) marble(dot, 46, 44, 34, '#e6782a', 0.6);

  // Detailtiefe: Murmeln je Kante für alle Bilder, gewählt über der Wand
  let detail: number = store.detail;
  // Die Sammlung: die Themen mit ihren Bildern, dann die eigenen, dann das leere Blatt für ein neues Foto.
  const detailSwitch = el('detailSwitch');
  const showDetail = (): void => {
    for (const b of detailSwitch.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.size === String(detail)));
  };
  // Die vier Stufen: je ein kleines Feld voller Punkte, je feiner, desto mehr und kleinere (ein Viertel so viele je Kante)
  for (const size of DETAIL_SIZES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'detail-step';
    button.dataset.size = String(size);
    button.setAttribute('aria-label', `${size} × ${size}`);
    const dots = document.createElement('canvas');
    drawDetailDots(dots, size / 4);
    button.append(dots);
    button.addEventListener('click', () => {
      store.detail = size;
      setDetail(size);
    });
    detailSwitch.append(button);
  }
  const collection = (): Picture[] => [...pictures(detail), ...ownPictures(detail)];
  const fillShelf = (): void => {
    showDetail();
    renderShelf(shelf, shelves(detail), ownPictures(detail), {
      open,
      choosePhoto: () => photo.click(),
      remove: (picture) => {
        removeOwn(picture.id);
        fillShelf();
      },
      story: () => story.open(),
    });
  };
  // Die Sammlung ist länger als der Bildschirm. Wer aus einem Bild zurückkommt, steht wieder an derselben Stelle.
  let shelfAt = { left: 0, top: 0 };
  const guides = new GuideOverlay(el<HTMLDialogElement>('guide'));
  const story = new StoryBook(el<HTMLDialogElement>('story'));
  let guideTimer = 0;
  const showHome = (): void => {
    setMood(DEFAULT_MOOD);
    sound.setRoot(DEFAULT_MOOD.root);
    fillShelf();
    home.hidden = false;
    shelf.scrollTo(shelfAt.left, shelfAt.top);
    // Das Kärtchen zur Sammlung kommt erst, wenn es etwas zu zeigen hat: Ein Bild ist fertig (wie in der App).
    clearTimeout(guideTimer);
    if (store.anyFinished() && !store.guideShown('sammlung')) {
      guideTimer = window.setTimeout(() => {
        if (!home.hidden) guides.showFirstTime('sammlung');
      }, 1300);
    }
  };
  const play = new PlayScreen(
    {
      root: el('play'),
      canvas: el<HTMLCanvasElement>('board'),
      bar: el('bar'),
      back: el<HTMLButtonElement>('back'),
      vacuum: el<HTMLButtonElement>('vacuum'),
      undo: el<HTMLButtonElement>('undo'),
      fit: el<HTMLButtonElement>('fit'),
      whisper: el('whisper'),
      finish: el('finish'),
      again: el<HTMLButtonElement>('again'),
      onward: el<HTMLButtonElement>('onward'),
    },
    sound,
    showHome,
    guides,
  );
  function open(picture: Picture, fresh = false): void {
    if (!home.hidden) shelfAt = { left: shelf.scrollLeft, top: shelf.scrollTop };
    home.hidden = true;
    setMood(picture.mood);
    play.open(picture, fresh);
  }

  // ---------- Klang ----------
  const showSound = (): void => {
    playSound.dataset.mode = sound.mode;
    playSound.setAttribute('aria-label', t('sound_toggle', { label: t(`sound_label_${sound.mode}`) }));
  };
  const setSound = (mode: SoundMode): void => {
    sound.setMode(mode);
    store.sound = mode;
    showSound();
    // ein leiser Ton als Antwort, sobald der Klang wach ist
    if (mode !== 'aus') window.setTimeout(() => sound.pick(), 200);
  };
  // Das Symbol in der Spielleiste schaltet die drei Stufen der Reihe nach durch.
  playSound.addEventListener('click', () => {
    const before = sound.mode;
    const next = SOUND_MODES[(SOUND_MODES.indexOf(before) + 1) % SOUND_MODES.length];
    setSound(next);
    // Der Klang richtet sich nach dem Stummmodus des Geräts. Wer ihn gerade einschaltet und nichts hört,
    // sucht sonst den Fehler im Spiel.
    play.tell(t(before === 'aus' ? 'sound_muted' : `sound_said_${next}`));
  });
  showSound();

  // ---------- Einstellungen ----------
  let holes: HoleStyle = store.holes ?? HOLE_STYLES[0];
  const setHoles = (style: HoleStyle): void => {
    holes = style;
    play.setHoleStyle(style);
  };
  setHoles(holes);
  let marbles: MarbleStyle = store.marbles ?? MARBLE_STYLES[0];
  const setMarbles = (style: MarbleStyle): void => {
    marbles = style;
    play.setMarbleStyle(style);
  };
  setMarbles(marbles);
  let tempo = nearestTempo(store.tempo ?? TEMPO_DEFAULT);
  play.setTempo(tempo);
  let traySize = store.tray ?? TRAY_DEFAULT;
  play.setTraySize(traySize);
  const setDetail = (size: number): void => {
    detail = size;
    const now = play.current;
    // Im Spiel wechselt das offene Bild sofort in die neue Größe; sein Stand in der alten bleibt gespeichert.
    if (home.hidden && now) open(now.picture.atSize(size));
    else fillShelf();
  };
  let contrast = store.contrast;
  const setContrast = (next: PhotoContrast): void => {
    contrast = next;
    setPhotoContrast(next);
    const now = play.current;
    // Ein offenes eigenes Bild bekommt sofort die neuen Murmelfarben; die Murmeln bleiben liegen, wo sie sind.
    if (home.hidden && now?.picture.own) {
      play.save();
      open(now.picture.atSize(detail));
    }
  };
  const settings = new SettingsSheet(
    el<HTMLDialogElement>('settings'),
    {
      holes: () => holes,
      setHoles: (style) => {
        store.holes = style;
        setHoles(style);
      },
      marbles: () => marbles,
      setMarbles: (style) => {
        store.marbles = style;
        setMarbles(style);
      },
      tray: () => traySize,
      setTray: (size) => {
        traySize = size;
        store.tray = size;
        return play.setTraySize(size);
      },
      tempo: () => tempo,
      setTempo: (next) => {
        tempo = next;
        store.tempo = next;
        play.setTempo(next);
      },
      contrast: () => contrast,
      setContrast: (next) => {
        store.contrast = next;
        setContrast(next);
      },
      sound: () => sound.mode,
      setSound,
      language: () => store.language,
      setLanguage: (language) => {
        store.language = language;
        setLanguage(language);
      },
    },
    { traySizes: TRAY_SIZES, tempos: TEMPOS },
  );
  for (const id of ['homeSettings', 'playSettings']) el(id).addEventListener('click', () => settings.open());

  // ---------- Sprache ----------
  // Ein Wechsel gilt sofort: Alles Beschriftete wird neu geschrieben, das Spiel läuft dabei weiter.
  onLanguage(() => {
    applyTexts(document);
    el('buildInfo').textContent = buildLabel();
    settings.relabel();
    showSound();
    play.relabel();
    if (!home.hidden) fillShelf();
  });
  // Ohne eigene Wahl folgt das Spiel dem Gerät, auch wenn dort die Sprache umgestellt wird.
  window.addEventListener('languagechange', () => {
    if (!store.language) setLanguage(null);
  });

  // Der Raum atmet im Takt des Himmelslichts: Der Klang richtet sich nach der Uhr der Animation.
  const light = document.querySelector('.sky-light')?.getAnimations?.()[0];
  void light?.ready.then(() => sound.alignBreath(Number(light.startTime) || 0)).catch(() => undefined);

  // Ton gibt es erst nach einer Berührung, und bei Fingern zählt dafür das Loslassen (pointerup), nicht das
  // Aufsetzen. Jede Berührung ist zugleich ein Reparaturversuch nach einer Unterbrechung (App-Wechsel, Anruf).
  for (const type of ['pointerup', 'touchend', 'click', 'keydown'] as const) {
    window.addEventListener(type, () => sound.unlock(), { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sound.wake();
  });

  // Safari: Zwei-Finger-Zoom abfangen, er lässt sich dort nicht per Einstellung abschalten.
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  photo.addEventListener('change', () => {
    const file = photo.files?.[0];
    photo.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const picture = addOwn(image, detail);
      URL.revokeObjectURL(url);
      if (picture) open(picture, true);
    };
    image.onerror = () => URL.revokeObjectURL(url);
    image.src = url;
  });

  showHome();
  // Fotos muss der Browser erst entpacken: Fotomotive und eigene Bilder erscheinen einen Augenblick später.
  void Promise.all([loadPhotos(), loadOwn()]).then(() => {
    if (!home.hidden) fillShelf();
  });

  // Zugang für automatische Tests und zum Vorführen (in der Konsole: murmel.open('mond'); murmel.solve())
  Object.assign(window, {
    murmel: {
      ids: () => pictures(detail).map((p) => p.id),
      open: (id: string, fresh = true) => {
        const picture = collection().find((p) => p.id === id);
        if (picture) open(picture, fresh);
        return Boolean(picture);
      },
      solve: () => play.solve(),
      next: () => play.nextMove(),
      status: () => play.status(),
      home: () => play.close(),
      sound: () => sound.mode,
      wood: () => play.points()?.wood,
      cell: (cell: number) => play.cellPoint(cell),
      group: () => play.points()?.group ?? null,
      slot: () => play.points()?.slot ?? null,
      trayHole: () => play.points()?.trayHole ?? null,
      holes: (style: HoleStyle) => setHoles(style),
      marbles: (style: MarbleStyle) => setMarbles(style),
      detail: (size: number) => {
        store.detail = size;
        setDetail(size);
      },
      tray: (size: number) => {
        traySize = size;
        return play.setTraySize(size);
      },
    },
  });
}
