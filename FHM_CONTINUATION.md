# FHM Church safe-improvements continuation

## Current status

The bilingual Articles, pastor cards, and deterministic Verse backgrounds are implemented on branch `agent/account-security-policies`. The latest user direction excludes notification work and assigns all simulator/device testing to the user; code-only maintenance resumes at task 2.

## Guardrails to preserve

- Do not alter any database schema, migrations, stored data, Supabase configuration, RLS, Auth, Storage, Realtime, Edge Functions, APIs, roles, permissions, or login behavior.
- Do not perform broad refactors, change unrelated dependencies, or push/publish/submit a build.
- Keep existing Bible, media, chat, articles, calendar, and profile behavior working.
- Do not claim physical-iPhone or remote APNs success without an actual device test.

## Findings so far

- iOS source already has Capacitor Push Notifications, the Push Notifications capability, `aps-environment`, and AppDelegate registration callbacks.
- The missing iOS Notifications row is consistent with the app never successfully completing the system authorization flow on the installed native build. A web-only update cannot repair a previously installed native shell.
- The five published Arabic PDFs are now a frontend-only RTL Articles source; English records were not changed.
- Verse backgrounds are now local deterministic CSS backgrounds, so no remote image failure can make the card black. A gradient rendering wrapper defect was corrected on 2026-09-08.
- Cold startup still depends on remote `server.url`; no physical-device timing is available yet, and no risky architecture change was made.
- A dark native background and bundled offline error page are now configured so a failed remote load does not remain as a blank white screen. The Mac must run `npx cap sync ios` to remove its temporary LAN development URL.

## Files changed

- `docs/FHM_TARGETED_MAINTENANCE_PROGRESS.md` — initial plan and risk record.
- `FHM_CONTINUATION.md` — this durable handoff.
- Notification, pastor, Arabic Article, Verse, iOS plugin-manifest, and styling files listed in `docs/FHM_TARGETED_MAINTENANCE_PROGRESS.md`.

## Tests/builds

- `npx tsc --noEmit`: pass.
- `npm test`: pass (17/17).
- `npm run build`: pass (all 49 static pages generated).
- Local browser verification: pastor cards, English Articles, Arabic Articles, and Arabic search pass.
- Native iOS build/archive: source sync completed on a Mac; physical installation is still blocked by an Xcode device-preparation failure documented below.

## Exact next steps

1. User verifies bilingual Articles: English default, Arabic selector, RTL alignment, language-scoped search, source PDF links, and iPhone/iPad layout.
2. User verifies the Home pastor cards and optional image fallback on narrow and wide layouts.
3. User verifies Verse backgrounds stay deterministic per calendar day without a remote-image fallback.
4. Record startup measurements only if the user supplies usable cold/warm evidence; do not make another architecture change without a measured cause.
5. Keep notification work excluded unless the user explicitly resumes it.

## Scheduled continuation

The prior continuation is no longer present in the scheduler. An attempted update on 2026-09-08 returned “Automation does not exist,” so this file does not claim an active continuation. Notification work is excluded and all manual testing belongs to the user.

## Mac validation progress

- The Mac test copy was updated to commit `2a3087e` and received the narrowly scoped maintenance patch; `npm ci` and `npx cap sync ios` completed successfully, including Browser, Local Notifications, and Push Notifications plugins.
- Xcode Debug signing now uses the FHM team, an Xcode-managed profile, and an Apple Development certificate. The connected iPhone 16 Pro (`Savan (2)`) was paired.
- No app has been installed or run. Xcode device preparation is currently waiting to reconnect after `dyld_shared_cache_extract_dylibs failed`; this is a Mac/iPhone preparation issue, not an app build, signing, or APNs outcome.
