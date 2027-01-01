// Sprüche für die Rangliste, nach Situation sortiert; welche Situation gilt, entscheidet comment() in logic.js.
// Je Liste mindestens 8 Sprüche (so viele Spieler gibt es höchstens) und eine Anzahl, die nicht durch 3 teilbar ist:
// Dann sagt pick() in einer Runde nie zweimal dasselbe und wiederholt sich erst, wenn alle dran waren.
// {ziel} wird durch die Zielpunktzahl ersetzt.
export const SAYINGS = {
  // Runde unter 0
  minus: ['Jackpot! ⭐', 'Minus ist das neue Plus! 🤑', 'Weniger als nichts. Genial! 🧠', 'Punkte? Nein danke! 🙅', 'Rückwärts zum Sieg! 🦀', 'Ist das noch legal? 👮', 'Die Karten lieben dich! 💘', 'Frech. Einfach nur frech! 😎'],
  // Runde genau 0
  zero: ['Eiskalt! ❄️', 'Null Problemo! 😎', 'Nullkommanix! ✨', 'Null Punkte, volle Punktzahl! 💯', 'Da war wohl nix. Zum Glück! 🍀', 'Rund wie ein Donut! 🍩', 'Blitzblank geputzt! 🧽', 'Nix da, alles im Griff! 💪'],
  // Runde beendet und verdoppelt
  malus: ['Autsch, knapp daneben 😅', 'Doppelt hält besser … oder? 🙈', 'Zu früh gefreut! 🎈', 'Einmal mit allem, bitte doppelt! 🍔', 'Das war der Plan. Bestimmt. 🤥', 'Mut zur Lücke! 🕳️', 'Wer hat da „Fertig“ gerufen? 👀', 'Mal zwei? Mathe ist gemein! 🧮', 'Hoch gepokert, tief gefallen! 🎢', 'Das tat beim Zusehen weh! 🩹'],
  // ab 80 % der Zielpunktzahl
  danger: ['Achtung, knapp vor {ziel}!', 'Die {ziel} winkt schon! 👋', 'Dünnes Eis! 🧊', 'Ab jetzt nur noch kleine Karten! 🙏', 'Alarmstufe Rot! 🚨', 'Bitte nicht mehr atmen! 😬', 'Die {ziel} riecht dich schon! 👃', 'Jetzt hilft nur noch Zaubern! 🪄'],
  // mindestens einen Platz gutgemacht
  up: ['Aufholjagd läuft! 🚀', 'Platz da, jetzt komm ich! 🏎️', 'Überholspur! 💨', 'Von hinten angeschlichen! 🥷', 'Da geht noch was! 📈', 'Turbo gezündet! 🔥', 'Tschüss, ihr Schnecken! 🐌', 'Hoppla, schon vorbei! 🐇', 'Der Aufzug fährt nach oben! 🛗', 'Comeback des Tages! 🎤'],
  // großer Vorsprung
  ahead: ['Stark! 🔥', 'Einsame Spitze! 🏔️', 'Hast du ein Fernglas für uns? 🔭', 'Läuft bei dir! 🛼', 'Schon mal Kuchen holen gehen? 🍰', 'Wie machst du das bloß? 🤯', 'Auf und davon! 🦅', 'Gemütlich hier vorne, oder? 🛋️'],
  // Runde ab 30 Punkten
  big: ['Uff! Schnell vergessen! 🫣', 'Sammelst du die etwa? 🤓', 'Punkte-Großeinkauf! 🛒', 'Das gibt Muskelkater! 🏋️', 'Viel hilft nicht immer viel! 🐘', 'Hast du die 12er adoptiert? 🐣', 'Wir reden nicht darüber. 🤐', 'Falsches Spiel für viele Punkte! 🙃', 'Kassenbon bitte gut aufheben! 🧾', 'Die Karten waren schuld! 🃏'],
  // Runde beendet, ohne Malus
  closed: ['Sauber zugemacht! 🚪', 'Perfektes Timing! ⏱️', 'Zack, fertig! 💥', 'Deckel drauf! 🍲', 'So macht man das! 😏', 'Eiskalt beendet! 🧊', 'Feierabend für alle! 🔔', 'Und Abgang! 🤸'],
  // Runde mit höchstens 5 Punkten
  low: ['Kaum der Rede wert! 🤏', 'Mini-Runde, Maxi-Laune! 🎉', 'Leicht wie eine Feder! 🪶', 'Fast unsichtbar! 👻', 'Sparfuchs! 🦊', 'Nur ein paar Krümel! 🍪', 'Federleicht gelandet! 🪂', 'Da nickt der Profi! 🧐'],
  // mindestens einen Platz verloren
  down: ['Nur kurz Schwung holen! 🏃', 'Wer hat hier Öl verschüttet? 🛢️', 'Ups, falsche Richtung! 🧭', 'Kleiner Boxenstopp! 🔧', 'Ein Schritt zurück, zwei vor! 💃', 'Hey, wer hat da überholt? 😳', 'Bananenschale erwischt! 🍌', 'Das holst du wieder auf! 💪', 'Andere dürfen auch mal! 😇', 'Kurze Denkpause! 🤔'],
  // Gleichstand mit jemand anderem
  tie: ['Gleichstand! Wer zuckt zuerst? 🤠', 'Doppelgänger entdeckt! 👯', 'Im Gleichschritt, marsch! 🥁', 'Abgeschrieben? 👀', 'Zwei Köpfe, ein Gedanke! 🧠', 'Kopf an Kopf! 🐎', 'Da passt kein Blatt dazwischen! 🍃', 'Synchron wie im Ballett! 🩰'],
  // vorne, aber knapp
  first: ['Die Nase vorn! 👃', 'Nicht umdrehen! 👀', 'Oben ist die Luft dünn! 🏔️', 'Die Krone wackelt noch! 👑', 'Schön vorne bleiben! 🥇', 'Bitte recht freundlich, Platz 1! 📸', 'Alle wollen deinen Platz! 🪑', 'Psst, nicht übermütig werden! 🤫', 'Ganz schön flott unterwegs! 🛵', 'Vorne gibt’s die Snacks! 🍿'],
  // hinten
  last: ['Letzte lachen am besten! 😂', 'Von hinten sieht man alles! 🔭', 'Anlauf nehmen gehört dazu! 🏃', 'Das ist nur Taktik. Psst! 🤫', 'Aufholjagd startet … gleich! 🐢', 'Du machst es nur spannend! 🍿', 'Nach euch, bitte! 🎩', 'Nächste Runde wird deine! 🍀', 'Dabei sein ist alles! 🏅', 'Die Karten schulden dir was! 🃏'],
  // irgendwo dazwischen
  middle: ['Goldene Mitte! 🥪', 'Undercover im Mittelfeld! 🕵️', 'Ganz entspannt dabei! 😌', 'Lauert wie eine Katze! 🐈', 'Nicht zu heiß, nicht zu kalt! 🛁', 'Unauffällig, aber gefährlich! 🦈', 'Alles noch drin! 🎯', 'Stille Wasser sind tief! 🌊', 'Da braut sich was zusammen! 🧙', 'Abwarten und Tee trinken! 🫖'],
  // Spiel vorbei, gewonnen
  won: ['Sieg! Bitte einmal verbeugen! 🎩', 'Die Krone sitzt! 👑', 'Autogramme gibt’s später! ✍️', 'Wer kann, der kann! 😎', 'Ab in die Ruhmeshalle! 🏛️', 'Bitte Konfetti nachfüllen! 🎊', 'Das war Weltklasse! 🌍', 'Siegertanz, jetzt! 🕺'],
  // Spiel vorbei, nicht gewonnen
  lost: ['Revanche? Sofort! 🥊', 'Nächstes Mal gewinnst du! 🍀', 'Im Herzen auf Platz 1! 💛', 'Das war nur das Aufwärmen! 🤸', 'Die Karten waren gezinkt! 🃏', 'Knapp vorbei ist auch dabei! 😄', 'Trostkeks gefällig? 🍪', 'Noch eine Runde? Bitte! 🥺'],
};

/**
 * Spruch zur Situation. Bewusst kein Zufall: Derselbe Stand zeigt beim erneuten Öffnen denselben Spruch,
 * ein anderes Spiel beginnt an einer anderen Stelle der Liste.
 */
export function pick(kind, game, i) {
  const list = SAYINGS[kind];
  let start = 0;
  for (const c of `${game.id}${kind}`) start = (start * 31 + c.charCodeAt(0)) % 9973;
  return list[(start + game.rounds.length * 3 + i) % list.length].replace('{ziel}', game.target);
}
