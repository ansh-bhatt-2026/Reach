const express = require("express");
const { execFile } = require("child_process");
const path = require("path");

const app = express();
app.disable("x-powered-by");
app.use(express.urlencoded({ extended: false, limit: "2kb" }));
app.use(express.static(path.join(__dirname, "public"), { index: false }));

const recent = [
  { host: "shop-printer.club", status: "up", detail: "1 packet, 12 ms" },
  { host: "booth-cam.club", status: "down", detail: "no reply" }
];

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const { isValidHost } = require("./host-validation");

function pingHost(host) {
  return new Promise((resolve) => {
    // Never interpolate user input into a shell command. Each value is a distinct argv item.
    const args = process.platform === "win32"
      ? ["-n", "1", "-w", "2000", host]
      : ["-c", "1", "-W", "2", "--", host];
    execFile("ping", args,
      { timeout: 4000, maxBuffer: 16 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        const detail = String(stdout || stderr || (error && error.message) || "No reply")
          .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
          .slice(0, 800);
        resolve({ status: error ? "down" : "up", detail: detail || "No reply" });
      }
    );
  });
}

function page(error, result) {
  const rows = recent.map((row) =>
    `<tr><td>${escapeHtml(row.host)}</td><td><span class="pill ${row.status === "up" ? "up" : "down"}">${escapeHtml(row.status)}</span></td><td>${escapeHtml(row.detail)}</td></tr>`
  ).join("");
  const card = result
    ? `<article class="card"><p class="status">${escapeHtml(result.status)}</p><h2>${escapeHtml(result.host)}</h2><pre>${escapeHtml(result.detail)}</pre></article>`
    : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reach — Host check</title><link rel="stylesheet" href="/styles.css"></head><body>
<div class="shell"><header class="top"><a class="brand" href="/"><span class="mark">Rh</span><span><strong>Reach</strong><em>Is the host up?</em></span></a><span class="tag">NETWORK CHECK</span></header>
<main><section class="hero"><p class="eyebrow">SIMPLE · ONE-SHOT · NO ACCOUNT</p><h1>One host.<br><span>One reply.</span></h1><p class="lede">Check whether a hostname or IP address responds to a single ping.</p></section>
<form method="post" action="/" class="stack"><label for="host">Hostname or IP address</label><div class="form-row"><input id="host" name="host" placeholder="example.com or 1.1.1.1" maxlength="253" required autocomplete="off"><button type="submit">Check host <span aria-hidden="true">→</span></button></div><p class="hint">Accepts DNS hostnames and IPv4 or IPv6 addresses.</p></form>
${error ? `<p class="flash" role="alert">${escapeHtml(error)}</p>` : ""}${card}
<section class="history"><div class="section-heading"><h2>Recent checks</h2><span>EXAMPLES + LATEST RESULT</span></div><div class="table-wrap"><table><thead><tr><th>Host</th><th>Status</th><th>Reply</th></tr></thead><tbody>${rows}</tbody></table></div></section></main>
<footer><span>REACH / NETWORK UTILITY</span><span>Unofficial · Results depend on the destination network</span></footer></div></body></html>`;
}

app.get("/health", (_req, res) => res.json({ ok: true }));
app.get("/", (_req, res) => res.type("html").send(page(null, null)));

app.post("/", async (req, res) => {
  const host = String((req.body && req.body.host) || "").trim();
  if (!host) return res.status(400).type("html").send(page("Please enter a hostname or IP address.", null));
  if (!isValidHost(host)) {
    return res.status(400).type("html").send(page("Invalid host. Enter a valid DNS hostname or IPv4/IPv6 address.", null));
  }
  const result = await pingHost(host);
  recent.unshift({ host, ...result });
  recent.splice(8);
  return res.type("html").send(page(null, { host, ...result }));
});

const port = Number(process.env.PORT || 3000);
if (require.main === module) {
  app.listen(port, "0.0.0.0", () => console.log(`Reach listening on ${port}`));
}
module.exports = { app, isValidHost, pingHost };
