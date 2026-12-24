# Startup loading and deployment verification

## Current direction

The user requested removal of the logo loader inside the app. The web route fallback and its CSS were removed after the deployment recorded below. Only the native startup implementation described in `IOS_STARTUP_LOADING.md` remains in source. The deployment and checks below are historical; see the subsequent removal verification for the current production state.

### Removal verification

Production deploy `6ae2af18871b32291147844b`, published October 28, 2026 (America/Vancouver), removes the full-screen web logo loader. The production build passed. Preview and production browser checks passed on all eleven routes listed below in mobile WebKit and desktop Chromium. The observer recorded no logo loading overlay, including while navigating between Media and Calendar. No browser exceptions, missing internal assets, server errors, or page overflow were recorded. Bible controls, Articles switching, anonymous protected-route redirects, sign-in form validation, logo, manifest, and database health checks passed. Results: `.tmp-fhm-ui-audit/loading/removal-preview/results.json` and `.tmp-fhm-ui-audit/loading/removal-production/results.json`.

Verified October 28, 2026 (America/Vancouver).

Production: https://fhmapp.netlify.app

Deploy: `6ae2acdf20fd723cf87dba8a`.

## Change

`src/app/loading.tsx` and `src/app/loading.module.css` provide a CSS pulse around the existing church logo while Next.js waits for a route. Next.js removes the fallback when content is ready. There is no timer or client state controlling dismissal, and reduced motion disables the pulse. This covers web page loading; the installed native launch screen precedes the first HTML response.

The existing uncommitted sign-in fixes in `src/lib/auth.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/me/route.ts`, and `src/app/login/page.tsx` were included in this build. They must be preserved in future deploys until committed.

## Manual deployment

The Next.js adapter generates public assets in `.netlify/static`. For separate build and deploy commands, explicitly upload that prepared directory:

```powershell
netlify build --context production
netlify deploy --no-build --dir .netlify/static --message "Preview"
# Verify the returned preview URL before publishing the same output.
netlify deploy --prod --no-build --dir .netlify/static --message "Publish verified build"
```

The earlier manual upload of raw `.next` omitted assets at their public URLs, causing `/logo.png`, `/manifest.json`, and page styles/scripts to fail. Checking HTML status alone did not detect this. Browser verification and asset checks are required for future manual deploys. Keep `.netlify` ignored by Git.

## Verification

- Production build, lint, and type checks passed.
- All 17 existing unit tests passed.
- Tested the corrected preview, then the published production site in Playwright WebKit using the iPhone 13 viewport and Chromium at 1440 pixels.
- Eleven routes passed in each browser: Home, Media, Bible, Calendar, Messages, Profile, Sign In, Support, Privacy, Terms, and Community Guidelines.
- The home loading fallback appeared and dismissed in both browsers. No loading overlay remained on any checked page.
- Bible testament filters and text controls, the Articles tab, navigation between Media and Calendar, and empty sign-in form validation passed.
- Protected Messages and Profile routes showed sign-in for an anonymous visitor.
- No JavaScript exceptions, internal server errors, missing internal scripts/styles/images, or horizontal page overflow were recorded in the completed production checks.
- Logo and manifest returned HTTP 200. The health endpoint reported a connected database.
- Screenshots and JSON results: `.tmp-fhm-ui-audit/loading/preview/` and `.tmp-fhm-ui-audit/loading/production/`.

No physical iPhone/Capacitor session, real account sign-in, private messages, admin writes, or push notifications were exercised. WebKit viewport testing is not a native device test.
