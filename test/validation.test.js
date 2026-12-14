const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidHost } = require("../host-validation");

test("accepts normal DNS names and IP addresses", () => {
  for (const host of ["example.com", "example.com.", "shop-printer.club", "localhost", "1.1.1.1", "::1", "2001:4860:4860::8888"]) {
    assert.equal(isValidHost(host), true, host);
  }
});

test("rejects shell metacharacters, options, whitespace and malformed hosts", () => {
  for (const host of ["; id", "127.0.0.1;id", "$(whoami)", "-c4", "bad host", "a..b", "-example.com", "", ".", "1.1.1.1.", "::1.", "x/../y", `${"a".repeat(64)}.com`]) {
    assert.equal(isValidHost(host), false, host);
  }
});
