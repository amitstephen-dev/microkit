const state = {
  tools: [],
  categories: [],
  activeCategory: "all",
  query: "",
  activeTool: null,
  pageLimit: 18
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

async function loadJSON(path) {
  const response = await fetch(path, { cache: "no-cache" });
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.json();
}

async function loadRegistry() {
  const [registry, categoryData] = await Promise.all([
    loadJSON("./core/registry.json"),
    loadJSON("./core/categories.json")
  ]);
  if (!Array.isArray(registry.tools)) throw new Error("Registry must contain a tools array.");

  const results = await Promise.allSettled(registry.tools.map(async path => {
    const manifest = await loadJSON(path);
    validateManifest(manifest, path);
    const folder = path.slice(0, path.lastIndexOf("/") + 1);
    return { ...manifest, _manifestPath: path, _folder: folder };
  }));

  state.tools = results.filter(r => r.status === "fulfilled").map(r => r.value);
  state.categories = (categoryData.categories || []).sort((a, b) => a.order - b.order);
  const failed = results.filter(r => r.status === "rejected");
  if (failed.length) console.warn("Some tool manifests could not be loaded:", failed);
}

function validateManifest(manifest, path) {
  for (const key of ["id", "name", "shortDescription", "category", "entry", "status"]) {
    if (!manifest[key]) throw new Error(`${path}: missing required field "${key}"`);
  }
  if (!manifest.category.id || !manifest.category.name) throw new Error(`${path}: category must include id and name`);
  if (manifest.status !== "published") throw new Error(`${path}: tool is not published`);
  if (manifest.processing?.fileUpload !== false) throw new Error(`${path}: processing.fileUpload must be false`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(manifest.id)) throw new Error(`${path}: invalid tool id`);
  if (!manifest.thumbnail) throw new Error(`${path}: every published tool needs a thumbnail`);
  if (!manifest.entry || manifest.entry.includes("..") || manifest.entry.startsWith("/")) throw new Error(`${path}: invalid entry path`);
  if (!/^[a-z0-9][a-z0-9._-]*\.(html|htm)$/i.test(manifest.entry)) throw new Error(`${path}: entry must be a local HTML file`);
}

function categoryCount(id) {
  return state.tools.filter(tool => tool.category.id === id).length;
}

function renderCategories() {
  const nav = $("#category-nav");
  nav.innerHTML = state.categories.map(category => `
    <button class="side-link category-link ${state.activeCategory === category.id ? "active" : ""}" data-category="${escapeHTML(category.id)}">
      <span class="side-icon">${escapeHTML(category.icon || "•")}</span>
      <span>${escapeHTML(category.name)}</span><small>${categoryCount(category.id) || ""}</small>
    </button>
  `).join("");
  $$(".category-link", nav).forEach(button => button.addEventListener("click", () => {
    state.activeCategory = button.dataset.category;
    state.query = "";
    $("#global-search").value = "";
    $("#mobile-search").value = "";
    renderHome();
  }));
}

function updateCategoryNav() {
  $$(".category-link").forEach(button => button.classList.toggle("active", button.dataset.category === state.activeCategory));
  $(".side-link[href='#/']")?.classList.toggle("active", state.activeCategory === "all");
}

function visibleTools() {
  return state.tools.filter(tool => {
    const categoryMatch = state.activeCategory === "all" || tool.category.id === state.activeCategory;
    const text = [tool.name, tool.shortDescription, tool.description, tool.category.name, ...(tool.tags || []), ...(tool.features || [])].join(" ").toLowerCase();
    return categoryMatch && text.includes(state.query.toLowerCase());
  });
}

function toolCard(tool, featured = false) {
  const thumbnail = tool.thumbnail ? tool._folder + tool.thumbnail : "";
  return `<button class="tool-card ${featured ? "featured-card" : ""}" data-tool="${escapeHTML(tool.id)}" aria-label="Open ${escapeHTML(tool.name)}">
    <span class="tool-card-visual">
      ${thumbnail ? `<img src="${escapeHTML(thumbnail)}" alt="${escapeHTML(tool.name)} preview" loading="lazy" onerror="this.remove()">` : `<span class="tool-visual-placeholder">${escapeHTML(tool.icon || "✦")}</span>`}
      <span class="card-top-right">
        ${tool.badges?.includes("popular") ? '<span class="card-badge">POPULAR</span>' : ""}
        <span class="card-open">↗</span>
      </span>
    </span>
    <span class="tool-card-copy"><span class="tool-card-title"><strong>${escapeHTML(tool.name)}</strong></span>
    <span class="tool-description">${escapeHTML(tool.shortDescription)}</span>
    <span class="tool-card-bottom"><span>${escapeHTML(tool.category.name)}</span><span class="local-mini">● Runs in your browser</span></span></span>
  </button>`;
}

function bindToolCards() {
  $$(".tool-card").forEach(card => card.addEventListener("click", () => {
    location.hash = `/tool/${card.dataset.tool}`;
  }));
}

function renderHome() {
  $("#home-view").classList.remove("hidden");
  $("#detail-view").classList.add("hidden");
  const tools = visibleTools();
  const allTools = state.tools.length;
  $("#result-count").textContent = state.query
    ? `${tools.length} result${tools.length === 1 ? "" : "s"} for “${state.query}”`
    : `${tools.length} ${tools.length === 1 ? "tool" : "tools"} available · Built for everyday tasks`;

  $("#featured-wrap").innerHTML = !state.query && state.activeCategory === "all"
    ? `<div class="library-meta"><span>Browse the library</span><span>${allTools} ${allTools === 1 ? "tool" : "tools"} available</span></div>`
    : "";
  const shownTools = tools.slice(0, state.pageLimit);
  $("#tool-grid").innerHTML = shownTools.map(tool => toolCard(tool)).join("");
  $("#empty-state").classList.toggle("hidden", tools.length !== 0);
  $("#tool-grid").classList.toggle("hidden", tools.length === 0);
  const oldMore = $("#load-more-tools");
  if (oldMore) oldMore.remove();
  if (tools.length > shownTools.length) {
    const more = document.createElement("button");
    more.id = "load-more-tools";
    more.className = "load-more-tools";
    more.type = "button";
    more.textContent = `Show more tools (${tools.length - shownTools.length} remaining)`;
    $("#tool-grid").after(more);
    more.addEventListener("click", () => {
      state.pageLimit += 18;
      renderHome();
    });
  }
  bindToolCards();
  updateCategoryNav();
}

function renderShowcase(tool) {
  const showcase = tool.showcase;
  if (!showcase) return "";
  const before = showcase.before ? tool._folder + showcase.before : "";
  const after = showcase.after ? tool._folder + showcase.after : "";
  return `<section class="showcase-section">
    <div class="showcase-heading"><div><div class="eyebrow">SEE WHAT THE TOOL DOES</div><h2>Before & after</h2></div><span class="showcase-note">Example preview</span></div>
    <div class="showcase-grid">
      <div class="showcase-card"><div class="showcase-label"><span class="showcase-dot original"></span>${escapeHTML(showcase.beforeLabel || "Before")}</div>
        ${before ? `<img src="${escapeHTML(before)}" alt="${escapeHTML(showcase.beforeLabel || "Before example")}" loading="lazy">` : '<div class="showcase-placeholder">Add a before image</div>'}
      </div>
      <div class="showcase-card"><div class="showcase-label"><span class="showcase-dot processed"></span>${escapeHTML(showcase.afterLabel || "After")}</div>
        ${after ? `<img src="${escapeHTML(after)}" alt="${escapeHTML(showcase.afterLabel || "After example")}" loading="lazy">` : '<div class="showcase-placeholder">Add an after image</div>'}
      </div>
    </div>
    ${showcase.caption ? `<p class="showcase-caption">${escapeHTML(showcase.caption)}</p>` : ""}
  </section>`;
}

function renderToolDetail(tool) {
  state.activeTool = tool;
  $("#home-view").classList.add("hidden");
  const detail = $("#detail-view");
  detail.classList.remove("hidden");

  const features = (tool.features || []).map(item => `<li><span>✓</span>${escapeHTML(item)}</li>`).join("");
  const steps = (tool.guide?.steps || []).map((item, index) => `<li><span>${index + 1}</span>${escapeHTML(item)}</li>`).join("");
  const inputFormats = tool.supportedFormats?.input?.length
    ? `<div class="format-row"><span>Input formats</span><strong>${tool.supportedFormats.input.map(escapeHTML).join(" · ")}</strong></div>` : "";
  const outputFormats = tool.supportedFormats?.output?.length
    ? `<div class="format-row"><span>Output formats</span><strong>${tool.supportedFormats.output.map(escapeHTML).join(" · ")}</strong></div>` : "";
  const related = (tool.relatedTools || []).map(id => state.tools.find(t => t.id === id)).filter(Boolean);

  detail.innerHTML = `
    <button class="back-link" id="back-home">← Back to tools</button>
    <div class="detail-heading">
      <div>
        <div class="eyebrow">${escapeHTML(tool.category.name.toUpperCase())} TOOL</div>
        <h1>${escapeHTML(tool.name)}</h1>
        <p>${escapeHTML(tool.description || tool.shortDescription)}</p>
        <div class="detail-tags"><span class="local-tag">● Runs in your browser</span><span class="free-tag">No account needed</span></div>
      </div>
      ${tool.thumbnail ? `<img class="detail-art" src="${escapeHTML(tool._folder + tool.thumbnail)}" alt="${escapeHTML(tool.name)} example">` : `<div class="detail-icon">${escapeHTML(tool.icon || "✦")}</div>`}
    </div>

    <div class="tool-launch-card">
      <div class="launch-top"><div><strong>Try ${escapeHTML(tool.name)}</strong><span>Runs in an isolated browser workspace</span></div><span class="ready-dot">READY</span></div>
      <iframe class="tool-frame" title="${escapeHTML(tool.name)}" src="${escapeHTML(tool._folder + tool.entry)}"
        sandbox="allow-scripts allow-downloads" referrerpolicy="no-referrer" loading="eager"></iframe>
    </div>

    <div class="detail-columns">
      <section class="info-card"><h2>What you can do</h2><ul class="feature-list">${features || "<li>Features will be listed here.</li>"}</ul>${inputFormats}${outputFormats}</section>
      <section class="info-card"><h2>How to use</h2><ol class="steps-list">${steps || "<li>Instructions will be added soon.</li>"}</ol></section>
    </div>
    <div class="detail-privacy"><span>◈</span><div><strong>Local processing, by design</strong><p>Your selected image is processed inside this browser tab. The tool does not send the image to a MicroKit upload server. Normal website hosting may still receive standard connection data.</p></div></div>
    ${related.length ? `<section class="related-section"><h2>Related tools</h2><div class="related-grid">${related.map(toolCard).join("")}</div></section>` : ""}
  `;

  $("#back-home").addEventListener("click", () => { location.hash = "/"; });
  bindToolCards();
}


const PREF_KEY = "microkit-preferences-v1";
const LEGAL_PAGES = {
  privacy: {
    title: "Privacy Policy",
    intro: "Effective date: 16 December 2026. This policy explains how information may be handled when you visit MicroKit at https://microkit.site or use its browser-based tools. The exact information handled can depend on the tool, your browser, and the hosting or third-party services enabled on the live deployment.",
    sections: [
      ["1. Who operates MicroKit", "MicroKit is a browser-based tools project. MicroKit is a free online service. It does not operate a walk-in office or provide in-person customer service. For privacy questions and requests, users can contact the operator by email at contact@microkit.site. The operator should identify itself clearly where required by applicable law. An online-only service may still have legal disclosure obligations in some jurisdictions."],
      ["2. Information you choose to process", "Many MicroKit utilities are designed to process selected text or files in your browser. For those tools, the selected file or text is intended to be handled on your device and is not intentionally uploaded by the tool to a MicroKit application server. This is not a blanket promise for every tool: inspect the individual tool's description and behaviour. API clients, URL fetchers, online lookups, remote conversion features, and tools that call external APIs may transmit the data you enter to the destination you select or to a service required by that tool."],
      ["3. Local browser data", "Depending on the tools you use, MicroKit may store preferences, recent API request history, planner tasks, temporary tool state, and application resources in browser storage such as localStorage, IndexedDB, Cache Storage, or the browser's service-worker cache. These records are normally associated with the browser profile and device in which they were created. MicroKit does not provide a user account or cloud synchronisation unless a future feature expressly says otherwise."],
      ["4. Hosting and technical logs", "When you load a website, the hosting provider, CDN, DNS provider, security service and other infrastructure providers may process connection and diagnostic information, such as IP address, date and time, requested URL, user-agent/browser details, referrer, response status and security events. These records may be retained by those providers under their own policies and operational requirements. The project cannot promise anonymous access or control all infrastructure logs."],
      ["5. Cookies, analytics and advertising", "The MicroKit application is designed to use browser storage for functional purposes. Whether cookies, analytics, advertising pixels, consent tools or additional tracking technologies are present depends on the production hosting configuration and any third-party services enabled by the operator. The operator must update this policy and provide any legally required notice or consent before enabling such services. Your browser may also store technical cookies set by hosting or security infrastructure."],
      ["6. Third-party libraries and services", "Some tools may load optional libraries, fonts, scripts, APIs or other resources from external providers. A request to an external provider can disclose technical information such as your IP address and browser details, and may disclose the content or parameters required for the feature you choose. External providers operate under their own terms and privacy notices. MicroKit does not control their practices."],
      ["Contact form provider", "If the online contact form is enabled, the subject, message and optional reply email you submit are sent to Formspree for processing and delivery to contact@microkit.site. Formspree is a third-party service and handles submissions under its own terms, privacy notice and retention practices. If you prefer not to use the form, you can contact MicroKit directly by email. Do not include passwords, API keys, payment details or confidential documents in a contact message."],
      ["7. Purposes and legal bases", "Information may be processed to deliver the requested tool, maintain preferences, provide offline application resources, protect the site, diagnose failures, prevent abuse, comply with legal obligations, and respond to support or security reports. Where privacy law requires a legal basis, the operator must identify and document the applicable basis for each processing activity, such as performance of a requested service, legitimate interests, consent or legal obligation."],
      ["8. Retention and deletion", "Local preferences and tool records generally remain in your browser until you clear them, the browser removes them, or the tool overwrites them. MicroKit's Settings page can remove the specific MicroKit storage keys and Cache Storage entries managed by the application. It cannot erase browser-wide HTTP cache, browser history, downloads, third-party storage, server logs, or data already sent to an external API or provider. Hosting and third-party log retention is controlled by the relevant provider and the live deployment configuration."],
      ["9. Security", "The project uses browser-side processing where appropriate, but no website, browser, device, network or storage system can be guaranteed completely secure. Keep your browser and operating system updated, use trusted devices, avoid public/shared computers for sensitive work, and do not enter secrets or confidential data into tools unless you have verified where that data goes."],
      ["10. International processing", "Hosting providers, CDN operators and external services may process technical information in countries other than your own. The operator must identify relevant providers and implement any transfer safeguards required by applicable privacy law."],
      ["11. Your privacy rights", "Depending on where you live, you may have rights to request access, correction, deletion, restriction, portability or objection, or to withdraw consent. These rights are subject to legal conditions and exceptions. To exercise a right, contact the operator using the privacy contact details that must be published on https://microkit.site. Do not send passwords, API keys or sensitive documents in a privacy request."],
      ["12. Children", "MicroKit is a general-purpose utility website and is not specifically directed to children. Do not knowingly provide personal information about a child unless a parent or guardian has reviewed the service and applicable requirements."],
      ["13. Changes", "This policy may be updated when tools, hosting, legal requirements or third-party services change. The effective date at the top indicates the latest revision. Material changes should be clearly communicated on the website where required."]
    ]
  },
  terms: {
    title: "Terms of Use",
    intro: "Effective date: 16 December 2026. These Terms govern access to MicroKit at https://microkit.site and use of its tools. If you do not agree, do not use the website. Mandatory rights provided by applicable law remain unaffected.",
    sections: [
      ["1. About the service", "MicroKit is a collection of general-purpose browser-based utilities. Features may be added, changed, suspended or removed. Some functions operate locally in your browser; others may require network access, optional libraries or third-party services. No account, cloud storage, backup service or guaranteed support is promised unless a feature expressly states otherwise."],
      ["2. Eligibility and authority", "You must be legally able to use the service in your location. If you use MicroKit for an organisation, you confirm that you are authorised to accept these Terms on its behalf."],
      ["3. Acceptable use", "You may use MicroKit only for lawful purposes. You must not use it to violate privacy, intellectual-property or other rights; process content unlawfully; distribute malware; probe, attack or disrupt systems; bypass security controls; send abusive or unlawful API traffic; infringe sanctions or export restrictions; or attempt to interfere with the service or other users. You must comply with the terms and rate limits of any third-party API or service you connect."],
      ["4. Your content and files", "You retain whatever rights you already hold in the files, text, prompts, data and other material you choose to process. You are responsible for having the rights, permissions and legal basis to use that material. You are also responsible for checking whether a tool sends information outside your device before entering confidential, personal, regulated or commercially sensitive content."],
      ["5. Tool outputs and verification", "You are responsible for reviewing every output before relying on, publishing, distributing or using it. Results may be incomplete, inaccurate, outdated, lossy or unsuitable for your purpose. Keep original copies of important files. Do not rely on MicroKit as the sole source for legal, tax, accounting, medical, financial, safety, security or other high-impact decisions."],
      ["6. Third-party services", "Some features may connect to external APIs, websites, libraries or services. Your use of those services may be subject to separate terms, fees, rate limits and privacy practices. You are responsible for reviewing those terms and for any requests, charges or consequences arising from credentials or endpoints you configure. MicroKit does not endorse or control third-party services."],
      ["7. Availability, changes and support", "The service is provided on an availability-permitting basis. We do not promise uninterrupted access, error-free operation, a particular response time, compatibility with every device, permanent availability of any tool, data recovery, or a support response within a particular period. Maintenance, outages, browser changes, provider failures or security issues may affect availability."],
      ["8. Intellectual property and open-source licences", "Project branding, original materials and software are protected by applicable intellectual-property laws. Components released under an open-source licence are governed by that licence, which may grant rights that these Terms cannot take away. Third-party components remain subject to their own licence and attribution requirements. Nothing in these Terms restricts rights granted to you by an applicable open-source licence."],
      ["9. Suspension and misuse", "The operator may restrict or suspend access where reasonably necessary to protect the service, users, infrastructure or third parties, investigate suspected abuse, comply with law, or address a security risk. Where practical and lawful, the operator may provide notice. This does not remove rights that cannot legally be limited."],
      ["10. Disclaimers", "To the fullest extent permitted by applicable law, MicroKit is provided “as is” and “as available”, without express or implied warranties, including warranties of merchantability, fitness for a particular purpose, non-infringement, accuracy, availability or security. Some jurisdictions do not allow certain warranty exclusions, so parts of this section may not apply to you."],
      ["11. Limitation of liability", "To the fullest extent permitted by applicable law, the operator and contributors will not be liable for indirect, incidental, special, consequential, exemplary or punitive loss, loss of profits, revenue, business, goodwill, anticipated savings, data or use, or costs of substitute services arising from or related to MicroKit. To the fullest extent permitted by law, the aggregate liability for all claims relating to the service will not exceed the amount, if any, you paid directly to the operator for the relevant service during the twelve months before the event giving rise to the claim. If you use the free service without payment, the applicable statutory minimum rights and liabilities remain in force. Nothing in these Terms excludes or limits liability that cannot lawfully be excluded or limited, including liability for fraud, wilful misconduct, or death or personal injury where such exclusion is prohibited."],
      ["12. Indemnity", "To the extent permitted by applicable law, you agree to be responsible for third-party claims, losses and reasonable costs caused by your unlawful use of MicroKit, your violation of these Terms, or your infringement of another person's rights. This does not apply to the extent a claim is caused by the operator's own unlawful conduct or liability that cannot legally be shifted to you."],
      ["13. Changes to these Terms", "The operator may revise these Terms to reflect changes in the service or law. Updated Terms will be posted here with a revised effective date. Where required by law, material changes will be notified and your consent will be requested."],
      ["14. Governing law and disputes", "Applicable consumer and privacy laws in your place of residence may grant you mandatory rights and determine where a claim can be brought. The operator must publish its legal identity and a governing-law/forum clause appropriate to its place of establishment before launch. Nothing in this section removes mandatory legal protections."],
      ["15. Contact", "For questions about these Terms, use the contact details published on https://microkit.site. MicroKit is provided online and does not offer a physical office or in-person support. For questions about these Terms, contact the operator at contact@microkit.site. Any identity or contact disclosures required by applicable law remain applicable."]
    ]
  },
  cookies: {
    title: "Cookies and Local Storage Policy",
    intro: "Effective date: 16 December 2026. This notice explains the browser technologies MicroKit may use to remember settings, support offline access and retain tool data.",
    sections: [
      ["1. Cookies", "Cookies are small values stored by a browser for a website. The MicroKit app is designed to use local browser storage for core preferences rather than requiring an account cookie. However, hosting, CDN, security, consent, analytics or other services enabled in production may set cookies. The live deployment must be checked before making a definitive statement that no cookies are used."],
      ["2. Local storage and IndexedDB", "The application and individual tools may use localStorage or IndexedDB to save preferences, planner tasks, recent API request history, drafts or temporary working data. Browser storage is not a secure vault. Anyone with access to your unlocked browser profile may be able to view or use data stored there."],
      ["3. Cache Storage and service workers", "When the PWA is enabled, the service worker may store the application shell and same-origin resources in Cache Storage to support faster loading and limited offline access. This cache may contain application files, not necessarily your uploaded documents. Some tools still require an internet connection, remote library or external API."],
      ["4. Third-party resources", "A tool may load fonts, scripts, libraries or API resources from third-party domains. Those requests can disclose technical connection information and may be subject to the third party's own cookies or storage practices. Review the relevant provider's privacy and cookie notices."],
      ["5. Managing and clearing data", "Use Settings & Preferences to clear supported MicroKit preferences, API history, planner data and MicroKit-managed offline cache entries. Clearing data may reset settings and permanently remove locally saved drafts or tasks. Export or copy anything you need before erasing data."],
      ["6. Limits of the clear-data control", "The in-app control cannot clear browser history, downloaded files, browser-wide HTTP cache, DNS cache, data held by other websites, third-party cookies, server logs, data already transmitted to an API, or storage isolated inside a sandboxed tool frame where the browser does not grant access. For a complete browser cleanup, use your browser's own privacy and site-data settings."],
      ["7. Browser controls", "You can use your browser settings to block or delete cookies, clear site data, revoke permissions and manage offline website data. Blocking storage may cause preferences, saved tasks or some tools to stop working."]
    ]
  },
  disclaimer: {
    title: "Disclaimer",
    intro: "Effective date: 16 December 2026. MicroKit provides general-purpose software utilities for convenience. Use of the website and its outputs is at your own discretion and subject to applicable law.",
    sections: [
      ["1. Not professional advice", "MicroKit does not provide legal, tax, accounting, medical, financial, investment, engineering, cybersecurity or other regulated professional advice. Tools such as calculators, converters, document utilities and text generators are informational aids only. Consult a qualified professional for advice about your circumstances."],
      ["2. Accuracy and completeness", "No representation is made that calculations, conversions, extracted text, compressed files, generated documents, QR codes, metadata, code output or other results will be accurate, complete, current, secure, compatible or fit for a particular purpose. Check important results independently."],
      ["3. File integrity and data loss", "Some operations can change quality, formatting, metadata, formulas, fonts, colour profiles, page layout or embedded content. Keep an original copy before converting, compressing, editing or overwriting a file. You are responsible for backups and for verifying the resulting file opens and behaves as expected."],
      ["4. Security and sensitive information", "Browser-side processing can reduce unnecessary uploads, but it does not make a device or browser risk-free. Malicious files, compromised extensions, shared devices, browser vulnerabilities, clipboard access, downloads and external services can create risks. Do not use MicroKit as a secure document vault or enter passwords, payment details, government identifiers, health records or confidential business information unless you have independently checked the specific tool's data flow and security."],
      ["5. API and network tools", "If you use a tool to send requests to an API or external URL, you control the endpoint, request method, headers, credentials and content you submit. Requests may reach the external service and be logged or retained by it. Never expose private API keys in a public or shared device, and do not send requests you are not authorised to make."],
      ["6. Third-party components", "External libraries, services, links and APIs are provided by their respective operators. MicroKit does not guarantee their availability, accuracy, security, legality or continued compatibility."],
      ["7. No guarantee of preservation", "MicroKit is not a backup, archival, records-management or disaster-recovery service. Locally stored data may be removed by the user, browser, operating system, storage pressure, device failure or software changes. Maintain independent copies of important material."],
      ["8. Liability", "To the extent permitted by applicable law, the project operator and contributors disclaim responsibility for losses arising from reliance on tool outputs, interruption, incompatibility, data loss, third-party services or use contrary to the tool's instructions. This disclaimer does not exclude rights or liabilities that cannot legally be excluded."]
    ]
  },
  opensource: {
    title: "Copyright and Open-Source Notices",
    intro: "Effective date: 16 December 2026. MicroKit may contain original project materials and third-party software, fonts, icons or other assets. Different parts may be governed by different licences.",
    sections: [
      ["1. Project licence", "The licence file distributed with the relevant MicroKit source release governs the original project code covered by that licence. Read the actual LICENSE file for the exact grant, conditions, notices and limitations. Do not assume every asset or third-party component is covered by the same licence."],
      ["2. Third-party software", "Libraries and other dependencies may have separate copyright notices and licence conditions, including attribution, source-distribution, notice-preservation or other requirements. Review the dependency manifest, third-party notices and each package's licence before redistribution or commercial use."],
      ["3. Optional and remotely loaded libraries", "Some features may require optional dependencies that are installed or downloaded separately, or loaded from external providers. The availability and licence of those components may differ from the core project. The project maintainer should keep a versioned inventory of dependencies, source URLs, hashes where appropriate, and licence texts for each release."],
      ["4. User content", "You retain rights in content you bring to MicroKit. You are responsible for ensuring that your use of files, images, text, fonts, code and other content does not infringe another person's rights."],
      ["5. Trademarks and attribution", "MicroKit names, logos and branding may identify the project and are not automatically licensed for use as another product's branding. Third-party trademarks and logos belong to their respective owners. Preserve required copyright and licence notices."],
      ["6. Reporting a rights concern", "If you believe material on MicroKit infringes your rights or an attribution is missing, contact the project operator at contact@microkit.site. Include the location of the material, the right you claim, and enough information to investigate. Do not send unnecessary sensitive personal information."]
    ]
  },
  contact: {
    title: "Contact, Support and Security Reports",
    intro: "Effective date: 16 December 2026. MicroKit support and security reports should be handled through a published, monitored contact channel.",
    sections: [
      ["1. General support", "For a bug report, include the tool name, browser and version, operating system, steps to reproduce, and a description of the expected and actual result. Remove personal information, private files, passwords, access tokens and API keys before sharing logs or screenshots."],
      ["2. Security reports", "Do not post suspected vulnerabilities, exploit code, private data or credentials in a public issue. Security reports must be sent by email to the monitored security contact address published on the MicroKit Contact page. Do not post suspected vulnerabilities, exploit code, private data or credentials in a public issue. Until a monitored security email is published, do not include sensitive exploit details in public communications."],
      ["3. Privacy requests and legal notices", "Requests about personal data, copyright, legal notices or removal should be sent using the operator's published legal contact details. MicroKit is an online-only free service and does not provide a physical office or in-person support. Privacy, copyright, legal and removal requests should be sent by email to the monitored contact address published on this website. The operator should provide any additional identity or address disclosures that applicable law specifically requires."],
      ["4. No guaranteed support service", "MicroKit does not promise a particular support response time, maintenance window, uptime or resolution unless a separate written agreement expressly provides one."],
      ["5. Official website", "Website: https://microkit.site"]
    ]
  }
};

function readPreferences() {
  try { return JSON.parse(localStorage.getItem(PREF_KEY) || "{}"); }
  catch { return {}; }
}
function savePreferences(prefs) {
  try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); }
  catch { /* Preferences remain usable for this session. */ }
}
function applyPreferences() {
  const prefs = readPreferences();
  const theme = prefs.theme || "light";
  const resolved = theme === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;
  document.body.classList.toggle("theme-dark", resolved === "dark");
  document.body.classList.toggle("sidebar-collapsed", prefs.sidebar === "collapsed");
}
function localStorageBytes() {
  let bytes = 0;
  try { for (let i=0;i<localStorage.length;i++){const k=localStorage.key(i);bytes += (k.length + localStorage.getItem(k).length) * 2;} } catch {}
  return bytes;
}
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes/1024).toFixed(1)} KB`;
  return `${(bytes/1048576).toFixed(2)} MB`;
}
function renderSettings() {
  state.activeTool = null;
  $("#home-view").classList.add("hidden");
  const detail = $("#detail-view"); detail.classList.remove("hidden");
  const prefs = readPreferences();
  detail.innerHTML = `
    <section class="settings-page">
      <button class="back-link" id="settings-back">← Back to tools</button>
      <div class="eyebrow">MICROKIT</div><h1>Settings &amp; Preferences</h1>
      <p class="page-lead">Personalise the app and manage information stored in this browser. Your choices are saved on this device.</p>
      <section class="settings-card"><h2>Appearance</h2><p>Choose how MicroKit looks on this device.</p>
        <div class="setting-row"><div><strong>Theme</strong><small>Light, dark or follow your device setting.</small></div><div class="setting-controls">
          ${["light","dark","system"].map(v=>`<button class="setting-choice ${((prefs.theme||"light")===v)?"active":""}" data-theme="${v}">${v[0].toUpperCase()+v.slice(1)}</button>`).join("")}
        </div></div>
        <div class="setting-row"><div><strong>Sidebar layout</strong><small>Keep desktop tool navigation expanded or compact.</small></div><div class="setting-controls">
          ${["expanded","collapsed"].map(v=>`<button class="setting-choice ${( (prefs.sidebar||"expanded")===v)?"active":""}" data-sidebar="${v}">${v[0].toUpperCase()+v.slice(1)}</button>`).join("")}
        </div></div>
      </section>
      <section class="settings-card"><h2>Local browser data</h2><p>Preferences, API tester history and planner tasks may be stored in this browser. MicroKit does not sync these items to a MicroKit account.</p>
        <div class="setting-note"><span id="storage-summary">${localStorage.length} local preference/storage keys · ${formatBytes(localStorageBytes())} stored in browser</span><br>Tool storage may be isolated by your browser and cannot always be measured from this page.</div>
        <div class="setting-row"><div><strong>Clear recent API history</strong><small>Removes the API tester's saved request history from this browser.</small></div><button class="setting-action" id="clear-api-history">Clear recent history</button></div>
        <div class="setting-row"><div><strong>Clear offline cache</strong><small>Removes MicroKit's app-managed cached files. The site may need internet access to reload them.</small></div><button class="setting-action" id="clear-app-cache">Clear cache</button></div>
        <div class="setting-row"><div><strong>Erase all MicroKit local data</strong><small>Removes MicroKit preferences, API history, planner tasks and managed offline caches. Export planner tasks first if you want to keep them.</small></div><button class="setting-action danger" id="erase-local-data">Erase all local data</button></div>
        <div class="settings-status" id="settings-status" role="status" aria-live="polite"></div>
      </section>
      <section class="settings-card"><h2>Install MicroKit</h2><p>Install MicroKit as an app on supported browsers for a standalone window and an app icon. Installation requires a secure connection (HTTPS) and browser support.</p><div class="setting-controls"><button class="setting-action" id="settings-install">Install app</button><span class="setting-note">If your browser does not offer installation, use its menu and choose “Install app” or “Add to Home Screen”.</span></div></section>
      <section class="settings-card"><h2>Legal and information</h2><div class="legal-nav">${Object.entries(LEGAL_PAGES).map(([key,p])=>`<a href="#/legal/${key}">${escapeHTML(p.title)}</a>`).join("")}</div><p>Read how MicroKit handles browser storage, third-party services, tool limitations and project licences.</p></section>
    </section>`;
  $("#settings-back").addEventListener("click",()=>location.hash="/");
  $$("[data-theme]",detail).forEach(btn=>btn.addEventListener("click",()=>{const next={...readPreferences(),theme:btn.dataset.theme};savePreferences(next);applyPreferences();renderSettings();}));
  $$("[data-sidebar]",detail).forEach(btn=>btn.addEventListener("click",()=>{const next={...readPreferences(),sidebar:btn.dataset.sidebar};savePreferences(next);applyPreferences();renderSettings();}));
  const status = msg => {const el=$("#settings-status");if(el)el.textContent=msg;};
  $("#clear-api-history").addEventListener("click",()=>{localStorage.removeItem("microkit-api-history-v1");status("API tester history cleared from this browser.");$("#storage-summary").textContent=`${localStorage.length} local storage keys · ${formatBytes(localStorageBytes())} stored in browser`;});
  $("#clear-app-cache").addEventListener("click",async()=>{let count=0;try{const keys=await caches.keys();for(const key of keys){if(key.startsWith("microkit-shell-")){await caches.delete(key);count++;}}status(`Cleared ${count} MicroKit offline cache${count===1?"":"s"}. Reload the page while online to rebuild it.`);}catch{status("Cache Storage is not available in this browser.");}});
  $("#erase-local-data").addEventListener("click",async()=>{if(!confirm("Erase MicroKit preferences, API tester history, planner tasks and the app's offline cache from this browser? Export planner tasks first if you need them. This cannot be undone."))return;
    ["microkit-preferences-v1","microkit-api-history-v1","microkit-daily-planner-v1"].forEach(key=>localStorage.removeItem(key));
    try{for(const key of await caches.keys())if(key.startsWith("microkit-shell-"))await caches.delete(key);}catch{}
    applyPreferences();status("MicroKit local data and managed offline caches have been erased.");
    $("#storage-summary").textContent=`${localStorage.length} local storage keys · ${formatBytes(localStorageBytes())} stored in browser`;
  });
  $("#settings-install").addEventListener("click",triggerInstall);
}
function renderLegalPage(key) {
  const page = LEGAL_PAGES[key];
  if (!page) { location.hash="/legal/privacy"; return; }
  $("#home-view").classList.add("hidden");
  const detail=$("#detail-view");detail.classList.remove("hidden");
  detail.innerHTML=`<section class="legal-page"><button class="back-link" id="legal-back">← Back to tools</button><div class="eyebrow">MICROKIT · LEGAL &amp; INFORMATION</div><h1>${escapeHTML(page.title)}</h1><p class="page-lead">${escapeHTML(page.intro)}</p><nav class="legal-nav" aria-label="Legal pages">${Object.entries(LEGAL_PAGES).map(([k,p])=>`<a href="#/legal/${k}">${escapeHTML(p.title)}</a>`).join("")}</nav><article class="legal-card">${page.sections.map(([heading,body])=>`<h2>${escapeHTML(heading)}</h2><p>${escapeHTML(body)}</p>`).join("")}</article><p class="page-lead">Website: <a href="https://microkit.site">microkit.site</a> · These notices should be reviewed for your jurisdiction and updated when project practices or dependencies change.</p></section>`;
  $("#legal-back").addEventListener("click",()=>location.hash="/");
}

const MICROKIT_CONTACT_EMAIL = "contact@microkit.site";
const FORMSPREE_ENDPOINT = "https://formspree.io/f/mjyroojv";

function renderContactPage() {
  $("#home-view").classList.add("hidden");
  const detail = $("#detail-view"); detail.classList.remove("hidden");
  detail.innerHTML = `
    <section class="mk-contact-page">
      <button class="back-link" id="contact-back">← Back to tools</button>
      <header class="mk-contact-heading">
        <div class="eyebrow">MICROKIT · WE'RE HERE TO HELP</div>
        <h1>Contact MicroKit</h1>
        <p>Have a question, found a problem or have an idea? Send us a message. MicroKit is a free online service with email-based support.</p>
      </header>
      <div class="mk-contact-grid">
        <section class="mk-contact-card">
          <h2>Quick topics</h2>
          <p class="mk-contact-muted">Pick a topic to prefill the message subject below, or write directly.</p>
          <div class="mk-contact-topics">
            <button type="button" class="mk-contact-topic" data-subject="Bug report"><strong>Report a bug</strong><span>Something broke or exported unexpectedly in a tool.</span></button>
            <button type="button" class="mk-contact-topic" data-subject="Tool request"><strong>Request a tool</strong><span>Suggest a new browser-based utility you want added.</span></button>
            <button type="button" class="mk-contact-topic" data-subject="Feedback"><strong>Say hello</strong><span>Share feedback, ideas or questions about MicroKit.</span></button>
          </div>
        </section>
        <section class="mk-contact-card">
          <h2>Send a message</h2>
          <form id="microkit-contact-form" action="${FORMSPREE_ENDPOINT}" method="POST">
            <label class="mk-contact-label">Subject<input name="subject" id="contact-subject" required maxlength="160" placeholder="e.g. Tool request: SVG optimizer"></label>
            <label class="mk-contact-label">Message<textarea name="message" id="contact-message" required minlength="10" maxlength="6000" rows="6" placeholder="Tell us what you need, including the tool name or browser if reporting a bug..."></textarea></label>
            <label class="mk-contact-label">Email (optional, for follow-up)<input name="email" type="email" maxlength="254" placeholder="you@example.com"></label>
            <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" class="mk-contact-honeypot" aria-hidden="true">
            <button class="mk-contact-submit" type="submit">Send message</button>
            <p class="mk-contact-status" id="contact-form-status" role="status" aria-live="polite"></p>
          </form>
        </section>
      </div>
      <section class="mk-contact-note"><strong>Email us directly</strong><p>Prefer email? Write to <a href="mailto:${MICROKIT_CONTACT_EMAIL}">${MICROKIT_CONTACT_EMAIL}</a>. Please do not include passwords, API keys, payment details, private documents or sensitive personal information.</p></section>
    </section>`;
  $("#contact-back").addEventListener("click",()=>location.hash="/");
  $$("[data-subject]", detail).forEach(btn=>btn.addEventListener("click",()=>{
    $("#contact-subject").value=btn.dataset.subject;
    $("#contact-message").focus();
  }));
  $("#microkit-contact-form").addEventListener("submit",async event=>{
    event.preventDefault();
    const form=event.currentTarget, status=$("#contact-form-status"), submit=form.querySelector("button[type=submit]");
    if(!form.reportValidity()) return;
    submit.disabled=true; submit.textContent="Sending…"; status.textContent="";
    try {
      const response=await fetch(form.action,{method:"POST",body:new FormData(form),headers:{"Accept":"application/json"}});
      if(!response.ok) throw new Error("The message could not be sent. Please email contact@microkit.site directly.");
      form.reset(); status.textContent="Thanks — your message has been sent.";
    } catch(error) { status.textContent=error.message+" You can email contact@microkit.site instead."; }
    finally { submit.disabled=false; submit.textContent="Send message"; }
  });
}

let installPromptEvent = null;
function triggerInstall() {
  if (installPromptEvent) {
    installPromptEvent.prompt();
    installPromptEvent.userChoice.finally(()=>{installPromptEvent=null;const b=$("#install-app");if(b)b.hidden=true;});
  } else {
    alert("To install MicroKit, open your browser menu and choose Install app or Add to Home Screen, if available.");
  }
}
window.addEventListener("beforeinstallprompt",event=>{
  event.preventDefault();installPromptEvent=event;
  const button=$("#install-app");if(button)button.hidden=false;
});
window.addEventListener("appinstalled",()=>{installPromptEvent=null;const button=$("#install-app");if(button)button.hidden=true;});
window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",()=>{if((readPreferences().theme||"light")==="system")applyPreferences();});

function route() {
  const path = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  if (path === "settings") {
    renderSettings();
  } else if (path === "contact") {
    renderContactPage();
  } else if (path.startsWith("legal/")) {
    renderLegalPage(path.split("/")[1]);
  } else if (path.startsWith("tool/")) {
    const tool = state.tools.find(item => item.id === path.split("/")[1]);
    if (tool) renderToolDetail(tool);
    else { state.activeCategory = "all"; renderHome(); $("#result-count").textContent = "That tool is not registered yet."; }
  } else {
    state.activeCategory = path && state.categories.some(c => c.id === path) ? path : "all";
    renderHome();
  }
  updateCategoryNav();
  const currentTool = path.startsWith("tool/") ? state.tools.find(item => item.id === path.split("/")[1]) : null;
  const legalKey = path.startsWith("legal/") ? path.split("/")[1] : null;
  const pageTitle = currentTool ? `${currentTool.name} — Free online tool | MicroKit` : legalKey && LEGAL_PAGES[legalKey] ? `${LEGAL_PAGES[legalKey].title} | MicroKit` : path === "settings" ? "Settings & Preferences | MicroKit" : path === "contact" ? "Contact MicroKit | Support, Feedback & Tool Requests" : "MicroKit — Free everyday tools";
  document.title = pageTitle;
  const description = currentTool ? (currentTool.shortDescription || currentTool.description || "Free browser-based tool from MicroKit.") : path === "contact" ? "Contact MicroKit for support, bug reports, feature requests and feedback. Free online tools at microkit.site." : "Free browser-based tools for images, PDFs, text, calculations, documents and everyday work.";
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute("content", description);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = currentTool ? `https://microkit.site/tools/${encodeURIComponent(currentTool.id)}/` : path === "contact" ? "https://microkit.site/contact/" : legalKey ? `https://microkit.site/legal/${legalKey}/` : "https://microkit.site/";
}

