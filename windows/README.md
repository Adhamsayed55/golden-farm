# Windows build

Packaging only. Nothing in this folder changes the game, the web deploy or any other file at the repository root.

- `prepare-app.js` copies what the live page actually loads (`index.html`, `main.css`, the bundle `index.html` points at, the manifest, the icons) into `app/`. It fails the build if that bundle is missing, so the exe can never ship a blank page.
- `main.js` is the Electron shell. It serves `app/` from a fixed `app://game/` origin, which keeps the game's `localStorage` save (`golden-farm.v1`) stable between launches. One window, single instance, external links open in the default browser, Arabic menu with F11 fullscreen, F5 reload and zoom.
- `.github/workflows/windows-build.yml` builds the portable exe on a Windows runner and uploads it to the `windows-latest` release. It runs on any change under `windows/`, once a day, and on demand.

## Build it yourself

```
cd windows
npm install
npm run dist      # -> windows/dist/GoldenFarm-Windows.exe  (needs Windows)
npm start         # runs the shell without packaging, any OS
```

## Notes

- The player's save lives in the app's own data folder under `%APPDATA%` on their PC; it is separate from the phone save.
- The exe is unsigned, so Windows SmartScreen warns the first time.
- The download URL is stable: `https://github.com/Adhamsayed55/golden-farm/releases/download/windows-latest/GoldenFarm-Windows.exe`
- Builds are x64 only.
