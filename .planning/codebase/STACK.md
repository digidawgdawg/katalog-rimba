---
last_mapped_commit: 23dc1c6e0fb9cf75b70ab69c944067a01457cf85
last_mapped_at: 2026-12-16
---
# Technology Stack

**Analysis Date:** 2026-12-16

## Languages

**Primary:**
- PHP 8.4 (runtime 8.4.28 observed; `composer.json` constrains `"php": "^8.3"`) - all application code under `app/`, `routes/`, `config/`, `database/`, `tests/`
- JavaScript (ES modules, `.mjs`/`.js`) - Vite entry `resources/js/app.js`, runtime and build scripts under `resources/js/runtime/` and `resources/js/build/`
- TypeScript / TSX - invitation renderer sources `resources/js/renderer/*.tsx` and `*.ts`, compiled by the build scripts

**Secondary:**
- Blade templates - server-rendered views under `resources/views/`
- CSS (Tailwind v4) - `resources/css/app.css`
- SQL - migrations under `database/migrations/`

## Runtime

**Environment:**
- PHP 8.4 CLI/FPM (NTS build observed)
- Node.js (required for the Better Auth worker and the frontend build; CI uses `lts/*` per `.github/workflows/playwright.yml`). Node binary path is configurable via `BETTER_AUTH_NODE_BINARY` (`config/better_auth.php`, default `node`).

**Package Managers:**
- Composer - `composer.json`, lockfile `composer.lock` present
- npm - `package.json`, lockfile `package-lock.json` present
- Nested npm project for renderer builds: `resources/js/build/package.json` with its own `package-lock.json`

## Frameworks

**Core:**
- Laravel framework `13.45.0` (installed; `composer.json` requires `^13.17`) - HTTP, Eloquent ORM, queues, cache, sessions, mail, filesystem, Blade. Note: `CLAUDE.md` describes the app as Laravel 12; the manifest and installed version are Laravel 13. Treat the manifest as authoritative.
- Laravel Tinker `3.0.2` - REPL (`composer.json` require)
- Better Auth `^1.7.27` (npm, `package.json`); the PHP side pins the version string `better-auth:1.7.27` in `app/Auth/BetterAuthService.php`. Run server-side through a Node worker, see INTEGRATIONS.md.
- React `19.2.4` + React DOM - invitation renderers, built in `resources/js/build/` (`resources/js/build/package.json`)
- Motion `^14.14.0` (npm `motion`) and `framer-motion` `12.40.0` (renderer build) - animation

**Testing:**
- PHPUnit `12.5.42` - config `phpunit.xml` and `phpunit.mysql.xml` at repo root
- Mockery `1.6.15` - mocking
- Laravel Pao `1.1.5` - agent-optimized test output (dev)
- Nunomaduro Collision `8.9.5` - CLI error rendering (dev)
- Playwright `^1.65.2` (`@playwright/test` and `playwright`) - end-to-end tests, config `playwright.config.js`, specs in `e2e/` and `tests/`
- Node built-in test runner - `npm test` runs `tests/*.test.mjs` and `tests/*.integration.mjs` (`package.json` scripts)

**Build/Dev:**
- Vite `^8.0.0` - bundler, config `vite.config.js` using `laravel-vite-plugin` `^3.1` with entries `resources/css/app.css` and `resources/js/app.js`
- `@tailwindcss/vite` `^4.0.0` and `tailwindcss` `^4.0.0` - styling
- Laravel Pint `1.32.1` - PHP code style (dev)
- Laravel Pail `1.2.7` - log tailing (dev)
- Laravel Boost `2.10.3` - AI-assisted development tooling (dev)
- Faker `fakerphp/faker` `1.24.1` - seeding and factories (dev)
- Renderer build toolchain (`resources/js/build/package.json`): webpack `^5`, terser `^5`, TypeScript `5.9.3`, PostCSS `^8.5.23` with `@tailwindcss/postcss` `4.3.1`, `sharp` `^0.35.5` (image processing), `@types/react` `19.2.17`
- `@laravel/multiplex` `^0.4.1` - optional dependency (dev server multiplexing)

## Key Dependencies

**Critical (PHP, `composer.json` require / require-dev):**
- `laravel/framework` `13.45.0` - application foundation
- `laravel/tinker` `3.0.2` - console REPL
- `phpunit/phpunit` `12.5.42` - test runner
- `laravel/boost` `2.10.3` - development guidance

**Critical (JavaScript, `package.json`):**
- `better-auth` `^1.7.27` - authentication runtime, consumed by `resources/auth/` and the worker built to `bootstrap/cache/better-auth-worker.mjs`
- `@better-auth/utils` `0.5.1` - Better Auth helpers
- `motion` `^14.14.0` - UI motion
- `playwright` `^1.65.2` - browser automation (runtime dependency, used for rendering/verification tooling)
- `clsx` `^2.1.1` and `tailwind-merge` `^3.7.1` - class name utilities

**Infrastructure:**
- `symfony/process` (transitive via Laravel) - spawns the Node Better Auth worker in `app/Auth/BetterAuthService.php`
- `Illuminate\Support\Facades\Http` (Laravel HTTP client) - outbound calls to Midtrans and Google (see INTEGRATIONS.md)
- `@laravel/multiplex` `^0.4.1` - optional dev dependency

## Configuration

