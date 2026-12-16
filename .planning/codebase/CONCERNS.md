---
last_mapped_commit: 23dc1c6e0fb9cf75b70ab69c944067a01457cf85
last_mapped_at: 2026-12-16
---
# Codebase Concerns

**Analysis Date:** 2026-12-16

## Tech Debt

**Uncommitted working tree is very large:**
- Issue: `git status` on branch `motion/master-templates` reports about 860 changed or untracked entries, with many files in both staged and unstaged state (`MM`), plus deleted legacy launchers and converters (`Run-RimbaService.ps1`, `Start-Rimba.ps1`, `app/Services/WordPressTemplateConverter.php`). Recent work is split across template-motion commits and this uncommitted state.
- Files: `app/Http/Controllers/AdminController.php`, `app/Services/InvitationThemeConfig.php`, `app/Services/ReactInvitationRenderer.php`, `app/Services/MasterTemplatePackage.php`, `bootstrap/app.php`
- Impact: Hard to review, bisect, or roll back. Partially staged files risk committing an inconsistent subset of a feature.
- Fix approach: Group the pending changes by feature (auth/Better Auth, payments, master templates, admin), commit each group with its tests, and clear the index mixing (`MM`) before further feature work.

**Oversized service and controller classes:**
- Issue: Several classes carry many responsibilities in one file.
- Files: `app/Services/TemplatePackage.php` (365 lines), `app/Services/MasterTemplatePackage.php` (359), `app/Services/PhotoMetadata.php` (284), `app/Http/Controllers/AdminController.php` (272, handles index, plans, ordering guide, themes, contacts, content, customer verification, unpublish), `app/Services/InvitationThemeConfig.php` (263), `app/Services/ThemeThumbnail.php` (233)
- Impact: Changes to one admin section touch a shared controller; regressions are harder to localize.
- Fix approach: Extract per-section admin actions into invokable or single-action controllers (the `AdminThemeController` and `WorkspaceThemeController` split already shows the pattern). Move template package path/asset logic out of `TemplatePackage` and `MasterTemplatePackage` into smaller collaborators.

**Duplicated payment state logic:**
- Issue: Payment status changes are spread across `PaymentController` (`charge`, `retry`, `synchronize`, `webhook`), `MidtransGateway` (`charge`, `synchronize`, `validatePayment`), `ManualTransferPayments`, and `DemoPayments`. Each path re-implements guards on `status`, `paid_at`, and `va_number`.
- Files: `app/Http/Controllers/PaymentController.php`, `app/Services/MidtransGateway.php`, `app/Services/ManualTransferPayments.php`, `app/Services/DemoPayments.php`
- Impact: A new status or provider rule must be applied in several places; inconsistent guards are easy to introduce.
- Fix approach: Put all order-status transitions behind one domain service (for example `OrderPaymentStateMachine`) that owns the allowed transitions and is called by controllers, webhook, and sync jobs.

**Repository root clutter and duplicated agent configuration:**
- Issue: The root holds many overlapping documents and agent-tool directories: `README.md` (about 490 KB), `SPEC.md`, `SETUP-STATUS.md`, `CAPABILITY-MAP.md`, `AGENTS.md`, `CLAUDE.md`, plus `.agents`, `.autohand`, `.cortex`, `.devin`, `.qwen`, `.taste-skill`, `.claude`, `.impeccable`, `.hallmark`.
- Files: `README.md`, `SPEC.md`, `SETUP-STATUS.md`, `CAPABILITY-MAP.md`, `AGENTS.md`
- Impact: Stale instructions can contradict each other; the README size slows tooling and reviews.
- Fix approach: Keep one source of truth for agent rules (`CLAUDE.md` with `.ai/rules`), move status documents under `docs/`, and split the README into `docs/` pages.

**Duplicate PHPUnit configurations:**
- Issue: `phpunit.xml` and `phpunit.mysql.xml` both exist at the root. `phpunit.xml` forces `DB_CONNECTION=sqlite` and `DB_DATABASE=:memory:` with `force="true"`, but `phpunit.mysql.xml` is a second entry point that can point tests at a real database.
- Files: `phpunit.xml`, `phpunit.mysql.xml`
- Impact: Running the MySQL config against a developer database can wipe data. This is the same class of risk recorded in the project memory for tests hitting the dev DB.
- Fix approach: Make `phpunit.mysql.xml` use a dedicated test database name, refuse to run unless `APP_ENV=testing`, or move it under `docs/` with a warning.

