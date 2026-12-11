# sembilan

A private, self-hosted pregnancy tracker for a couple. One shared password, one
active pregnancy, no accounts, no analytics, no email.

Inspired by the feature set of Nine Months. This project is not affiliated with
it and copies none of its text, assets, or identity.

## What it does

- **Today** - current week, day, trimester, progress, due date, baby-size
  comparison, and the next milestone.
- **Timeline** - a forty-week ruler with trimester bands and milestone labels.
- **Twelve tools** - ovulation, conception, due date, IVF, CRL, week calculator,
  date lookup, weeks-to-months, baby size, milestones, BMI, and weight gain.
- **Calendar** - download a `.ics` with one event per week plus the due date.
- **PWA** - install to a phone home screen; light, dark, and system themes.

One due date is stored in SQLite. Nothing else is persisted.

The visual system is documented in [`DESIGN.md`](DESIGN.md): the Sembilan
Almanac direction, its tokens, and how to lint them.

## Demo mode

After login, the setup page links **Preview with sample data**. The demo renders
the same screens against a synthetic due date of today plus 168 days:

- `/demo` - Today, served by `GET /api/state?demo=1`.
- `/demo/timeline` - Timeline, served by `GET /api/timeline?demo=1`.
- `/demo/tools` - the tools index; each tool opens its normal `/tools/$slug`
  page, since the calculators keep no state.

Nothing in demo mode is written to SQLite, and Settings is hidden while you are
in it. Both demo endpoints still require a logged-in session.

## Screenshots

| Phone, light | Desktop, light |
|---|---|
| ![Today](docs/screenshots/phone-light-today.png) | ![Timeline](docs/screenshots/desktop-light-timeline.png) |

All screenshots use localhost and fictional data.

## Requirements

- [mise](https://mise.jdx.dev/) for the pinned toolchain (Go, Bun, linters,
  GoReleaser, Bend).
- Docker, only if you want to build the image.

## Quickstart

```bash
mise install
mise run setup

export APP_PASSWORD='choose-a-long-shared-password'
export SESSION_SECRET="$(openssl rand -base64 48)"
export APP_ORIGIN=http://localhost:8080
export APP_TIMEZONE=UTC

mise run web-build
mise run build
./bin/sembilan
```

Open <http://localhost:8080>, enter the password, and set a due date.

For a live-reload loop: run `mise run api` in one terminal and `mise run web` in
another, then open <http://localhost:5173>. The Vite dev server proxies `/api` to
the Go server, so add `http://localhost:5173` to `APP_ORIGIN` while developing
(`APP_ORIGIN=http://localhost:8080,http://localhost:5173`).

## Configuration

| Variable | Required | Default | Notes |
|---|---|---|---|
| `APP_PASSWORD` | yes | - | Shared password. Compared in constant time; never trimmed. |
| `SESSION_SECRET` | yes | - | At least 32 bytes of entropy. Rotating it logs out every device. |
| `APP_ORIGIN` | yes | - | Comma-separated allowed origins, e.g. `http://localhost:8080`. |
| `APP_ADDR` | no | `:8080` | Listen address. |
| `DATA_DIR` | no | `./.data` | Directory for `sembilan.db`. |
| `APP_TIMEZONE` | no | `UTC` | IANA zone used to decide the civil "today". |
| `TRUST_PROXY` | no | `false` | Set `true` only behind a trusted reverse proxy. |
| `COOKIE_SECURE` | no | derived from `APP_ORIGIN` | Force the `Secure` cookie flag. |
| `LOG_LEVEL` | no | `info` | `debug`, `info`, `warn`, or `error`. |

## Development

```bash
mise run test        # Go tests
mise run lint        # golangci-lint
mise run vuln        # govulncheck
mise run proof       # Bend: check the formal laws in LAWS.bend
mise run web-lint    # Oxlint with the vendored anti-slop plugin
mise run web-check   # Vite+ format, lint, and type check
mise run build       # build web assets and bin/sembilan
mise run ci          # the full local gate
```

Bend is development-only. It models the pure date arithmetic in `LAWS.bend` and
proves every law in `PROOF.bend`; it never runs in production, and the Go
binary is not claimed to be formally verified. The Go implementation is bound to
the model by the test vectors in `internal/domain` and the property tables.

## Container

```bash
docker build -t sembilan .
docker run --rm -p 8080:8080 \
  -e APP_PASSWORD=local-dev-password \
  -e SESSION_SECRET="$(openssl rand -base64 48)" \
  -e APP_ORIGIN=http://localhost:8080 \
  -v "$PWD/data:/data" -e DATA_DIR=/data \
  sembilan
```

The runtime image is distroless, runs as non-root, and contains one binary. The
SQLite file lives on a mounted volume.

## Security model

- One shared password gives full access. There are no per-person accounts.
- Sessions are signed cookies (`HttpOnly`, `SameSite=Lax`, host-only, one year).
- Login is rate limited per client IP; ten failures in fifteen minutes trip a
  `429`.
- Every response carries a strict Content Security Policy; there is no
  `unsafe-eval`, no CDN, and no third-party runtime request.
- To revoke every device, rotate `APP_PASSWORD` and `SESSION_SECRET` together.
- Deploy behind a TLS-terminating reverse proxy. The app's password is the only
  application-level gate.
- Backups and replication are deployment concerns; the app does not run its own
  backup loop.

## Project layout

```
cmd/sembilan        entrypoint and wiring
internal/app        application assembly
internal/config     environment configuration
internal/domain     pure date, progress, tool, and calendar math
internal/httpapi    HTTP handlers, auth, middleware
internal/store      SQLite store and migrations
internal/web        embedded SPA assets
web                 Vite+ React SPA
LAWS.bend           formal model and laws
PROOF.bend          total proofs
DESIGN.md           design system (google-labs-code DESIGN.md format)
docs/design.md      pointer to DESIGN.md
```

## License

MIT. See [LICENSE](LICENSE).
