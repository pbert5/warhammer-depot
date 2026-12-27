# Game UI design standard

**A player should be able to take a turn from the roster preview, look up
any value and change a choice without losing their place.**

Use **Depot 40K** as the visual model for every system. Use **40K and Munda
Manager** to decide what information belongs together. Keep the vocabulary,
units, turn sequence and rules of the selected game and edition. This standard
applies to all games, variants and supplements. It describes the target,
including behavior that some screens still lack.

The [faction coverage review](game-faction-coverage.md) lists the available
profiles and known gaps by system, faction and house.

## What the player can see

| Level | Player's question | What belongs here |
| --- | --- | --- |
| 1. Roster preview | What can I do now? | Force totals, groups and warnings. Each card shows identity, role, current strength or status, movement, key defenses, attacks and actions for this phase. Keep the next roll and a direct **Edit** action visible on the collapsed card. |
| 2. Unit or fighter sheet | What did I bring? | Current profiles, models and bearers, active kit, weapon modes, abilities, attachments, upgrades and ongoing effects. Show their costs, limits and relevant play controls. Offer **Edit** and **Full reference** here. |
| 3. In-place explanation | What does this mean here? | One tap on **any** game fact at any level opens its meaning, the applicable rule and the calculation or consequence for this selection. Link to related entries. |
| 4. Full reference | What else applies? | Searchable rules, complete profiles and variants, composition, alternatives, exceptions, related units, source and edition, galleries and optional lore. Make each entry reachable directly and through browsing. |

These are independent entry points. A player can inspect a stat directly on a
roster card or start in **Reference** without owning a model or creating a
roster. Support both search and browsing by game → faction or house → topic →
entry → variant. Cross-link in both directions, for example from a fighter to
its weapon and from that weapon to eligible fighters. Keep inspection
available in read-only views and show editing controls only to editors.

### Read the preview in play order

Start with who is acting and what has changed. Put movement rules beside
movement. Group attacks by use, then by weapon and mode. Keep the bearer
count, range, dice, hit threshold, strength, save modifier and damage together
where the game uses them. Put triggers, choices and exceptions beside the
roll they affect. Keep the same order when a wide sheet stacks on a phone.

Group identical models and loadouts with counts. Separate different effects,
bearers or profiles that change a decision. Mark alternatives with **OR** or
**Choose 1** and additional attacks with **+** and a label. Preserve dice
expressions. Distinguish base values, conditional bonuses and current totals.
If the bearer is unknown, show a per-weapon value and explain the uncertainty.
Only omit a default when the key explains it and the full profile still
shows it. The compact 40K row does this for AP 0 and Damage 1.

For example, marking a specialist out of action in a 40K battle updates the
survivor count and removes that model's attacks from both card and sheet.
Restoring the model restores the attacks. Neither action changes the saved
loadout or the number of miniatures owned.

## Make every game fact explainable

Names, icons, abbreviations, stat labels **and values**, counts, costs,
keywords, traits, restrictions, status, warnings and derived totals all need
an obvious click, tap and keyboard target. A label and its value can share
one control. Keep inspection separate from editing, selecting a template,
spending resources or marking casualties.

Open a named panel near the trigger, or a sheet that fits the phone. Lead
with the answer, then show when it applies, who can use it, what to roll or
change, duration, exceptions and how the displayed value was derived. Link
to the full rule, related terms and the relevant source section. Close or
Escape dismisses only the top layer. Restore focus, scroll, search, filters,
selection and any unsaved draft.

Render rule keywords programmatically wherever they appear in stored text,
including bracketed references such as **[Sustained Hits 1]** and plain
references such as **Lethal Hits**. Normalize case, whitespace and number
words for matching while preserving the source spelling in the page. Match
the game and edition's glossary before making a reference interactive. A
recognized keyword gets a real button with an accessible name containing its
name and value. Unknown, faction-specific or unverified terms remain readable
text and carry a coverage warning when the view supports one.

Tapping or activating a recognized keyword opens a small anchored definition
popup beside the reference. The popup names the keyword exactly as displayed,
states its value and context, gives a concise plain-language effect, and
identifies the game edition and source. Keep the popup within the viewport on
390 × 844 and 360px screens. The next tap anywhere closes it, and
Escape or an explicit close control closes it as well. Return focus to the
keyword button and keep the surrounding sheet, scroll position and draft
intact. Use an underline, border or other shape together with the accent
color, and keep a visible keyboard focus ring. Space inline targets so adjacent terms can be tapped individually.
Do not rely on color alone. Do not use motion that obscures the rule or
prevents dismissal.

