# Entscheidungen

Was für Murmel festgelegt ist und warum. Neue Entscheidungen kommen unten dazu, mit Datum.

## Spielregeln

| Regel | Warum |
| --- | --- |
| Am Anfang liegt keine Murmel auf ihrer Zielfarbe. | Das Bild soll ganz aus dem eigenen Sortieren entstehen. |
| Ein Zug hat zwei Schritte: Gruppe wählen, dann Ziel antippen. | Vom Auftraggeber so festgelegt (14.11.2026). Man entscheidet in Ruhe, statt dass die Murmel sofort springt. |
| Gewählt ist die angetippte Murmel samt allen angrenzenden Murmeln derselben Farbe, die noch falsch liegen. | So bewegt ein Tipp eine ganze Fläche. |
| Ziel ist ein freies Loch derselben Farbe oder die Ablage. | |
| Es gilt überall dasselbe: Eine Murmel antippen heißt wählen, eine freie Stelle antippen heißt dorthin rollen. Auf dem Holzbrett legt ein Tipp auf eine freie Mulde, auf das Holz oder auf eine Murmel derselben Farbe die gewählte Gruppe ab; ein Tipp auf eine Murmel anderer Farbe wechselt zur Auswahl des Holzbretts. | Festgelegt am 14.11.2026 nach einem Fehler: Seit der Rest einer Auswahl gewählt bleibt, galt jeder Tipp aufs Holzbrett als Ablegen. Bei vollem Brett kam man so nicht mehr an die Murmeln darauf heran. Freie Mulden leuchten, solange eine Gruppe gewählt ist. |
| Gefüllt wird nur der zusammenhängende Bereich um das angetippte Loch. Was nicht hineinpasst, bleibt liegen. | Vom Auftraggeber so festgelegt: kein Weiterfließen in andere Löcher. Der Zug tut genau, was man angetippt hat. |
| Bei der Auswahl und beim Ziel zählen auch Verbindungen über Eck. | Vom Auftraggeber so festgelegt (14.11.2026). Die Kette rollt geradeaus, wo es geht, und über Eck nur, wo es sein muss. |
| Was nicht hineinpasst, bleibt gewählt. Das gilt auch, wenn auf dem Holzbrett nicht für alle Platz ist. | Vom Auftraggeber so festgelegt (14.11.2026). Man tippt gleich das nächste Ziel an, statt die Gruppe neu zu wählen. Ein Tipp daneben oder auf den Rest hebt die Auswahl auf. |
| Es rollen die Murmeln, die dem Ziel am nächsten liegen. | Ergibt kurze, nachvollziehbare Wege. |
| Die Ablage hat 30 Mulden, in den Einstellungen wählbar bis 120. | Die 30 hat der Auftraggeber festgelegt, am 14.11.2026 dann die Wahl: Große Bilder brauchen mehr Vorrat. Im laufenden Spiel wächst das Brett sofort; kleiner wird es nur, wenn alle Murmeln darauf noch Platz haben. |
| Ein Tipp auf das Holzbrett wählt alle Farben darauf. Die Murmeln schweben, das Brett bekommt einen hellen Rahmen und passende Löcher leuchten. Ein zweiter Tipp aufs Brett oder ein Tipp daneben hebt die Auswahl auf. Nach einem vollständigen Zug aus dem Bild bleibt alles unmarkiert. | Vom Auftraggeber so festgelegt (14.11.2026), damit sich das Brett schnell verteilen lässt. Seit dem 20.11.2026 gilt: Ein Zieltippen verwendet nur die ausdrücklich gewählte Quelle; ein Loch anderer Farbe lässt die gewählte Bildgruppe unverändert. |
| Beim Ablegen ordnet sich das Holzbrett nach Farben: Gleiche Farben liegen lückenlos beieinander, eine neue Farbe kommt hinten an. | Vom Auftraggeber so festgelegt (14.11.2026). Murmeln, die schon lagen, rücken dafür still zusammen. |
| Es gibt keine Sackgasse. | Liegen Murmeln in der Ablage, gibt es genauso viele freie Löcher, und für mindestens eins passt immer eine Murmel. Das ist als Test abgesichert. |

## Reine Meditation

Kein Zähler, keine Punkte, keine Sterne, keine Bestenliste, keine Münzen, kein Zeitdruck, keine Bewertung von Zügen
(Auftraggeber, 14.11.2026). Das Spiel schlägt auch keine Züge vor. Hinweise in Worten erscheinen nur die ersten beiden
Male und wenn etwas nicht geht.

Der Löser in `src/core/solver.ts` existiert nur für Tests und zum Vorführen.

## Startaufstellung in Flecken

Die Murmeln liegen anfangs in einfarbigen Flecken, jeder Fleck ganz innerhalb eines Bildbereichs. Wird so ein Fleck
bewegt, entsteht ein zusammenhängendes Loch in einer einzigen Farbe, das wieder eine ganze Gruppe aufnehmen kann.
Im früheren Prototyp mit zufälliger Verteilung bewegte ein Zug im Schnitt 1,2 Murmeln.

Gemessen an den fünf Motiven (je fünf Partien des Lösers, Stand 14.11.2026): Eine Gruppe hat anfangs im Schnitt
14 bis 26 Murmeln, ein Zug bewegt 4 bis 5, die größten Züge 19 bis 24. Ein Bild braucht je nach Größe etwa 55
(Mond über dem See) bis 165 Züge (Fuchs im Schnee).

Die zehn Motive vom 14.11.2026 reihen sich ein (ebenfalls je fünf Partien des Lösers): von etwa 60 Zügen (Segelboot
im Abendlicht, 16 × 16) bis etwa 240 (Koi im Teich, 32 × 32). Ihr Raster ist nicht stärker zerstückelt als das der
ersten fünf: Das unruhigste hat 28 zusammenhängende Flächen (Pilze im Moos), bei den Birken sind es 42.

