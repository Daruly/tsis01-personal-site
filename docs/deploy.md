# Deployment to InfinityFree (Task #08)

The facts behind each step are in `docs/hosting-notes.md`. Only the student performs these steps: they need his own accounts and passwords, which never go into this repository.

## 1. Build the release

```bash
npm run build:release   # fails while any fact on a page is not confirmed (FR-16)
npm test                # unit tests
npm run test:browser    # browser tests against the local dist/
```

The upload source is the contents of `dist/`. Do not upload the repository, `node_modules/` or `docs/`.

## 2. Hosting account (once)

1. Register at https://dash.infinityfree.com/register with e-mail or GitHub. No phone number or card is needed. Confirm the e-mail address.
2. Turn on two-factor authentication in the client area and store the recovery codes offline.
3. Choose **Create Account**, then a free subdomain from the offered extensions (for example `<name>.freedev.app`). Prefer a neutral name without the student ID.
4. Wait until the account is active. A new subdomain can take a few minutes to resolve.

## 3. Upload

- **Option A, Online File Manager** (recommended, because it shows and creates `.htaccess`). Open `htdocs/` and upload everything from `dist/`, keeping the folders `kk/`, `ru/`, `en/` and `assets/`.
  - Check that `htdocs/.htaccess` and `htdocs/{kk,ru,en}/.htaccess` exist; some upload dialogs skip dot-files.
  - The host's default `index2.html` may stay, because our `index.html` takes precedence.
- **Option B, FTP over explicit TLS.** Use host `ftpupload.net` with the user name and password from "FTP Details" in the client area (this is the hosting-account password). Upload the contents of `dist/` into `htdocs/`. Never use plain FTP and never save the password in the repository.

## 4. Verify on the public URL (AC-14, AC-15, AC-21)

1. Open `http://<subdomain>/`: the browser must end up at `https://<subdomain>/` with a valid certificate.
2. Open `/kk/`, `/ru/` and `/en/` and every page. Check the Kazakh letters (ә ғ қ ң ө ұ ү һ і) and the Russian text.
3. Open `/en/no-such-page/` and `/no-such-page`: each must show the matching 404 page.
4. In DevTools → Network, check the response headers of a page (CSP, `X-Content-Type-Options`, `Referrer-Policy`). If the host drops them, the meta CSP still applies; record this as a hosting limitation.
5. Run the browser suite against the live site:
   `BASE_URL=https://<subdomain> npm run test:browser`
   The host serves a JavaScript challenge to non-browser clients. If even the headless browser is blocked, do the same checks by hand and record that.
6. Check the mobile layout on a real phone.

## 5. Record the release

- Tag the commit that was uploaded:
  `git tag -a v1.0.0 -m "TSIS #01 release"`, then `git push origin v1.0.0`.
- Fill in `04_Demo.txt`: the public HTTPS URL, the final commit id, the launch date and the known limitations. Never add passwords.
- Take screenshots of the live site (each language, desktop and mobile) for the report.

## 6. Keep it alive

InfinityFree deactivates an account with fewer than 5 hits in 30 days. Open the site at least once a month until grading is finished. The source of truth and the backup is the Git repository.
