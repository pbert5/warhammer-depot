"""Build the two factual AoS snapshots from the reviewed December 2026 PDF."""
import hashlib
import json
import re
import sys
from pathlib import Path

import pymupdf

SOURCE = "https://assets.warhammer-community.com/eng_aos_battle_profiles_and_rules_updates_december_2026_profiles-3w1uzxhjsl-2dxdlebyik.pdf"
SHA256 = "9813c46e3760ffdcaa88c931da1c8aa71ff8c36c245ed9b1e7b96e1795311c5a"
ALLIANCES = {
    "Order": [
        "Cities of Sigmar", "Daughters of Khaine", "Fyreslayers", "Idoneth Deepkin",
        "Kharadron Overlords", "Khazalite Holds", "Lumineth Realm-lords", "Seraphon",
        "Stormcast Eternals", "Sylvaneth",
    ],
    "Chaos": [
        "Beasts of Chaos", "Blades of Khorne", "Disciples of Tzeentch", "Hedonites of Slaanesh",
        "Helsmiths of Hashut", "Maggotkin of Nurgle", "Skaven", "Slaves to Darkness",
    ],
    "Death": ["Flesh-eater Courts", "Nighthaunt", "Ossiarch Bonereapers", "Soulblight Gravelords"],
    "Destruction": [
        "Bonesplitterz", "Gloomspite Gitz", "Ironjawz", "Kruleboyz", "Ogor Mawtribes", "Sons of Behemat",
    ],
}
FIELDS = {
    "Battle Formation": "formation",
    "Spell Lore": "spellLore",
    "Prayer Lore": "prayerLore",
    "Manifestation Lore": "manifestationLore",
    "Faction Terrain": "terrain",
    "Heroic Trait": "trait",
    "Artefact of Power": "artefact",
}
FACTIONS = {name.upper(): name for names in ALLIANCES.values() for name in names}


def clean(text):
    return " ".join(text.replace("‑", "-").replace("✹", "").replace("\x07", "").split())


def content(spans):
    # Font changes split keywords on a baseline. Keep the original spaces within
    # each line and join the wrapped lines of a single cell.
    lines = {}
    for _, y, text in spans:
        lines[y] = lines.get(y, "") + text
    return clean(" ".join(lines.values()))


def strip_legends_heading(value, faction):
    """Remove the duplicated uppercase faction heading from Legends cells.

    The heading is printed after the final keyword in some PDF rows. Restrict
    this to the exact reviewed faction title and let ordinary keyword text pass
    through unchanged.
    """
    heading = faction.upper()
    suffix = re.compile(r"\s+" + re.escape(heading) + r"$")
    return suffix.sub("", value)


def preceding(spans, offset, left, right):
    start = offset
    while start and left <= spans[start-1][0] < right:
        start -= 1
    return start, content(spans[start:offset])


def extract(page, units, options):
    spans = [(s["bbox"][0], round(s["origin"][1], 1), s["text"])
             for b in page.get_text("dict")["blocks"]
             for line in b.get("lines", []) for s in line["spans"]]
    # Legends pages have multiple faction headings. Some headings are drawn
    # after the table, so resolve them by vertical position, not stream order.
    titles = [(y, FACTIONS[s]) for x, y, s in spans if s in FACTIONS and x > 100]
    titles.extend((y, "*") for _, y, s in spans if s == "UNIVERSAL MANIFESTATION LORES")
    heroes = None
    for j, (x, y, text) in enumerate(spans):
        if x < 145 and text in ("HEROES", "UNITS", "LEGENDS HEROES", "LEGENDS UNITS"):
            heroes = text.endswith("HEROES")
        if y >= 800 or not re.match(r"^\d+(?:\s*\([+-]\d+\))?\s*$", text):
            continue
        # Anchor on the numeric unit size followed by the points column.
        # A wrapped name, a change badge and a points delta are all one row.
        if 160 < x < 185:
            faction = max(title for title in titles if title[0] < y)[1]
            _, name = preceding(spans, j, 0, 150)
            px, _, price = spans[j+1]
            assert name and text.isdigit() and 200 < px < 250 and heroes is not None, (page.number, name)
            end = j + 2
            while end < len(spans) and spans[end][0] >= 253 and 165 < spans[end][1] < 800:
                end += 1
            cells = spans[j+2:end]
            keywords = content(s for s in cells if s[0] < 398)
            if page.number >= 64:
                keywords = strip_legends_heading(keywords, faction)
            notes = content(s for s in cells if 398 <= s[0] < 511)
            base = content(s for s in cells if s[0] >= 511)
            units[faction].append({
                "name": name, "points": int(price.split()[0]), "size": int(text),
                "hero": heroes, "unique": "Unique" in keywords,
                "legends": page.number >= 64,
                "reinforceable": int(text) > 1 and "cannot be reinforced" not in notes.lower(),
                "keywords": keywords, "base": base,
            })
        elif 275 < x < 310 and page.number < 58:
            faction = max(title for title in titles if title[0] < y)[1]
            if faction == "*":
                _, name = preceding(spans, j, 0, 265)
                field = "manifestationLore"
            else:
                k, name = preceding(spans, j, 145, 270)
                _, kind = preceding(spans, k, 0, 145)
                field = FIELDS.get(kind)
            if field:
                assert name, (page.number, y, field)
                options.append({"faction": faction, "field": field, "name": name, "points": int(text.split()[0])})


def main(pdf, destination):
    if hashlib.sha256(pdf.read_bytes()).hexdigest() != SHA256:
        raise ValueError("Unexpected PDF. Review the new edition's columns, pages and counts before updating the pin.")
    units = {name: [] for name in FACTIONS.values()}
    options = []
    with pymupdf.open(pdf) as doc:
        # Exclude contents, Regiments of Renown and the cross-faction White Dwarf page.
        for number in [*range(3, 59), *range(65, 75)]:
            extract(doc[number-1], units, options)
    factions = []
    for alliance, names in ALLIANCES.items():
        for name in names:
            rows = sorted(units[name], key=lambda u: u["name"])
            assert rows and len({u["name"] for u in rows}) == len(rows), name
            assert all(
                not (row["legends"] and row["keywords"].endswith(name.upper()))
                for row in rows
            ), f"legend heading leaked into keywords: {name}"
            factions.append({"name": name, "alliance": alliance, "units": rows})
    assert sum(map(len, units.values())) == 959 and len(options) == 409
    assert len({(o["faction"], o["field"], o["name"]) for o in options}) == len(options)
    assert sum(row["legends"] for rows in units.values() for row in rows) == 170
    info = {"source": SOURCE, "sourceSha256": SHA256, "edition": "Age of Sigmar 4th edition", "date": "December 2026"}
    print(sum(map(len, units.values())), "units,", len(options), "options")
    for filename, data in [("catalogue", {"factions": factions}), ("options", {"options": options})]:
        (destination / (filename + ".json")).write_text(
            json.dumps({**info, **data}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