Eine Folge der Regeln: Es gibt immer genau so viele freie Löcher, wie Murmeln in der Ablage liegen. Große Züge
entstehen also erst, wenn vorher bewusst abgelegt wurde. Die Ablage ist der Vorrat für große Züge.

## Farben

Die Palette eines Motivs ist zugleich der Satz seiner Murmelfarben. Zwei Bedingungen, beide als Test:

- Je zwei Farben liegen mindestens ΔE 27 auseinander, damit sie als kleine Glasmurmeln sicher zu unterscheiden sind.
- Keine Farbe belegt mehr als 45 % des Bildes. Mit über 50 % ließe sich nicht mehr jede Murmel auf ein fremdes Feld legen.

Für eigene Fotos gibt es einen festen Satz von 17 Murmelfarben (mindestens ΔE 32 untereinander). Sehr große
Farbflächen eines Fotos werden in hell und dunkel geteilt, sehr kleine der nächsten Farbe zugeschlagen.

Seit dem 14.11.2026 gilt zusätzlich, ebenfalls als Test:

- Bei Rot-Grün-Sehschwäche (nachgebildet nach Machado et al. 2009) bleiben je zwei Farben mindestens ΔE 20
  auseinander. Dafür wurden zwei Paletten geändert: In „Birken im Herbst“ ist das Grün heller und weicher und das
  Orange etwas dunkler, in „Seerosen“ ist das Rosa heller. Vorher lagen dort Paare bei ΔE 9.
- Höchstens eine Farbe je Bild ist kräftig (Buntheit über 60), im Mittel liegt die Buntheit bei höchstens 40. Auch
  der Himmel hinter dem Bild bleibt unter 40; der Himmel der Birken war mit 57 deutlich darüber und ist jetzt gedämpft.

Warum, steht in [art-direction.md](art-direction.md).

## Bewegung und Klang (14.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Die Kette rollt mit 9 statt 11 Feldern in der Sekunde und rollt auf dem letzten Stück aus. | Ruhiger und mit mehr Gewicht. Weitertippen kann man, während die Kette rollt, es wartet also niemand. |
| Töne werden aufgefächert statt gleichzeitig gespielt. | Rollt eine Kette in einen schmalen Gang, kommen alle Murmeln fast im selben Augenblick zur Ruhe (gemessen: sechs Murmeln in 32 ms). Ohne Auffächern wäre das ein Klangklumpen. |
| Der Hintergrund ist kein Dauerton mehr, sondern einzelne lange Töne im Atemtakt, mit stillen Atemzügen dazwischen. | Musik soll überhörbar sein und Pausen lassen. |
| Klang in drei Stufen: alles, nur Murmeln, still. | Laut Erklärvideo wird neben Hörbüchern gespielt. |
| Der Klang folgt dem Stummmodus des iPad. | Nur so mischt er sich unter ein Hörbuch, statt es zu unterbrechen. Beides zugleich lässt das Web nicht zu. |
| Der Bildschirm wird nicht wach gehalten. | Wer innehält, darf das Gerät einschlafen lassen. Der Stand ist nach jedem Zug gespeichert. |

## Leere Felder und Einstellungen (14.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Für das leere Feld gibt es sechs Entwürfe zur Wahl. Voreingestellt ist „Gestanzt“: ein dunkles Loch mit heller Schnittkante in einem Kragen in der Zielfarbe. | Die ersten dunklen Mulden waren von dunklen Murmeln kaum zu unterscheiden. Von den drei Entwürfen danach (Schälchen, Ring, Gestanzt) ging „Gestanzt“ laut Auftraggeber am besten, die Farben waren ihm aber noch zu wenig zu ahnen. |
| Drei weitere Entwürfe zeigen unter dem leeren Feld schon das fertige Bild in voller Farbe: „Im Bild“ (rundes Loch), „Kreuz“ (Kreuzschnitt), „Gerissen“ (gezacktes Loch). | Vorschläge vom 14.11.2026 auf den Wunsch nach deutlicheren Löchern und Farben, Kreuz und Splitter waren Ideen des Auftraggebers. Welcher Entwurf Voreinstellung wird, entscheidet er nach dem Ausprobieren. |
| Stand 14.11.2026 abends: Es bleiben drei Entwürfe, „Schälchen“ (Voreinstellung), „Kreuz“ und „Ring“. „Gestanzt“, „Im Bild“ und „Gerissen“ sind entfernt. Das Kreuz ist neu: eine Schale in aufgehellter Zielfarbe mit dem Abdruck eines Kreuzschlitz-Schraubendrehers in der Mitte. Unter keinem Entwurf liegt mehr das fertige Bild offen. | Entscheidung des Auftraggebers nach dem Ausprobieren. Das Kreuz soll wie eine Mulde mit Druckloch nach unten wirken. Wer einen entfernten Entwurf gewählt hatte, bekommt die Voreinstellung. |
| Das Tempo der rollenden Murmeln lässt sich in den Einstellungen mit einem Regler in sechs Stufen wählen, von knapp halb so schnell bis gut dreimal so schnell. Die Voreinstellung (13 Felder pro Sekunde) liegt in der Mitte. | Wunsch des Auftraggebers (14.11.2026). Das Tempo gilt ab dem nächsten Zug. |
| Murmeln gibt es mit und ohne Spiegelung. | Wunsch des Auftraggebers: Die Glasmurmeln zeigen durch ihre Spiegelungen viele Farbtöne. Ohne Spiegelung ist jede Murmel eine matte Kugel in genau einer Farbe. |
| Es gibt ein Einstellungen-Blatt: leere Felder, Murmeln, Detail, Holzbrett, Klang. Es öffnet sich von der Startseite und über ein Symbol in der Spielleiste. | Jede Wahl gilt sofort und bleibt gespeichert. Der Klang lässt sich im Spiel zusätzlich mit einem Tipp auf das Lautsprecher-Symbol umschalten. |
| Jedes Bild lässt sich in sechs Detailtiefen spielen, von 16 × 16 bis 50 × 50 Murmeln, oder so, wie es gemalt wurde. | Wunsch des Auftraggebers: dasselbe Bild einmal leichter, einmal aufwendiger und dafür genauer. Jede Größe hat ihren eigenen Spielstand. Alle Bilder sind in allen Größen als lösbar getestet. |
| Das Bild lässt sich mit zwei Fingern vergrößern und mit einem Finger verschieben. Das Holzbrett bleibt dabei stehen. | Wunsch des Auftraggebers: Bei vielen kleinen Murmeln muss man näher herankommen. Deshalb gilt ein Tipp jetzt beim Loslassen des Fingers, nicht mehr beim Aufsetzen: Nur so lässt sich Tippen von Ziehen unterscheiden. |