Let players combine values in a categorical filter without holding a modifier
key. Match any selected value within a group and every active group across
groups. Keep search and sorting available alongside the filters. Clearing
a group includes all its values. Expose each selection to keyboard and
screen-reader users, and preserve the combination when returning from a card.

When a card opens a summary from a list, put **Previous** and **Next** at the
bottom and keep the controls in place as the summary changes height. Follow
the visible card order after filtering, sorting and grouping.
Stop at the first and last cards. Closing the summary returns to the opening
card and preserves the list's state.

**Example · 40K** — Tap **AP −1** on a weapon. The panel names the weapon
and says “Armour penetration. Subtract 1 from the target’s armour save roll.
With no other modifiers, a 3+ armour save now needs a 4 or higher.
Invulnerable saves ignore AP.” From there, open the saving throw rule or
the weapon's full profile, then return to that attack.

Cover the whole game in-app, from setup, mission and deployment through
turn order, actions, targeting, terrain, combat, damage, morale, scoring,
end conditions and any campaign or post-game procedures. Include faction
rules, tables, skills, equipment, vehicles and exceptions where applicable.
Give each rule an edition and source. Use the same explanation wherever
the term appears in that context. An external link alone leaves a gap.
Flag missing or uncertain coverage, say what needs checking and preserve
custom entries. Never infer a rule from a matching name in another edition.

## Visual language

Use compact groups, short labels, aligned tabular numbers and stable column
positions. Let names wrap and split wide stat lines into labeled groups
before shrinking text or hiding a value. Use Depot's accent for the next
roll or a changed cost, muted text for qualifiers, and warning or danger
colors for restrictions or errors. Pair color with shape and text so the
meaning survives both themes, disabled symbol colors and forced colors.
Keep touch targets distinct and keyboard focus visible.

Give every system type icons for factions, units, roles, models, weapons,
equipment, abilities and states. Honor explicit symbol assignments first,
then use the most specific available unit, faction or army mark. Otherwise
use the matching **Ork glyph** for the family or type. A fallback identifies
the function without changing the displayed faction. Keep a readable name,
an accessible label and the same meaning across every view.

### Weapon key

![Depot range and effect arrows with the crossed-blades melee convention](weapon-key.svg)

Use the same notation everywhere a weapon appears, including search results,
market and equipment lists, collection, template picker, editor, roster,
sheet and full reference. Keep a local **Weapon key** and make each mark
open its explanation. The weapon family icon and the profile's range or
melee mark answer different questions. Show both.

| Mark | Meaning and behavior |
| --- | --- |
| Up arrow | Every ranged profile gets an arrow. In 40K bar mode each full bar is 12″ and a half bar is 6″. Show the exact distance on inspection. Keep the arrow with numeric ranges, unusual values or the inches preference. Never round to fit the bars. |
| Side arrows | For 40K Rapid Fire, one branch per extra attack up to four, then a labeled bonus for larger or variable values. For **18″ · Rapid Fire 2**, show two branches and explain **two extra attacks per weapon within 9″**. |
| Circle or filled triangle | The 40K arrow tail shows Blast with a circle and Torrent with a filled triangle. The explanation spells out the effect and conditions. |
| Crossed blades | Use this mark in the same position for every melee profile. Add the listed reach if there is one. Tap for engagement, eligible targets, weapon choices and extra attacks. Give a dual-use weapon separate ranged and melee rows. |

Keep the arrow in every game. Beside it, show short and long ranges with
their accuracy modifiers in Necromunda, or the printed range in centimetres
in Epic. Reserve 40K's inch bars for compatible distances.
Keep edition-specific effects in the game's own key. A shared name such as
Rapid Fire can describe different mechanics.

### Pictures and lore

Aim for a picture of every faction, unit, model, vehicle, item and selectable
build. Prefer the exact variant. Otherwise label the representative photo
and describe what differs, including identifying equipment. With no image,
keep the glyph, name and identifying description. A photo never determines
what is equipped or legal.

Use thumbnails in lists, with a separate enlargement control and a captioned
gallery for comparing variants. Keep the card usable if the image fails.
Link available **Lore** from the subject and its reference entry. Keep it
easy to open independently of the rules, even when flavor text is collapsed.

## From collection to playable roster

**Collection → suggestions.** Record physical models, quantities, build
state, equipment and identifying details. A kit or unit template helps
organize those models. Splitting a specialist out of a group preserves the
total. Suggest compatible units, sizes and variants while building a roster.
Show which owned models fit, how many remain, what is missing and which
unsorted or ambiguous models need review. Count a model against availability
only once within a draft. Removing a unit frees its models for another choice.
Reservations end on cancel or save. A saved roster copies the configuration
and leaves inventory intact.

