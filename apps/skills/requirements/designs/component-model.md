# Skills component model

SkillTile chooses a bundle glyph from the tags or a document glyph for a supporting file. The reader uses its larger form. SkillRow uses the plain document and combines the tile, name, description, tags and supplementary file count into a single selectable row. SkillList owns filtering and routes the chosen ID to the reader.

[The isolated checks](../../tests/ui/skill-row.spec.js) cover [browsing](../stories/001-browse-skills.md) in both a compact stack and a split layout. The preview records the selection and routing mode locally. It never opens a real bundle.

## Bundle details

SkillProperties shows the [metadata and supporting files](../stories/002-read-a-skill.md) before the document. The reader selects the root file, renders Markdown or source and handles navigation. The component forwards the chosen tag or file ID. It never reads the file contents.

[Properties checks](../../tests/ui/properties.spec.js) use a short bundle, a missing metadata block and two paths with the same filename. Each link announces its complete path.

See the [Phase 2 layout and interaction checks](phase-2.md).
