"use strict";

const { createHash } = require("node:crypto");
const { createReadStream } = require("node:fs");
const { basename } = require("node:path");
const { collectMetadata } = require("./verify-release-metadata");

async function verifyDownload(file, metadata = collectMetadata()) {
  const { artifactName, artifactSha256, caskSha256, errors } = metadata;
  if (errors.length || !artifactSha256 || artifactSha256 !== caskSha256) {
    throw new Error("Release metadata is inconsistent. Run npm run release:check.");
  }
  if (!file || basename(file) !== artifactName) {
    throw new Error(`Expected the current Intel installer named ${artifactName}`);
  }
  const hash = createHash("sha256");
  for await (const block of createReadStream(file)) hash.update(block);
  if (hash.digest("hex") !== artifactSha256) throw new Error("Installer checksum mismatch");
  return artifactName;
}

if (require.main === module) {
  verifyDownload(process.argv[2])
    .then(name => console.log(`Verified ${name}`))
    .catch(error => {
      console.error(error.message);
      process.exitCode = 1;
    });
}

module.exports = { verifyDownload };
