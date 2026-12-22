#!/usr/bin/env node
const fs = require("fs");
const { copyTree } = require("./copy-tree");
const path = require("path");

const PROJECT_ROOT = path.join(__dirname, "..");
const SRC = path.join(PROJECT_ROOT, "src");
const ROOT_MODULES = path.join(PROJECT_ROOT, "node_modules");
const SRC_MODULES = path.join(SRC, "node_modules");

const MACOS_ONLY = new Set(["objc-js"]);

function hasNativeFiles(dir) {
  if (!fs.existsSync(dir)) return false;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (hasNativeFiles(p)) return true; }
    else if (e.name.endsWith(".node")) return true;
  }
  return false;
}

function main() {
  const args = process.argv.slice(2);
  const platIdx = args.indexOf("--platform");
  const platform = platIdx !== -1 ? args[platIdx + 1] : null;
  const isLinux = platform?.startsWith("linux");

  const sourceDir = isLinux
    ? path.join(SRC, platform === "linux-arm64" ? "mac-arm64" : "mac-x64")
    : null;

  const upstreamModulesDir = sourceDir
    ? path.join(sourceDir, "_asar", "node_modules")
    : null;

  if (!upstreamModulesDir || !fs.existsSync(upstreamModulesDir)) {
    console.error("[x] Cannot find upstream _asar/node_modules/");
    process.exit(1);
  }

  const upstreamModules = fs.readdirSync(upstreamModulesDir)
    .filter((name) => !name.startsWith("."));

  console.log(`-- sync-native-modules: ${platform}`);
  console.log(`   upstream modules: ${upstreamModules.join(", ")}`);

  if (fs.existsSync(SRC_MODULES)) fs.rmSync(SRC_MODULES, { recursive: true });
  fs.mkdirSync(SRC_MODULES, { recursive: true });

  let totalCopied = 0;

  for (const mod of upstreamModules) {
    if (isLinux && MACOS_ONLY.has(mod)) {
      console.log(`   [skip] ${mod} (macOS only)`);
      continue;
    }

    const rootDir = path.join(ROOT_MODULES, mod);
    const upstreamDir = path.join(upstreamModulesDir, mod);

    let sourceLabel;
    let source;

    if (fs.existsSync(rootDir)) {
      source = rootDir;
      sourceLabel = hasNativeFiles(rootDir) ? "rebuilt" : "project";
    } else if (fs.existsSync(upstreamDir)) {
      source = upstreamDir;
      sourceLabel = "upstream";
    } else {
      console.log(`   [!] ${mod} not found in project or upstream`);
      continue;
    }

    const destDir = path.join(SRC_MODULES, mod);
    const count = copyTree(source, destDir);
    totalCopied += count;
    console.log(`   [${sourceLabel}] ${mod} (${count} files)`);
  }

  console.log(`   [ok] ${totalCopied} files total in src/node_modules/`);
}

main();