## Eigene Bilder (14.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Ein eigenes Foto bleibt in der Sammlung, mit Spielstand, auch nach dem Schließen. | Wunsch des Auftraggebers. Vorher war ein eigenes Bild weg, sobald man es verließ. |
| Aufbewahrt werden das zugeschnittene Foto (800 Bildpunkte Kantenlänge, JPEG), das Raster je Detailtiefe und der Spielstand. Alles bleibt auf dem Gerät. | Das Raster wird mitgespeichert, weil ein Spielstand nur zu genau dem Raster passt, mit dem er begonnen wurde. Neu gerechnet könnte es je nach Gerät leicht anders ausfallen. |
| Jedes Foto liegt unter einem eigenen Namen im Speicher des Browsers, getrennt vom übrigen Spielstand. | Passt ein Foto nicht mehr in den Speicher, bleibt es nur bis zum Schließen der Seite erhalten, und der Rest geht nicht verloren. |
| In den Einstellungen lässt sich wählen, wie stark sich die Murmelfarben eigener Fotos unterscheiden: Naturnah (wie bisher), Deutlich (mindestens ΔE 44), Kräftig (mindestens ΔE 56, danach so weit auseinander wie möglich). Die häufigste Farbe behält ihre naturnahe Murmel. | Wunsch des Auftraggebers: Bei Fotos aus Brauntönen und anderen dunklen Farben waren Schwarz, Braun, Dunkelrot und Dunkelblau als Glasmurmeln schwer auseinanderzuhalten. |
| Die Einstellung ändert nur die Murmelfarben, nicht die Felder. Zum Raster werden dafür die Farben des Fotos mitgespeichert; bei älteren Bildern werden sie aus dem Foto nachgelesen. | So bleibt ein angefangenes Bild beim Umstellen, wie es liegt, und das fertige Bild ist dasselbe Foto. |
| Ein eigenes Bild lässt sich aus der Sammlung entfernen. Der Knopf fragt beim ersten Tipp nach. | Sonst füllt sich der Speicher ohne Ausweg. |

## Oberfläche (14.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Auf dem Tablet hängt die Sammlung als Wand mit drei Spalten, im Querformat rechts neben dem Namen. | Vorher stand im Querformat die halbe Seite leer, und man sah nur zwei Bilder. Solange es sechs Blätter waren, hingen alle auf einmal an der Wand; seit es 16 sind, scrollt sie (siehe unten). |
| Als App auf dem Home-Bildschirm reicht der Himmel bis unter die Statusleiste (`black-translucent`). | Ein durchgehender Himmel statt eines Balkens. Der Stil wird beim Hinzufügen festgehalten: Wer ihn später ändert, muss die App löschen und neu hinzufügen. |
| Maße der Startseite hängen an der Spielfläche (`cqw`, `cqh`), nicht am Browserfenster (`vh`). | In Home-Bildschirm-Apps meldet iPadOS die Fensterhöhe teils falsch (WebKit-Fehler 316008). |

## Zehn weitere Motive und eine Sammlung, die scrollt (14.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Die Sammlung hat 15 Motive. Neu sind Segelboot im Abendlicht (16 × 16), Heißluftballon über Hügeln (18), Wüste am Abend (20), Kirschblütenzweig (22), Bergsee mit Boot (24), Lavendelfeld (26), Pilze im Moos (28), Leuchtturm im Zwielicht (28), Wal unter Sternen (30) und Koi im Teich (32). | Wunsch des Auftraggebers: zehn weitere. Sie unterscheiden sich in Tageszeit, Farbwelt und Gegenstand von den ersten fünf und voneinander. Die Größen liegen zwischen den bisherigen und darüber, damit die Sammlung von leicht nach aufwendig wächst. |
| Ein Motiv darf jede Kantenlänge haben, nicht nur die sechs Stufen der Detailtiefe. | Ein Motiv ist für eine Größe gemalt: so viele Murmeln, wie seine feinste Form braucht. Die Detailtiefe in den Einstellungen bleibt bei ihren Stufen, und jedes neue Motiv ist in allen sechs als lösbar getestet. |
| Auf dem Tablet scrollt die Wand senkrecht. Die Blätter bleiben so groß wie bei zwei Reihen. | 16 Blätter passen nicht auf eine Seite. Die frühere Regel, die Blätter ab dem siebten zusammenzurücken, hätte sie bei sechs Reihen unkenntlich klein gemacht. |
| Ein weicher Auslauf am unteren Rand der Wand zeigt, dass es weitergeht. Oben verschwinden die Blätter ebenso weich. | Die Wand hat keine Scrollleiste. Der Auslauf macht aus der angeschnittenen dritten Reihe ein Zeichen statt einer harten Kante. |
| Die Sammlung merkt sich, wie weit sie gescrollt war. | Wer aus einem Bild zurückkommt, steht wieder davor, statt oben neu zu suchen. Das gilt auch für das Regal auf schmalen Bildschirmen. |
| Der Name eines Motivs passt in eine Zeile unter dem Blatt. Das prüft ein Browsertest. | Ein zweizeiliger Name macht ein Blatt höher als seine Nachbarn. Unter dem Blatt ist Platz für knapp 13 Geviert; „Heißluftballon über Hügeln“ braucht 12,7. „Leuchtturm in der Dämmerung“ wäre mit 14,3 zu breit gewesen, deshalb heißt das Bild „Leuchtturm im Zwielicht“ (11,3), und aus „Wüste mit Kaktus am Abend“ wurde „Wüste am Abend“. |
| Neue Formenbausteine: Band entlang einer Kurve, Blatt, Kuppel, Sichel, Wolke, Ringstück, Ballonhülle, Säulenkaktus, runde Blüte. | Zweige, Fischleiber und Kakteen ließen sich bisher nur aus mehreren Stücken zusammensetzen, und jedes Stück würfe seinen Schatten auf das nächste. Ein Baustein ergibt einen einzigen Umriss, also ein einziges Stück Papier. |

