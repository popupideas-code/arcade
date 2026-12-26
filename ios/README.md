# ExoFall for iPhone

A native app around the web game in `../soft-landing`. The build copies the game in, so there is one source for both.

- Open `SoftLander.xcodeproj` in Xcode 26, choose your team under Signing & Capabilities, plug in an iPhone and press Run.
- `TestBuild.swift` limits this build to three missions and shows the frame rate. Set `worlds` to `nil` for the full game.
- ExoFall is a working name. It is set in the project build settings, `Bridge.swift` and `brand/`. The bundle id can't change after the first App Store upload.

## iCloud and Game Center

- **iCloud:** `CloudSave.swift` keeps the career in iCloud's key-value store. `Bridge.swift` joins the careers of two devices: it keeps every star, find and best score, and takes money and upgrades from the device with more flights. Settings stay on each device. Erasing a career erases it on every device.
- **Game Center:** `GameCenter.swift` sends achievements and the daily score. It stays quiet until these exist in App Store Connect, under the app's Game Center page.

Leaderboard `exofall.daily`: recurring, starts at 00:00 UTC, lasts and repeats every 1 day, integer, high to low, best score. In the app the daily challenge also changes at 00:00 UTC.

| Achievement id | Name | How to earn it | Points |
| --- | --- | --- | --- |
| `exofall.first` | First Touchdown | Finish any mission | 25 |
| `exofall.perfect` | Tranquil | Earn all three stars on the Moon | 50 |
| `exofall.dock` | Soft Capture | Dock with the station | 50 |
| `exofall.spacewalk` | Outside | Finish a spacewalk | 50 |
| `exofall.miner` | Prospector | Mine Phobos, Vesta and Ceres | 100 |
| `exofall.rescue` | Nobody Left Behind | Finish a rescue | 100 |
| `exofall.bennu` | Sample Return | Bring home a sample from Bennu | 100 |
| `exofall.proof` | Beyond Doubt | Prove a find on Mars | 100 |
| `exofall.survey` | Surveyor | Finish the Titan survey | 100 |
| `exofall.streak` | Daily Driver | Clear the daily challenge 7 days in a row | 75 |
| `exofall.veteran` | Veteran | Finish 100 missions | 100 |
| `exofall.lanterns` | Set to hidden, so it can't spoil the ending | | 100 |
