# FHM Messages responsive redesign

## Plan

1. Keep all message APIs, polling, sending, moderation, and permission checks unchanged.
2. Put direct and team message routes behind one bounded conversation shell with a safe, reliable Messages return action.
3. Apply responsive header, list, bubbles, and fixed composer rules using flexible viewport sizing and safe-area insets.
4. Run type/build checks and document browser-size verification or remaining device-only checks.

## Risks

- The repository already has unrelated iOS, push, and settings changes; do not alter or overwrite them.
- Team chat includes safety and poll behavior, so only its surrounding layout and presentation are in scope.
- Physical iOS keyboard, Dynamic Type, and VoiceOver checks require a simulator or device session.

## Files changed

- `src/app/messages/conversation-shell.tsx` — shared conversation layout interface and reliable Messages return control.
- `src/app/messages/direct/[userId]/page.tsx` — adopts the shared conversation shell.
- `src/app/messages/team/[teamId]/page.tsx` — adopts the shared conversation shell.
- `src/app/messages/direct/[userId]/direct-room.tsx` — groups consecutive senders and uses a semantic send icon.
- `src/app/messages/messages-hub.tsx` — improves tab semantics.
- `src/styles/globals.css` — responsive overview and conversation presentation.

## Tests and screenshots

- `npx tsc --noEmit` — passed before visual QA; final type and lint validation also passed as part of the production build.
- `npm test` — passed all 17 tests (Bible selection/memory, annotations, chat-message compatibility, and safety moderation).
- `npm run build` — passed after all temporary QA scaffolding was removed; 52 static pages generated and Messages routes compiled successfully.
- Direct navigation: Messages → direct conversation → Back to Messages — passed.
- Team navigation: Messages → team conversation → Back to Messages — passed.
- Existing messages loaded from both APIs without altering API, polling, moderation, permission, or storage code.
- Composer focus plus a reduced 390 × 500 keyboard-style viewport — composer remained visible with no horizontal overflow.
- Responsive DOM/layout checks passed at 320 × 568, 390 × 844, 440 × 956, 844 × 390, 834 × 1194, 1194 × 834, 600 × 900 Split View, and 1280 × 800. At every size: no horizontal overflow; navigation visible; 44 × 44 back target; bounded bubbles; scrollable message pane; composer inside viewport.
- Screenshots are in `.tmp-fhm-messages-screenshots/`: production before images for overview/direct/team at 390 × 844; redesigned after images for overview/direct/team at 390 × 844 and 834 × 1194.

## Root cause

The direct-message component reused class names whose styling existed only inside the team component's scoped JSX styles, so the direct route rendered largely as browser-default text and controls. Both routes also depended on a tiny text glyph for navigation and separate page wrappers. Fixed viewport math and route-specific layout rules left the scroll area/composer relationship fragile and created large empty regions.

## Design decisions

- A single `ConversationShell` owns viewport bounds, safe-area header, reliable `/messages` return behavior, and the shared layout contract.
- Direct and team data fetching, polling, sending, polls, safety actions, and membership checks remain in their existing components.
- Message lists own scrolling; headers and composers remain outside that scroll region.
- Warm orange outgoing bubbles, quiet navy/charcoal incoming surfaces, muted blue avatars, bounded line lengths, and subtle timestamps follow the existing FHM theme variables in both light and dark themes.
- Overview controls reflow by available width, use a semantic tab/tabpanel relationship, and preserve real conversation/team data only.

## Remaining work / exact next action

Manual device checks remain: send a text in each conversation using supplied QA credentials, exercise the real iOS software keyboard/home indicator, run VoiceOver and larger Dynamic Type, and inspect Light Mode on a simulator/device. Exact next action: install the successful build in the iOS simulator and run those four checks; no code change is currently indicated.

## Production deployment

- Published to `https://fhmapp.netlify.app` on September 12, 2026.
- Healthy production deploy: `6aa5b6e2b05d0241619629bd`.
- Build logs: `https://app.netlify.com/projects/fhmapp/deploys/6aa5b6e2b05d0241619629bd`.
- Post-deploy checks: `/login` returned 200, `/messages` returned the expected unauthenticated 307 to `/login`, and `/api/health` returned 200 with `database: connected`.
- Authenticated live-browser checks passed for the Messages overview, direct conversation, team list, team conversation, and both Back to Messages actions.
- An earlier isolated deploy omitted a Netlify runtime artifact and returned 502; it was immediately rolled back before the healthy current-workspace deployment above. Production is no longer serving that artifact.