## Fünf Sprachen (14.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Das Spiel spricht Englisch, Deutsch, Italienisch, Französisch und Spanisch. Der Name „Murmel“ bleibt in jeder Sprache. | Auftrag vom 14.11.2026: Das Spiel soll in den App Store, und dort wird es in diesen Sprachen angeboten. |
| Voreingestellt ist die Sprache des Geräts. Spricht das Spiel keine der dort gewünschten Sprachen, gilt Englisch. Es zählt nur die Sprache, nicht das Land. | So muss niemand etwas einstellen. Englisch verstehen die meisten, deren Sprache fehlt. |
| In den Einstellungen gibt es den Abschnitt „Sprache“ mit „Automatisch“ und den fünf Sprachen. Jede Sprache heißt dort so, wie sie sich selbst nennt. Die Wahl gilt sofort, mitten im Spiel und ohne Neuladen, und bleibt gespeichert. | Wie jede andere Einstellung. Wer in eine fremde Sprache geraten ist, erkennt die eigene in der Liste wieder. |
| Deutsch ist die Ausgangssprache. Alle Texte stehen in Wörterbüchern in `src/app/texts/`, je Sprache eine Datei. Fehlt ein Text in einer Sprache, scheitert die Typprüfung; ein Test prüft zusätzlich Platzhalter, Motive und dass kein Ausrufezeichen vorkommt. | Kein Text soll in nur einer Sprache erscheinen können. Eine fremde Bibliothek braucht es dafür nicht. |
| Ton in allen Sprachen: ruhig, knapp, vertraute Anrede. Feste Begriffe je Sprache: Murmel = marble, biglia, bille, canica; Holzbrett = wooden tray, vassoio di legno, plateau en bois, bandeja de madera; Mulde = hollow, incavo, creux, hoyo; Loch = hole, foro, trou, hueco; Sammlung = collection, collezione, collection, colección. | Dieselbe Sache heißt immer gleich, wie im Deutschen. |
| Die Namen der Motive sind übersetzt und passen in jeder Sprache in eine Zeile unter dem Blatt; das prüft ein Browsertest. Wo die wörtliche Übersetzung zu lang war, ist sie gekürzt (zum Beispiel „Montgolfière et collines“, „Rameau de cerisier“). | Dieselbe Regel wie für die deutschen Namen. |
| Kennungen im Speicher (`schale`, `kreuz`, `naturnah`, `alles` …) und die Kennungen der Motive bleiben, wie sie sind. Gespeichert wird nur die gewählte Sprache; ohne Wahl steht nichts im Speicher. | Vorhandene Spielstände, eigene Fotos und Einstellungen gelten weiter. |
| Die Verweise auf Impressum und Datenschutz sind übersetzt, die beiden Seiten selbst bleiben vorerst deutsch. | Sie sind schlichte Dateien ohne Skript. Ob und wie sie übersetzt werden, ist noch nicht entschieden. |
| `index.html` trägt die deutschen Texte weiter in sich; das Spiel überschreibt sie beim Start. Das Manifest (Name, Beschreibung beim Installieren aus dem Browser) bleibt deutsch. | Ein Manifest kann nur eine Sprache. Im App Store kommen Name und Beschreibung aus dem Store-Eintrag, nicht aus dem Manifest. |

## Technik

| Entscheidung | Warum |
| --- | --- |
| Web-App mit Canvas, TypeScript, Vite | Läuft sofort auf dem iPad, ohne App Store, und lässt sich als einzelne Datei einbetten. |
| Spielregeln als reine Funktionen in `src/core` | Vollständig testbar ohne Browser. Die Darstellung kann sich ändern, ohne dass Regeln brechen. |
| Motive als Daten (Palette und Formen) | Aus denselben Daten entstehen Murmelraster und Gemälde. Beides passt immer zusammen und ist prüfbar. |
| Klang im Browser erzeugt, keine Audiodateien | Keine Lizenzfragen, keine Ladezeit, und die Einzeldatei bleibt klein. Tonvorrat und Tonfolge sind reine Rechnung (`src/audio/tune.ts`) und damit testbar. |
| Ein Build für zwei Ziele | `dist/index.html` für GitHub Pages, `dist/artifact.html` zum Einbetten. |
| Schriften liegen bei und werden in die Seite eingebettet (14.11.2026) | Die öffentliche Seite lädt nichts von fremden Servern, auch keine Schriften von Google. Damit gehen beim Aufruf keine Besucherdaten an Dritte, und die Tests brauchen kein Netz. Preis: Die Seite wächst von 68 auf 294 kB. |
| Auslieferung auf GitHub Pages nur nach Schalter | Die Seite ist öffentlich. Das soll eine bewusste Entscheidung sein. Seit dem 14.11.2026 ist der Schalter an (Auftraggeber). |
| Das Repository ist öffentlich (14.11.2026) | GitHub Pages lässt im kostenlosen Tarif kein privates Repository zu. Die Abschrift des Erklärvideos liegt deshalb nicht im Repository, und die Commits tragen die GitHub-Adresse statt einer privaten Mailadresse. |

