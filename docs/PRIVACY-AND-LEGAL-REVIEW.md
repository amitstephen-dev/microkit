# Privacy and legal review notes

The in-app legal pages are a baseline project notice, not jurisdiction-specific legal advice. Before launch, review them against the actual deployment.

Verify whether the host uses analytics, advertising, error monitoring, CDN logs, cookies, embedded third-party content, or contact forms. Update the Privacy Policy and storage notice if any of these are enabled. Add a real support contact if one is established. Review all third-party library licences and include complete notices.

The app's local-data controls cover the MicroKit preference key, API tester history, planner task key, and MicroKit-prefixed Cache Storage entries. Browser HTTP cache, third-party storage, and storage isolated in opaque sandboxed iframes may not be accessible to the host settings page. The UI should not claim it can erase all browser data.
