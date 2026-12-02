# Part 8 - Deployment and launch

## Release record

| Item | Value |
|------|-------|
| Public HTTPS URL | {{PUBLIC_URL}} |
| Final commit | {{FINAL_COMMIT}} |
| Release tag | {{RELEASE_TAG}} |
| Launch date | {{LAUNCH_DATE}} |
| Hosting | InfinityFree, free subdomain, HTTPS (automatic for free subdomains) |
| Upload method | {{UPLOAD_METHOD}} |

## Launch evidence

{{LAUNCH_EVIDENCE}}

## Deployment procedure

The step-by-step procedure is in `docs/deploy.md`:
1. Run the release build. It refuses unconfirmed facts.
2. Create the InfinityFree account and subdomain, with 2FA on.
3. Upload the contents of `dist/` to `htdocs/` with the File Manager, or with FTP over TLS. The upload includes `.htaccess`.
4. Check HTTPS, the redirect, the 404 pages and the response headers in the browser.
5. Run `BASE_URL=https://<subdomain> npm run test:browser` against the live site.
6. Take screenshots with `BASE_URL=https://<subdomain> node tools/screenshots.mjs docs/report/img launch`.
7. Tag the release and fill in `04_Demo.txt`.

## Known hosting limitations

- **Non-browser clients are blocked.** InfinityFree serves a JavaScript challenge to curl, validators and link checkers. So HTML validation and link checks run on the local build, and the live site is checked through a real (headless) browser.
- **Headers are not guaranteed.** `Header set` in `.htaccess` is not officially documented as supported. The same Content-Security-Policy is therefore also set in a `<meta>` tag.
- **The host sets its own cookie.** It sets the `__test` cookie for its bot filter. This is disclosed in the privacy statement; the site's own files set no cookies.
- **Hits and inactivity.** The limit is 50,000 hits per day. An account with fewer than 5 hits in 30 days is deactivated.
- **No `www`.** HTTPS covers only the bare subdomain, so the public URL is given without `www.`.