## App Store (14.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Die iOS-App ist eine Hülle (Capacitor 8, Swift Package Manager) um den Web-Build, kein Neubau in Swift. | Ein Stand für Webseite und App. Ein Neubau würde rund einen Arbeitstag kosten und danach doppelte Pflege bedeuten. |
| Die App fragt nur nach der Kamera, und nur, wenn man für ein eigenes Bild „Foto aufnehmen“ wählt. | Die Fotoauswahl von iOS braucht keine Freigabe. Ohne den Kamera-Hinweis würde die App beim Aufnehmen beendet. |
| Die App wird zunächst nur für das iPad angeboten, hoch wie quer, in fünf Sprachen. | Auf dem iPhone ist das Spiel nie ausprobiert worden. Ein Gerät später dazuzunehmen erlaubt Apple, eines wieder zu streichen nicht. |
| Texte, Angaben und Screenshots für den Eintrag stehen in `docs/app-store/eintrag.md`; die Screenshots erzeugt `scripts/store-aufnahmen.mjs`. | So lässt sich der Eintrag nach jeder Änderung am Spiel neu erzeugen. |

## Impressum und Datenschutz (14.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Es gibt zwei eigene Seiten, `impressum.html` und `datenschutz.html`, leise verlinkt unten auf der Startseite. Anbieter ist Till Hess als Privatperson. | Wunsch des Auftraggebers; der App Store verlangt eine Adresse für die Datenschutzerklärung. Zuvor galt ein Impressum als nicht nötig. |
| Beide Seiten sind schlichte Dateien in `public/`, ohne Skript und ohne eingebettete Schriften. | Sie müssen auch dann lesbar sein, wenn das Spiel nicht lädt, und sie ändern sich selten. |
| In der eingebetteten Einzeldatei fehlen die Verweise. | Dort gibt es keine Nachbarseiten. |

## Holzrahmen, Rollen und vollendete Farben (15.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Der Druck bekommt einen schlanken Naturholzrahmen aus vier hellen Ahornleisten mit Gehrung. | Wunsch von Yogi: Das Bild soll sich wie ein gerahmtes Bild anfühlen. Papier und Bildunterschrift bleiben innerhalb des Rahmens. |
| Auf dem Weg zum Holzbrett rollen Murmeln auf der Oberfläche und hüpfen nur kurz über die Rahmenkante. Ihr Schatten bleibt darunter auf dem Boden. Der Rückweg folgt derselben Bewegung. | Wunsch von Yogi: Die Murmeln sollen Gewicht haben und nicht zum Brett schweben. Die Anpassung an die Muldengröße beginnt erst außerhalb des Rahmens. |
| Sobald eine Farbe im gesamten Bild vollständig angekommen ist, leuchten ihre Flächen einmal kurz warm auf. Dazu erklingt der vorhandene leise Zweiklang; bei der letzten Farbe übernimmt der Abschlussakkord. | Wunsch von Yogi nach einem kleinen Flash und Ton als Belohnung. Die Rückmeldung wartet auch bei gleichzeitig laufenden Zügen auf die letzte sichtbare Ankunft. |
| „Still“ bleibt still. Bei reduzierter Bewegung entfallen Sprung und Lichtimpuls. Beim Fortsetzen eines Bildes werden fertige Farben nicht nachträglich gefeiert. | Die vorhandenen Wünsche zu Klang und Bewegung gelten auch für die neue Rückmeldung. |

## Auswahl der Hörproben (17.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Der Farbabschluss erhält Hörprobe C: einen hellen Dur-Glasklang, der mit einem hohen Grundton endet. Die Tonart folgt weiter dem Motiv. Das ersetzt den bisherigen Zweiklang; für das fertige Gesamtbild bleibt der Abschlussakkord bestehen. | Yogi hat nach dem Probehören ausdrücklich C gewählt: Der Abschluss soll positiver klingen und nach oben enden. |
| Eine Murmel im Holzbrett erhält Hörprobe 1: einen kurzen, trockenen Kontakt mit rasch gedämpften Holzresonanzen. Sechs kleine Variationen wechseln sich ab; lange Ketten bleiben leiser. | Yogi hat ausdrücklich 1 gewählt. Das bisherige tiefe Ploppen passte nicht zu Glasmurmel und Holz. |
| Beide Klänge werden im Browser berechnet und vor dem Rollen als Tonpuffer vorbereitet. Stummschaltung, Klangstufen und die übrigen Töne bleiben erhalten. | Die Klangentwürfe brauchen keine geladenen Audiodateien; beim Ankommen der Murmeln soll keine aufwendige Berechnung stattfinden. |
| Der Einzelton erklingt für jede Murmel beim Erreichen des angetippten Einstiegs, von dem sie zu ihrem endgültigen Loch oder ihrer Mulde weiterrollt. Jede Murmel löst ihn genau einmal aus; das bisherige Auffächern mit möglichem Weglassen entfällt. | Nachtrag von Yogi: Das Geräusch soll schon beim sichtbaren Auftreffen beginnen, statt erst beim Versenken am Ende der Kette. Der natürliche Abstand der Murmeln bestimmt nun den Klangrhythmus. |
| Farbabschluss und Lichtimpuls warten weiterhin auf die letzte vollständig angekommene Murmel der Farbe. | Die frühere Einzelton-Rückmeldung darf die Belohnung für einen tatsächlich abgeschlossenen Farbabschnitt nicht vorziehen. |

