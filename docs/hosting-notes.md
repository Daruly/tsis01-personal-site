# InfinityFree hosting notes (researched 2026-12-02)

A web-research agent collected these facts. Most come from InfinityFree's official knowledge base on forum.infinityfree.com, in articles written by the site admin. Items marked *unconfirmed* came only from forum users or could not be found.

| Topic | Fact | Source |
|-------|------|--------|
| Sign-up | Register at dash.infinityfree.com with Google, GitHub or e-mail. No phone number and no payment card. A confirmed e-mail address is needed to create hosting accounts. | infinityfree.com; forum t/108328 (2025-04-04) |
| Free subdomains | "25+ extensions", for example rf.gd and great-site.net. Added 2025-07: gt.tc, page.gd, xo.je, infinityfree.me. Added 2026-05: freedev.app, freehosting.dev, free.je, site.je, infinityfree.io and others. Registries sometimes suspend an extension (howto.rocks, 2026-10). | forum t/113878, t/118868, t/121614 |
| HTTPS | Automatic for free subdomains since 2025-05. Covers `name.ext` only, not `www.` HTTPS is **not enforced**, so the site needs a redirect in `.htaccess`. | forum t/110169, t/116209, t/49322 |
| Upload | Online File Manager, or FTP at `ftpupload.net` (explicit FTP over TLS recommended, SFTP not supported). Files go to `htdocs/`; files outside it are deleted. The default `index2.html` can stay, because our `index.html` takes precedence. | forum t/49306, t/99359, t/49317 |
| .htaccess | Supported in `htdocs/` (max 10 kB) for rewrites, error pages and access rules. `Header set` (mod_headers) works according to users only (*unconfirmed officially*). | forum t/49350, t/119924, t/108653 |
| Security system | Non-browser clients (curl, wget, validators, link checkers, link previews) get a JavaScript challenge page (`aes.js`, `__test` cookie) instead of the site. It cannot be disabled. Real browsers pass. Headless browsers are not mentioned (*unconfirmed*). | forum t/49353 (updated 2026-10-31) |
| Limits | 50,000 hits/day (every file counts); 1 MB per HTML/JS file, 10 MB for other files; inode limit not published (about 30,000, *unconfirmed*). PHP `mail()` is severely restricted. | forum t/49330, t/49308, t/49331, t/49242 |
| Inactivity | The account needs at least 5 hits per 30 days or it is deactivated, and later deleted. | forum t/49220 |
| DNS | A new subdomain can take minutes or longer to resolve, depending on the visitor's DNS resolver. | forum t/49235 |
| Account security | The client area supports authenticator-app 2FA with recovery codes. Lost 2FA is not reset by support. | forum t/118282 (2026-04) |

## Official HTTPS redirect for `htdocs/.htaccess` (forum t/49322)

```apache
RewriteEngine On
RewriteCond %{HTTP:X-Forwarded-Proto} !https
RewriteCond %{HTTPS} off
RewriteCond %{HTTP:CF-Visitor} !{"scheme":"https"}
RewriteRule (.*) https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
```

## Consequences for this project

- Validate HTML and run link and accessibility checks on the **local build**. On the deployed site, check through a real (headless) browser only. If even that is blocked, check manually.
- Use `.htaccess` for the HTTPS redirect and `ErrorDocument 404`. Verify the security headers in the browser's DevTools after deployment.
- Keep the site small (static files, no large images) to stay far below the hits and size limits.
- Back up the source in the Git repository. InfinityFree is not a backup.
- Turn on 2FA for the InfinityFree client area and keep the recovery codes offline.
