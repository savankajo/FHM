# FHM targeted maintenance progress

## Scope and safety controls

- Status: code changes and web validation complete; native device validation remains.
- Branch: `agent/account-security-policies`.
- Pre-existing working-tree items left untouched: `.tmp-app-store-screenshots/` and `.tmp-fhm-ui-audit/`.
- No database schema, migration, stored data, Supabase configuration, Auth, RLS, Storage, Realtime, Edge Function, API, role, or permission changes are authorized or planned.

## Architecture findings

- The iOS shell is Capacitor 8, bundle ID `com.savankajo.fhm`, serving the production site through `https://fhmapp.netlify.app`.
- The repository already includes `@capacitor/push-notifications`, its SPM package, native AppDelegate forwarding, the Push Notifications Xcode capability, and an `aps-environment` entitlement for Debug and Release.
- The app only has a generic notification-preferences button. It does not show the actual iOS authorization state, provide a Settings recovery action, or offer a device-local verification notification.
- The published FHM Articles page exposes five Arabic PDF articles in its existing English/Arabic selector. The app currently obtains only English Article database records.
- Verse backgrounds are live Unsplash URLs. Their failure leaves the card's black fallback visible. The verse/day selection itself is already deterministic.
- The native shell's `server.url` loads the remote Next site at launch; the local `capacitor-web` bundle is only an offline error page. This is a confirmed likely cold-start dependency, but physical-device timing is still required before any deployment architecture change.

## Implementation plan

1. Add explicit, one-time iOS notification status/permission handling, Settings recovery, and a safe local test notification while retaining existing APNs registration.
2. Add a frontend-only, single-source pastor configuration and responsive Home cards with image fallback.
3. Add the five published Arabic article records to a frontend source configuration and surface an RTL language selector in the existing Articles tab; do not alter English records or database content.
4. Replace unreliable remote Verse backgrounds with a deterministic local visual background set.
5. Build and test. Document the confirmed startup cause and avoid architecture changes without physical measurements.

## Risks and mitigations

- **APNs signing/provisioning is external to source control.** Native capability and entitlement can be verified here, but APNs delivery and the iOS Settings row require a fresh physical-device build signed by the correct Apple team.
- **A web deployment cannot modify an already-installed native shell.** The iPhone must be rebuilt/reinstalled after native plugin/config changes.
- **Arabic content must remain source-faithful.** Use only the five title/date/description/PDF values rendered on `https://fathersheartministry.ca/articles` on 2026-09-08; no translations or guessed body copy.
- **Startup measurements cannot be fabricated.** Record only build/runtime findings here and leave physical-device cold/warm timings as a required manual test.

## Milestones

### 2026-09-08 — inspection

- Files changed: this progress file.
- Tests run: source/configuration inspection only.
- Notification setup status: source declares APNs capability and entitlement; user-facing runtime state/recovery/test path is incomplete.
- Physical iPhone test required: yes.
- Blockers: physical iPhone, signing profile, and APNs credentials are not available in this workspace.
- Next action: implement native notification-state UX and local test scheduling.

### 2026-09-08 — notification, Home, Articles, and Verse implementation

- Files changed: `package.json`, `package-lock.json`, `ios/App/CapApp-SPM/Package.swift`, `ios/App/App/capacitor.config.json`, `ios/App/App/AppDelegate.swift`, `src/lib/push-client.ts`, `src/app/profile/settings/notification-preferences.tsx`, `src/data/pastors.ts`, `src/components/home/pastor-section.tsx`, `src/app/page.tsx`, `src/data/published-arabic-articles.ts`, `src/app/sermons-and-podcasts/media-client.tsx`, `src/components/home/verse-of-day.tsx`, and `src/styles/globals.css`.
- Notification setup status: added focused Capacitor Local Notifications support; a contextual permission/status control; safe five-second local test; an iOS Settings recovery plugin; and existing APNs registration remains intact. The plugin manifest was re-synced for iOS. No server/API/database path changed.
- Pastor status: two cards render from `src/data/pastors.ts`; adding `imageSrc` later supplies a cropped, lazy native image with a branded fallback.
- Arabic Articles: added the five published Arabic PDF records from `https://fathersheartministry.ca/articles`, verified on 2026-09-08. They remain frontend-only because schema/data changes are out of scope.
- Verse status: remote Unsplash backgrounds replaced with deterministic local gradient backgrounds keyed to the existing daily verse selection.
- Tests run: `npx tsc --noEmit` (pass); `npm test` (17/17 pass); `npm run build` (pass, all 49 static pages generated); local browser visual checks for Home, English Articles, Arabic Articles, and Arabic search (pass); `git diff --check` (pass).
- Physical iPhone test required: yes — fresh native build, permission prompt, Settings row, local test while backgrounded, Settings recovery, and APNs delivery still require a signed device.
- Blockers: APNs credentials/signing and an iPhone are unavailable here; launch time cannot be physically measured here.
- Startup diagnosis: no startup code change made. The native shell's configured remote `server.url` is a confirmed cold-launch dependency, while the bundled web directory is only an offline fallback; changing that architecture without a signed-device baseline would risk normal app behavior. No before/after device measurements are available in this Windows workspace.
- Final review: no database, migration, Auth, RLS, Storage, API, Supabase, or unrelated backend file was changed. iOS compilation/release archive cannot run because this environment has no Xcode/Swift toolchain.
- Physical iPhone test required: yes — install a fresh signed build, grant permission from Profile → Notifications, verify Settings → FHMChurch → Notifications, run the five-second test while backgrounded/locked, tap it, test denied-state Settings recovery, and validate APNs only with configured credentials.
- Next action: perform the required iPhone validation and record cold/warm launch timings. Do not modify backend/database/auth or redesign completed features.
- Continuation: the prior one-time same-thread follow-up, **FHM Church App – Continue Safe Improvements** (`fhm-church-app-continue-safe-improvements`), contained these guardrails and the exact native-test/startup-measurement next steps. It has now completed and been deleted.