function applySearch(value) {
  state.query = value.trim();
  state.activeCategory = "all";
  $("#global-search").value = value;
  $("#mobile-search").value = value;
  if (location.hash.startsWith("#/tool/")) location.hash = "/";
  else renderHome();
}

function setupEvents() {
  const menuButton = $("#mobile-menu-toggle");
  const backdrop = $("#mobile-nav-backdrop");
  const sidebar = $("#sidebar");
  const closeMobileMenu = () => {
    sidebar?.classList.remove("mobile-open");
    backdrop?.classList.remove("visible");
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Open navigation menu");
    document.body.classList.remove("mobile-menu-open");
  };
  menuButton?.addEventListener("click", () => {
    const opening = !sidebar.classList.contains("mobile-open");
    sidebar.classList.toggle("mobile-open", opening);
    backdrop?.classList.toggle("visible", opening);
    menuButton.setAttribute("aria-expanded", String(opening));
    menuButton.setAttribute("aria-label", opening ? "Close navigation menu" : "Open navigation menu");
    document.body.classList.toggle("mobile-menu-open", opening);
  });
  backdrop?.addEventListener("click", closeMobileMenu);
  sidebar?.querySelectorAll("a,button").forEach(item => item.addEventListener("click", closeMobileMenu));
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeMobileMenu(); });
  $("#global-search").addEventListener("input", e => applySearch(e.target.value));
  $("#mobile-search").addEventListener("input", e => applySearch(e.target.value));
  $("#clear-search").addEventListener("click", () => applySearch(""));
  $(".side-link[href='#/']").addEventListener("click", e => {
    e.preventDefault(); state.activeCategory = "all"; state.query = ""; state.pageLimit = 18;
    $("#global-search").value = ""; $("#mobile-search").value = "";
    location.hash = "/"; renderHome();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
      e.preventDefault(); $("#global-search").focus();
    }
    if (e.key === "Escape" && document.activeElement === $("#global-search")) {
      $("#global-search").value = ""; applySearch("");
    }
  });
  window.addEventListener("hashchange", route);
  $("#install-app")?.addEventListener("click", triggerInstall);
}

async function init() {
  try {
    // Fail clearly if the host page and renderer ever get out of sync.
    const requiredHostElements = [
      "#main", "#home-view", "#detail-view", "#category-nav",
      "#global-search", "#mobile-search", "#featured-wrap",
      "#tool-grid", "#empty-state", "#result-count"
    ];
    const missingHostElements = requiredHostElements.filter(selector => !$(selector));
    if (missingHostElements.length) {
      throw new Error(`Host page is missing required elements: ${missingHostElements.join(", ")}`);
    }
    applyPreferences();
    await loadRegistry();
    renderCategories();
    setupEvents();
    route();
  } catch (error) {
    console.error(error);
    $("#main").innerHTML = `<div class="fatal-error"><h1>MicroKit couldn't start</h1><p>${escapeHTML(error.message)}</p><p>Run this site from a local static web server or deploy it to static hosting. Opening index.html directly with file:// may block JSON loading.</p></div>`;
  }
}
init();
