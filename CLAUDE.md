# Warbox notes for Claude

## Version numbers

Versions are MAJOR.MINOR.PATCH (for example 2.2.1). The number in `package.json` and the heading in `CHANGELOG.md` must match.

- **Small update → third number** (2.2 → 2.2.1): a change players will barely notice, such as bug fixes, balance tweaks, small polish or speed-ups.
- **Larger update → second number** (2.2 → 2.3, resetting the third): a change players will clearly notice, such as a new look, new features, new modes or a big change to how the game plays.
- **First number (2 → 3): only when the owner asks for it.** Never raise it on your own judgement.

Judge an update's size by how much it changes the game for players, not by how hard it was to build. A large rewrite that players can't see is a small update; a few lines that change how every match plays can be a larger one.

Write a version as 2.2 when the third number is 0, and as 2.2.1 otherwise.
