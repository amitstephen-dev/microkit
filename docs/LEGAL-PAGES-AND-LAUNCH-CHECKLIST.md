# MicroKit legal pages — production review checklist

The in-app Privacy Policy, Terms of Use, Cookies and Local Storage Policy, Disclaimer, Copyright and Open-Source Notices, and Contact and Support pages are baseline notices. They are not a guarantee against claims and are not a substitute for advice from a lawyer familiar with the operator's circumstances and the locations of its users.

## Contact model

MicroKit is a free, online-only service. It does not operate a walk-in office or provide in-person customer service. The website should publish a monitored email address for:
- General questions and support.
- Privacy requests and legal notices.
- Security vulnerability reports (preferably a dedicated security email).

Do not publish a physical office address if there is no office. Do not invent an address or imply that in-person support is available. However, some laws may require an online service operator to disclose a legal identity, registered address, representative or other details. Confirm whether any such requirement applies to the operator; an online-only business is not automatically exempt from statutory disclosure rules.

## Mandatory details to complete before public launch

- Add the actual monitored email address to the Contact page and make it a working `mailto:` link.
- Confirm who operates the service and whether applicable law requires the operator's legal name or other identity information to be displayed.
- Add a dedicated monitored security-reporting email, or clearly state that the general contact email accepts security reports.
- Select governing law and dispute wording only after checking the operator's actual establishment and applicable mandatory consumer rights.

## Verify the live data flows

Before the policies are treated as accurate, inspect the deployed site and verify:
- Hosting provider, CDN, DNS, WAF and server-log practices and retention.
- Whether analytics, advertising, error monitoring, consent managers, embedded content or tracking scripts are enabled.
- Every tool's data flow: local-only processing, same-origin requests, external API calls, file uploads, or third-party library requests.
- Actual browser storage keys, IndexedDB databases, service-worker caches and retention behaviour.
- Whether any tool uses cookies, remote storage or sends file content outside the browser.
- Third-party libraries, fonts, icons, models and API providers, including versions and licence notices.
- Whether any personal data is processed and which privacy laws and notices apply.

## Important legal and product safeguards

- Keep the legal pages linked from every page/footer and accessible without an account.
- Do not promise that all tools are local-only unless each tool has been tested.
- Do not promise complete anonymity, absolute security, uninterrupted availability, or guaranteed data deletion.
- Keep the Settings page's deletion wording scoped to the specific MicroKit-managed storage and cache it can actually access.
- Preserve user rights that cannot be excluded by law. Liability limitations and indemnities must be reviewed for enforceability in the operator's jurisdiction.
- If the service uses analytics, advertising, non-essential cookies or cross-border data transfers, update the notices and implement any required consent and transfer safeguards.
- Maintain a dependency inventory and complete third-party licence notices for each release.
- Provide a real security reporting channel and a process for acknowledging, triaging and fixing reports.

## Before each release

1. Compare the policy statements with the actual deployed build and network requests.
2. Review the legal text with qualified counsel.
3. Update the effective date and publish a change summary for material changes.
4. Test all legal-page links on desktop and mobile.
5. Test privacy controls, including data deletion, cache clearing and PWA reinstall behaviour.
