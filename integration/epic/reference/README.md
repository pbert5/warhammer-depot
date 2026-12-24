# Epic 40,000 reference import

`web/catalogue.json` is a static, offline catalogue of the original Armyforge Epic 40,000 lists. The import source is the [Armyforge Epic 40k index](https://ijw.on-rev.com/armyforge_temp/index_e40k.html), with each detachment's `url` pointing to its source JSON.

The import deliberately excludes every `E40K_IJW_*` IJW fandex and Toco's Tau fandex. It includes the original index's Firepower-labelled Imperial Guard and Tyranid entries, with the source title retained where applicable. It preserves section roles (`Command`, `Main force`, `Support`) and upgrades as `Upgrade`; zero-cost formation shells are represented by their required priced alternatives, and multi-unit costs are labeled in the entry name.

To refresh from the source in a network-enabled development container, run `node reference/extract.mjs`; to check the checked-in artifact offline, run `node reference/validate.mjs`. The extractor parses JSON and does not evaluate remote JavaScript.
