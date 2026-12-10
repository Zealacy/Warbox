// The title screen's yellow splash line, which bounces beside the logo and changes every few seconds (or when
// clicked), and the scribbled credit line, whose two names swap places each time the game is opened.
export const SPLASHES = [
  'What’s more fun than toy war?',
  'Warbox, it’s a box of war',
  'Colin is a genius',
  'Play the tutorial if you have never played',
  'Does multiplayer work? I don’t know',
  'Where else can you go from swords to tanks in 15 minutes?',
  'For all my low attention span individuals who have played a little too much AI Polytrack',
  'Play Pacific Huck, it’s fun',
  'Try Archipelago on hard mode with a large map',
  'Warbox, it’s like a sand box but not really',
  'What rank are you?',
  'These texts are not ai',
  'Boxwar, it’s a war of box',
  'Maybe it’s time to hop off, you’ve played enough',
  'Yo maybe do your school work, and play this at home',
  'Are you doing this on your school computer?',
  'Is Warbox one of the most fun games you’ve ever played? Yes!',
  'If you have any suggestions, please keep them to yourself and leave our developers alone',
];

// Every line once before any line comes round again, and never the same line twice in a row.
let bag = [], last = '';
export function nextSplash() {
  if (!bag.length) {
    bag = SPLASHES.slice();
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (bag[bag.length - 1] === last) bag.unshift(bag.pop());
  }
  return (last = bag.pop());
}
// Long lines are set smaller, the way the splash shrinks to fit.
export const splashSize = text => Math.round(Math.max(15, Math.min(25, 33 - text.length * 0.3)));

const NAMES = ['Colin Parish', 'Ben Barnhart'];
let first = null;
export function credit() {
  if (first === null) {
    try { const k = 'warbox.creditFirst', was = +(localStorage.getItem(k) || 1); first = 1 - was; localStorage.setItem(k, String(first)); }
    catch { first = Math.random() < 0.5 ? 0 : 1; }
  }
  return `A game created by ${NAMES[first]} and ${NAMES[1 - first]}`;
}