## Klang nach dem Spieltest (17.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Klang C bleibt, darf aber länger natürlich ausklingen. Auch die letzten Reflexionen werden vollständig ausgespielt; erst bei sehr geringer Restlautstärke folgt die abschließende weiche Blende. | Yogi gefällt der Akkord, hört aber am Ende einen Abbruch. Die frühere Begrenzung auf 2,7 Sekunden und das Abschneiden der Reflexionen sollen entfallen. |
| Ankommende Murmeln auf dem Holzbrett erhalten vorerst genau dieselben Zieltöne wie im Bild. Die separate Holzklang-Wiedergabe entfällt. | Nach dem Test passen die Holzgeräusche für Yogi noch nicht. Der Einzelton bleibt an den Einstieg gekoppelt und wird weiterhin genau einmal pro Murmel ausgelöst. |

## Zielauswahl und weiche Bildfarbe (20.11.2026)

| Entscheidung | Warum |
| --- | --- |
| Bei einer gewählten Bildgruppe darf ein Zieltippen keine Murmeln vom Holzbrett holen. Ein Loch anderer Farbe lässt Zustand und Auswahl unverändert, auch bei voller Ablage und nach einem Teilzug. | Yogi meldete einen unbeabsichtigten blauen Zug bei noch gewählter roter Restmurmel und bestätigte diese Korrektur. Sie ersetzt das direkte Einspringen einer anderen Brettfarbe aus der Regel vom 14.11.2026. Das Holzbrett wird weiterhin durch bewusstes Antippen gewählt. |
| Angekommene Murmeln warten, bis alle Murmeln ihres Zuges ruhig liegen. Dann verblassen sie gemeinsam über eine Sekunde, während die Originalbildfarbe weich sichtbar wird. | Von Yogi bestätigt: ein Erwachen der Bildfarbe statt eines abrupten Umschlags. Andere Züge können währenddessen weiterlaufen. |
| Bei reduzierter Bewegung erscheint das Bild ohne zusätzlichen Übergang. Rückgängig und Motivwechsel beenden laufende Übergänge. | Bestehende Systemeinstellung respektieren und keinen alten Bildstand nachträglich einblenden. |

## Stetige Bildkanten beim Einblenden (23.11.2026)

Yogi beobachtet am Ende der Überblendung noch springende Rasterkanten zwischen benachbarten Farbflächen.
Die Übergangsstufen verwenden deshalb bereits die gemeinsame Maske der fertigen und neu hinzukommenden
Flächen. Löcher und ruhende Murmeln bleiben vor diesen Bildflächen. Dauer, Klang und Spielregeln bleiben gleich.
Die Ebenen werden weiterhin nur bei Zustandsänderungen berechnet, nicht in jedem Animationsbild.

## Offene Murmeln je Farbe (23.11.2026)

Auf Wunsch von Yogi steht der Motivtitel höher im hellen Papierrand. Darunter zeigt eine zentrierte Reihe
je eine Murmel und die noch offene Anzahl ihrer Farbe, einschließlich Holzbrett. Die Zahl sinkt erst bei
der sichtbaren Ankunft am richtigen Ziel; Rückgängig und Fortsetzen folgen dem Spielstand. Nullwerte bleiben.
Die Anzeige ist nicht antippbar und kein Punktestand. Bei vielen Fotofarben bricht sie lesbar in weitere Zeilen um.

## Einstellungen ausdrücklich schließen (24.11.2026)

Yogi ersetzt „Fertig“ durch ein dezentes × oben rechts im dauerhaft sichtbaren Kopf. Jede Wahl gilt
weiterhin sofort; Schließen speichert oder bestätigt nichts zusätzlich. Die Schaltfläche hat eine
44 × 44 Pixel große Trefferfläche und einen übersetzten zugänglichen Namen „Einstellungen schließen“.
Ein Tipp außerhalb sowie Escape schließen das Blatt weiterhin. So bleibt der Ausgang auch ohne
Kenntnis der Hintergrundgeste sichtbar und mit Tastatur oder Vorlesefunktion erreichbar.

## Version und Build-Stand auf der Startseite (24.11.2026)

Yogi wünscht unter den Links im Startbild die Versionsnummer sowie Datum und Uhrzeit des Builds,
fest in deutscher Ortszeit (Europe/Berlin, einschließlich Sommerzeit). Die Anzeige ändert sich nicht
beim Öffnen oder Neuladen. Testfassungen tragen „Testversion“. Die Nummer stammt aus package.json;
wir erhöhen sie bewusst für ein gemeinsam veröffentlichtes Paket, nicht bei jedem Testbuild.
0.x.x kennzeichnet die Entwicklungsphase; 1.0.0 ist die erste reguläre Veröffentlichung. Danach
steht die erste Zahl für große Entwicklungsschritte, die zweite für Erweiterungen und die dritte
für Korrekturen. Unsere aktuelle Testreihe bleibt zunächst bei 0.1.0.

Lokale Testfassungen entstehen mit `npm run build:preview`. PR-Builds erkennt Vite automatisch am
GitHub-Ereignis; `npm run build` erzeugt außerhalb eines PR-Laufs eine reguläre Fassung mit „Version“.

## Gemeinsame Veröffentlichung 0.2.0 (24.11.2026)

Yogi hat den gemeinsamen Merge der getesteten Bildkanten, Farbzähler, Schließen-Schaltfläche und
Versionsanzeige freigegeben. Dieses Erweiterungspaket erhöht die Versionsnummer von 0.1.0 auf 0.2.0.
Außerhalb laufender Überblendungen werden ruhende Murmeln bereits in die Grundebene aufgenommen,
um die zusätzliche große Canvas-Kopie pro Animationsbild einzusparen. Die sichtbare Reihenfolge
während einer Überblendung bleibt gleich.

