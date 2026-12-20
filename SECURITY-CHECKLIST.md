# Security & quality checklist

Every check below was run with automated browser tests (headless Chrome via Playwright) on 19 Dec 2026, before delivery. ✅ = passed.

## A. Attacks through the address bar (URL tampering and poisoning)
- ✅ `?c=<script>alert(1)</script>` → refused ("Demo link not valid"); nothing runs.
- ✅ `?c=../../data/customers` (path traversal) → refused.
- ✅ Duplicate or injected parameters (`&c=evil"><svg onload=…>`) → ignored.
- ✅ Unknown customer slug → "Demo not found". The default business is never shown under a fake link.
- ✅ Paused (`active=no`) and expired (`expires_on`) customers → blocked screen.
- ✅ Only lowercase letters, digits and hyphens are accepted as a slug (`^[a-z0-9][a-z0-9-]{1,48}$`).

## B. Cross-site scripting (XSS) and content injection
The site was fed a poisoned Excel row and a poisoned published file. None of these ran:
- ✅ HTML/script in business name, phone, email, areas → shown as plain text.
- ✅ `javascript:` in Facebook / Maps / button links → link removed.
- ✅ CSS injection in colour (`red;}</style><script>…`) → ignored, default colour kept.
- ✅ CSS `@import` injection in font name → ignored.
- ✅ HTML in dashboard text (`<img onerror>`) → shown as text.
- ✅ `javascript:` or external image URLs → ignored (only `media/<slug>/…` and `assets/images/…` are allowed).
- ✅ No script dialogs fired during any test. No inline scripts are added to pages.
- ✅ Content-Security-Policy on every page: scripts only from the site itself, no `eval`, no plugins, and frames limited to YouTube (privacy mode) and Google Maps.
- ✅ All dynamic text uses `textContent`. `innerHTML` is never used with customer data.

## C. Database and server
- ✅ No database and no server code on the website, so SQL injection does not apply.
- ✅ The publish Worker (12 tests passed):
  - wrong password → 401
  - requests from other websites → 403
  - forged or altered session token → 401
  - customer A publishing to customer B → 403
  - file path outside the customer's own folder → rejected
  - script disguised as an image → rejected (content check)
  - `javascript:` link → rejected
  - image quota exceeded → 402
  - valid publish → commits media, then the site file
  - 5 wrong passwords → locked for 10 minutes
- ✅ The GitHub token lives only in the Worker's encrypted secrets, never in the browser or the repo.

## D. "Changing content in Chrome DevTools"
- ✅ DevTools edits change only that visitor's own screen. The live site can change only through the Worker (password + server checks).
- ✅ A console warning tells visitors that changes are local and not saved.
- ✅ The dashboard can't be used without signing in (hidden until login). Wrong passwords are rejected, and 5 failures cause a lock-out.

## E. Copying and cloning (deterrents)
- ✅ Copy served from another domain (simulated `evil-clone.test`) → blank "Unlicensed copy" screen, styles disabled.
- ✅ Site embedded in another site's frame → refuses to render (clickjacking protection).
- ✅ Right-click on images blocked. Ctrl+S (Save As) and Ctrl+U (View Source) blocked. Image drag-to-desktop blocked.
- ✅ Images sit under an invisible shield layer, and long-press save is disabled on iPhone (`-webkit-touch-callout`).
- ✅ Uploaded videos hide the download button and picture-in-picture. Showreels stream from YouTube.
- ✅ `robots.txt` asks AI crawlers (GPTBot, CCBot, Google-Extended, ClaudeBot, anthropic-ai, PerplexityBot, Bytespider) not to collect content.
- ⚠️ **Honest limit:** nothing shown in a browser can be made 100% uncopyable. Screenshots, screen recording and reading the files remain possible for a determined person. These measures stop casual saving, mirroring tools and lazy cloning.
- ⚠️ Before sending demos, set `allowFileProtocol: false` in `site-config.js` so saved copies won't open from disk. It is `true` now so you can test by opening `index.html`.

## F. Quality checks (all ✅)
- ✅ 67 HTML files, 11,309 internal links/assets checked: **0 broken**.
- ✅ **0 horizontal overflow** in 381 page loads at 320, 360, 375, 390, 393, 414, 430, 768, 820, 1024, 1180, 1280, 1366, 1440 and 1920 px. Every page was tested at 320/390/768/1366, and a sample of pages at the other widths.
- ✅ 0 JavaScript errors across all page loads.
- ✅ Exactly one H1 per page and no skipped heading levels. Unique titles and meta descriptions on every page.
- ✅ Valid JSON-LD (LocalBusiness + ProfessionalService, BreadcrumbList, FAQPage only where FAQs are visible).
- ✅ All images have alt text, width and height. None use `loading="lazy"`. No IntersectionObserver.
- ✅ No external image domains in the code. All photos are served from `assets/images/`.
- ✅ Mega menu: opens on hover, click and keyboard (Enter, arrows), stays inside the screen, closes on Escape and outside click.
- ✅ Mobile drawer: opens, accordions expand, background scroll is locked and restored, it closes on link tap and on the close button, and focus is trapped while open.
- ✅ Gallery filter and lightbox: keyboard (Esc, arrows), swipe and focus return.
- ✅ No tap targets under 24px on mobile. Main buttons are at least 44–50px.
- ✅ The site works when `index.html` is opened directly.
- ✅ Dashboard (18 tests): login, live text editing, 3-step undo/redo per section, section hide, theme preset, field validation, wrong-size image guidance + auto-fix, quota meter, menu control, export package and page switching.

## G. Before go-live (your to-do)
- [ ] Deploy the Worker and set `publishEndpoint` (until then, customers can only export packages).
- [ ] Give each customer a strong unique password (10+ characters).
- [ ] Set `allowedHosts` to your real host(s) and `allowFileProtocol: false`.
- [ ] Replace placeholder phone numbers, emails, addresses, sample testimonials and indicative prices.
- [ ] Replace `YOUR-GITHUB-USERNAME/YOUR-REPO` in canonical URLs, `sitemap.xml` and `robots.txt`.
- [ ] Have the legal pages reviewed.
