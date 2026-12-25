# ExoFall for iPhone

A native app around the web game in `../soft-landing`. The build copies the game in, so there is one source for both.

- Open `SoftLander.xcodeproj` in Xcode 26, choose your team under Signing & Capabilities, plug in an iPhone and press Run.
- `TestBuild.swift` limits this build to three missions and shows the frame rate. Set `worlds` to `nil` for the full game.
- ExoFall is a working name. It is set in the project build settings, `Bridge.swift` and `brand/`. The bundle id can't change after the first App Store upload.
