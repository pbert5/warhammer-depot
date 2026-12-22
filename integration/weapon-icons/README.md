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
