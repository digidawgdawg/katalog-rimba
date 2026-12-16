---
last_mapped_commit: 23dc1c6e0fb9cf75b70ab69c944067a01457cf85
last_mapped_at: 2026-12-16
---
# External Integrations

**Analysis Date:** 2026-12-16

## APIs & External Services

**Payments - Midtrans (Indonesia payment gateway):**
- Used for order payment charges and status sync.
- Gateway class: `app/Services/MidtransGateway.php` (`Http::baseUrl(...)->withBasicAuth(server_key, '')`, 5s connect / 15s timeout)
- Endpoints: sandbox `https://api.sandbox.midtrans.com` by default; production `https://api.midtrans.com` when `MIDTRANS_PRODUCTION` is true
- Controllers: `app/Http/Controllers/PaymentController.php` (`charge`, `prepare`, `confirm`, `retry`, `synchronize`, `webhook`)
- SDK/Client: none; uses Laravel `Http` client directly
- Auth: `MIDTRANS_SERVER_KEY` (HTTP Basic), `MIDTRANS_SIGNATURE_SECRET_KEY` (webhook signature), `MIDTRANS_ALLOW_LEGACY_SIGNATURE`, `MIDTRANS_BANK`
- Config: keys are under `services.midtrans` in `config/services.php` (the same keys also appear under `rimba.google` / `rimba.midtrans` in `config/rimba.php`)

**Payments - manual bank transfer / demo:**
- `app/Services/ManualTransferPayments.php` - manual transfer flow with bank details from `RIMBA_TRANSFER_BANK`, `RIMBA_TRANSFER_ACCOUNT`, `RIMBA_TRANSFER_HOLDER`, `RIMBA_TRANSFER_INSTRUCTIONS`
- `app/Services/DemoPayments.php` and `DemoPaymentController` routes - simulated payments gated by `RIMBA_PAYMENTS_DEMO`, `RIMBA_PAYMENTS_ENABLED`, `RIMBA_PAYMENT_METHOD`

**Google OAuth / OpenID Connect (sign-in):**
- Controller: `app/Http/Controllers/GoogleAuthController.php`
- Authorize URL: `https://accounts.google.com/o/oauth2/v2/auth` (PKCE, code verifier)
- Token exchange: `https://oauth2.googleapis.com/token`
- Profile: `https://openidconnect.googleapis.com/v1/userinfo`
- Routes: `GET /auth/google` (`google.redirect`, throttled), `GET /auth/google/callback` (`google.callback`, throttled) in `routes/web.php`
- Auth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`; feature toggle `GOOGLE_LOGIN_ENABLED`
- Config: `config/rimba.php` key `google`

**Better Auth (authentication engine, run as Node worker):**
- Library: `better-auth` `^1.7.27` (npm, `package.json`); worker bundle `bootstrap/cache/better-auth-worker.mjs` built by `resources/js/build/build-auth.mjs`; source `resources/auth/better-auth.mjs` and `resources/auth/worker.mjs`
- PHP bridge: `app/Auth/BetterAuthService.php` spawns the worker via `Symfony\Component\Process\Process` (`config('better_auth.node')` + `config('better_auth.worker')`), passing a JSON packet on stdin. Password hashing helper: `resources/auth/password.php`.
- Store: `app/Auth/BetterAuthStore.php` - SQLite file at `storage/app/private/better-auth/auth.sqlite`
- Users: `app/Auth/CustomerUserProvider.php`; admin 2FA: `app/Auth/AdminTotp.php`, command `app/Console/Commands/ConfigureAdminTotp.php`
- Auth: `BETTER_AUTH_SECRET`, `BETTER_AUTH_NODE_BINARY`, `BETTER_AUTH_PHP_BINARY`
- Cookie name: `rimba_better_auth` (`config/better_auth.php`)
- Failure modes logged as `rimba.auth.better_auth_*`; unavailable state raises `app/Auth/BetterAuthUnavailable.php`

**Invitation renderers (internal React services, not third-party):**
- Five renderer themes: `noir-vow`, `twilight-castle`, `insang-kencana`, `prada-melati`, `warm-narrative` - base URLs from `RIMBA_NOIR_VOW_RENDERER_URL`, `RIMBA_TWILIGHT_CASTLE_RENDERER_URL`, `RIMBA_INSANG_KENCANA_RENDERER_URL`, `RIMBA_PRADA_MELATI_RENDERER_URL`, `RIMBA_WARM_NARRATIVE_RENDERER_URL` (`config/rimba.php` `react_renderers`)
- Local default origins `http://127.0.0.1:3101` to `:3105` when `APP_ENV=local`; production requires `RIMBA_ALLOW_EXTERNAL_RENDERERS` (`app/Services/ReactInvitationRenderer.php`)
- Bundled renderers toggled by `RIMBA_BUNDLED_RENDERERS` and `RIMBA_BUNDLED_NOIR_VOW`; `app/Services/BundledInvitationRenderer.php`, `ImportedTemplateRenderer.php`
- Runtime supervisor: `resources/js/runtime/runtime-supervisor.mjs`

