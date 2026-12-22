#!/usr/bin/env node

const https = require("https");
const { XMLParser } = require("fast-xml-parser");
require("./microsoft-certs")(https.globalAgent);

const APPCAST_ARM64 = "https://persistent.oaistatic.com/codex-app-prod/appcast.xml";
const APPCAST_X64 = "https://persistent.oaistatic.com/codex-app-prod/appcast-x64.xml";
const MS_STORE_PRODUCT_ID = "9plm9xgg6vks";
const { VERSION_FILE, loadVersions, saveVersions } = require("./versions");

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return httpsGet(res.headers.location).then(resolve, reject);
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            body: Buffer.concat(chunks).toString("utf-8"),
          })
        );
      })
      .on("error", reject);
  });
}

async function checkMacArm64Version() { return checkAppcast(APPCAST_ARM64, "macOS-arm64"); }
async function checkMacX64Version() { return checkAppcast(APPCAST_X64, "macOS-x64"); }

async function checkAppcast(url, platformLabel) {
  const res = await httpsGet(url);
  if (res.status !== 200) {
    throw new Error(`appcast.xml 请求失败: HTTP ${res.status}`);
  }

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    removeNSPrefix: true,
  });
  const parsed = parser.parse(res.body);

  const items = parsed.rss?.channel?.item;
  const latest = Array.isArray(items) ? items[0] : items;

  if (!latest) throw new Error(`${platformLabel}: no version in appcast`);

  let enclosure = latest.enclosure;
  if (Array.isArray(enclosure)) enclosure = enclosure[0];

  return {
    platform: platformLabel,
    version: latest.shortVersionString || latest.title,
    build: String(latest.version || ""),
    pubDate: latest.pubDate || "",
    downloadUrl: enclosure?.["@_url"] || "",
    size: Number(enclosure?.["@_length"] || 0),
    minimumSystemVersion: latest.minimumSystemVersion || "",
  };
}

async function checkWindowsVersion() {
  const msstore = require("./fetch-msstore");

  const cookie = await msstore.getCookie();
  const appInfo = await msstore.getAppInfo(MS_STORE_PRODUCT_ID, "US");

  if (!appInfo.categoryId) {
    throw new Error("无法获取 MS Store CategoryID");
  }

  const packages = await msstore.getFileList(
    cookie,
    appInfo.categoryId,
    "Retail"
  );

  if (packages.length === 0) {
    throw new Error("MS Store 未返回任何包");
  }

  const pkg = packages[0];
  const versionMatch = pkg.name.match(/_(\d+\.\d+\.\d+(?:\.\d+)?)_/);
  const version = versionMatch ? versionMatch[1] : "unknown";

  const url = await msstore.getDownloadUrl(
    pkg.updateID,
    pkg.revisionNumber,
    "Retail",
    pkg.digest
  );

  return {
    platform: "Windows",
    version,
    build: "",
    pubDate: "",
    downloadUrl: url,
    size: Number(pkg.size || 0),
    packageName: pkg.name,
  };
}

function formatSize(bytes) {
  if (!bytes) return "Unknown";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024)
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const jsonOutput = args.includes("--json");
  const doSave = args.includes("--save");
  const quiet = jsonOutput || args.includes("--quiet") || args.includes("-q");

  const saved = loadVersions();
  const results = [];
  const updates = [];

  const checks = await Promise.allSettled([
    checkMacArm64Version(),
    checkMacX64Version(),
    checkWindowsVersion(),
  ]);

  for (const r of checks) {
    if (r.status === "fulfilled") {
      const info = r.value;
      results.push(info);
      const key = info.platform;
      const isNew = !saved[key] || saved[key].version !== info.version || saved[key].build !== info.build;
      if (isNew) updates.push(info);
    } else if (!quiet) {
      console.error(`  [!] ${r.reason.message}`);
    }
  }

  if (jsonOutput) {
    const output = {
      timestamp: new Date().toISOString(),
      hasUpdates: updates.length > 0,
      platforms: Object.fromEntries(results.map((r) => [r.platform, r])),
      previous: saved,
    };
    console.log(JSON.stringify(output, null, 2));
  } else {
    const toShow = force ? results : updates;

    if (toShow.length === 0 && !force) {
      if (!quiet) console.log("✅ 没有新版本。");
    } else {
      for (const info of toShow) {
        const isUpdate = updates.includes(info);
        const prevVersion = saved[info.platform]?.version || "无记录";
        const tag = isUpdate ? "🆕 新版本" : "📌 当前版本";

        console.log(`${tag} [${info.platform}]`);
        console.log(`  版本: ${info.version}${info.build ? ` (build ${info.build})` : ""}`);
        if (isUpdate && prevVersion !== "无记录") {
          console.log(`  旧版: ${prevVersion}${saved[info.platform]?.build ? ` (build ${saved[info.platform].build})` : ""}`);
        }
        if (info.pubDate) console.log(`  发布: ${info.pubDate}`);
        console.log(`  大小: ${formatSize(info.size)}`);
        if (info.packageName) console.log(`  包名: ${info.packageName}`);
        if (info.downloadUrl) {
          console.log(`  链接: ${info.downloadUrl.slice(0, 100)}${info.downloadUrl.length > 100 ? "..." : ""}`);
        }
        console.log();
      }
    }
  }

  if (doSave && results.length > 0) {
    const newSaved = { ...saved };
    for (const r of results) {
      newSaved[r.platform] = {
        version: r.version,
        build: r.build || undefined,
        checkedAt: new Date().toISOString(),
      };
    }
    saveVersions(newSaved);
    if (!quiet) console.log(`💾 版本记录已保存到 ${VERSION_FILE}`);
  }

  if (!force && updates.length === 0) process.exitCode = 1;

  return { results, updates };
}

module.exports = { checkMacArm64Version, checkMacX64Version, checkWindowsVersion };

if (require.main === module) {
  main().catch((e) => {
    console.error(`\n❌ 错误: ${e.message}`);
    process.exit(2);
  });
}
