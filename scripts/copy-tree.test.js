"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { copyTree } = require("./copy-tree");

test("copy only selected bundle files and count nested files once", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bundle-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const src = path.join(root, "src");
  const dest = path.join(root, "dest");
  fs.mkdirSync(path.join(src, "lib", "native"), { recursive: true });
  fs.writeFileSync(path.join(src, "lib", "module.js"), "source");
  fs.writeFileSync(path.join(src, "lib", "native", "binary"), "excluded");
  fs.symlinkSync(root, path.join(src, "loop"), "junction");
  assert.equal(copyTree(src, dest, new Set(["native"])), 1);
  assert.deepEqual(fs.readdirSync(dest), ["lib"]);
  assert.deepEqual(fs.readdirSync(path.join(dest, "lib")), ["module.js"]);
  assert.equal(fs.readFileSync(path.join(dest, "lib", "module.js"), "utf8"), "source");
});