**RSVP proxy:**
- Shared-key protected RSVP endpoint: `POST /api/invitations/{invitation:slug}/rsvp` (`routes/api.php`) and `POST /u/{invitation:slug}/rsvp` (`routes/web.php`), throttled `invitation-rsvp`
- Key: `RIMBA_RSVP_PROXY_KEY` (`config/services.php`/`config/rimba.php` `rsvp_proxy`)

**Maps and social links (outbound links only, no API calls):**
- Trusted link hosts for maps (`google.com/maps`, `maps.app.goo.gl`, etc.) and Instagram in `config/rimba.php` `trusted_links`
- Instagram profile lookup `app/Services/InstagramProfile.php` - reads `RIMBA_INSTAGRAM`

**Font and asset CDNs:**
- `https://fonts.googleapis.com` allowed in CSP `style-src` by `app/Http/Middleware/SecurityHeaders.php`

## Data Storage

**Databases:**
- Primary: configured by `DB_CONNECTION` (default in `config/database.php` is `sqlite`). Supported drivers: `sqlite`, `mysql`, `mariadb`, `pgsql`, `sqlsrv`.
- Local development: MariaDB (see `phpunit.mysql.xml` for the MySQL-compatible test configuration)
  - Connection: `DB_*` variables (`DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_URL`, `DB_SOCKET`, `DB_SSLMODE`, `DB_ENCRYPT`, `DB_TRUST_SERVER_CERTIFICATE`)
  - Client: Eloquent ORM (`app/Models/`), migrations in `database/migrations/`, factories in `database/factories/`
- Better Auth: separate SQLite database (see Authentication)
- Cache, queue, and session tables: `DB_CACHE_TABLE`, `DB_QUEUE_TABLE`, `SESSION_TABLE`

**File Storage:**
- Local filesystem only by default: `storage/app/private/` (private), `storage/app/public/` (public), via disks in `config/filesystems.php`
- Invitation photos and private assets handled by `app/Services/PrivateFilePath.php`, `app/Services/PhotoMetadata.php`, `app/Services/UploadLimits.php`
- Thumbnail cache: `RIMBA_THUMBNAIL_CACHE_DIRECTORY` (`app/Services/ThemeThumbnail.php`)
- S3 disk configured (`AWS_*`, `AWS_BUCKET`, `AWS_ENDPOINT`, `AWS_USE_PATH_STYLE_ENDPOINT`) but not used as the default

**Caching:**
- Default store `database` (`CACHE_STORE`); Redis (`REDIS_*`, `REDIS_CACHE_CONNECTION`), Memcached (`MEMCACHED_*`), DynamoDB (`DYNAMODB_*`), and `file` stores are configured in `config/cache.php`

## Authentication & Identity

**Auth Provider:**
- Custom auth on Laravel guards (`config/auth.php`, `AUTH_GUARD`, `AUTH_MODEL`) backed by Better Auth
  - Implementation: email/password via Better Auth worker; Google OAuth (PKCE) via `GoogleAuthController`; email verification and password reset routes in `routes/web.php` (throttled)
  - Admin area: `app/Http/Middleware/EnsureAdminAuthenticated.php`, `app/Http/Middleware/ReadOnlyAdminSession.php`, `app/Http/Controllers/AdminAuthController.php`; optional TOTP via `RIMBA_ADMIN_TOTP_REQUIRED`
  - Session guard checks: `app/Http/Middleware/EnsureSessionIsCurrent.php`
  - Session config: `SESSION_DRIVER` (default `database`), `SESSION_LIFETIME`, `SESSION_SECURE_COOKIE`, `SESSION_SAME_SITE`, `SESSION_HTTP_ONLY`, `SESSION_ENCRYPT`, `SESSION_DOMAIN`, `SESSION_PARTITIONED_COOKIE`

