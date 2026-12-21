# Oh My OpenAI

Run a second copy of Codex on an Intel Mac with separate credentials, settings and local services. This independent launcher has no affiliation with OpenAI.

[Releases](https://github.com/random-guy-05/oh-my-openai/releases) · [Build instructions](#quick-build) · [Release notes](RELEASE_NOTES.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Before installing

The Intel build is ad-hoc signed and lacks Apple notarization. Homebrew removes quarantine and opens the app automatically. Check the [cask](Casks/codex-desktop.rb), [checksums](SHA256SUMS) and any existing `/Applications/Codex.app` before installing.

### Homebrew

```sh
brew tap random-guy-05/oh-my-openai https://github.com/random-guy-05/oh-my-openai.git
brew install --cask codex-desktop
```

To update, run `brew upgrade --cask codex-desktop`.

**Uninstalling with the command below deletes private runtime data.** Back up your settings first.

```sh
brew uninstall --zap --cask codex-desktop
```

## Manual Installation

Verify the Intel DMG from a matching checkout. Older builds may share a filename.

```sh
node scripts/verify-download.js ~/Downloads/Codex-side-by-side-mac-x64-26.818.41509.dmg
```

If verification succeeds and you trust the build, drag **Codex** into Applications.

## First launch

1. Open the app and sign in to the private runtime. It does not copy credentials from `~/.codex`.
2. Choose **Connect ChatGPT** from the Codex menu and complete the browser sign-in. The private runtime restarts.
3. Open **Settings** to check the connection. If startup fails, use **Copy Diagnostics** and find the logs under **Sandbox & Paths**.

## Runtime and logs

- Isolated runtime path: `~/Library/Application Support/CodexDesktop-Rebuild/`
  (the launcher installs `Codex.app` inside this folder)
- Enhancement logs: `~/Library/Application Support/CodexDesktop-Rebuild/enhancements/`
- opencodex dashboard: `http://127.0.0.1:10100`
- ChatGPT Web dashboard: `http://127.0.0.1:17842`

## Current build (26.818.41509)

See the [build guide](CUSTOM_BUILD.md) for the runtime layout, service manifest and alternative builds. NerfTrack retains its GPL-3.0-only license.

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

## License

Oh My OpenAI is released under the MIT license.

## Contributing

- Add services by declaring them in `enhancements/manifest.json` (npm source,
  start command, port); the bundler verifies the binary at build time.
- Keep the launcher compiling with `-Wall -Wextra -Wpedantic -Werror` — the
  build treats warnings as errors.
