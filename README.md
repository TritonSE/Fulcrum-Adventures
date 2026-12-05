# Fulcrum-Adventures

# Frontend:

Use Node 22.23.4 (`cd frontend && nvm install && nvm use` if you use nvm). The app uses Expo SDK 57 and requires iOS 16.4 or later.

1. install expo go on your phone
2. cd frontend, npm install, npm start, scan qr code on your phone
3. when developing: when you save it should auto reload. console logs appear in terminal, shake your device for debugging, and if you need to clear cache use npm start -- -c.
4. if you need to add react native libraries: do npx expo install to pick compatible versions

# Backend:

cd backend and npm install
firebase and mongodb needed

# Linting:

run these commands in the backend or frontend directories for linting and formating, make sure to run before pushing
npm run lint-fix to fix all auto-fixable lint errors and formatting
npm run lint-check to check all lint errors or code style issues without modifying files

# Release preparation

Run EAS commands from `frontend/`. `eas.json` provides an internal preview build and a store production build with automatic build-number increments. Production Android submissions target the internal testing track as a draft. iOS submissions upload to App Store Connect/TestFlight; public release still requires App Review.

iOS builds use the pinned Xcode 27.2 image and Expo SDK 57's `expo-build-properties` scene-lifecycle option. Both are needed for iOS 27 SDK builds and Apple's April 2027 upload requirement. Keep `ios.enableSceneSupport` enabled while on SDK 57. It requires Expo 57.0.23 or newer; the lockfile pins a newer patch. See [Expo's scene support configuration](https://docs.expo.dev/versions/v57.0.0/sdk/build-properties/#pluginconfigtypeios) and [EAS build images](https://docs.expo.dev/build-reference/infrastructure/). SDK 58 requires migrating or patching `react-native-draggable-flatlist` first because version 4.0.3 calls the removed `InteractionManager` API ([upstream issue](https://github.com/computerjazz/react-native-draggable-flatlist/issues/627)).

TypeScript stays on 5.9 for compatibility with the current ESLint plugins; `expo.install.exclude` skips only TypeScript's suggested upgrade. Expo's native dependency checks remain enabled.

The app is linked to the `fulcrum-adventures` Expo organization. The registered iOS bundle ID is `com.fulcrumadventures.app`, and the App Store Connect app ID is `6838847564`. Apple signing and submission credentials have been configured in EAS under the client's individual account. Android account setup and `android.package` are still pending. Store signing and submission credentials in EAS, never in Git or `EXPO_PUBLIC_` variables. The client handles Apple credential renewals when required.

Both build profiles currently use `https://fulcrum-backend.vercel.app`. Deploy the backend and admin changes together before testing the mobile signup against that server. The public mobile app needs no login; admin requests send Firebase tokens. Anonymous activity reads only return published activities. Public `POST /api/emails` stores a validated, normalized, unique address in the admin mailing list; it does not send newsletters or confirmation emails.

Activity notes, ratings, and optional dates are saved on-device per activity. They survive app restarts but do not sync between devices and may be removed when the app is uninstalled.

Mobile Downloads saves activity instructions and the activity photo to device storage. Success appears only after the photo (when present) and activity record are saved. Videos remain online. Downloads have no removal control. Existing text-only downloads need another tap on Download to save their photo. Upload missing activity photos through the admin portal; published content updates do not require a new app binary.

Before releasing the next build, download an activity with a photo, enable airplane mode with Wi-Fi off, fully close the app, and reopen it from Library → Downloads. Verify the photo and Prep/Play/Debrief text. Also reorder bookmarks, background/reopen the app, and check the order survives; open activities from Home, Search, and categories and check History. Persistence tests use mocked storage/filesystem adapters and do not replace this device check.

Local checks (no Expo/Apple/Google login required):

```bash
cd backend
npm test
cd ../frontend
npm test
npm run build
npx expo install --check
npx expo export --platform all --output-dir dist
cd ../admin
npm run build
```

Backend integration tests exercise HTTP routes with Firebase and MongoDB mocked; they do not prove the deployed configuration works. Expo export verifies JS/assets, not native signing or device behavior. After the SDK upgrade, create a new production build and upload it to TestFlight. Check cold launch, tab navigation, activity videos, swipe-to-delete, drag-to-reorder, notes persistence, signup, and the privacy link on a real device before submitting it for App Review.

The app icon, Android adaptive icon, and launch screen now use the client's circle logo. See [artwork sources and preparation](frontend/assets/branding.md). These changes appear only in a new build, not in an already uploaded TestFlight build.

Before store submission: have the client review the privacy policy and support contact; complete screenshots, ratings, disclosures, and support details; test on real iOS and Android devices (and iPad while `supportsTablet` is enabled). Verify the admin can edit/upload/publish and view signups, anonymous users cannot access admin data, signup handles failures, and Notes persist after reopening/restarting.

## iOS testing and public release

1. Test the current TestFlight build and collect issues. Combine fixes with the new artwork and SDK upgrade before starting another production build.
2. Commit and push the changes. A Git push does not update an installed mobile app or publish it to the App Store.
3. The developer runs the production EAS build and submission from `frontend/`, using the existing production profiles. Submission uploads the binary to App Store Connect; wait for Apple to process it and add it to the internal TestFlight group.
4. Install and test that exact new build on a real device. Check cold launch, browsing/search/filtering, videos, bookmarks, playlists and reordering, notes after restarting, signup and its admin entry, and the privacy/support link. Check iPad layout while tablet support is enabled. Fix failures and repeat before choosing the release build.
5. In App Store Connect, complete the app version's screenshots, description, keywords, category, age rating, privacy disclosures, support/privacy URLs, review contact, pricing, and availability. Explain that the app does not require sign-in in the review notes. Disclosures must include applicable third-party data practices, including embedded videos.
6. Select the tested build in the version's Build section and choose **Manually release this version** under App Store Version Release. Click **Add for Review**, then **Submit for Review**. Adding the version to a draft alone does not send it to Apple.
7. Address any App Review feedback. After approval, the manual-release status is **Pending Developer Release**. When ready to launch, click **Release This Version** and confirm. Apple says availability can take up to 24 hours.

The App Manager role can submit for review and release the approved app. The same tested binary can be released; another build is needed only if the app itself changes. Prepare store text and screenshots while testing to avoid extra upload cycles. Android has a separate Play Console release process.

References: [submit an app for review](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app), [manual release](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/select-an-app-store-version-release-option/).

## Privacy and support page

One public page lives at `admin/public/privacy.html`, using the existing Fulcrum logo and locally hosted fonts. It is independent of admin login and Firebase. Vercel rewrites `/privacy` to this file; locally, open `/privacy.html` on the admin dev server. The mobile Home screen links to it beneath mailing signup.

- Privacy Policy URL: `https://fulcrum-admin-nine.vercel.app/privacy`
- Support URL: `https://fulcrum-admin-nine.vercel.app/privacy#support`

The contact inbox is `info@fulcrumadventures.com`, as published on [Fulcrum's contact page](https://fulcrumadventures.com/contact). Have the client confirm that staff will handle app support and mailing-list removal there and review the described data practices before App Review. The app currently stores signup addresses; it does not send newsletters or implement automated unsubscribe processing. Staff must handle removal requests. Keep the policy updated when data handling changes. The policy page does not replace the separate App Store privacy disclosures or Google Play Data safety form.

Deploy the admin change before distributing a mobile build with the new link. Rebuild the mobile app to include the link; editing policy text later only requires redeploying the admin website. Font licenses are included in `admin/public/fonts/`.

References: [Expo build configuration](https://docs.expo.dev/build/eas-json/), [Apple signing permissions](https://docs.expo.dev/app-signing/apple-developer-program-roles-and-permissions/), [build images](https://docs.expo.dev/build-reference/infrastructure/).