## Email

- Mailer selected by `MAIL_MAILER` (default `smtp` in production, `array` otherwise) per `config/mail.php`
- Mailers configured: `smtp`, `ses`, `postmark`, `resend`, `log`, `array`, `sendmail`, `failover`/`roundrobin` style chains
- Credentials: `POSTMARK_API_KEY`, `POSTMARK_MESSAGE_STREAM_ID` (`config/services.php`), `RESEND_API_KEY`, `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` for SES, `MAIL_USERNAME`/`MAIL_PASSWORD` for SMTP
- Sender: `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`
- Used for verification and password reset flows (`app/Http/Controllers/AuthController.php`)

## Monitoring & Observability

**Error Tracking:**
- None detected (no Sentry, Bugsnag, or Flare SDK in `composer.json` or `package.json`)

**Logs:**
- Laravel logging with channels in `config/logging.php`; default `LOG_CHANNEL`/`LOG_STACK` (daily/single files under `storage/logs/`)
- Optional channels: Slack (`LOG_SLACK_WEBHOOK_URL`, `LOG_SLACK_USERNAME`, `LOG_SLACK_EMOJI`), Papertrail (`PAPERTRAIL_URL`, `PAPERTRAIL_PORT`, `LOG_PAPERTRAIL_HANDLER`), syslog (`LOG_SYSLOG_FACILITY`)
- Structured Better Auth logs via `Log::info` and `Log::warning` in `app/Auth/BetterAuthService.php`
- Laravel Pail for local tailing (`laravel/pail`)

## Slack

- Bot token and default channel: `SLACK_BOT_USER_OAUTH_TOKEN`, `SLACK_BOT_USER_DEFAULT_CHANNEL` (`config/services.php` `slack.notifications`)
- Config only: no Slack call sites were found in `app/` or `routes/`. The Slack log channel (`LOG_SLACK_*`) is the only other consumer.

## CI/CD & Deployment

**Hosting:**
- Not configured in the repository. `README.md` and `SETUP-STATUS.md` are the reference for deployment steps.

**CI Pipeline:**
- GitHub Actions: `.github/workflows/playwright.yml` - on push and PR to `main`/`master`; PHP 8.4 with `mbstring` and `pdo_sqlite`, Node LTS, `composer install`, `npm ci`, Playwright install and run; uploads `playwright-report/rimba/` on failed push runs. Actions pinned by commit SHA.

## Environment Configuration

**Required env vars (names only, for a working install):**
- `APP_KEY`, `APP_URL`, `APP_ENV`
- `DB_CONNECTION` plus the matching `DB_*` variables
- `BETTER_AUTH_SECRET`
- `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_SECRET_KEY` (for live payments)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` (when `GOOGLE_LOGIN_ENABLED` is true)
- `MAIL_MAILER` and its credentials
- `RIMBA_RSVP_PROXY_KEY` (RSVP proxy)

**Secrets location:**
- `.env` at repository root (gitignored). `.env.example` lists the variable names without values. Do not read or copy `.env` contents into documentation or commits.
- Local Node-built artifacts in `bootstrap/cache/` and `storage/app/private/` hold runtime state; keep them out of version control.

## Webhooks & Callbacks

**Incoming:**
- `POST /payments/midtrans` (`PaymentController::webhook`, route name `payments.midtrans`, `routes/web.php`). Verifies `signature_key` as SHA-512 of `order_id + status_code + gross_amount + MIDTRANS_SIGNATURE_SECRET_KEY` using `hash_equals`; returns 403 on mismatch. Legacy signature path is controlled by `MIDTRANS_ALLOW_LEGACY_SIGNATURE`, which defaults to true in `config/services.php`. CSRF protection is skipped for this path only: `bootstrap/app.php` calls `preventRequestForgery(except: ['payments/midtrans'])`.
- `GET /auth/google/callback` (`GoogleAuthController::callback`) - OAuth redirect target
- `POST /api/invitations/{invitation:slug}/rsvp` and `POST /u/{invitation:slug}/rsvp` - RSVP submissions from guests (throttled)

**Outgoing:**
- Midtrans REST API calls (charge, status) from `app/Services/MidtransGateway.php`
- Google OAuth token and userinfo calls from `app/Http/Controllers/GoogleAuthController.php`
- Transactional email via the configured mailer
- Optional Slack and Papertrail log shipping

---

*Integration audit: 2026-12-16*
