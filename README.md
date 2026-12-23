# Envirolytica website (static, GitHub Pages)

Static copy of https://envirolytica.com, originally a Django app on Railway. No build step: GitHub Pages serves these files as they are.

## Layout

- `index.html`, `free-resources/`, `projects/`: pages (`contact/` redirects to `/#contact`, as the old site did)
- `static/`: CSS, JS, images (file names unchanged from the Railway version)
- `static/js/site-config.js`: **form endpoints to fill in** (see below)
- `CNAME`: custom domain (`envirolytica.com`); `.nojekyll`: disables Jekyll processing

## Forms

GitHub Pages has no server, so the two forms (contact, free-resources email signup) post to a form service.
Create two free forms at https://formspree.io (or similar), then put the URLs in `static/js/site-config.js`:

```js
window.ENVIROLYTICA_FORMS = {
  contact: "https://formspree.io/f/xxxxxxxx",
  resources: "https://formspree.io/f/yyyyyyyy",
};
```

Until set, the forms show "This form isn't connected yet." Submissions from the old Django database are not migrated;
export them from Railway before deleting that service.

## Deploy

1. Create a GitHub repo, then `git remote add origin <url>` and `git push -u origin main`.
2. Repo **Settings > Pages**: Source = "Deploy from a branch", Branch = `main`, folder `/ (root)`.
3. Same page: Custom domain = `envirolytica.com` (already in `CNAME`); tick **Enforce HTTPS** once the certificate is issued.
4. DNS (at the domain's registrar, where the Google nameservers are managed):
   - Replace the `A` record(s) for `@` with: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - Optional IPv6 `AAAA` for `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - Change `CNAME` `www` from `2hckc4k6.up.railway.app` to `<your-github-username>.github.io`
   - **Leave the MX records alone** (they route email via Google Workspace).
5. Wait for DNS (minutes to a few hours), confirm https://envirolytica.com serves the new site, then delete the Railway service.