## Known Bugs

**Not verified by test execution:**
- Symptoms: This analysis read files only and did not run the test suite (as instructed). No confirmed runtime bug is recorded here.
- Files: `tests/` (141 PHP tests under `tests/`, plus Node `tests/*.test.mjs` and `tests/*.browser.mjs` files)
- Trigger: Not applicable
- Workaround: Not applicable

## Security Considerations

**Midtrans legacy signature fallback is on by default:**
- Risk: If `MIDTRANS_SIGNATURE_SECRET_KEY` is unset, the webhook signature is verified with the Midtrans server key. The server key is the credential used for outbound API calls, so it also becomes the webhook HMAC key. Any leak of the server key is a direct webhook-forgery path.
- Files: `config/services.php` (line 16, `allow_legacy_signature` defaults to `true`), `app/Http/Controllers/PaymentController.php` (`webhook`)
- Current mitigation: The webhook signature is checked with `hash_equals` on SHA-512 over order id, status code, gross amount, and key. Forged webhooks only trigger `synchronize`, which re-queries the provider, so an attacker cannot directly set a status.
- Recommendations: Default `allow_legacy_signature` to `false` in production, and fail closed when `signature_secret_key` is missing. Log a warning at boot when the fallback is active.

**Webhook route is excluded from CSRF:**
- Risk: `POST /payments/midtrans` is exempt from request-forgery checks, so it depends entirely on the signature check.
- Files: `bootstrap/app.php` (line 30, `preventRequestForgery(except: ['payments/midtrans'])`), `routes/web.php` (line 98)
- Current mitigation: Signature check and the provider re-query described above.
- Recommendations: Add an IP allow-list or rate limit for the webhook route (none is declared on line 98), and log rejected signatures.

**Session cookie security depends on environment:**
- Risk: Session encryption is off by default and the secure cookie flag depends on `APP_ENV` or `SESSION_SECURE_COOKIE`. A non-production deployment that does not set `SESSION_SECURE_COOKIE` sends session cookies without the secure flag.
- Files: `config/session.php` (line 50 `encrypt` default `false`, line 172 `secure`)
- Current mitigation: Production defaults set the secure flag.
- Recommendations: Set `SESSION_ENCRYPT=true` for production, and make staging environments explicitly set `SESSION_SECURE_COOKIE`.

**Dual authentication stacks:**
- Risk: Customers and admins use the Laravel session guard, while a separate Better Auth store lives in a raw SQLite file read through PDO. `BetterAuthStore` derives its secret from `better_auth.secret` or from `app.key` via HKDF, and checks session `passwordVersion` against a SHA-256 of the password hash. The Better Auth service also invokes an external runtime with a password helper (`resources/auth/password.php`, `app/Auth/BetterAuthService.php`).
- Files: `app/Auth/BetterAuthStore.php`, `app/Auth/BetterAuthService.php`, `app/Auth/AdminTotp.php`, `app/Http/Middleware/EnsureSessionIsCurrent.php`, `resources/auth/password.php`
- Current mitigation: Cookie signatures are verified with `hash_equals`, admin sessions need a verified TOTP fingerprint (`AdminTotp::sessionIsVerified`), and admins are excluded from the Better Auth shortcut (`validFor` returns false when `is_admin`).
- Recommendations: Document the single source of truth for each identity. Set `better_auth.secret` explicitly in production so the `app.key` fallback is never used. Add tests for session revocation across both stacks.

**Path-pattern routes accept nested paths:**
- Risk: `/desain/{theme}/{filename}` accepts `[a-zA-Z0-9_/.-]+`, so the segment can contain `/` and `.`. The controller limits the response to `style.css`, `assets/*` images, and master runtime files, so traversal is blocked in practice, but the route pattern is wider than needed.
- Files: `routes/web.php` (template asset routes), `app/Http/Controllers/TemplateAssetController.php` (`show`)
- Current mitigation: `TemplatePackage::path` and `MasterTemplatePackage::runtimePath` resolve against a theme directory, and `PrivateFilePath` rejects `..` and backslashes for private files.
- Recommendations: Tighten the regex to exclude `..` and require the `assets/` prefix explicitly.

