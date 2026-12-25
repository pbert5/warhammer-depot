# Space Ork glyph library

Source artwork is the supplied **Space Ork Glyphs N’ Runes** reference credited
to Voidghost (2024). The sprite contains all 419 boxed symbols, including alternate
forms, clan and group marks, phonetic runes, and numerals. The 252 records in
`ork-glyphs.ts` give their labels, meanings, and sprite locations.

Each sprite cell is 52 × 52 pixels. `first` is the zero-based cell index in row
order, and `variants` gives the number of consecutive cells for that entry.
`getOrkGlyph` looks up a record by ID and `orkGlyphMask` returns the CSS mask
for its first or any alternate form. The mask takes the color of its element.

`WeaponIcon` places a decorative glyph next to a readable weapon name. Weapon
families map to the same glyph across Depot and battle. Weapon names without a
known family use the ranged, melee, or special-weapon glyph, as applicable.

## Aeldari symbols

The Aeldari catalogue uses battlefield role icons derived from datasheet
keywords. Named units and model roles can also display a pictogram from
`aeldari-defaults.ts`. Weapon profiles use a class icon based on their type
and keywords, with an additional marking for selected weapons. The markings
are original app artwork inspired by the [Eldar Runes & Symbols archive](https://eldar.arhicks.co.uk/miscellaneous/eldar_runes.php).

Shared weapon assignments in Symbol settings take precedence over these defaults.

## Color symbols

The optional switch in Settings saves a profile override. The Appearance sheet
also supports shared defaults and per-pack settings. Legacy assignment exports
contain only symbol and grouping choices. The palette draws on the
[Ork clan colours in Brutal Kunnin’](https://www.warhammer-community.com/en-gb/articles/Deg5HlBE/we-looted-the-entire-first-chapter-from-brutal-kunnin-and-you-can-read-it-here/)
and the [Aeldari painting guide](https://www.warhammer-community.com/en-gb/articles/s9vyktok/starting-an-aeldari-army-in-warhammer-40000-everything-you-need-to-know-from-painting-to-lore/).
Weapon family colours are visual cues chosen for this app. Each hue has
light and dark theme variants. Forced-colours mode keeps system colours.
