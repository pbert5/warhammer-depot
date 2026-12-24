# Epic 40,000 reference import

`web/catalogue.json` is a static, offline catalogue of the original Armyforge Epic 40,000 lists. The import source is the [Armyforge Epic 40k index](https://ijw.on-rev.com/armyforge_temp/index_e40k.html), with each detachment's `url` pointing to its source JSON.

The import deliberately excludes every `E40K_IJW_*` IJW fandex, Toco's Tau fandex, and the index entries explicitly marked as Firepower variants. It preserves section roles (`Command`, `Main force`, `Support`) and upgrades as `Upgrade`; points are the listed cost for the formation or upgrade, with multi-unit costs labeled in the entry name.

To refresh from the source in a network-enabled development container, run `node reference/extract.mjs`; to check the checked-in artifact offline, run `node reference/validate.mjs`. The extractor parses JSON and does not evaluate remote JavaScript.
