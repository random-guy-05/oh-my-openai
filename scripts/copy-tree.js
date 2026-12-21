"use strict";

const fs = require("node:fs");
const path = require("node:path");

// Don't follow symlinks out of a downloaded app bundle.
function copyTree(source, destination, excluded) {
  fs.mkdirSync(destination, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || excluded?.has(entry.name)) continue;
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      count += copyTree(from, to, excluded);
    } else {
      fs.copyFileSync(from, to);
      count++;
    }
  }
  return count;
}

module.exports = { copyTree };
