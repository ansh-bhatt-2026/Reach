const net = require("net");

// Accept a single IPv4/IPv6 address or a conventional DNS hostname.
// Validation is useful for UX; execFile (no shell) is the command-injection boundary.
function isValidHost(input) {
  if (typeof input !== "string") return false;
  const trimmed = input.trim();
  if (!trimmed || /[\s\u0000-\u001f\u007f]/.test(trimmed)) return false;
  if (net.isIP(trimmed)) return true;
  const host = trimmed.replace(/\.$/, "");
  if (!host || host.length > 253 || net.isIP(host) || host.startsWith("-") || host.endsWith("-")) return false;
  const labels = host.split(".");
  return labels.every((label) =>
    label.length >= 1 && label.length <= 63 &&
    /^[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?$/.test(label)
  );
}


module.exports = { isValidHost };