**Template → editable draft.** In Necromunda, for example, choose the house,
edition and gang list, then compare illustrated fighter variants as in the
40K picker. Show role, profile, cost, included kit, rules, differences and
eligibility on each card. Let players enlarge a photo or inspect a rule
without choosing. **Choose** fills the editable draft and moves focus to the
next choice. Include starting skills, required choices and list-specific
prices. Count included gear once. Keep a custom path for conversions.

**Edit → preview.** Show updated equipment, limits, conflicts and cost changes
as the player edits. Explain blocked options and flag manual checks. Show
what switching templates would replace before losing edits. Apply returns
to the originating card or sheet at the same scroll position with recalculated
values. Cancel preserves the original. A failed save keeps the draft for retry.

## What to reuse

Reuse the parent integration components where the data fits. Extract common
presentation and supply game-specific values and rules. Consult the pinned
vendor implementations as examples and keep integration work in the parent.

| Starting point | Reuse or extend |
| --- | --- |
| 40K [roster cards](../integration/battle/roster.patch), [AttackSummary and WeaponKey](../integration/battle/web/attack-summary.tsx), [UnitSheet](../integration/battle/web/unit-sheet.tsx) | Share the current loadout and attack calculation between card and sheet. Bring the same notation to every weapon listing. |
| [InfoChip](../integration/depot-chips/src/components/shared/info-chip.tsx), [ReferenceButton and WargearReferenceSheet](../integration/depot-wargear/wargear-reference.tsx), [stat explanations](../integration/depot-wargear/weapon-stat-reference.ts) | Reuse anchored help, focus handling and value-specific explanations. Supply the selected game's rule content. |
| [ModelGlyph](../integration/unit-art/model-glyph.tsx), [WeaponIcon](../integration/weapon-icons/weapon-icon.tsx), [symbol library](../integration/weapon-icons/README.md), [photo guide](unit-photos.md) | Share symbol resolution, color preferences, thumbnail and gallery behavior. Check each variant individually. |
| Munda Manager `components/gang/fighter-card.tsx` and `fighter-card-weapon-table.tsx` under `vendor/mundamanager` | Keep status, adjusted stats, skills, effects and active kit together. Preserve distinct weapon modes and edition-specific columns. |
| Necromunda [Reference](../integration/necromunda/web/reference.tsx), [House of Chains](../integration/necromunda/web/goliath-guide.tsx) and [fighter editor](../integration/necromunda/web/fighter-editor.tsx) | Carry searchable sections, illustrated profiles and list-specific options into recruitment and equipment selection. |
| Age of Sigmar battle profiles (`integration/aos/web/reference.tsx`) | Extend the faction filters and **Start army** path with linked warscroll rules. Explain regiment eligibility, keywords and option costs in place. |
| Epic 40,000 unit profiles (`integration/epic/web/unit-profile.tsx`) | Reuse the tappable stat grid and links between detachments, choices and variants. Carry those explanations and type icons into the army editor. |
| [Loadout editor](../integration/depot-loadout/web/loadout-editor.tsx), [AssemblyBuilder](../integration/inventory/web/assembly-builder.tsx), [inventory](collection-inventory.md) and [loadout guide](depot-loadouts.md) | Reuse bearer assignment, live limits, inventory matching and draft review. |

## Review checklist

For each affected game and edition, exercise a real catalogue entry and a
fallback case. Record gaps explicitly when data or a view is missing.

- [ ] Play a turn from the preview. Check the sheet agrees after a status change, an edit and a reversal.
- [ ] Inspect a number, icon, condition and rule. Follow a related entry and return with the draft intact. Open the reference directly and check edition, source and any coverage warning.
- [ ] Activate a recognized keyword from stored text with a tap, Enter and Space. Check its original spelling, value, context, plain-language effect, edition and source in the anchored popup. Test dismissal by tapping inside, tapping outside and pressing Escape, then verify focus, scroll position and the surrounding sheet or draft are intact. Check an unknown and a faction-specific keyword remain readable.
- [ ] Trace a ranged and a melee profile across views. Check the key, exact values, variant art or description, faction symbols and Ork fallback.
- [ ] Choose a template, customize it, cancel, save and reload. Verify totals and try a failed save.
- [ ] Build from owned models, try a shortage and release a reservation. Confirm the inventory total is unchanged.
- [ ] Follow [Compose and browser acceptance](agent-workflows.md#canonical-commands) at desktop, 390 × 844 and 360px wide. Check touch, keyboard, focus, contrast, overflow, console and network. Cover the behavior with deterministic tests.
