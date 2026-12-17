# PWA and production deployment

MicroKit uses a web app manifest and a service worker to support installation on compatible browsers.

## Requirements
- Serve the site over HTTPS (localhost is permitted for development).
- Keep `manifest.webmanifest`, `service-worker.js`, `assets/`, `core/` and `tools/` at the expected paths.
- Configure the web server to serve `.webmanifest` as `application/manifest+json` (or `application/json`) and `.js` as JavaScript.
- Do not cache authenticated or private endpoints if any are added in future.

## Installation
On supported Chromium-based desktop and Android browsers, the app may show an Install app button when the browser emits its install prompt. On iOS/iPadOS, use Share → Add to Home Screen. Browser support and wording vary.

## Offline behaviour
The service worker caches the app shell and same-origin GET resources after successful visits. It does not guarantee that every tool or dependency works offline. Tools that need a library not yet cached, an external API, or an internet connection will still require connectivity.

## Cache clearing
The Settings page deletes MicroKit-managed Cache Storage entries. Browser HTTP cache, DNS cache and caches controlled by other sites are outside the app's control; users can clear those through browser settings.

## Production checklist
- Confirm HTTPS and correct MIME types.
- Test install and update flows on current Chrome, Edge, Firefox and Safari/iOS versions.
- Verify all tool dependencies are available from trusted sources and include their licence notices.
- Review privacy and legal text against actual hosting, analytics, ads, and third-party integrations before launch.
