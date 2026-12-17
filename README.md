# MicroKit

**Free everyday tools. Simple, useful and browser-based.**

MicroKit is a collection of 105 free web utilities for image editing, PDF tasks, text, calculations, developer workflows and everyday productivity.

- Website: https://microkit.site/
- Contact: contact@microkit.site
- Licence: MIT for original MicroKit project materials; third-party components retain their own licences.

## Highlights

- 105 tools in one searchable library.
- No account required for the public tools.
- Responsive website with an installable web app experience on supported browsers.
- Many tools process files directly in the browser.
- Individual tool pages, guides and a searchable catalogue.
- Source code is available for review, modification and contributions.

**Privacy note:** Processing varies by tool. Tools marked as browser-local process selected content on the device. Some features may use network services or require optional dependencies. Review each tool's notes before using sensitive material.

**Offline note:** The PWA caches the app shell and same-origin resources as they are visited. This release is not yet a verified complete offline package. See [Offline status](docs/OFFLINE-STATUS.md).

## Use MicroKit

Visit **https://microkit.site/** using a modern browser. On supported browsers, use the browser's Install option or the website's Install app button. On iPhone and iPad, use Share → Add to Home Screen where available.

## Run locally

MicroKit is a static website and does not require a database or application server.

### Windows
1. Install Python 3 if it is not already available.
2. Double-click `Start-MicroKit.bat`.
3. Open `http://localhost:8000` in your browser.
4. Keep the terminal window open while using the local site.

### Other platforms
From the project root, run:

```bash
python3 build_registry.py
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

Some browser capabilities, including service workers and installation, require HTTPS or localhost.

## PDF tools

PDF tools use local libraries. The optional `Install-PDF-Dependencies.bat` downloads pinned PDF libraries into `vendor/` and therefore requires internet access during setup. Check upstream licences before redistributing those downloaded files. PDF tools that depend on these libraries will not work until the dependencies are available.

## Add a tool

1. Create `tools/<tool-id>/`.
2. Add a `tool.json`, HTML entry page, thumbnail and any required local assets.
3. Use a unique lowercase, hyphenated tool ID.
4. Set `status` to `published`.
5. Set `processing.fileUpload` to `false` for browser-local file tools and accurately declare external services.
6. Run `python build_registry.py`.
7. Test the tool on desktop and mobile, including error states and exports.

See [Contributing](CONTRIBUTING.md) and [Tool manifest guide](docs/TOOL-MANIFEST.md).

## Documentation

- [Offline and PWA status](docs/OFFLINE-STATUS.md)
- [PWA and deployment](docs/PWA-AND-DEPLOYMENT.md)
- [Tool manifest guide](docs/TOOL-MANIFEST.md)
- [Privacy and legal review notes](docs/PRIVACY-AND-LEGAL-REVIEW.md)
- [GitHub repository and release guide](docs/GITHUB-RELEASE.md)
- [Contact form setup](docs/CONTACT-FORMSPREE-SETUP.md)
- [Legal pages and launch checklist](docs/LEGAL-PAGES-AND-LAUNCH-CHECKLIST.md)
- [Security policy](SECURITY.md)
- [Support](SUPPORT.md)

## Contributing

Bug reports, accessibility improvements, documentation and tool contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Security

Please report security issues privately as described in [SECURITY.md](SECURITY.md). Do not publish credentials, private user files or exploitable details in public issues.

## Licence

Original MicroKit project materials are provided under the MIT License. Third-party libraries, fonts, icons and other assets may have separate terms. See [LICENSE](LICENSE) and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