## Tipp-Toleranz (26.11.2026)

Auch bei gewählter Gruppe oder gewähltem Holzbrett trifft ein Tipp auf fertige Bildfläche auch eine eindeutig benachbarte Gruppe von bis zu drei
Murmeln. Eine Feldbreite in alle acht Richtungen zählt. Die Gruppe muss ringsum von fertigen Spielfeldern
oder dem Bildrand umgeben sein. Direkte Treffer auf Murmeln oder freie Löcher behalten Vorrang.

## Sauger zum Aufräumen (27.11.2026)

Bei höchstens fünfzig Prozent falsch liegenden Murmeln auf dem Bild erscheint am Holzbrett ein kleiner
ockerfarbener Knopf. Ein Tipp aktiviert ihn (grün mit Häkchen). Dann parkt ein Tipp auf eine Murmel
ihre Gruppe direkt auf dem Holz. Die Ablage zählt für die Schwelle nicht mit. Freie Mulden begrenzen
den Zug; der Rest bleibt gewählt. Rückgängig nimmt die ganze zuletzt ausgeführte Bewegung zurück.

Der Sauger nimmt Gruppen mit einer bis drei Murmeln auf. Ein Tipp auf Holz, ein anderes Feld oder eine größere
Gruppe beendet den Modus ohne Zug. Der Schalter selbst kann ihn jederzeit wieder ausschalten.

## Farbbilanz und letzte Murmel (27.11.2026)

Start, Laden und Züge prüfen die Anzahl je Farbe auf Bild und Holz gegen die Zielfelder.
Nur wenn außer einem freien Loch alle Bildfelder stimmen und genau eine Murmel auf dem gewählten
Holzbrett liegt, darf diese beim Einsetzen die Zielfarbe annehmen. Abweichungen und Abschlusskorrektur
werden lokal mit Motivkennung, Zeitpunkt und Farbdifferenzen protokolliert (zuletzt 20 Ereignisse).

## Zusammenhängende Hintergrundblöcke beim Abräumen (28.11.2026)

Beim Abräumen aufs Holz oder in freie Zielfelder im Motiv beginnt der Zug im Hintergrundblock
unter der angetippten Murmel.
Zusammenhängende Felder derselben Zielfarbe bilden auch über Eck einen Block. Danach ist der Block
mit der nächsten noch ausgewählten Murmel dran, gemessen vom ursprünglichen Tipp. Ist das Ziel voll,
bleibt der Rest ausgewählt und behält den Bezug zum ursprünglichen Tipp.

## Passende Gruppen sichtbar belohnen (28.11.2026)

Passen mindestens vier ausgewählte Murmeln vom Motiv genau in den zusammenhängenden freien Zielbereich,
leuchten nach der letzten Ankunft genau diese Zielfelder kurz auf. Diagonalen gehören zum Zielbereich.
Wird dabei die Farbe vollendet, übernimmt die vorhandene Abschlussbelohnung. Bei reduzierter Bewegung leuchtet die Fläche kurz mit gleichbleibender Helligkeit.

## Die Webfassung als Demo der App (07.12.2026)

Yogi: „Ich würde sie als Demo / Werbung sehen. Wir könnten in diesem Rahmen vielleicht alle Level exemplarisch drin
lassen, aber pro Level nur ein Motiv.“ Die Regeln und die Gestaltung folgen seitdem der App (`tillhess/mrml-sort`,
dort `docs/entscheidungen.md`); was die Webfassung davon übernimmt, steht hier.

- An der Wand hängen die sechs Themen der App mit je sechs Bildern: Am Wasser, Himmel und Weite, Wald und Garten,
  Frost, Plüschfreunde, Winter. Je Thema ist das erste, leichteste Motiv spielbar (Segelboot, Mond, Sonnenblumen,
  Blätter im Gegenlicht, Snow, Haareis). Die übrigen hängen blass und ohne Farbe darunter, mit „In der App“, und
  lassen sich nicht öffnen.
- Ein Motiv, das hier schon begonnen oder fertig gelegt ist, bleibt spielbar. Kein Spielstand verschwindet.
- Unter dem Namen steht ein Satz, dass die Seite eine Vorschau auf die App ist. Er verspricht keinen Termin und
  verlinkt nichts, solange die App nicht im App Store ist.
- Neu sind drei gemalte Motive aus der App (Steg am Morgen, Polarlicht, Sonnenblumen) und die Fotomotive der
  Murmel-Werkstatt mit ihren Rastern und Startaufstellungen. Ein Fotomotiv beginnt jedes Mal mit der
  Startaufstellung der Werkstatt. Die Fotos sind verkleinert (spielbar 800, Vorschau 320 Bildpunkte) und ohne
  Zusatzdaten; die Plüschfreunde hat ChatGPT aus Yogis Fotos gebaut, für Yogi ist das in Ordnung.
