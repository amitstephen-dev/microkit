# API Tester

A Postman-style HTTP request builder that runs directly in your browser.

## Use it
1. Enter a request URL and choose an HTTP method.
2. Add query parameters and request headers as needed.
3. Select an authorization method and enter credentials if required.
4. Choose a body type and enter request data.
5. Select **Send request** to inspect the response.
6. Copy a cURL command, save the request, or reload a saved request from local history.

## Browser and CORS limitations
Requests are sent directly from your browser with `fetch`. The destination server must permit the requesting page's origin through CORS for JavaScript to read the response. This tool does not bypass CORS, use a proxy, or relay requests through a MicroKit server. Some headers are controlled by the browser and cannot be manually set. Response headers may be hidden unless the server exposes them through CORS.

## Privacy and credentials
Request history is stored in this browser's local storage. Authorization secrets are not included in saved history. When you send a request, its URL, headers, body, and credentials are transmitted directly to the destination server. Only send sensitive information to endpoints you trust.
