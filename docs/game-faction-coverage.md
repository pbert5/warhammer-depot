# Game and faction coverage

This review applies the [game UI design standard](game-design-standard.md) to the
catalogues bundled on 25 December 2026. Use the tables to find affected factions
when changing a parser, a profile, an icon or a rule. Counts describe the data
available to Depot. A listed profile can still lack a photograph or rule text.

The [browser sweep](../integration/battle/e2e/faction-coverage.spec.ts) opens
a representative entry for every 40K, Age of Sigmar, Epic and Necromunda
2026 faction on desktop and at widths of 390 and 360 px. It checks the route, a contextual
explanation, page width and same-origin request failures. It also exercises
both recruitment editions for the five classic houses. Separate suites cover
the gang guides and both Gorkamunda factions below. These are samples within
each faction. Individual loadouts, poses and rule combinations need their own checks.

## Warhammer 40,000

The built catalogue has **1,659 datasheets across 24 factions**. Counts include
Legends and Forge World entries. Enable both settings to inspect the whole list.
All four Adeptus Titanicus entries need the Forge World setting. The figures
come from the built `/data/index.json` and each faction's `faction.json`.

| Faction | Datasheets | Legends | Forge World |
| --- | ---: | ---: | ---: |
| Adepta Sororitas | 38 | 5 | 0 |
| Adeptus Custodes | 31 | 0 | 13 |
| Adeptus Mechanicus | 38 | 4 | 0 |
| Adeptus Titanicus | 4 | 0 | 4 |
| Aeldari | 99 | 23 | 2 |
| Astra Militarum | 135 | 63 | 2 |
| Chaos Daemons | 101 | 27 | 0 |
| Chaos Knights | 37 | 10 | 9 |
| Chaos Space Marines | 111 | 53 | 0 |
| Death Guard | 71 | 35 | 0 |
| Drukhari | 46 | 9 | 0 |
| Emperor’s Children | 23 | 0 | 0 |
| Genestealer Cults | 139 | 51 | 1 |
| Grey Knights | 31 | 5 | 1 |
| Imperial Agents | 46 | 17 | 0 |
| Imperial Knights | 28 | 0 | 9 |
| Leagues of Votann | 22 | 0 | 0 |
| Necrons | 64 | 12 | 1 |
| Orks | 67 | 12 | 1 |
| Space Marines | 291 | 108 | 2 |
| T’au Empire | 62 | 19 | 4 |
| Thousand Sons | 60 | 26 | 0 |
| Tyranids | 57 | 5 | 2 |
| World Eaters | 58 | 28 | 0 |

The roster **Rules** tab walks through an 11th-edition turn for every army.
Orks have phase-specific tactics, Waaagh! timing and advice for units that
rile up the roster. Add faction-specific decisions, timings and examples for
the remaining armies.

The [play view tests](../integration/battle/e2e/casualties.spec.ts) cover
movement, range, effects, casualties, equipment changes and the return to
the selected unit. [Art checks](../integration/battle/e2e/rules-art.spec.ts)
cover catalogue symbols and portrait galleries. Verify the name and bearer of
a weapon before reusing an image from another unit.

## Age of Sigmar

The [battle profiles](../integration/aos/web/catalogue.json) contain **959
entries across 28 factions**. Beasts of Chaos, Bonesplitterz and Fyreslayers
have only Legends entries here. Direct links to those entries reveal Legends.
The local source includes points, size, role flags, keywords or regiment options
and bases where recorded. **Combat profiles and warscroll abilities remain
incomplete for every faction.** The Coverage control identifies this limit.
Keep the reinforcement and enhancement totals on saved units distinct from
their printed base points.

| Faction | Entries | Legends |
| --- | ---: | ---: |
| Beasts of Chaos | 22 | 22 |
| Blades of Khorne | 37 | 9 |
| Bonesplitterz | 12 | 12 |
| Cities of Sigmar | 73 | 2 |
| Daughters of Khaine | 27 | 5 |
| Disciples of Tzeentch | 33 | 5 |
| Flesh-eater Courts | 30 | 3 |
| Fyreslayers | 1 | 1 |
| Gloomspite Gitz | 49 | 9 |
| Hedonites of Slaanesh | 36 | 6 |
| Helsmiths of Hashut | 19 | 1 |
| Idoneth Deepkin | 22 | 2 |
| Ironjawz | 20 | 2 |
| Kharadron Overlords | 21 | 1 |
| Khazalite Holds | 35 | 0 |
| Kruleboyz | 21 | 2 |
| Lumineth Realm-lords | 29 | 2 |
| Maggotkin of Nurgle | 39 | 4 |
| Nighthaunt | 32 | 5 |
| Ogor Mawtribes | 38 | 2 |
| Ossiarch Bonereapers | 28 | 2 |
| Seraphon | 38 | 2 |
| Skaven | 49 | 6 |
| Slaves to Darkness | 66 | 17 |
| Sons of Behemat | 13 | 0 |
| Soulblight Gravelords | 50 | 15 |
| Stormcast Eternals | 93 | 30 |
| Sylvaneth | 26 | 3 |

## Epic 40,000

