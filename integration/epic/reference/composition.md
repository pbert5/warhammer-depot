# Detachment composition

`extract-composition.mjs` reads each list URL recorded in the checked-in catalogue and writes the display notes to `../web/composition.json`. A list describes one detachment. Count choices within that detachment, including choices with multiple units. Where the source has a `forEach` condition, keep the qualifying formation in the note.

The extractor records the published chain of command, explicit HQ charges and formation limits. It omits maintenance notes and unbound upgrade constraints. The builder uses these notes for reference and leaves selection legality to the player.

Follow the [snapshot refresh instructions](README.md) to regenerate and validate the notes.
