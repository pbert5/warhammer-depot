# Equipping a Depot unit

Open a unit in a roster or collection. Pick the unit size first. **Equipped** groups models with the same role and equipment so you can see who carries what. Each option shows how many picks you have used and the current limit.

- Use **+** to equip the first eligible model, or pick a specific model under **Assign to**. Use **−** to remove its upgrade and restore any weapons it replaced.
- For large groups, **Fill** equips the remaining eligible models up to the limit. **Clear** removes the matching bulk selection. To change a choice at the limit, remove one before adding its replacement.
- Check the points change at the bottom. A matched per-item price applies to each copy. Changing size can reassign upgrades or remove excess choices. Use **Undo** if the result is wrong.
- Expand **Starting gear & datasheet rules** to read the source wording. **Manual counts** lets you set quantities directly. A manual change records the new quantity for the whole unit, without model assignments for that item. **Reset weapons** restores the starting loadout.
- **Apply** saves the draft. If a roster write fails, the editor stays open so you can retry. **Cancel** discards edits made before applying.

## Example and rule coverage

The [core rules on equipment and options](https://assets.warhammer-community.com/eng_01-06_warhammer40k_new40k_core_rules-was6fbu1ix-hfewhmxyiy.pdf#page=11) distinguish starting equipment from modifications. On the [Beast Snagga Boyz datasheet](https://www.wahapedia.ru/wh40k11ed/factions/orks/Beast-Snagga-Boyz), one Boy per ten models can add a Thump Gun and keep the Choppa and Slugga. A 10-model unit allows one gun. A 20-model unit allows two, on different Boyz. Neither gun goes on a Nob.

Depot reads the locally installed catalogue. Guided controls cover unambiguous role counts, additions, replacements, paired equipment, alternatives and common quantity limits. They cannot certify a legal army. Conditional rules, dependencies between upgrades, ambiguous compositions and unmatched prices need a manual check. For a partially understood unit, Depot shows the original rules alongside the available controls.

The grouped summary and counters follow patterns in [New Recruit](https://www.newrecruit.eu/changelog). Keeping the rules in the editor follows the integrated reference approach in [Battle Forge](https://www.warhammer-community.com/en-gb/articles/hcTX6nh9/download-the-all-new-warhammer-40000-app-for-free/).

## Compatibility and verification

The parent Dockerfile applies the code in `integration/depot-loadout` to its copy of Depot. A saved weapon or wargear ability can carry a `bearers` array with one entry per copy. Old selections without this field remain readable. An exact match for the old default opens with counted defaults. Unrecognized custom sets and empty selections stay manual. Older clients may discard the extra field when rewriting a document.

No database migration or roster rewrite is needed. Run the Compose checks in [agent workflows](agent-workflows.md). The Playwright cases in `loadout.spec.ts` exercise the API write, reload, model assignment, size changes, retry and narrow screens. The collection test covers a paid Meganobz swap.

To check the installed catalogue, run this with the parent Compose web service running and the test image built from the same checkout. It verifies the first eligible model for every supported choice at each distinct unit size and checks that restoring the equipment reproduces the saved selection. It only reads public catalogue files.

```sh
docker compose --profile test run --rm --no-deps -T \
  -v "$PWD/integration/tests/depot-loadouts.mjs:/src/vendor/depot/check-loadouts.mjs:ro" \
  depot-test node check-loadouts.mjs
```

## Planning transport passengers

On the roster’s **Units** tab, choose **Add passengers** on a transport card or its unit sheet. Check a unit to take the whole squad, or expand its model count to pick individuals by name and equipment. **Save passengers** updates both cards. If two vehicles share a name, their labels include a number.

Select **Riding in** or **Passengers** to review the assignment or clear a selection. Choosing a model in another transport moves it when you save. Attached leaders have their own rows. Check the transport’s datasheet text for eligibility, space costs and exceptions before splitting a unit.

These notes stay with the roster across games. The count includes all assigned models, regardless of casualties, and does not calculate spaces used. View-only players can inspect the notes.

## During a game

In a 40K roster, tap the **Quick nav** stopwatch beside **List** and **Grid** on the **Units** tab. Each chip shows the unit symbol, name and surviving models out of the starting number when known. Copies such as **Boyz #1** and **Boyz #2** keep their numbers and positions as models fall.

Tap a chip to scroll through that unit’s roster card. Tap **Unit sheet** for the full details. **Back** takes you from the sheet to the card, then back to the same chip. Tap the stopwatch again to resume your previous layout, or choose **List** or **Grid**.

Tap **Organize** to unlock the same grid. Hold a tile until it lifts, then drag it onto another tile to reorder. Aim for the center of an eligible transport or bodyguard to embark or attach, or the edge to reorder. Drop passengers on **On foot** to disembark. Tap a squad and choose **Models** to move individual passengers. Tap **Done** to lock the grid. Tile order stays in this browser. Passenger and leader assignments save to the roster.

To track casualties, tap the skull beside a unit’s alive count, then tap each miniature removed from play. Tap it again to restore it. For models with multiple wounds, tap the heart matching the number left. The third heart leaves three wounds, including the one you tapped. The tiles reuse the unit photo, with the model’s role, number and assigned equipment to distinguish it. **All dead** and **All alive** affect only that unit. **Done** and Escape close the grid. Changes take effect immediately.

On a **Unit sheet**, tap a name under **Models and equipment** to switch between a shield for alive and a skull for dead. The sheet and roster share the same counts and attacks. **All dead** leaves the sheet open so you can restore any model without going back.

The collapsed card shows each ranged and melee profile’s base attacks and hit roll for surviving models. Choose the applicable weapons and profiles and apply situational modifiers separately. Variable attacks keep their dice expression. When the roster has only a manual quantity, the card flags per-weapon values wherever the surviving total is uncertain.

In **List** and **Grid**, wiped-out units move to **Destroyed** at the bottom. In **Quick nav**, they stay in place with a skull and zero survivors. Open their card and use the skull button to bring models back. **Reset game** restores the whole roster after confirmation. Casualties are saved in this browser for the current profile and roster. They stay out of army exports and do not sync to other devices.
