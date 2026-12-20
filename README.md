# Oh My OpenAI

An independent macOS launcher that runs a separate Codex installation with its own profile. The launcher manages the OpenCodex gateway, a usage dashboard and a local web bridge. This is a community project and has no official affiliation with OpenAI.

[Releases](https://github.com/random-guy-05/oh-my-openai/releases) · [Build instructions](#quick-build) · [Release notes](RELEASE_NOTES.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Before installing

The published side-by-side build targets **Intel Macs**. It is ad-hoc signed and has no Apple notarization. The Homebrew cask removes quarantine and opens the application automatically. Review the [cask](Casks/codex-desktop.rb) and [checksums](SHA256SUMS) before choosing an installation method. The application uses the name `Codex.app`. Check for a naming conflict with any existing installation.

### Homebrew

```sh
brew tap random-guy-05/oh-my-openai https://github.com/random-guy-05/oh-my-openai.git
brew install --cask codex-desktop
```

The cask downloads the pinned DMG, installs `Codex.app` to `/Applications`,
strips the Gatekeeper quarantine (the build is ad-hoc signed), and opens the
app automatically. On first launch the launcher extracts its private runtime
from the embedded payload, starts the bundled enhancements, and opens Codex.

To update an existing Homebrew installation, run the upgrade command.

```sh
brew upgrade --cask codex-desktop
```

Back up your settings before uninstalling. The following command removes both the app and its private runtime data.

```sh
brew uninstall --zap --cask codex-desktop
```

> **Note:** The tap URL is explicit because the repository is not prefixed
> with `homebrew-`. This is intentional — the cask lives alongside the build
> scripts in the same repo.

## Current build (26.818.41509)

| Component | Role |
| --- | --- |
| [Launcher](launcher/) | Starts and stops the bundled services and installs the private runtime. |
| [Enhancement manifest](enhancements/manifest.json) | Defines the services, tools and available menu actions. |
| [Enhancement hub](launcher/EnhancementHub.swift) | Displays service readiness and lets you choose where to open each tool. |
| [NerfTrack](THIRD_PARTY_NOTICES.md) | Displays usage and diagnostics under its upstream GPL-3.0-only license. |

## Architecture

1) **Small, release-gated integration surface**
   The Electron
   integration adds the enhancement controls to the existing status menu.
   Packaging fails if the pinned upstream bundle shape cannot be integrated,
   and `npm run verify:artifact` checks the marker inside the final ASAR.

2) **Enhancements run as separate processes**
   Services are staged into `Contents/Resources/enhancements/` at build time
   by `scripts/bundle-enhancements.js` (npm sources declared in
   `enhancements/manifest.json`, arch-verified, sha256-recorded) and are
   started by the launcher before Codex launches. They never modify the
   runtime.

3) **Clean lifecycle**
   Enhancements are tracked by PID; quitting the app (or sending
   SIGTERM/SIGINT/SIGHUP) stops them. Per-service logs live in
   `~/Library/Application Support/CodexDesktop-Rebuild/enhancements/`.

4) **Isolated runtime**
   The launcher installs a fingerprinted private runtime under
   `~/Library/Application Support/CodexDesktop-Rebuild/Codex.app`, keeping
   CODEX_HOME and profile data isolated from the official app.
   OAuth credentials are never copied from `~/.codex`; the side-by-side app
   signs in independently so refresh-token rotation cannot sign another app out.

---

## Source guide

- `launcher/CodexLauncher.m` — Objective-C launcher: enhancement lifecycle,
  private-runtime install, isolated profile, URL scheme
- `enhancements/manifest.json` — source manifest of bundled enhancements
- `scripts/bundle-enhancements.js` — stages enhancement packages into the
  wrapper and writes the effective manifest (fail-closed)
- `scripts/build-side-by-side-mac.js` — wrapper build: launcher compile,
  payload embed, enhancement bundling, signing, DMG
- `scripts/build-from-upstream.js` — standard (non-side-by-side) build
- `scripts/sync-upstream.js` — upstream sync (appcast download or
  `--installed-x64` snapshot of `/Applications/ChatGPT.app`)
- `scripts/install-verified-side-by-side.js` — verified installer for the
  built side-by-side app

---

## Quick build

From the installed official app (fastest):

```bash
npm ci
node scripts/build-side-by-side-mac.js --runtime /Applications/ChatGPT.app
```

Standard pipeline:

```bash
npm run sync:installed:x64    # snapshot the installed official app
npm run build:mac-x64         # standard runtime + DMG
npm run build:side-by-side:x64
```

Outputs land in `out/`: the wrapper app (`out/side-by-side-mac-x64/Codex.app`)
and the DMG (`out/Codex-side-by-side-mac-x64-<version>.dmg`). See
`CUSTOM_BUILD.md` for details.

Before packaging, run the local release checks:

```bash
npm test
npm run doctor
```

After building, run the complete artifact gate:

```bash
npm run verify:artifact -- out/side-by-side-mac-x64/Codex.app
```

This starts both service stacks in temporary isolated homes, verifies the
Responses API route and slash-containing model aliases, proves shutdown leaves
no bridge behind, checks that no auth file is copied, validates the packaged
menu integration, and performs a deep code-signature check.

`doctor` validates the enhancement manifest. To validate a built app's staged
commands as well, pass it explicitly:

```bash
node scripts/verify-enhancements.js --app out/side-by-side-mac-x64/Codex.app
```

---

## Runtime & install paths
- Isolated runtime path: `~/Library/Application Support/CodexDesktop-Rebuild/`
  (the launcher installs `Codex.app` inside this folder)
- Enhancement logs: `~/Library/Application Support/CodexDesktop-Rebuild/enhancements/`
- opencodex dashboard: `http://127.0.0.1:10100`
- ChatGPT Web dashboard: `http://127.0.0.1:17842`

## First launch and connection

1. Open Codex normally. The launcher starts OpenCodex and ChatGPT Web before
   opening the private Codex runtime.
2. Sign into the side-by-side Codex app once. This login is intentionally
   independent from the official ChatGPT/Codex installation.
3. From the right-side Codex icon, choose **Connect ChatGPT**. Complete the
   dedicated ChatGPT browser sign-in once; the app verifies the composer,
   refreshes the model catalog, and restarts only the private runtime.
4. Open **Settings…** from the same menu to see live readiness. “Running” means
   the complete route is usable, not merely that a local process exists.

If startup fails, the launcher now keeps Codex closed rather than opening it
with a dead model route. Use **Settings… → Copy Diagnostics** and reveal the
enhancement logs from **Sandbox & Paths** when reporting an issue.

## Manual Installation

Download the Intel DMG from the [release page](https://github.com/random-guy-05/oh-my-openai/releases). From the matching repository checkout, verify the download before opening it. This command uses Node.js built-ins and requires no npm install.

```sh
node scripts/verify-download.js ~/Downloads/Codex-side-by-side-mac-x64-26.818.41509.dmg
```

The verifier checks the current installer against the cask and the [checksum history](SHA256SUMS). Older installers can share a filename across builds. Use the matching tag when checking a historical download.

If verification succeeds and you trust the build, open the DMG and drag **Codex** to Applications. A matching checksum confirms file integrity. The build remains ad-hoc signed and lacks Apple notarization.

## License

Oh My OpenAI is released under the MIT license.

---

## Contributing
- Add services by declaring them in `enhancements/manifest.json` (npm source,
  start command, port); the bundler verifies the binary at build time.
- Keep the launcher compiling with `-Wall -Wextra -Wpedantic -Werror` — the
  build treats warnings as errors.