### 2026-09-08 — extended device-validation window

- User authorized continued in-scope work for five hours and permitted use of a Mac test surface when available.
- The prior one-time follow-up completed and was deleted. A later scheduler lookup for **FHM Church — Articles, Home, Verse, and Startup** (`fhm-church-articles-home-verse-and-startup`) returned that it no longer exists, so no active continuation is claimed. Notification work is excluded by the user's latest direction.
- Test-surface check: this workspace remains Windows-only; the available Windows-computer integration could not enumerate applications because its trusted RPC service is not configured. No macOS/Xcode/iPhone surface is currently exposed, so no physical test or timing measurement has been performed.
- Next action: continue safe, evidence-based checks and run the documented native validation immediately if a usable Mac/Xcode/iPhone surface becomes available. No deployment, backend, database, or Auth change is authorized.

### 2026-09-08 — Mac source sync and device-preparation attempt

- A Mac test copy was fast-forwarded to commit `2a3087e`, then received a validated maintenance-only patch. The patch excludes the pre-existing screenshot/audit directories and was applied cleanly.
- `npm ci` completed; `npx cap sync ios` completed and confirmed Browser, Local Notifications, and Push Notifications packages in the iOS Swift package manifest.
- For local-source testing, the generated ignored Capacitor configuration was temporarily set to the Mac LAN dev server. This must not be committed and must be restored by `npx cap sync ios` before a production-URL startup measurement.
- Xcode Debug signing was successfully configured with an Xcode-managed profile and Apple Development certificate for the FHM developer team. The existing Release/App Store distribution profile was not altered.
- An iPhone 16 Pro (`Savan (2)`) paired with Xcode, but device preparation failed before installation with `dyld_shared_cache_extract_dylibs failed` and Xcode entered a reconnect wait. No FHM app build has been installed, launched, or tested; no notification, APNs, or launch-time outcome may be claimed.
- Next action: recover the Mac/iPhone connection (direct cable, unlocked device, restart as needed), then select Debug, install the development build, and complete the documented physical test matrix.

### 2026-09-08 — task 2 continuation check

- User paused notification/device work and directed continuation from task 2: bilingual Articles.
- Source verification confirms an explicit English/Arabic selector, Arabic-only article list and search, `lang="ar"`/`dir="rtl"` PDF article cards, and RTL styling. English remains the default selector and database-backed English flow remains unchanged.
- Focused verification: `npx tsc --noEmit` and `git diff --check` pass. No task-2 code defect was found in this check.
- Next action: visual validation of Articles at iPhone/iPad viewport sizes, then pastor and Verse validation. Startup remains measurement-gated; notification work remains paused.

### 2026-09-08 — Verse background correction

- A focused source check found that the new CSS gradient values were incorrectly wrapped in `url(...)`, which prevents browsers from treating them as gradients.
- Corrected the Verse card inline style to use the selected deterministic CSS gradient directly. This keeps all backgrounds local and removes the invalid wrapper.
- Next action: user-owned simulator/browser visual confirmation; notification work remains paused.

### 2026-09-08 — iOS white-screen startup safeguard

- The simulator white screen was traced to the generated native configuration still targeting the temporary Mac LAN development server after device testing. That server is unavailable unless `next dev` remains running at the same address.
- Added a dark native WebView background and configured Capacitor's bundled `index.html` as the local error page when the configured remote app cannot load. This prevents a silent white screen and provides the existing retry message.
- The canonical source configuration remains on the existing production URL; running `npx cap sync ios` restores it over the temporary generated LAN configuration.
- Notifications remain paused and were not changed in this correction.

### 2026-09-08 — task 2 RTL completion

- User explicitly assigned simulator/device testing to themselves and asked that notification work remain aside.
- Code-only review found and corrected two Arabic presentation gaps: the Articles introduction and no-results/empty state now declare Arabic language and RTL direction, while the language selector preserves the intended English/Arabic control order.
- The Arabic PDF badge and no-image accessibility label are now localized. English article records and the existing database-backed English flow remain unchanged.
- No tests were run in this milestone at the user's request. Next action: user visual verification, followed by code-only review of the completed pastor and Verse work.