- Detailtiefe nur noch 16, 20, 24 und 28 Murmeln je Kante, gewählt über der Wand statt in den Einstellungen: vier
  kleine Felder voller Punkte. „Wie gemalt“, 36 und 50 sind heraus (in der App Werkstatt-Jobs #28 und #29). Wer
  „wie gemalt“ hatte, spielt in 20 × 20, wer 36 oder 50 hatte, in 28 × 28. Stände in diesen Größen bleiben
  gespeichert.
- Unter jedem Druck stehen statt „Begonnen · 20 × 20“ vier Murmeln von 16 bis 28: ganz heißt fertig, halb heißt
  begonnen, eine leere Mulde noch nicht gespielt. Ist ein Bild in allen vier fertig, sitzt eine kleine Krone aus
  goldenen Murmeln auf dem Druck.

## Regeln wie in der App (07.12.2026)

- Ein Treffer ist eine Gruppe aus dem Bild, die ihren freien Zielbereich genau füllt, schon ab zwei Murmeln
  (`EXACT_FIT_MIN`, bis dahin vier). Ab zwei leuchtet sie auf. Vom Holz ins Bild zählt nicht. Yogi wollte es nicht
  zu selten (App, Werkstatt-Job #26).
- Zerfällt der Rest einer Auswahl im Bild nach einem Zug in mehrere Bereiche, bleibt nur der größte gewählt; bei
  gleicher Größe der, der dem ursprünglichen Tipp am nächsten liegt (`largestPart`). Yogi: „Teilt sich ein markierter
  Bereich wird der kleinere Bereich entmarkiert.“ (App, Werkstatt-Job #31)
- Tempo in drei Stufen: ruhig (0,65), normal (1), schnell (2); Voreinstellung „ruhig“. Ein gespeichertes Tempo rückt
  auf die nächste Stufe.
- Zurücknehmen gibt es nicht mehr; der Knopf ist verborgen. Yogi: „Zurücknehmen können wir grundsätzlich rausnehmen,
  außer in der Testversion, das macht keinen Sinn bei dem Spiel.“ Einen Testbereich hat die Webfassung nicht.

## Murmelglas und Super-Murmel (07.12.2026)

Aus der App übernommen (Werkstatt-Jobs #26 und #30, Entscheidungen vom 05. bis 07.12.2026), für jeden an:

- Ein Treffer legt seine Murmeln in ihren Farben ins Murmelglas am Holzbrett, bis zehn darin sind. Was darüber
  hinausgeht, zählt nicht für das nächste Glas.
- Ist das Glas voll und liegt eine Murmel auf dem Holz, wird eine davon zur Super-Murmel (die Logo-Murmel der
  Murmelbahn: weiß mit drei geschwungenen Bändern in Rot, Gelb und Blau), und das Glas ist wieder leer. Sie liegt
  mitten in einer Reihe ihrer Farbe und glimmt. Mehrere Super-Murmeln können auf dem Holz liegen.
- Tippt man sie und dann ein Loch ihrer Farbe, rollt sie hinein und nimmt alle Murmeln vom Holz mit, die ein freies
  Loch ihrer Farbe finden; andere Super-Murmeln bleiben liegen.
- Liegen am Ende nur noch Super-Murmeln auf dem Holz und ist im Bild sonst alles richtig, rollen sie nach 0,6 Sekunden
  von selbst hinein.
- Anders als in der App: kein Wirbel aus dem Glas und kein Harfenlauf. Die Murmeln im Glas verblassen, wenn die
  Super-Murmel entsteht (so wie in der App bei „Bewegung reduzieren“). Das Glas steht im Querformat unter den Mulden,
  im Hochformat rechts daneben.

## Kleine Anleitung (07.12.2026)

Aus der App übernommen (Yogi, 07.12.2026: „Anleitung kannst du ja schon einmal bauen“): Kärtchen aus Papier mit
denselben Texten wie in der App.

- „So geht’s“ geht beim ersten Bild nach einer Sekunde einmal auf, „Die Sammlung“ an der Wand, sobald ein Bild fertig
  ist, „Die Super-Murmel“, wenn die erste auf dem Holz liegt. Danach öffnet ein Tipp aufs Glas das Kärtchen zur
  Super-Murmel wieder, und alle drei stehen in den Einstellungen unter „Kleine Anleitung“. Ein Tipp irgendwohin
  schließt ein Kärtchen.
- Ist eine Super-Murmel schon da und das Kärtchen schon gesehen, sagt es der Hinweis oben („Eine Super-Murmel liegt
  auf dem Holzbrett …“).
- Anders als in der App: kein Kärtchen zum Sauger, denn der Sauger der Webfassung schaltet mit einem Tipp auf die
  Lampe, nicht mit dem Doppeltipp der App. Im Text zur Sammlung fehlt der Satz „Ist ein Thema ganz fertig, kommt ein neues an die Wand“,
  weil hier alle Themen schon hängen; im Text zur Super-Murmel fehlt der Wirbel.
- Welche Kärtchen schon aufgegangen sind, merkt sich der Speicher unter `guides`.

## Büchlein und Sauger wie in der App (07.12.2026)

Yogi hat die Demo getestet: „Du kannst das Büchlein noch einbauen, Till hat es gelesen und für rührend befunden.
Kannst du dem Sauger noch eine Optik geben, wie in der App? Sonst alles fein, du kannst sie dann so veröffentlichen.“

- Unter den Themen hängt unter „Wie alles anfing“ das Büchlein „Wie Murmelbild entstanden ist“, erzählt von Yogi
  (App, Werkstatt-Job #32): neun Seiten mit denselben Texten in allen fünf Sprachen, je Seite ein Bild aus Murmeln,
  die beim Umblättern an ihren Platz rollen. Blättern mit Tipp an den Rand, Wischen oder Pfeiltasten; ein Tipp
  neben das Papier oder Escape schließt es. Bei „Bewegung reduzieren“ liegen die Murmeln gleich an ihrem Platz.
- Der Sauger sieht aus wie in der App: ein Messingschild mit Lampe und Wirbel, im Querformat über dem Murmelglas,
  im Hochformat rechts daneben. Aus ist die Lampe dunkel, an grün. Anders als in der App schaltet ein Tipp, nicht
  ein Doppeltipp, denn ein Kärtchen dazu gibt es hier nicht.
- Damit ist die Demo freigegeben: Was unter „Offen“ in `notizen/demo-app-stand.md` stand (Vorschaufotos, Name,
  Hinweis auf die App, spielbares Motiv je Thema), hat Yogi mit dem Test so abgenommen.
