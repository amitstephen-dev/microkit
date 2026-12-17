# MicroKit Tool Manifest Contract

Each micro-app folder must contain `tool.json`.

## Required fields

- `schemaVersion`: manifest schema version.
- `id`: stable unique kebab-case identifier.
- `name`: display name.
- `shortDescription`: one-line card description.
- `description`: detail-page description.
- `version`: tool version.
- `status`: `draft`, `testing`, or `published`.
- `category.id` and `category.name`: category assignment.
- `entry`: relative HTML entry point inside the tool folder.
- `processing.fileUpload`: must be `false`.

## Optional display and discovery fields

- `icon`: short icon token or character.
- `thumbnail`: relative path to a card thumbnail.
- `preview`: array of screenshot paths.
- `tags`: searchable keywords.
- `badges`: e.g. `popular`, `new`.
- `features`: feature list.
- `supportedFormats.input` and `supportedFormats.output`.
- `guide.file`: relative guide document.
- `guide.steps`: short steps rendered on the details page.
- `relatedTools`: array of tool IDs.
- `seo.title` and `seo.description`.
- `processing.offlineCapable` and `processing.externalApi`.
- `createdAt` and `updatedAt`.

## Security requirements

1. The host only loads manifest paths listed in `core/registry.json`.
2. Tool IDs must be unique.
3. The host must escape manifest text before rendering it as HTML.
4. The tool entry is loaded in a sandboxed iframe.
5. Do not add `allow-same-origin` to the iframe sandbox by default.
6. Tools must not send selected file contents to external services.
7. A tool must not be marked `published` until it has been tested.
8. Treat manifest paths and entry paths as trusted repository content, not user-submitted values.

## Future schema improvements

Before the library grows, add a formal JSON Schema file and a small validation script for:
- required fields and allowed values;
- duplicate IDs;
- missing entry, thumbnail and guide files;
- category IDs that do not exist;
- unsafe or malformed relative paths.
