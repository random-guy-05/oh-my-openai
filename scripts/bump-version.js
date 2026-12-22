#!/usr/bin/env node
const fs = require("fs");
const path = require("path");

const ROOT_PKG = path.join(__dirname, "..", "package.json");
const SRC_DIR = path.join(__dirname, "..", "src");

function findUpstreamPkg() {
  const candidates = [
    ["mac-x64", "_asar", "package.json"],
    ["mac-arm64", "_asar", "package.json"],
    ["unix", "package.json"],
    ["win", "package.json"],
  ];
  for (const segments of candidates) {
    const p = path.join(SRC_DIR, ...segments);
    if (fs.existsSync(p)) return p;
  }
  const legacy = path.join(SRC_DIR, "package.json");
  if (fs.existsSync(legacy)) return legacy;
  return null;
}

function main() {
  const dryRun = process.argv.includes("--dry-run");

  const upstreamPath = findUpstreamPkg();
  if (!upstreamPath) {
    console.error("[x] No upstream package.json found in extracted source");
    process.exit(1);
  }

  const upstream = JSON.parse(fs.readFileSync(upstreamPath, "utf-8"));
  const version = upstream.version;
  const buildNumber = upstream.codexBuildNumber || "";

  if (!version) {
    console.error("[x] No version field in upstream package.json");
    process.exit(1);
  }

  console.log(`   upstream: ${path.relative(path.join(__dirname, ".."), upstreamPath)}`);
  console.log(`   version:  ${version}`);
  console.log(`   build:    ${buildNumber}`);

  if (dryRun) {
    process.stdout.write(version);
    return;
  }

  const rootPkg = JSON.parse(fs.readFileSync(ROOT_PKG, "utf-8"));
  const oldVersion = rootPkg.version;

  rootPkg.version = version;
  for (const key of [
    "codexBuildNumber",
    "codexBuildFlavor",
    "codexSparkleFeedUrl",
    "codexSparklePublicKey",
  ]) {
    if (typeof upstream[key] === "string" && upstream[key].length > 0) {
      rootPkg[key] = upstream[key];
    }
  }

  fs.writeFileSync(ROOT_PKG, JSON.stringify(rootPkg, null, 2) + "\n");

  console.log(`   ${oldVersion} -> ${version}`);
  console.log("   [ok] package.json updated");

  process.stdout.write(version);
}

main();
