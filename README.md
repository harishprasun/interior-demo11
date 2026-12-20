# Aaranya Interiors – multi-customer interior design website

A static website for interior design businesses in India. Built with plain HTML5, CSS3 and vanilla JavaScript. It runs on GitHub Pages with no build step.

"Aaranya Interiors" is a dummy name, and all contact details are placeholders.

## What's inside

| | |
|---|---|
| Pages | 65 content pages + `404.html` + dashboard (`admin/`) |
| Service pages | 14 Home Interior, 13 Office Interior, 13 Commercial Interior (+ 3 hub pages) |
| Other pages | About, Projects, Gallery, Portfolio (+6 categories), Process, Testimonials, FAQ, Pricing, Contact, Privacy, Terms, Cookie, Disclaimer, Refund & Return, Sitemap |
| Photos | 105 free-licensed photos (Unsplash/Pexels), stored locally in `assets/images/`. Each photo has 3 crops: `-d` 1600×1000 (laptop), `-t` 1024×768 (tablet) and `-m` 720×900 (mobile) |
| Customers | `data/customers.xlsx`: one row per customer |
| Dashboard | `admin/index.html`: visual editor, sections, business info, theme, media, menu, publish |
| Publish service | `worker/publish-worker.js`: a free Cloudflare Worker that saves dashboard changes to GitHub |

```
index.html  about/  home-interior/  office-interior/  commercial-interior/
projects/  gallery/  portfolio/  process/  testimonials/  faq/  pricing/  contact/
privacy-policy/  terms-and-conditions/  cookie-policy/  disclaimer/  refund-and-return-policy/  sitemap/
admin/                    dashboard
assets/css/               styles.css, responsive.css, admin.css
assets/js/                site-config.js (central settings), tenant.js, navigation.js, gallery.js,
                          main.js, protect.js, xlsx-lite.js, editor.js, admin.js
assets/images/            photos (3 sizes each)
data/customers.xlsx       customers sheet (Excel)
data/sites/<slug>.json    each customer's published dashboard changes
data/services.json        all service content
data/image-manifest.json  which photo is used for which service
data/pages.json           page list (dashboard + menu control)
media/<slug>/             customer uploads (created when they publish)
worker/                   publish service + setup guide
tools/hash-password.html  creates password hashes for the Excel sheet
tools/generator/          Python scripts that generated the pages (optional, for bulk edits)
sitemap.xml  robots.txt  404.html  .nojekyll  IMAGE-CREDITS.md  SECURITY-CHECKLIST.md
```

## 1. Put it on GitHub Pages

1. Create a repository, for example `interior-sites`, and upload everything in this folder. Keep the folder structure.
2. Go to **Settings → Pages → Source: Deploy from branch → main / root**.
3. Your site will be at `https://<username>.github.io/interior-sites/`. It works inside a repository subfolder because all links are relative.
4. Open `assets/js/site-config.js` and add your host to `allowedHosts`, e.g. `"yourname.github.io"`. `*.github.io` is allowed by default. Add your custom domain here too if you have one.
5. Replace `https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPO/` in the pages, `sitemap.xml` and `robots.txt` with your real address, for the canonical, Open Graph and sitemap URLs. A find-and-replace across the folder does it.

## 2. Customers and unique demo links (multi-tenancy)

Each row in `data/customers.xlsx` is one customer. A customer's link is:

```
https://<username>.github.io/interior-sites/?c=<slug>
```

These samples are included:

| Link | Shows |
|---|---|
| `?c=aaranya-demo` (or no `?c`) | Default demo |
| `?c=greenleaf-k7p2` | Coimbatore business, teal theme, different fonts |
| `?c=vastu-homes-m4x9` | Madurai business, maroon theme, **only 9 menu pages** and pricing hidden (demo menu control) |
| `?c=paused-demo-x1` | `active = no` → "preview unavailable" screen |
| `?c=anything-else` | "Demo not found" |

The customer's slug carries through every link on the site, so they always see their own name, phone, WhatsApp, address, map, social links, colours and fonts. The sheet has instructions on the **How to use** tab. The page IDs for `visible_pages` are on the **Pages** tab, and the section IDs for `hidden_sections` are on the **Sections** tab.

To add a customer: add a row, create their password hash with `tools/hash-password.html` and paste it into `admin_password_sha256`. Then upload the sheet to `data/` and commit. Add random characters to slugs (e.g. `sharma-q8t3`) so links can't be guessed.

Opening `index.html` directly from disk shows the default business. Customer switching and the dashboard need the site to be served from GitHub Pages or a local server (`python3 -m http.server`).

## 3. Dashboard (for your customers)

Open `https://<username>.github.io/interior-sites/admin/?c=<slug>` and sign in with the customer's slug and password.

