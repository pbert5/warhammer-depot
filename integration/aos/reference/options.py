#!/usr/bin/env python3
"""Extract Age of Sigmar army options from Games Workshop's pinned PDF."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path

import fitz

SOURCE = "https://assets.warhammer-community.com/eng_aos_battle_profiles_and_rules_updates_december_2026_profiles-3w1uzxhjsl-2dxdlebyik.pdf"
FACTIONS = (
    "Cities of Sigmar", "Daughters of Khaine", "Idoneth Deepkin",
    "Kharadron Overlords", "Khazalite Holds", "Lumineth Realm-lords",
    "Seraphon", "Stormcast Eternals", "Sylvaneth", "Blades of Khorne",
    "Disciples of Tzeentch", "Hedonites of Slaanesh", "Helsmiths of Hashut",
    "Maggotkin of Nurgle", "Skaven", "Slaves to Darkness",
    "Flesh-eater Courts", "Nighthaunt", "Ossiarch Bonereapers",
    "Soulblight Gravelords", "Gloomspite Gitz", "Ironjawz", "Kruleboyz",
    "Ogor Mawtribes", "Sons of Behemat",
)
FIELDS = {
    "Battle Formation": "formation",
    "Spell Lore": "spellLore",
    "Prayer Lore": "prayerLore",
    "Manifestation Lore": "manifestationLore",
    "Faction Terrain": "terrain",
    "Heroic Trait": "trait",
    "Artefact of Power": "artefact",
}


def clean(value: object) -> str:
    value = str(value or "").replace("‑", "-").replace("✹", "")
    return re.sub(r"\s+", " ", value).strip()


def points(value: object) -> int:
    match = re.search(r"\d+", clean(value).replace(",", ""))
    return int(match.group()) if match else 0


def extract(pdf: Path) -> dict[str, object]:
    document = fitz.open(pdf)
    headings = {name.upper(): name for name in FACTIONS}
    found: list[dict[str, object]] = []
    current: str | None = None
    universal = False

    for page in document:
        page_lines = [clean(line) for line in page.get_text().splitlines()]
        universal_page = "UNIVERSAL MANIFESTATION LORES" in page_lines
        if universal_page:
            universal = True
            current = None
        if not universal_page:
            for line in page_lines:
                if line.upper() in headings:
                    current = headings[line.upper()]
        if not hasattr(page, "find_tables"):
            continue
        for table in page.find_tables().tables:
            rows = table.extract()
            if not rows:
                continue
            header = [clean(cell) for cell in rows[0]]
            if "NAME" not in header or "POINTS" not in header:
                continue
            name_index = header.index("NAME")
            points_index = header.index("POINTS")
            type_index = header.index("TYPE") if "TYPE" in header else None
            if type_index is None and not universal:
                continue
            for row in rows[1:]:
                if len(row) <= max(name_index, points_index):
                    continue
                kind = clean(row[type_index]) if type_index is not None and type_index < len(row) else ""
                field = FIELDS.get(kind) if kind else "manifestationLore"
                name = clean(row[name_index])
                if not field or not name or name.upper() in {"NAME", "TYPE"}:
                    continue
                found.append({
                    "faction": current if current else "*",
                    "field": field,
                    "name": name,
                    "points": points(row[points_index]),
                })

    unique = {(row["faction"], row["field"], row["name"], row["points"]): row for row in found}
    rows = sorted(unique.values(), key=lambda row: (str(row["faction"]), str(row["field"]), str(row["name"])))
    return {
        "source": SOURCE,
        "sourceSha256": hashlib.sha256(pdf.read_bytes()).hexdigest(),
        "edition": "Age of Sigmar 4th edition",
        "date": "December 2026",
        "options": rows,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("pdf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    payload = extract(args.pdf)
    args.output.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {len(payload['options'])} options")


if __name__ == "__main__":
    main()
