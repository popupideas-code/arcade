# ExoFall for iPhone

A native app around the web game in `../soft-landing`. The build copies the game in, so there is one source for both.

- Open `SoftLander.xcodeproj` in Xcode 26, choose your team under Signing & Capabilities, plug in an iPhone and press Run.
- Debug builds open every world and show the frame rate (`TestBuild.swift`). Release builds, which TestFlight and the App Store get, don't.
- For TestFlight, raise `CURRENT_PROJECT_VERSION`, then archive and upload.
- ExoFall is a working name. It is set in the project build settings, `Bridge.swift` and `brand/`. The bundle id can't change after the first App Store upload.

## iCloud and Game Center

- **iCloud:** `CloudSave.swift` keeps the career in iCloud's key-value store. `Bridge.swift` joins the careers of two devices: it keeps every star, find and best score, and takes money and upgrades from the device with more flights. Settings stay on each device. Erasing a career erases it on every device.
- **Game Center:** `GameCenter.swift` sends achievements and the daily score. Players sign in with the Game Center button; after that works once, the app signs in at launch. It stays quiet until these exist in App Store Connect, under the app's Game Center page.

The leaderboard and achievements are listed in `gamecenter/game-center.json`, with a badge for each in `gamecenter/images/`. The daily board starts at 00:00 UTC and repeats every day; in the app the daily challenge changes at the same time. `exofall.lanterns` must stay hidden, because it gives away the ending. Once players can see an achievement, its id and points can't change.

## The full game

Moon, Mars Rover and Space Station are free. One purchase, `com.popupideas.exofall.fullgame`, opens the rest. `soft-landing/shop.js` decides what is free and draws the purchase screen; `Store.swift` buys and restores. The website sells nothing and locks nothing.

- **Testers:** TestFlight never charges, so they press the same button. If the product is not in App Store Connect yet, test builds open everything. The app remembers on the device and in iCloud that it ran as a test build, and the App Store version then stays open.
- **Debug builds** open everything. Set `SL_SHOP=1` in the scheme to try the purchase with `SoftLanderTests/ExoFall.storekit`.
- **Tests:** `StoreTests.swift` buys, refunds and waits for Ask to Buy in the simulator.

## Space telescopes

The telescope missions are a page of their own in `soft-landing/scope/`, shown in a frame by `soft-landing/telescope.js`. `PLACE` at the top of that file puts them in the first career (`main`) or the second (`second`). Stars and pictures are saved in `career.tel`, and `Bridge.swift` joins them between devices. Sources and credits: `tools/scope/SOURCES.md`.

## Music and sound

The music is recorded in `soft-landing/music/` and made by `ios/scripts/make-music.js`. In the app, `Music.swift` plays it, so it can fade and does not depend on the web view. Effects such as the engine are still made live by the page. Settings has a Sound test with one button for each way of making sound, which helps when a player reports silence.
