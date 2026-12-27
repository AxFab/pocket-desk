# Releasing Pocket-desk

Targets: **macOS `.dmg`** (and the `.zip` that the updater needs), **Windows `.exe`** (NSIS installer), **Linux `.AppImage`** and **`.deb`**.

No single machine can build all of them: `.dmg` requires a real macOS host, while the
Windows and Linux targets build cleanly inside the official electron-builder Docker image
(it bundles Wine + the Linux packaging tools). So the release is done in two passes from
your Mac.

Output goes to `./dist/`.

## Prerequisites

- Node.js 22.12 or later, and deps installed: `npm install`
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) running (for the Windows + Linux pass)
- App icons already generated in `build/` (`icon.icns`, `icon.ico`, `icon.png`)

## 1. macOS `.dmg` — native, on your Mac

```bash
npm run dist:mac
```

Produces `dist/pocket-desk-<version>-arm64.dmg` and `dist/pocket-desk-<version>-x64.dmg`, with a
`.zip` of each (both architectures are configured in `package.json`).

> The app is only ad-hoc signed (`mac.identity: "-"`), not notarized: on first launch, users have to
> allow it in **System Settings → Privacy & Security → Open Anyway**. Add an Apple Developer
> certificate later if you want signed builds.

## 2. Windows `.exe` + Linux `.deb`/`.AppImage` — via Docker

```bash
./scripts/build-cross.sh
```

This runs `electronuserland/builder:24-wine` (Node 24, like the CI) and executes `npm run dist:win` and
`npm run dist:linux` inside the container. It produces:

- `dist/pocket-desk-<version>-x64.exe`
- `dist/pocket-desk-<version>-x86_64.AppImage`
- `dist/pocket-desk-<version>-amd64.deb`

On Apple Silicon the container runs under emulation (`--platform linux/amd64`), so the
first build is slower; Electron downloads are cached in `~/.cache` between runs.

## All-in-one (per platform)

If you prefer to drive electron-builder directly:

```bash
npm run dist:mac      # .dmg + .zip     (macOS only)
npm run dist:win      # .exe            (needs Wine — use Docker or `brew install --cask wine-stable`)
npm run dist:linux    # .AppImage + .deb (needs Linux tooling — use Docker)
npm run dist          # current platform's targets
```

## Automated releases via GitHub Actions (recommended)

`.github/workflows/release.yml` builds everything on native runners (`macos-latest` → `.dmg` + `.zip`,
`windows-latest` → `.exe`, `ubuntu-latest` → `.AppImage` + `.deb`) and uploads it to a **draft** GitHub
Release, with the `latest*.yml` files that the in-app updater reads. No Docker or local toolchain
needed. If one platform fails, no release is created.

1. Set the new version in `package.json` and `package-lock.json`, then commit:

   ```bash
   npm version 0.2.0 --no-git-tag-version
   ```

2. Push the matching tag. The workflow refuses a tag that differs from `package.json`:

   ```bash
   git tag v0.2.0
   git push origin v0.2.0
   ```

3. When it finishes, go to **Releases**, edit the notes, and **publish** the draft. That is the moment
   installed copies start seeing the update.

A bad release can't be taken back from users' machines: publish a fixed version quickly. Releases marked
as *prerelease* are invisible to the updater. See [docs/updates.md](docs/updates.md).

Run from the repo's **Actions → Release → Run workflow**, it only builds: the files are kept as
artifacts of the run.

Authentication uses the built-in `GITHUB_TOKEN` — no secrets to configure. Builds are not signed with a
real certificate (see note above); add signing certificates as repository secrets when you're ready.
