# Native startup logo

## Recording finding

The recording supplied on October 28, 2026 shows the installed iPhone app opening to a black native screen around 2.5–3.0 seconds into the clip, followed by the website at about 3.5 seconds. The required logo belongs in that native interval, before the first remote HTML arrives.

## Implementation

- `ios/App/App/Base.lproj/LaunchScreen.storyboard` now shows the bundled `StartupLogo` against the app's dark background. The system launch screen is static.
- `ios/App/App/StartupViewController.swift` subclasses the existing Capacitor controller. It displays the same logo with a native pulse after Capacitor begins its first web navigation.
- It observes `WKWebView.isLoading` and fades away when the web navigation finishes. A 20-second fallback dismisses the overlay if the request stalls. It does not replace Capacitor's navigation delegate. Reduce Motion disables the pulse.
- `Main.storyboard` points to this controller and the Xcode target includes its Swift source.
- The web logo loading fallback has been removed at the user's request. The native logo appears only on initial controller startup, not during website tab changes or route navigation.

## Validation performed on Windows

- Parsed the Xcode project and verified the new source's build registration.
- Parsed both storyboard XML documents and verified their controller/image references.
- Parsed the asset catalog JSON, verified the PNG, and checked its file reference.
- `git diff --check` passed.

This is source validation only. Xcode compilation, storyboard compilation, simulator startup, physical iPhone startup, offline behavior, and VoiceOver/Reduce Motion behavior remain unverified. No installed iPhone binary was changed.

## Apply on the Mac

Transfer the current iOS source changes and asset catalog along with the existing AppDelegate/notification changes. From the project root:

```sh
npm ci
npx cap sync ios
npx cap open ios
```

In Xcode, build and run on the iPhone. Verify a cold launch, a warm reopen, a slow connection, airplane mode, and Reduce Motion. Confirm the overlay disappears and the home screen remains interactive. Archive and distribute the verified binary using the existing signing and TestFlight/App Store workflow.

Netlify publication updates website content; this native launch change requires an updated installed iOS binary. iOS may cache a previous launch-screen snapshot, so verify with a fresh installation if Xcode continues showing the old launch image.