The [profile catalogue](../integration/epic/web/profiles.json) has **138
profiles** and [57 variant records](../integration/epic/web/variants.json).
Of 709 choices across 48 detachments, **559 have one matching base profile,
two have multiple candidates and 148 have no match**. The final three
columns count choices. The [matching tests](../integration/epic/web/relations.test.ts)
track the split by faction.

| Faction | Profiles | Variants | Detachments | One match | Multiple | Unlinked |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chaos | 26 | 0 | 8 | 105 | 0 | 41 |
| Eldar | 23 | 10 | 6 | 90 | 0 | 11 |
| Imperium | 45 | 38 | 15 | 181 | 2 | 32 |
| Orks | 13 | 0 | 7 | 47 | 0 | 21 |
| Squats | 12 | 8 | 7 | 80 | 0 | 26 |
| Tyranids | 19 | 1 | 5 | 56 | 0 | 17 |

Inspect the modifier text even when a base profile matches. For example, a
variant can lose a rule the base unit has. The two ambiguous entries are
Imperium Inquisitor Lords on a bike and in a Land Speeder. Show the candidate
profiles separately. For a missing match, keep the detachment composition and
source accessible. Some choices describe groups or upgrades.

## Necromunda

The 2023 starter catalogue has **26 house profiles and one hired gun**.
The 2026 reference has **177 profiles across 17 factions**. The
[16 gang guides](../integration/necromunda/web/gang-guide-data.ts) supply
148 standard profiles plus 12 exclusive to Escher and Orlock journal lists.
The [Goliath lists](../integration/necromunda/web/goliath-fighters.ts)
supply 12 standard profiles, two Furnace Brutes and three Unborn specialists.

The table counts a profile once per faction across all of its lists. Each of the 25
recruitment lists can offer fewer choices. Offer counts refer to the five
classic houses’ market entries in each edition, including separate prices and
variants. A dash means that the corresponding starter or market data is
outside this table.

| Faction | 2023 fighters | 2023 equipment offers | 2026 fighters | 2026 lists | 2026 market offers |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ash Waste Nomads | — | — | 10 | 1 | — |
| Chaos Helot Cult | — | — | 7 | 1 | — |
| Corpse Grinder Cult | — | — | 5 | 1 | — |
| Free Ogryns | — | — | 4 | 1 | — |
| Genestealer Cults | — | — | 8 | 1 | — |
| House Cawdor | 6 | 63 | 11 | 3 | 41 |
| House Delaque | 5 | 68 | 9 | 1 | 37 |
| House Escher | 5 | 77 | 19 | 3 | 58 |
| House Goliath | 5 | 94 | 17 | 3 | 55 |
| House Orlock | 5 | 86 | 18 | 3 | 55 |
| House Van Saar | — | — | 8 | 1 | — |
| Ironhead Squat Prospectors | — | — | 10 | 1 | — |
| Outcasts | — | — | 6 | 1 | — |
| Palanite Enforcers | — | — | 10 | 1 | — |
| Spyrer Hunting Party | — | — | 6 | 1 | — |
| The Malstrain | — | — | 5 | 1 | — |
| Venators | — | — | 24 | 1 | — |

Use the edition, gang, list and fighter together when checking eligibility.
A house price alone cannot establish who may buy an item. The
[guide checks](../integration/necromunda/web/gang-guide.test.ts) cover list
membership, prices, profiles, photo availability and topics. The
[guide browser tests](../integration/necromunda/e2e/gang-guides.spec.ts)
open each journal and check its gang rules and armoury. The six sections cover
fighters, gang rules, armouries, skills and tactics, campaigns and lore.
Use the list selector
to compare Cawdor paths, Escher Wyld Hunts and Chymist Cults, or Orlock
Wrecking Crews and Outrider Gangs. Venators use individual Gang Legacies.
The [recruitment prices](../integration/necromunda/web/guide-stock.json)
include separate entries for different lists. The profile links point to
the [N26 gang lists](https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/).
Each guide links its reference material and names the applicable book.

Label a representative house image when the exact variant lacks a portrait.
Arbelesta’s weapon image is unsuitable as a fighter portrait.

[Recruitment checks](../integration/necromunda/e2e/necromunda.spec.ts)
exercise switching templates, explaining skill sets and suggesting owned models.
Suggestions match the house and exact fighter type. Fighters in recovery still
count against the collection. Dead and retired fighters do not. Choosing a
suggestion creates an editable draft and leaves inventory unchanged.

## Gorkamunda

The [mob catalogue](../integration/gorkamunda/web/gork-fighters.ts) has **13
Ork Mobs profiles and 14 Gretchin Revolutionary Committee profiles**. Reach
both from Necromunda’s Gorkamunda section. Keep their Teef, Skars, equipment,
vehicle and campaign rules separate from house recruitment. Show the Orks’
allegiance and warpaint or the Committee’s philosophy with the relevant rule.

The [mob tests](../integration/necromunda/e2e/gorkamunda-necromunda.spec.ts)
check both factions, including how to inspect a card without choosing it,
confirm replacement of an edited draft, preserve Squig ownership and open
the illustrated field guide and source PDF.
