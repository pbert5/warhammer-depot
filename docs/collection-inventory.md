# Collections and physical models

Open a collection and choose **Add models**. Find a model type, tap **Add**, and enter the number you own. You can leave the model type and loadout unsorted. A thumbnail opens a larger [miniature photo](unit-photos.md) where one is available. It illustrates the datasheet and may show different equipment.

For squads, open **Bulk add by unit** and choose the unit sizes in the catalogue. Tap **Add** for each copy, then **Review models**. The review groups matching units by size. **Split one** assigns a specialist in each copy. Check the total and save once to add the models to inventory. The original unit selections are templates and do not add extra copies to the collection.

Use **Sort models** to move a quantity into a model type, loadout or build state. For example, move one Boy with a Rokkit Launcha out of 23 unsorted Boyz. You now have 22 unsorted models and one specialist. Sorting preserves the total. **Remove…** reduces it after confirmation.

Each loadout describes one complete model. A Nob with two upgrades counts once. Identical entries with the same build state combine when added. For a single model type, the available kits appear immediately. For mixed units, choose a model type to see its kits. Each card shows all equipment, including weapons kept after a swap. Long lists can be filtered by equipment name.

Use **Custom loadout** for conversions or options the catalogue cannot resolve. Pick equipment quantities per model, enter a description, or do both. Custom counts are recorded as entered. Check the datasheet before using them in a unit.

## Build a roster

Choose **Create roster from collection**, select a datasheet and unit size, then choose specialists. Standard models fill the remaining places by type. Tap the **available · chosen** count to inspect the equipment on one model. Removing a draft unit releases its models. Creating a roster leaves the collection unchanged.

You can also build a smaller unit from a configured one when the collection records each model’s equipment. Once you use any of its models, the whole unit is unavailable. Its remaining models can still fill other units.

### Check an existing list

Open **Edit roster units → Edit roster details** and choose a collection from the same faction. Save the details, then choose **Validate from collection** to check the whole list. You can keep using both **Add from collection** and **Add from rules**. Validation reports missing models and equipment and links to the affected units. It does not change your loadouts.

Turn on **Define from collection** in roster details or when creating a roster from a collection to require a match. Existing units stay in the list so you can fix shortages. The roster checks additions, duplicates and loadout changes against the selected collection. If a rules entry needs a different kit from its starting equipment, use **Add from collection** to choose the models. Selecting **No collection** turns off the requirement.

In the unit editor, **available** counts models left after setting aside the other units in this list. **Chosen** counts models in the unit you are editing. For example, start with one Nob and nine standard Boyz. Choosing a Boy with a Rokkit Launcha changes the standard Boy count to **9 available · 8 chosen**. The unit still has ten models. **Apply** saves the loadout. **Cancel** preserves the previous one.

The same miniature can appear in different rosters. Within a roster, a model carrying several weapons counts once and must have the complete kit. Configured units with known bearers can supply individual models. A configured unit with unclear assignments can only match as a whole, with the same size and equipment. Battle casualties never reduce the number of models needed.

Guided assembly uses the same composition and equipment rules as the unit editor. It checks supported combinations and quantities. Check additional datasheet restrictions when finishing the roster. Unsorted models and those with only a text description stay out of automatic selection. To use them, sort them into a listed type and loadout. For unsupported compositions, the configured unit editor remains available under **Bulk add by unit → Keep as configured units instead**. A configured unit counts as additional models, so avoid entering the same miniatures twice.

## Compatibility and verification

Existing configured units stay intact. The optional inventory travels with the collection in saves and JSON exports. No database migration is required. Import creates fresh identifiers. Inventory totals and build progress count physical models. Configured units contribute their model count when the size specifies one, otherwise one model.

The parent Dockerfile installs the inventory changes after the loadout editor. Run the following check against the pinned catalogue to exercise bulk entry, partial sorting and supported default assemblies for each faction.

```sh
docker compose --env-file .env.local --profile test run --build --rm --no-deps depot-test sh -ec 'pnpm regen-data && node check-catalogue.mjs'
```
