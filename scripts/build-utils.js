const crypto = require("crypto");
const fs = require("fs");
const { execFileSync } = require("child_process");

function clearDir(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true });
  fs.mkdirSync(dir, { recursive: true });
}

function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function readPlistValue(plistPath, key) {
  return execFileSync("/usr/bin/plutil", ["-extract", key, "raw", plistPath], {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function readMachOArchitectures(binaryPath) {
  return execFileSync("/usr/bin/lipo", ["-archs", binaryPath], {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim().split(/\s+/).filter(Boolean);
}

module.exports = { clearDir, sha256File, readPlistValue, readMachOArchitectures };
