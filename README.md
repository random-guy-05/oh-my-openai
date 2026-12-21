# Oh My OpenAI

Run a second copy of Codex on an Intel Mac with separate credentials, settings and local services. This independent launcher has no affiliation with OpenAI.

[Releases](https://github.com/random-guy-05/oh-my-openai/releases) · [Build instructions](#quick-build) · [Release notes](RELEASE_NOTES.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Before installing

The published side-by-side build targets **Intel Macs**. It is ad-hoc signed and has no Apple notarization. The Homebrew cask removes quarantine and opens the application automatically. Review the [cask](Casks/codex-desktop.rb) and [checksums](SHA256SUMS) before choosing an installation method. The application uses the name `Codex.app`. Check for a naming conflict with any existing installation.

### Homebrew

```sh
brew tap random-guy-05/oh-my-openai https://github.com/random-guy-05/oh-my-openai.git
brew install --cask codex-desktop
```

The cask installs the pinned build at `/Applications/Codex.app`. On first launch, the app unpacks its private runtime and starts the bundled services.

To update, run `brew upgrade --cask codex-desktop`.

**Uninstalling with the command below deletes private runtime data.** Back up your settings first.

```sh
brew uninstall --zap --cask codex-desktop
```

## Manual Installation

Download the Intel DMG from the [release page](https://github.com/random-guy-05/oh-my-openai/releases). From the matching repository checkout, verify the download before opening it. This command uses Node.js built-ins and requires no npm install.

```sh
node scripts/verify-download.js ~/Downloads/Codex-side-by-side-mac-x64-26.818.41509.dmg
```

The verifier checks the current installer against the cask and the [checksum history](SHA256SUMS). Older installers can share a filename across builds. Use the matching tag when checking a historical download.

If verification succeeds and you trust the build, open the DMG and drag **Codex** to Applications. A matching checksum confirms file integrity. The build remains ad-hoc signed and lacks Apple notarization.

## First launch

1. Open the app and sign in to the private runtime. It does not copy credentials from `~/.codex`.
2. Choose **Connect ChatGPT** from the Codex menu and complete the browser sign-in. The private runtime restarts.
3. Open **Settings** to check the connection. If startup fails, use **Copy Diagnostics** and find the logs under **Sandbox & Paths**.

## Runtime & install paths
- Isolated runtime path: `~/Library/Application Support/CodexDesktop-Rebuild/`
  (the launcher installs `Codex.app` inside this folder)
- Enhancement logs: `~/Library/Application Support/CodexDesktop-Rebuild/enhancements/`
- opencodex dashboard: `http://127.0.0.1:10100`
- ChatGPT Web dashboard: `http://127.0.0.1:17842`

## Current build (26.818.41509)

| Component | Role |
| --- | --- |
| [Launcher](launcher/) | Starts and stops the bundled services and installs the private runtime. |
| [Enhancement manifest](enhancements/manifest.json) | Defines the services, tools and available menu actions. |
| [Enhancement hub](launcher/EnhancementHub.swift) | Displays service readiness and lets you choose where to open each tool. |
| [NerfTrack](THIRD_PARTY_NOTICES.md) | Displays usage and diagnostics under its upstream GPL-3.0-only license. |

The launcher starts each service as a separate process and stops it when you quit. The [bundler](scripts/bundle-enhancements.js) checks the binaries and records their hashes. See [build details](CUSTOM_BUILD.md) for the package layout.

## Quick build

With the official app installed, run the tests before building the Intel DMG.

```sh
npm ci
npm test
npm run doctor
node scripts/build-side-by-side-mac.js --runtime /Applications/ChatGPT.app
npm run verify:artifact -- out/side-by-side-mac-x64/Codex.app
```

The app and DMG are in `out/`. Verification checks the signature, menu integration, credential isolation, service startup and shutdown.

<details>
<summary>Alternative build and service checks</summary>

Standard pipeline:

```bash
npm run sync:installed:x64    # snapshot the installed official app
npm run build:mac-x64         # standard runtime + DMG
npm run build:side-by-side:x64
```

`doctor` validates the enhancement manifest. To validate a built app's staged
commands as well, pass it explicitly:

```bash
node scripts/verify-enhancements.js --app out/side-by-side-mac-x64/Codex.app
```

</details>

## License

Oh My OpenAI is released under the MIT license.

## Contributing
- Add services by declaring them in `enhancements/manifest.json` (npm source,
  start command, port); the bundler verifies the binary at build time.
- Keep the launcher compiling with `-Wall -Wextra -Wpedantic -Werror` — the
  build treats warnings as errors.
