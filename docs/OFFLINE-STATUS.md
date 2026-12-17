# Offline and installable app status

MicroKit includes a web app manifest and a service worker. On supported browsers and secure origins, users may install the website as an app.

## What currently works
- The service worker precaches the core application shell.
- Same-origin GET resources are cached after successful visits.
- Previously visited pages and assets may be available offline when they have been cached.
- The settings screen can clear MicroKit-managed Cache Storage entries.

## Important limitations
This release is **not yet a verified complete offline distribution**.

- A tool may require a dependency that has not been downloaded or cached.
- The optional PDF dependency setup downloads libraries from external CDNs and requires an internet connection at setup time.
- Contact form submission, remote APIs, version checks and other network-dependent features require connectivity.
- Browser installation and storage policies differ across desktop and mobile platforms.
- Browser-managed HTTP cache and storage isolated inside sandboxed frames may not be removable by MicroKit's settings page.

Do not advertise all tools as fully offline until every tool has been tested with the device disconnected after a fresh install.

## Work required for a complete offline release
1. Inventory all local and external dependencies for every published tool.
2. Bundle dependencies locally where their licences permit redistribution.
3. Generate a complete asset precache list and handle storage quota failures.
4. Add an explicit download-all/offline-ready action with estimated storage use.
5. Test fresh installation, full offline launch, every tool's main workflow, exports, update and rollback on Android, iOS/iPadOS, Windows, macOS and Linux browsers.
6. Document tool-specific exceptions and required browser capabilities.

## Testing checklist
- Install while online.
- Use the offline download option (once implemented).
- Close the browser/app completely.
- Disable network access.
- Reopen MicroKit and test the homepage, search, categories and each tool.
- Test import, processing and export flows with representative files.
- Reconnect and verify update behaviour.
