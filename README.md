# Reach

Reach checks whether a DNS hostname or IPv4/IPv6 address responds to one ICMP ping. It is an Express app with a static front end and a short in-memory recent-check list; it has no database or user accounts.

## Run locally

Requirements: Node.js 18+ and the system `ping` utility (`iputils-ping` on Debian/Ubuntu).

```bash
npm install
npm test
npm start
```

Open `http://localhost:3000`. Health endpoint: `GET /health`.

## Run with Docker

```bash
docker compose up --build
```

The container installs `iputils-ping` and listens on port 3000.

## Architecture

Browser form → Express `POST /` → host validation → `execFile("ping", argv)` → result/history → escaped HTML response. `GET /health` returns a small JSON health response; `/styles.css` is served statically.

## Security review and patch

**Original defect:** `server.js` passed the submitted host into `exec` as part of a shell command: ``exec(`ping -c 1 -W 2 ${host}`)``. Shell metacharacters in the form value could therefore be interpreted by the shell as additional commands. HTML escaping did not protect this command-execution path.

**Safe reproduction (do not run against an untrusted live deployment):** submit a value containing a shell separator, for example `127.0.0.1; id`. In the original version, the shell parses the suffix as another command. A normal `127.0.0.1` check works as intended. The patched version rejects the separator before invoking `ping`.

**Fixes:**
- Replaced shell-based `exec` with `execFile`, passing the executable and each argument separately. No shell parses user input.
- Added strict DNS/IP input validation and rejects whitespace, shell syntax, malformed labels and option-like input.
- Added process timeout and output-size limit; output is control-character filtered and bounded.
- Retained HTML output escaping, bounded recent history, and the original `/health` route.
- Removed the unlinked `desk.txt` from the deliverable because it contained an internal release note/code unrelated to the app.
- Added automated hostname/IP validation tests.

**Operational note:** Reach intentionally sends network probes to the destination supplied by its user. Do not expose it as an unrestricted public scanning service. For public deployment, add authentication, per-user/IP rate limits, destination allow/deny rules (especially for private, loopback, link-local and metadata ranges), and monitoring at the network boundary.

## What sends the check?

The Node.js server process calls the operating-system `ping` executable using `child_process.execFile`. The browser only submits a host string; it does not send ICMP packets itself.

## What can the form accept?

A conventional DNS hostname (for example `example.com`) or a valid IPv4/IPv6 address. It does not accept shell commands, URLs, paths, ports or arbitrary command-line options.

## What do replies mean?

`up` means `ping` exited successfully and returned output. `down` means it returned a non-zero exit/error (including timeout or no response). Firewalls and networks may block ICMP even when an application service is reachable, so `down` is not proof that a website is offline.

## Repository contents

- `server.js` — routes, ping execution and HTML rendering.
- `host-validation.js` — hostname and IP validation helper.
- `public/styles.css` — page styling.
- `test/validation.test.js` — host validation tests.
- `Dockerfile`, `docker-compose.yml` — container setup.
- `package.json` — dependencies and scripts.