**Public media access by numeric index:**
- Risk: `GET /invitations/{invitation}/media/{index}` is outside the auth middleware group and uses a numeric index, so media is reachable by enumeration once an invitation slug or id is known.
- Files: `routes/web.php` (line 96), `app/Http/Controllers/InvitationController.php` (`media`)
- Current mitigation: Invitation must exist; unpublished invitations may or may not be gated (verify in `InvitationController::media`).
- Recommendations: Confirm the controller refuses unpublished invitations and non-guest access. Use the 64-character hex media id (as in `destroyMedia`) instead of a numeric index for public URLs.

**Permission risk on a repo file:**
- Risk: `.npmrc` is mode `666` (world-writable) in the working tree. Its contents were not read in this analysis, as required.
- Files: `.npmrc`
- Current mitigation: File is listed in `git status` as modified and tracked.
- Recommendations: `chmod 644 .npmrc`. Confirm it holds no auth tokens before committing.

**Secrets present in the working tree:**
- Risk: `.env` exists at the root with real configuration. It is git-ignored (`.gitignore` covers `.env` and `.env.*`), so it is not committed, but it is readable by anything with filesystem access.
- Files: `.env`, `.env.example`
- Current mitigation: `.gitignore` excludes it; `.env.example` documents keys without values.
- Recommendations: Keep `.env` at mode 600 and verify no `.env.*` file has been staged.

## Performance Bottlenecks

**External HTTP call inside a database transaction:**
- Problem: `PaymentController::charge` runs `$gateway->charge($locked)` inside `DB::transaction` after `Order::lockForUpdate()`. The Midtrans client allows 15 seconds of request timeout, so the order row lock is held across a network round trip.
- Files: `app/Http/Controllers/PaymentController.php` (`charge`), `app/Services/MidtransGateway.php` (`client`, `charge`)
- Cause: The charge request is part of the same transaction as the status update.
- Improvement path: Lock, set the pending state, and commit first. Then call the gateway outside the transaction and store the returned transaction id in a second short transaction. Keep `synchronize` as-is because it fetches before locking.

**Synchronous provider calls on user requests:**
- Problem: `status`, `retry`, `synchronize`, and `charge` call Midtrans synchronously in the request cycle with a 5-second connect and 15-second total timeout.
- Files: `app/Http/Controllers/PaymentController.php`, `app/Services/MidtransGateway.php`
- Cause: No queue-backed reconciliation exists; the webhook only calls `synchronize` inline.
- Improvement path: Dispatch synchronization to a queued job (`QUEUE_CONNECTION` is already configured) and let the status endpoint read the stored state.

**Large template and image processing in request paths:**
- Problem: Theme thumbnails and photo metadata are generated inside admin and upload requests.
- Files: `app/Services/ThemeThumbnail.php` (`disk->move`, render), `app/Services/PhotoMetadata.php`, `app/Http/Controllers/AdminController.php` (`content`, `saveTheme`)
- Cause: No queued image pipeline.
- Improvement path: Queue thumbnail rendering and metadata extraction; keep the upload request limited to storing the file.

## Fragile Areas

**Master template package and renderer rewriting:**
- Files: `app/Services/MasterTemplatePackage.php`, `app/Http/Controllers/TemplateAssetController.php` (`show`, renderer rewrite via `$masters->rewrite`), `app/Services/ImportedTemplateRenderer.php`, `app/Services/ReactInvitationRenderer.php`
- Why fragile: Renderer JavaScript and CSS are rewritten on each request (`rewrite`, `variables`) and then ETag-hashed. Output depends on the theme's template package and version. Recent commits added per-template motion choreography (`prada-melati`, `twilight-castle`, `noir-vow`), and these files are among the uncommitted changes.
- Safe modification: Change one template at a time and check its renderer test (`tests/*-renderer.test.mjs`) plus the matching `*.browser.mjs` check.
- Test coverage: Node-level renderer tests exist for many themes; the rewrite and variable generation paths have no visible PHP unit tests in the scan.

**Payment transitions:**
- Files: `app/Http/Controllers/PaymentController.php`, `app/Services/MidtransGateway.php`
- Why fragile: `synchronize` has early returns that depend on the current status (`paid`, `refunded`, `expired`, `failed`), and the `retry` path creates a replacement order and reassigns the invitation's `order_id`.
- Safe modification: Add a feature test per transition before changing any `match` arm. Check the refund path separately because it re-enters the `paid` state guard.
- Test coverage: Verify coverage of `retry` replacement and refund transitions; none is obvious from file names alone.

