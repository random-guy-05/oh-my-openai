"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { verifyDownload } = require("./verify-download");

test("checks exactly one installer against matching cask and release metadata", async t => {
  const dir = mkdtempSync(join(tmpdir(), "installer-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "sample.dmg");
  const digest = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  const metadata = { artifactName: "sample.dmg", artifactSha256: digest, caskSha256: digest, errors: [] };
  writeFileSync(file, "abc");
  assert.equal(await verifyDownload(file, metadata), "sample.dmg");
  await assert.rejects(verifyDownload("old.dmg", metadata), /Expected/);
  await assert.rejects(verifyDownload(file, { ...metadata, caskSha256: null }), /inconsistent/);
  writeFileSync(file, "abcd");
  await assert.rejects(verifyDownload(file, metadata), /mismatch/);
});
