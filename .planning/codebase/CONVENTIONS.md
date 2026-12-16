---
last_mapped_commit: 23dc1c6e0fb9cf75b70ab69c944067a01457cf85
last_mapped_at: 2026-12-16
---
# Coding Conventions

**Analysis Date:** 2026-12-16

## Naming Patterns

**Files:**
- PHP classes are PascalCase and match their class name: `app/Services/ManualTransferPayments.php`, `app/Models/Invitation.php`, `app/Observers/InvitationObserver.php`.
- Controllers end in `Controller` and live in `app/Http/Controllers/` (e.g. `app/Http/Controllers/OrderController.php`).
- Form requests are named by action and subject: `Store*Request` / `Update*Request` in `app/Http/Requests/` (e.g. `StoreGuestResponseRequest.php`, `UpdateInvitationRequest.php`, `CheckoutRequest.php`).
- Services are noun-phrase classes in `app/Services/` (e.g. `InvitationReadiness.php`, `WorkspaceThemeCatalog.php`, `MidtransGateway.php`). Plural nouns are used for collection-like services (`AdminCustomerActivities.php`, `DemoPayments.php`).
- Policies end in `Policy` (`app/Policies/OrderPolicy.php`). Notifications, Observers, Rules, and Console Commands follow the same PascalCase-noun pattern.
- Blade views are kebab-case under `resources/views/` (e.g. `order-manual.blade.php`, `native-invitation-desktop.blade.php`).
- Factories and seeders end in `Factory` / `Seeder` (`database/factories/InvitationFactory.php`, `database/seeders/CatalogSeeder.php`).
- Frontend and build scripts are kebab-case `.mjs`/`.ts`/`.tsx` files (e.g. `resources/js/runtime/rimba-runtime.mjs`, `resources/js/build/build-renderers.mjs`, `resources/js/renderer/floral-template.tsx`).

**Functions and methods:**
- PHP methods are camelCase. Boolean predicates use `is`/`has`/`accountReady`-style names: `Invitation::isExpired()`, `ManualTransferPayments::accountReady()`.
- Use descriptive names. The project guideline (`CLAUDE.md`) gives `isRegisteredForDiscounts` over `discount()`.
- Relationship methods are camelCase nouns: `Invitation::user()`, `Invitation::responses()` (HasMany).
- Test methods use the `test_` snake_case prefix followed by a descriptive sentence, e.g. `test_workspace_catalog_uses_static_preview_images_without_loading_invitation_frames` in `tests/Feature/CatalogTest.php`.
- Private helpers in tests are camelCase: `assertPackageHasNoCollapsedBenefits()` in `tests/Feature/CatalogTest.php`.
- JavaScript functions are camelCase (`createAdminPoller`, `canRefreshAdminFragment` used in `tests/admin-notification-poller.test.mjs`).

**Variables:**
- PHP local variables are camelCase: `$order`, `$plans`, `$selectedPlan`, `$locked`.
- Route and config keys are dot-separated, lowercase, snake_case segments: `rimba.payments_enabled`, `rimba.payment_method`, `rimba.transfer_account`, `services.midtrans.bank`.
- Structured log event names are dot-separated and namespaced under `rimba.`: `rimba.auth.better_auth_unavailable`, `rimba.homepage_hero.cleanup_failed`, `rimba.theme_thumbnail.*`.

**Types:**
- PHP classes, enums, and interfaces are PascalCase. No PHP enums are currently declared under `app/`.
- Eloquent casts are declared in a `casts()` method returning an array, not the `$casts` property (see `app/Models/Invitation.php`).
- Model mass assignment is declared with the `#[Fillable([...])]` attribute, and observers are attached with `#[ObservedBy(...)]` (see `app/Models/Invitation.php`).

## Code Style