**Admin theme upload and import:**
- Files: `app/Http/Controllers/AdminThemeController.php` (`import`, `thumbnail`), `app/Services/WorkspaceThemeCatalog.php`, `app/Services/ThemeThumbnail.php`
- Why fragile: Uploads are archives or images moved into the theme directory after validation; `ThemeThumbnail` moves temporary files into place with `$disk->move`.
- Safe modification: Keep the temporary-to-final move atomic and validate archive entries before extraction.

## Scaling Limits

**Single SQLite store for Better Auth:**
- Current capacity: One SQLite file at `better_auth.database` with `PRAGMA busy_timeout = 5000` set per connection (`app/Auth/BetterAuthStore.php`).
- Limit: Concurrent writes from login and session refresh can exceed the 5-second busy timeout under load, and the store does not scale across multiple application hosts.
- Scaling path: Move Better Auth tables into the primary MySQL database, or run it on a shared store, and remove the raw PDO path.

**Public catalog and hero-image endpoints:**
- Current capacity: `CatalogController::heroImage`, `TemplateAssetController::show`, and `WorkspaceThemeController::asset` stream files via `response()->file()` on each request, with long cache headers on some routes.
- Limit: No CDN or signed URL in front of them; every cache miss runs PHP.
- Scaling path: Serve `public/` assets through the web server or a CDN, and keep PHP for dynamic renderer output only.

## Dependencies at Risk

**Better Auth runtime dependency:**
- Risk: `BetterAuthService::invoke` shells out to an external runtime, and the version pin is documented against `better-call 1.4.6` in `BetterAuthStore::token`. A library upgrade can silently break cookie signing.
- Impact: Login fails for every customer; there is no fallback.
- Migration plan: Pin the runtime in `package.json` and add a health check (`BetterAuthService::health`) to the deploy pipeline.

**Hand-maintained PHP and JS helpers:**
- Risk: `resources/auth/password.php` duplicates hashing configuration from Laravel's `config/hashing.php` (the service passes `hashing` config into the runtime).
- Impact: Hash parameter changes in one place are not applied to the other.
- Migration plan: Read hashing parameters from one source and fail the health check when they differ.

## Missing Critical Features

**No queue-backed payment reconciliation:**
- Problem: Payment status is reconciled only when a user or webhook triggers it.
- Blocks: Automatic expiry of stale transfers and refund reconciliation without user action.

**No automated admin audit trail for plan and content changes:**
- Problem: `AdminController::updatePlan`, `updateOrderingGuide`, `saveTheme`, `contacts`, and `content` update live data without a recorded actor or before/after snapshot (no audit model appears under `app/Models`).
- Blocks: Investigating a customer-facing price or content change after the fact.

## Test Coverage Gaps

**Payment transitions and webhook:**
- What's not tested: Visible test file names do not show a dedicated `PaymentController::webhook` or `MidtransGateway::synchronize` test for the legacy signature path or the refund transition.
- Files: `app/Http/Controllers/PaymentController.php`, `app/Services/MidtransGateway.php`
- Risk: A change to signature or status mapping could accept forged or mismatched payments without detection.
- Priority: High

**Better Auth session validation:**
- What's not tested: Revocation through `passwordVersion` mismatch and the admin exclusion in `BetterAuthStore::validFor`.
- Files: `app/Auth/BetterAuthStore.php`, `tests/better-auth.test.mjs`
- Risk: Sessions that should be revoked after a password change could remain valid.
- Priority: High

**Private file access:**
- What's not tested: `PrivateFilePath::resolve` rejection of encoded traversal and symlink escape is not visible in test names.
- Files: `app/Services/PrivateFilePath.php`
- Risk: Payment proofs could be served outside the private directory.
- Priority: Medium

**Admin TOTP:**
- What's not tested: Counter replay (`AdminTotp::consume`) and drift window in `matchingCounter`.
- Files: `app/Auth/AdminTotp.php`
- Risk: Reused one-time codes could satisfy admin 2FA.
- Priority: Medium

---

*Concerns audit: 2026-12-16*
