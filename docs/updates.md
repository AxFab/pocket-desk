# Updates

pocket·desk updates itself from the project's GitHub Releases, with
[electron-updater](https://www.electron.build/auto-update). Same mechanism as RepoCafé. Every step
waits for the user.

## The flow

1. **Opt-in.** On first launch, a packaged app asks in the sidebar whether to check for updates
   automatically (`localStorage` → `pocket-desk-prefs.checkUpdates`: `null` = not asked, then
   `true`/`false`). Until the user answers, the app makes no request. The preferences panel can change
   the answer, and has a **Check now** button that works either way.
2. **Check.** 15 s after launch, then every 6 h while the app is open (only if opted in), the main
   process reads `latest.yml` (Windows), `latest-mac.yml` or `latest-linux.yml` from the latest
   *published* release. Drafts and prereleases are ignored. A failed automatic check is only logged; a
   failed manual one is shown.
3. **Notify.** A newer version shows a card in the sidebar: *Download*, *What's new* (the release page,
   in the browser) and *Later* (hides it for that version until the next launch).
4. **Download** (one click). The file is checked against the sha512 of the `.yml`.
5. **Restart** (another click). The app closes the open databases, installs, and relaunches. A
   downloaded update is never installed without that click.

## Per platform (`electron/main/update-policy.js` → `updateMode`)

| | Mode | Why |
|---|---|---|
| Not packaged (`npm run dev`, `npm start`) | `unsupported` | The source tree is the app. Nothing runs. |
| macOS | `notify` | macOS won't install an update into an app without a Developer ID signature. The card offers *Get it on GitHub* instead of *Download*. |
| Windows (NSIS) | `install` | Works unsigned; SmartScreen may warn. |
| Linux AppImage | `install` | The AppImage file is replaced. |
| Linux `.deb` | `notify` | Belongs to the package manager. |

Once the app is signed and notarized, macOS moves to `install` by changing `updateMode`.

## Code

- `electron/main/updater.js` — states (`idle → checking → up-to-date | available → downloading →
  ready`, plus `error`), electron-updater, scheduling, IPC (`update:*`). The renderer can't choose a
  URL or a feed: both are fixed in the main process and in the `app-update.yml` that electron-builder
  writes from `build.publish` in `package.json`.
- `electron/main/update-policy.js` — the pure decisions, tested by `test/update-policy.test.mjs`.
- `src/store/updates.js`, `src/components/sidebar/UpdateCard.vue`, and the Updates section of
  `src/components/PrefsPanel.vue`.

File names must not contain spaces (`build.artifactName`): GitHub renames such files, and the names in
`latest*.yml` would no longer match.

## Testing it locally

Nothing has to be published. Build two versions with
`npx electron-builder --linux -c.extraMetadata.version=X.Y.Z`, serve the folder of the newer one (its
`latest-linux.yml` and the AppImage), and edit `resources/app-update.yml` in the `linux-unpacked`
folder of the older one:

```yaml
provider: generic
url: http://127.0.0.1:8765
```

Run it with `APPIMAGE=/path/to/a/copy.AppImage` to get the `install` mode: that copy is replaced after
*Restart now*.