**Formatting:**
- Laravel Pint (`laravel/pint` ^1.27 in `composer.json`) is the PHP formatter. There is no `pint.json`, so the default Laravel preset applies. Run `vendor/bin/pint --dirty --format agent` after editing PHP (per `CLAUDE.md`).
- `.editorconfig` at the repo root: UTF-8, LF line endings, 4-space indent for all files, 2-space for YAML, final newline required, trailing whitespace trimmed (except Markdown).
- Single-quoted PHP strings are the default. Double quotes appear only for interpolation.
- Single-line array literals are common in controllers and services for compact config maps, e.g. `app/Http/Controllers/OrderController.php` `Order::create([...])`. Multi-line arrays are used when a block exceeds a readable width.
- Control structures always use braces, even for one-line bodies (`CLAUDE.md` PHP rules; existing `abort_unless(...)` guards are the single-expression exception).

**Linting:**
- No ESLint, Prettier, or Biome configuration exists for JavaScript/TypeScript in the repo root. JS/TS style is not enforced by tooling. Match the surrounding file.
- PHP static analysis: none configured (no PHPStan/Larastan config detected).

**Strictness:**
- PHP files do not declare `declare(strict_types=1)` (0 of 104 files under `app/`).
- Return types and parameter type hints are used throughout (e.g. `public function store(CheckoutRequest $request, ManualTransferPayments $payments): RedirectResponse` in `app/Http/Controllers/OrderController.php`).
- Constructor property promotion is the standard for injected dependencies (29 files use `__construct(...)` with promoted properties).

## Import Organization

**Order (PHP):**
1. Project models and classes (`App\Models\*`, `App\Services\*`, `App\Http\Requests\*`), sorted alphabetically.
2. Framework facades and contracts (`Illuminate\*`), sorted alphabetically.
3. Third-party or global classes (`Symfony\*`, `Throwable`).

Imports are listed alphabetically in one block (see `app/Services/ManualTransferPayments.php` and `app/Http/Controllers/OrderController.php`). Fully qualified names are used inline for `\DOMDocument`, `\DOMXPath` in tests and helpers.

**Path Aliases:**
- PHP: PSR-4 namespaces `App\` (app/) and `Tests\` (tests/) from `composer.json`.
- JavaScript: no path aliases detected. Tests import relative paths such as `'../public/assets/admin-notifications.js'`.

## Error Handling

**Patterns:**
- Authorization and precondition failures use `abort_unless(...)` / `abort_if` with an HTTP status and an optional user-facing message:
  ```php
  abort_unless(config('rimba.payments_enabled') || app()->environment(['local', 'testing']), 503, 'Pemesanan sedang tidak tersedia. Silakan coba kembali nanti.');
  abort_unless(in_array($locked->status, ['pending', 'preview', 'payment_rejected'], true), 422, 'Konfirmasi sudah dikirim atau pembayaran sudah selesai.');
  ```
  (`app/Http/Controllers/OrderController.php`, `app/Services/ManualTransferPayments.php`).
- Authorization for resources uses policies via `Gate::authorize('view', $order)` (`app/Http/Controllers/OrderController.php`). Form requests also gate access in `authorize()` with `abort_unless($this->route('invitation')->isPublic(), 404);` (`app/Http/Requests/StoreGuestResponseRequest.php`).
- Field-level validation errors are thrown as `ValidationException::withMessages([...])` with the field name as key, e.g. `['slug' => 'Link sudah digunakan. ...']` (`app/Http/Controllers/OrderController.php`).
- Database uniqueness and race conditions are handled by catching `UniqueConstraintViolationException` and translating it into a field validation error, after a `DB::transaction` with `lockForUpdate()` (`app/Http/Controllers/OrderController.php`).
- External service and filesystem failures are caught as `Throwable` and degraded gracefully with a warning log rather than surfaced to users, e.g. `app/Auth/BetterAuthService.php` lines 72-74 and 173-198, `app/Services/AuthPageImage.php` line 49.
- Caught exceptions that are deliberately ignored use the bare `catch (Throwable)` form with no binding when the detail is not needed (`app/Services/TemplatePackage.php` line 129).
- Cleanup of temporary files and assets logs a warning instead of throwing (`app/Services/HomepageHeroImage.php` line 42).

**User-facing messages:**
- Messages shown to customers and admins are written in Indonesian (Bahasa Indonesia). New user-facing strings should follow the same language, e.g. `'Pemesanan sedang tidak tersedia. Silakan coba kembali nanti.'`.
- Code comments, identifiers, and log keys are in English.

## Logging

**Framework:** Laravel `Illuminate\Support\Facades\Log` (19 files use `Log::`). No `logger()` helper usage.

**Patterns:**
- Log warnings with a dot-namespaced event key as the first argument and a structured context array as the second. Do not interpolate values into the message:
  ```php
  Log::warning('rimba.auth.better_auth_rejected', ['stage' => $stage, 'sqlite_code' => $code]);
  Log::warning('rimba.homepage_hero.cleanup_failed', ['path' => $path]);
  ```
- Log context must not include secrets, tokens, or raw credentials. Context carries only stage names, exit codes, and paths (see `app/Auth/BetterAuthService.php`).
- Use `warning` for recoverable failures (cleanup, auth provider unavailable). Use the `Throwable` catch with the log call, not a silent swallow, unless the failure is genuinely irrelevant.

## Comments

**When to Comment:**
- Use PHPDoc blocks for public method purpose and array shapes. Inline `//` comments are rare (about 15 occurrences under `app/`).
- Explain non-obvious business or security rules, not what the code does line-by-line.

