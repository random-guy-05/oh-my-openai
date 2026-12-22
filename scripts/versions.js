const fs = require("fs");
const path = require("path");

const VERSION_FILE = path.join(__dirname, ".versions.json");

function loadVersions() {
  try {
    return JSON.parse(fs.readFileSync(VERSION_FILE, "utf-8"));
  } catch {
    return {};
  }
}

function saveVersions(versions) {
  fs.writeFileSync(VERSION_FILE, JSON.stringify(versions, null, 2) + "\n");
}

module.exports = { VERSION_FILE, loadVersions, saveVersions };