**Environment:**
- Configured through `.env` (present at repo root, not documented here) and `.env.example` (template). Variable names are read in `config/*.php` via `env()`.
- Key variable groups (names only):
  - App: `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_URL`, `APP_DEBUG`, `APP_TIMEZONE`, `APP_LOCALE`, `APP_FALLBACK_LOCALE`, `APP_FAKER_LOCALE`, `APP_MAINTENANCE_DRIVER`, `APP_MAINTENANCE_STORE`, `APP_PREVIOUS_KEYS`
  - Database: `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_URL`, `DB_SOCKET`, `DB_CHARSET`, `DB_COLLATION`, `DB_SSLMODE`, `DB_ENCRYPT`, `DB_TRUST_SERVER_CERTIFICATE`, `DB_FOREIGN_KEYS`, `DB_CACHE_*`, `DB_QUEUE*`, `DB_QUEUE_CONNECTION`, `MYSQL_ATTR_SSL_CA`
  - Session/cache/queue: `SESSION_*` (driver, lifetime, domain, secure cookie, same site, encrypt, table), `CACHE_STORE`, `CACHE_PREFIX`, `CACHE_STORAGE_*`, `QUEUE_CONNECTION`, `QUEUE_FAILED_DRIVER`
  - Redis / Memcached / other stores: `REDIS_*`, `MEMCACHED_*`, `DYNAMODB_*`, `BEANSTALKD_*`, `SQS_*`
  - Mail: `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SCHEME`, `MAIL_URL`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`, `MAIL_EHLO_DOMAIN`, `MAIL_SENDMAIL_PATH`
  - Filesystem: `FILESYSTEM_DISK`, `AWS_*`
  - Logging: `LOG_CHANNEL`, `LOG_STACK`, `LOG_LEVEL`, `LOG_DAILY_DAYS`, `LOG_SLACK_*`, `LOG_PAPERTRAIL_HANDLER`, `PAPERTRAIL_*`, `LOG_SYSLOG_FACILITY`, `LOG_STDERR_FORMATTER`, `LOG_DEPRECATIONS_*`
  - Auth: `AUTH_GUARD`, `AUTH_MODEL`, `AUTH_PASSWORD_*`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_NODE_BINARY`, `BETTER_AUTH_PHP_BINARY`, `GOOGLE_LOGIN_ENABLED`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
  - Payments: `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_SECRET_KEY`, `MIDTRANS_PRODUCTION`, `MIDTRANS_ALLOW_LEGACY_SIGNATURE`, `MIDTRANS_BANK`
  - Application (`config/rimba.php`): `RIMBA_*` (payment method/transfer details, Instagram/TikTok/WhatsApp, CORS origins, trusted proxies, renderer URLs, RSVP proxy key, thumbnail cache directory, admin TOTP toggle, bundled renderer toggles)
  - Messaging/notifications: `RESEND_API_KEY`, `POSTMARK_API_KEY`, `POSTMARK_MESSAGE_STREAM_ID`, `SLACK_BOT_USER_OAUTH_TOKEN`, `SLACK_BOT_USER_DEFAULT_CHANNEL`
- `.env` file exists at repo root. Contents are intentionally not recorded here; never commit it.
- Config files: `config/app.php`, `config/database.php`, `config/cache.php`, `config/session.php`, `config/queue.php`, `config/mail.php`, `config/filesystems.php`, `config/logging.php`, `config/services.php`, `config/auth.php`, `config/better_auth.php`, `config/rimba.php`, `config/cors.php`, `config/trustedproxy.php`
- Defaults in config (overridable by env): database connection `sqlite`, cache store `database`, queue connection `database`, session driver `database`

**Build:**
- `vite.config.js` - app asset build (`npm run build`, `npm run dev`)
- `resources/js/build/build-auth.mjs` - Better Auth bundle (`npm run build:auth`)
- `resources/js/build/build-renderers.mjs` - invitation renderer bundles (`npm run build:renderers`)
- `resources/js/build/build-noir-renderer.mjs`, `build-catalog-cover.mjs`, `build-catalog-thumbnail.mjs`, `build-brand-icons.mjs`, `build-preview-phone-asset.mjs` - asset generators
- `playwright.config.js` - E2E config
- `phpunit.xml` - PHPUnit config (SQLite-based default), `phpunit.mysql.xml` - MySQL/MariaDB variant
- `.editorconfig`, `.gitattributes`, `.npmrc` - formatting and npm settings

**Composer scripts (`composer.json`):** `setup`, `dev` (runs `php artisan dev`), `test` (`config:clear` then `artisan test`).

## Database and Storage

- Supported drivers defined in `config/database.php`: `sqlite` (default), `mysql`, `mariadb`, `pgsql`, `sqlsrv`
- Local development uses a MariaDB instance (see `.env` / `phpunit.mysql.xml`); tests default to SQLite per `phpunit.xml`
- Better Auth uses its own SQLite file at `storage/app/private/better-auth/auth.sqlite` (`config/better_auth.php`); the testing environment uses `storage/framework/testing/better-auth/`
- Local filesystem disks: `local`, `public`, and a private disk (`config/filesystems.php`); S3 driver configured for `s3`

## Platform Requirements

**Development:**
- PHP 8.4 with extensions `mbstring` and `pdo_sqlite` (CI setup, `.github/workflows/playwright.yml`); `pdo_mysql` or `pdo_mariadb` for local MariaDB
- Composer 2 and Node.js LTS with npm
- Playwright browsers (`npx playwright install --with-deps`) for E2E tests
- Local renderer dev servers default to `http://127.0.0.1:3101`-`3105` when `APP_ENV=local` (`config/rimba.php`)

**Production:**
- PHP-FPM or equivalent hosting for Laravel 13, with a writable `storage/` and `bootstrap/cache/`
- Node runtime available to PHP for the Better Auth worker
- Database: MariaDB/MySQL or PostgreSQL, or SQLite
- Redis optional (`CACHE_STORE`/`QUEUE_CONNECTION`/`SESSION_DRIVER` can be set to `redis`)
- Midtrans production endpoint when `MIDTRANS_PRODUCTION` is true

---

*Stack analysis: 2026-12-16*