**PHPDoc:**
- Form request `rules()` use array-shape PHPDoc: `@return array<string, list<string>>` (`app/Http/Requests/StoreGuestResponseRequest.php`).
- Closure lists use `/** @return list<\Closure> */`.
- Test helper methods carry one-line `/** ... */` docblocks describing the intent (`tests/TestCase.php`).

## Function Design

**Size:**
- Controller methods are compact but can be long single-expression chains when they build models (see `OrderController::store()`). Prefer extracting logic into a `app/Services/*` class when a method starts to coordinate multiple models.

**Parameters:**
- Inject services through method parameters for controller actions (`store(CheckoutRequest $request, ManualTransferPayments $payments)`) or through constructors with promoted properties.
- Use the `Request` class via type hint; read validated input with `$request->validated('field')` or `$request->safe()->only([...])`.

**Return Values:**
- Declare return types on every method. Use union types for controller responses (`View|RedirectResponse`).
- Services return arrays or primitives (`array` for account data, `bool` for predicates).

## Module Design

**Exports:**
- One class per file. Each class is named after its file.
- Classes are not `final` (0 of 104 under `app/`). Do not add `final` unless the whole codebase moves to it.

**Models:**
- Use `HasFactory` on models that have factories. Declare relations as typed methods returning `BelongsTo`/`HasMany`.
- Hide sensitive fields with `protected $hidden` (e.g. `guest_list` on `app/Models/Invitation.php`).

**Barrel Files:**
- Not used. Import classes directly by FQCN.

## Database and Migrations

- Transactions with row locks for state changes: `DB::transaction(function () use (...) { Order::lockForUpdate()->findOrFail($id); ... })` (`app/Services/ManualTransferPayments.php`).
- Use `abort_unless` with status codes inside transactions to roll back invalid state transitions.

## Frontend (Blade, JS and TS)

- Blade templates live in `resources/views/` with `components/` for reusable pieces (`resources/views/components/`).
- Built JS/TS assets are produced from `resources/js/` via `vite.config.js` and `resources/js/build/*.mjs` scripts. Do not hand-edit built output under `public/assets/`.
- Renderers are React/TSX under `resources/js/renderer/` and runtime helpers are `.mjs` under `resources/js/runtime/`.

---

*Convention analysis: 2026-12-16*
