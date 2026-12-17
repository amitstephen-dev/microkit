# Contributing to MicroKit

Thanks for considering a contribution.

## Before you start
- Check existing issues and discussions to avoid duplicate work.
- For a significant change, open an issue first to discuss the proposed approach.
- Never include private user data, credentials, API keys, analytics identifiers or production secrets.

## Adding or updating a tool
1. Create or update a folder under `tools/<tool-id>/`.
2. Keep each tool self-contained. Include its `tool.json`, entry HTML, styles, scripts, thumbnail and guide as needed.
3. Use a unique lowercase, hyphen-separated tool ID.
4. Keep file processing local to the browser wherever practical. Do not silently upload user files.
5. Declare external services, network requests and processing behaviour accurately in the manifest and user interface.
6. Include third-party dependency licences and attribution notices.
7. Run `python build_registry.py` and verify the generated registry.
8. Test the tool in a current desktop browser and a mobile browser, including keyboard use and error states.

## Pull requests
- Explain the user problem and the change.
- Include before/after screenshots for UI changes.
- List browsers and devices tested.
- State whether any external request or new dependency was introduced.
- Keep changes focused and avoid unrelated formatting churn.

## Quality expectations
- Do not make unsupported privacy, security, compatibility or offline claims.
- Avoid tracking, advertising scripts and unnecessary external requests.
- Use accessible labels, visible focus states and responsive layouts.
- Preserve existing behaviour unless the change explicitly requires otherwise.
