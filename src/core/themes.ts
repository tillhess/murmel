/**
 * Ein Thema an der Wand: sechs Motive, die zusammengehören, vom leichtesten zum schwersten. Übernommen aus der App
 * (Yogi, Issue 5; Till, 28.11.2026; Fotomotive der Werkstatt seit 04.12.2026).
 */
export interface Theme {
  /** Kennung, zugleich Teil des Textschlüssels für den Namen (`theme_<id>`) */
  readonly id: string;
  /** Kennungen der Motive in der Reihenfolge, in der man sie spielt */
  readonly scenes: readonly string[];
}

/** Die Themen in der Reihenfolge der App. Innerhalb eines Themas steigt das Raster, bei Gleichstand die Farbzahl. */
export const THEMES: readonly Theme[] = [
  { id: 'wasser', scenes: ['segelboot', 'steg', 'seerosen', 'bergsee', 'leuchtturm', 'koi'] },
  { id: 'himmel', scenes: ['mond', 'ballon', 'nebel', 'wueste', 'polarlicht', 'wal'] },
  { id: 'garten', scenes: ['sonnenblumen', 'kirschbluete', 'birken', 'lavendel', 'pilze', 'fuchs'] },
  {
    id: 'frost',
    scenes: ['gegenlicht1', 'reif1', 'frostblatt1', 'pfaffenhuetchen1', 'schlehen1', 'haselkaetzchen1'],
  },
  { id: 'plueschfreunde', scenes: ['snow', 'emil', 'felix', 'caja', 'ganter', 'emilkuerbis'] },
  { id: 'winter', scenes: ['haareis', 'eichenblatt', 'brombeere', 'buchenlaub', 'tannen', 'bambus'] },
];

/**
 * Die Webfassung ist seit dem 07.12.2026 eine Demo der App (Yogi: „Wir könnten in diesem Rahmen vielleicht alle
 * Level exemplarisch drin lassen, aber pro Level nur ein Motiv.“): Je Thema ist das erste Motiv spielbar, die übrigen
 * hängen als Vorschau. Ein Motiv, das jemand hier schon begonnen oder fertig gelegt hat, bleibt spielbar.
 */
export const DEMO_SCENES: readonly string[] = THEMES.map((theme) => theme.scenes[0]);

/** Lässt sich das Motiv in der Demo spielen? `played` sagt, ob es schon einen Stand oder Fertig-Vermerk gibt. */
export const isPlayable = (id: string, played: (id: string) => boolean): boolean =>
  DEMO_SCENES.includes(id) || played(id);

/** Das Thema eines Motivs */
export const themeOf = (id: string): Theme | undefined => THEMES.find((theme) => theme.scenes.includes(id));