* **Edit:** customers click any heading, paragraph, button, image or video on the live preview. They can type text directly on the page, like Elementor, and switch the preview between mobile, tablet and laptop sizes.
* **Pages:** the dropdown opens any of the 65 pages for editing.
* **Sections:** show or hide any section. Each section keeps its last **3 changes**, with undo (↶) and redo (↷).
* **Business:** name, phone, WhatsApp, email, address, areas, hours, map and social links, all validated.
* **Theme:** 6 ready-made palettes, custom colours and Google Fonts, with a live preview.
* **Media:** images need a separate upload for laptop (1600×1000), tablet (1024×768) and mobile (720×900). If an upload is the wrong size, the dashboard says exactly what is wrong. It gives 4 ways to fix it (Squoosh/iLoveIMG, phone crop, Canva) and offers **"Fix it for me"**, which crops and resizes in the browser. Videos are checked for shape, resolution, length and file size, with HandBrake, Clipchamp and CapCut steps. Usage meters show **200 images / 30 videos / 1 GB** (set per customer in Excel).
* **Menu:** choose which pages appear in the menu, footer and sitemap. You can also set this in Excel.
* **Publish:** see below.

### Publishing

| Mode | When | How |
|---|---|---|
| **Live publish (recommended)** | Customers publish themselves | Deploy `worker/publish-worker.js` (see `worker/README.md`, free Cloudflare plan) and put its URL in `publishEndpoint` in `site-config.js`. Customers then sign in through the Worker and press **Publish**. Changes are live in about 1 minute. |
| **GitHub (owner only)** | You publish for a customer | Publish tab → enter your GitHub owner, repo and a fine-grained token. The token stays in that browser tab. Don't give this token to customers: it can change every customer's site. |
| **Download package** | No Worker set up yet | The customer downloads a `.zip` and you upload its files to the repo. |

## 4. Enquiry form

The form opens WhatsApp with the enquiry already typed in, and the customer presses send. Nothing is stored on the website, and the form doesn't claim to send email. To also receive enquiries by email, create a free form at formspree.io and put its URL in `formEndpoint` in `site-config.js`.

## 5. Decisions made where the brief conflicted

* **"Pixel-by-pixel replica" vs "original, don't copy competitors":** the design is original and inspired by the reference site's structure: the same menu, mega menu groups, warm orange accent and the hero → services → process → projects → testimonials → FAQ → CTA flow. No text, images or code were copied from orangeinterior.in.
* **Lazy loading:** the detailed spec says eager-only, so every image uses `loading="eager"`. To keep phones fast, each image has a 720px mobile crop (about 60–120 KB WebP), the hero has `fetchpriority="high"`, and videos and maps load only when needed.
* **Image sources:** the brief both allows and forbids Unsplash/Pexels, and the "image website" it mentions was never supplied. All photos are free-licensed Unsplash/Pexels images, **downloaded and served from your own repo** (no hotlinking). Credits are in `IMAGE-CREDITS.md` and mapped in `data/image-manifest.json`. No exact photo existed for wallpaper or some wardrobe categories, so the closest matches are used and marked in the manifest.
* **Font:** the reference site's font couldn't be confirmed (its CSS wasn't readable from here). The site uses **Poppins** (body) and **Playfair Display** (headings). Both can be changed per customer.
* **Testimonials, stats and prices:** no real data was supplied, so testimonials are clearly marked "Sample review", trust-strip items are factual service promises, and prices are labelled "indicative". Replace them before going live.
* **Commercial Interior menu:** uses the 13 items from the brief. The reference site lists showroom types instead.
* **ZIP name:** the brief said "petclinic", which looks like a copy-paste slip, so the ZIP is named `aaranya-interiors-static-site.zip`.

## 6. Limits

* **Copy protection is a deterrent, not a guarantee.** Anything a browser can display can be screenshotted or recorded. Here is what the site does:
  * It blocks right-click, Save As, View Source shortcuts and image dragging.
  * It refuses to render on any domain not listed in `allowedHosts`, so mirrored copies (HTTrack, "Save page") show "Unlicensed copy". Set `allowFileProtocol: false` to also block copies opened from disk.
  * It refuses to render inside another site's frame.
  * Its `robots.txt` asks AI crawlers (GPTBot, CCBot, ClaudeBot, etc.) to stay away.

  A determined developer can still read the files.
* **Security on a static host.** There is no database, so SQL injection doesn't apply. Changing things in Chrome DevTools only changes that visitor's own screen, never the live site. The real protection is server-side: only the Worker can write to the repo, and it checks passwords, file types and quotas. The Excel password check without the Worker only protects the preview dashboard, because the sheet is public. Use the Worker before giving dashboards to customers. See `SECURITY-CHECKLIST.md`.
* **Billing** for extra media isn't automated. The dashboard and Worker block uploads beyond each plan, and you raise the limits in Excel (and the Worker's TENANTS setting) when a customer pays.
* **GitHub limits:** keep the whole repo under about 1 GB and single files under 100 MB. For many customers with lots of video, move media to Cloudflare R2 (the Worker can be extended).
* The legal pages are templates. Have them reviewed for your business.
