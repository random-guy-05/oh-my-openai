const fs = require("fs");
const path = require("path");
const { rootCertificates } = require("tls");

// The Microsoft Update endpoint can omit intermediate certificates.
module.exports = function addMicrosoftCertificates(agent) {
  const certificates = [...rootCertificates];
  for (const name of ["ms-root-ca.pem", "ms-update-ca.pem"]) {
    const file = path.join(__dirname, "certs", name);
    if (fs.existsSync(file)) certificates.push(fs.readFileSync(file, "utf8"));
  }
  agent.options.ca = certificates;
};
