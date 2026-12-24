#!/usr/bin/env python3
"""Extract the unit rows from Games Workshop's pinned Battle Profiles PDF.

The PDF is intentionally kept outside the repository.  Running this script in
the data-refresh container with --source produces the reviewed JSON consumed by
the Age of Sigmar reference UI.
"""
import argparse, hashlib, json, re
from pathlib import Path

import fitz

SOURCE = "https://assets.warhammer-community.com/eng_aos_battle_profiles_and_rules_updates_december_2026_profiles-3w1uzxhjsl-2dxdlebyik.pdf"
ALLIANCES = {
    "Cities of Sigmar": "Order", "Daughters of Khaine": "Order", "Idoneth Deepkin": "Order",
    "Kharadron Overlords": "Order", "Khazalite Holds": "Order", "Lumineth Realm-lords": "Order",
    "Seraphon": "Order", "Stormcast Eternals": "Order", "Sylvaneth": "Order",
    "Slaves to Darkness": "Chaos", "Blades of Khorne": "Chaos", "Disciples of Tzeentch": "Chaos",
    "Hedonites of Slaanesh": "Chaos", "Maggotkin of Nurgle": "Chaos", "Skaven": "Chaos",
    "Flesh-eater Courts": "Death", "Nighthaunt": "Death", "Ossiarch Bonereapers": "Death",
    "Soulblight Gravelords": "Death", "Beasts of Chaos": "Chaos", "Bonesplitterz": "Destruction",
    "Gloomspite Gitz": "Destruction", "Helsmiths of Hashut": "Chaos", "Ironjawz": "Destruction",
    "Kruleboyz": "Destruction", "Ogor Mawtribes": "Destruction", "Sons of Behemat": "Destruction",
}
FACTIONS = set(ALLIANCES)

def clean(value):
    value = str(value or "").replace("\x07", "").replace("✹", "").replace("‑", "-")
    value = re.sub(r"[\x00-\x1f]", "", value)
    value = re.sub(r"\s+", " ", value).strip()
    value = re.sub(r"\b([A-Z]) (?=[a-z])", r"\1", value)
    value = value.replace("andCelennar", "and Celennar")
    return value

def cells(value):
    return [clean(part) for part in str(value or "").splitlines() if clean(part)] or [""]

def integer(value, default=0):
    match = re.search(r"\d+", clean(value).replace(",", ""))
    return int(match.group()) if match else default

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("pdf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    document = fitz.open(args.pdf)
    found = {name: [] for name in FACTIONS}
    current = None
    headings = {name.upper(): name for name in FACTIONS}
    for page in document:
        lines = [clean(line) for line in page.get_text().splitlines()]
        # Legends pages are grouped by grand alliance and do not identify the
        # originating faction. Keep them out until a reviewed mapping exists.
        if any(line.upper().startswith("WARHAMMER LEGENDS") for line in lines[:6]):
            continue
        for line in lines:
            if line.upper() in headings:
                current = headings[line.upper()]
        if not current or not hasattr(page, "find_tables"):
            continue
        tables = page.find_tables().tables
        for table in tables:
            rows = table.extract()
            if not rows:
                continue
            header = clean(" ".join(clean(value) for value in rows[0] if value is not None))
            if "UNIT SIZE" not in header or "POINTS" not in header:
                continue
            is_hero_table = "HEROES" in header
            name_index = 0
            size_index = next((i for i, value in enumerate(rows[0]) if "UNIT SIZE" in clean(value)), 1)
            points_index = next((i for i, value in enumerate(rows[0]) if "POINTS" in clean(value)), 2)
            keyword_index = next((i for i, value in enumerate(rows[0]) if "RELEVANT KEYWORDS" in clean(value)), None)
            base_index = next((i for i, value in enumerate(rows[0]) if "BASE SIZE" in clean(value)), None)
            notes_index = next((i for i, value in enumerate(rows[0]) if "NOTES" in clean(value)), None)
            for row in rows[1:]:
                if len(row) <= max(name_index, size_index, points_index):
                    continue
                names = cells(row[name_index])
                sizes = cells(row[size_index])
                points_values = cells(row[points_index])
                notes_values = cells(row[notes_index]) if notes_index is not None and notes_index < len(row) else []
                keyword_values = cells(row[keyword_index]) if keyword_index is not None and keyword_index < len(row) else []
                base_values = cells(row[base_index]) if base_index is not None and base_index < len(row) else []
                for index, name in enumerate(names):
                    if not name or name in {"HEROES", "UNITS", "LEGENDS UNITS"}:
                        continue
                    points = integer(points_values[index] if index < len(points_values) else points_values[0])
                    size = integer(sizes[index] if index < len(sizes) else sizes[0])
                    if points <= 0 or size <= 0:
                        continue
                    notes = notes_values[index] if index < len(notes_values) else (notes_values[0] if notes_values else "")
                    keywords = keyword_values[index] if index < len(keyword_values) else (keyword_values[0] if keyword_values else "")
                    legends = "legends" in current.lower() or "warhammer legends" in notes.lower()
                    found[current].append({
                        "name": name,
                        "points": points,
                        "size": size,
                        "hero": is_hero_table,
                        "unique": False,
                        "legends": legends,
                        "reinforceable": size > 1 and "cannot be reinforced" not in notes.lower(),
                        "keywords": keywords,
                        "base": base_values[index] if index < len(base_values) else (base_values[0] if base_values else ""),
                    })
    factions = []
    for name, units in ALLIANCES.items():
        deduped = list({(unit["name"], unit["points"], unit["size"]): unit for unit in found[name]}.values())
        if deduped:
            factions.append({"name": name, "alliance": units, "units": deduped})
    payload = {
        "source": SOURCE,
        "sourceSha256": hashlib.sha256(args.pdf.read_bytes()).hexdigest(),
        "edition": "Age of Sigmar 4th edition",
        "date": "December 2026",
        "factions": factions,
    }
    args.output.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {sum(len(f['units']) for f in factions)} units in {len(factions)} factions")

if __name__ == "__main__":
    main()
