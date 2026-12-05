// James's rare goofy loss bark (approved by Jim; a private in-joke). Speech bubble only, never story text.
// ~1 in 8 losses, never on two losses close together, alternates the two lines.
export const BARKS = ['It\'s the Jews.', 'Every. Single. Time.'];
// seed: pass a number both phones agree on (scores etc.) so online play shows the same thing on both screens
export function rollBark(app, seed) {
  app._barkN = (app._barkN || 0) + 1;
  if (app._barkLast && app._barkN - app._barkLast < 3) return null;
  const r = seed == null ? Math.random() : ((Math.sin(seed * 12.9898 + app._barkN * 78.233) * 43758.5453) % 1 + 1) % 1;
  if (r >= 1 / 8) return null;
  app._barkLast = app._barkN; app._barkIdx = ((app._barkIdx ?? -1) + 1) % BARKS.length;
  return BARKS[app._barkIdx];
}
