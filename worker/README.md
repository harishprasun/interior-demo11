# Publish service (Cloudflare Worker, free plan)

This lets customers press **Publish** in the dashboard without ever seeing a GitHub key.

1. **GitHub token.** Go to GitHub → Settings → Developer settings → Fine-grained tokens → New token. Choose *Only select repositories* and pick your site repo. Set Permissions → **Contents: Read and write**. Copy the token.
2. **Cloudflare.** Sign up at dash.cloudflare.com (free), then Workers & Pages → Create → Worker. Paste `publish-worker.js` into the editor and deploy.
3. **Settings → Variables and Secrets.** Add these:
   * `GITHUB_TOKEN` (secret): the token from step 1
   * `REPO`: `yourname/interior-sites`
   * `BRANCH`: `main`
   * `ALLOWED_ORIGIN`: `https://yourname.github.io` (no trailing slash)
   * `SESSION_SECRET` (secret): any long random text
   * `TENANTS` (secret): `{"aaranya-demo":{"hash":"…","images":200,"videos":30,"mb":1024}, "greenleaf-k7p2":{…}}`. Use `tools/hash-password.html` to make each entry.
4. Copy the Worker URL (e.g. `https://site-publisher.yourname.workers.dev`) into `publishEndpoint` in `assets/js/site-config.js`, then commit.
5. When a customer buys more storage, raise their numbers in `TENANTS` (and in Excel, so the dashboard meters match).

## What it enforces on the server
* A login password per customer, with signed sessions that expire after 8 hours and a brake on repeated wrong passwords.
* Each customer can write only `data/sites/<their-slug>.json` and `media/<their-slug>/…`.
* Files must really be WebP/JPEG/PNG/AVIF/MP4/WebM. The Worker checks the file's contents, not just its name.
* Image, video and storage quotas.
* Text size limits, a colour/font format check, and no `javascript:` links.
* It only accepts requests from your site's own address.
