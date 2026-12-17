# MicroKit contact form

The contact email is `contact@microkit.site`. The Formspree endpoint is configured as `https://formspree.io/f/mjyroojv` in both the app contact view and standalone `/contact/` page.

The layout follows the requested two-column design: Quick topics on the left (Report a bug, Request a tool, Say hello) and Send a message on the right (subject, message, optional reply email, submit button). On small screens, the columns stack vertically.

## Verify before launch
1. Confirm the Formspree form is active and its recipient is `contact@microkit.site`.
2. Complete any email verification required by Formspree.
3. Submit a test from both the app contact view and `/contact/`.
4. Confirm that the submission appears in Formspree and reaches the intended inbox. Check spam/junk.
5. Test failed/offline submission and verify a useful error message appears.

Formspree is a third-party processor. Its terms, privacy notice, spam controls, limits and retention practices apply. Do not ask visitors to send passwords, API keys, payment details or confidential documents.
