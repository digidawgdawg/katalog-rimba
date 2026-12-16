---
last_mapped_commit: 23dc1c6e0fb9cf75b70ab69c944067a01457cf85
last_mapped_at: 2026-12-16
---
# Testing Patterns

**Analysis Date:** 2026-12-16

## Test Framework

**Runner:**
- PHP: PHPUnit ^12.5.12 (`composer.json`), configured in `phpunit.xml`. Laravel's test harness via `Illuminate\Foundation\Testing\TestCase` wrapped by `tests/TestCase.php`.
- Node: built-in `node:test` runner (no Jest, no Vitest). Configured via `package.json` `scripts.test`.
- Browser: Playwright (`@playwright/test` ^1.65.2) configured in `playwright.config.js`, specs under `e2e/`.
- Config: `phpunit.xml`, `playwright.config.js`, `package.json` (`scripts`).

**Assertion Library:**
- PHP: PHPUnit assertions (`assertSame`, `assertCount`, `assertDatabaseHas`) plus Laravel's fluent `TestResponse` assertions (`assertOk`, `assertSee`, `assertDontSee`, `assertRedirect`).
- Node: `node:assert/strict` (imported as `assert` in every `tests/*.mjs`).

**Run Commands:**
```bash
php artisan test                                  # Run all PHP tests (Unit + Feature)
php artisan test --compact tests/Feature/CatalogTest.php
php artisan test --filter=test_name               # Narrow to one test
vendor/bin/phpunit tests/Unit/InvitationReadinessTest.php   # Direct PHPUnit call
composer run test                                 # Clears config cache, then php artisan test
npm test                                          # node --test tests/*.test.mjs, then npm run test:runtime
npm run test:runtime                              # node --test tests/*.integration.mjs (concurrency 1)
npx playwright test                               # Browser specs in e2e/ (chromium + firefox; webkit when CI or PLAYWRIGHT_WEBKIT=1)
```
- There is no coverage command configured. No coverage threshold is enforced.
- Watch mode is not configured for either runner. Use `node --test --watch tests/<file>.test.mjs` if needed.

## Test File Organization

**Location:**
- PHP tests are separated by type under `tests/`: `tests/Unit/` (2 files) and `tests/Feature/` (138 files). Unit and Feature directories are the only ones listed in `phpunit.xml` `<testsuites>`.
- Node tests are flat under `tests/` (not nested): `tests/*.test.mjs` (125 files), `tests/*.integration.mjs` (1 file), `tests/*.browser.mjs` (19 files). Browser `*.browser.mjs` files are not part of `npm test`; they are run separately.
- Playwright specs live in `e2e/` (`e2e/catalog.spec.js`).

**Naming:**
- PHP: `<Subject>Test.php`, PascalCase, ending in `Test`. Feature test classes often name a feature or integration (e.g. `CatalogTest.php`, `OrderPaymentTest.php`, `BetterAuthIntegrationTest.php`, `CherieRougeIntegrationTest.php`).
- Node: `<kebab-subject>.test.mjs` (e.g. `tests/admin-notification-poller.test.mjs`, `tests/dress-code-display.test.mjs`).
- Node browser checks: `<kebab-subject>.browser.mjs`.

**Structure:**
```
tests/
├── TestCase.php                 # Shared base class (extends Illuminate TestCase)
├── Unit/
│   ├── ExampleTest.php          # Placeholder from Laravel skeleton
│   └── InvitationReadinessTest.php
├── Feature/                     # 138 HTTP/DB feature tests
├── *.test.mjs                   # 125 Node unit/static tests
├── *.browser.mjs                # 19 browser-driven checks
└── *.integration.mjs            # 1 runtime integration check
e2e/
├── catalog.spec.js              # Playwright spec
├── serve.sh                     # Starts the app for Playwright (webServer)
└── laravel-diagnostics.js
```

## Test Structure

**PHP suite organization:**
```php
<?php

namespace Tests\Feature;

use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    private function assertPackageHasNoCollapsedBenefits(string $html): void { /* DOM assertions */ }

    public function test_workspace_catalog_uses_static_preview_images_without_loading_invitation_frames(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        // arrange with factories, act with $this->get(...), assert with fluent + DOM checks
    }
}
```
(Pattern from `tests/Feature/CatalogTest.php`.)

**Patterns:**
- Extend `Tests\TestCase` for Feature tests (it provides `asAdmin()`, `completeAdminLogin()`, `writeVisualFixture()`, and sets `Accept-Language: id-ID`). Extend `PHPUnit\Framework\TestCase` for pure Unit tests with no framework boot (`tests/Unit/InvitationReadinessTest.php`).
- Test method names use the `test_` prefix in snake_case, with a descriptive sentence describing behavior, not the method under test.
- Arrange with model factories, act through HTTP or a service call, assert with fluent response assertions and DOM queries where HTML structure matters.
- Use `#[TestWith([...])]` attributes for parameterized cases (355 occurrences across `tests/Feature/`), and `#[DataProvider]` for named providers (9 occurrences).
- Use `RefreshDatabase` for DB-backed Feature tests (272 occurrences). The Unit test suite does not boot Laravel and does not touch the DB.

**Node test pattern:**
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createAdminPoller} from '../public/assets/admin-notifications.js';

test('polls immediately and every five seconds with only one request in flight', async () => {
  // arrange a fake timer/clock, drive the unit, assert with assert.equal / assert.deepEqual
});
```
(Pattern from `tests/admin-notification-poller.test.mjs`.)
- Each file uses `import test from 'node:test'` and `assert/strict`. Tests are top-level `test(...)` calls with a descriptive sentence title.
- Many Node tests are **source-level static checks**: they read a file with `fs.readFileSync` (about 110 test files do this) and assert on its text or structure. Use this pattern for template and renderer contracts (`tests/*-renderer.test.mjs`).
- Many tests evaluate browser-side code in a sandbox with `runInNewContext` from `node:vm` (14 files) or `vm.runInContext` (74 files). Use `createRequire` from `node:module` (44 files) to load CommonJS helpers.

## Mocking

**PHP framework:** Laravel's built-in fakes plus Mockery via `partialMock`.

**Patterns:**
```php
// HTTP calls to external payment gateway
Http::fake(['api.sandbox.midtrans.com/v2/charge' => Http::response(['status_code' => '201', 'transaction_id' => 'trx-1'])]);

// Storage and filesystem
Storage::fake('local');

// Partial mock of a service inside the container
$this->partialMock(AdminTotp::class, function (MockInterface $mock): void {
    $mock->shouldReceive('verify')->andReturn(true);
});

// Explicit Mockery when a constructor argument must be injected
$store = Mockery::mock(BetterAuthStore::class);
$service = Mockery::mock(BetterAuthService::class, [$store])->makePartial();
```
(Patterns from `tests/Feature/OrderPaymentTest.php`, `tests/Feature/AdminPasswordLoginTest.php`, `tests/Feature/AuditRemediationTest.php`.)

**Counts (tests/**/*.php):** `Http::fake` 29 occurrences across 39 Feature files, `Storage::fake` 129 occurrences, `Mockery::mock` 2, `partialMock` 1.

**What to Mock:**
- External HTTP APIs (Midtrans sandbox, Better Auth) with `Http::fake` keyed by URL path.
- Filesystem and uploads with `Storage::fake(...)`.
- Authentication side-effects that depend on external processes (`AdminTotp`, `BetterAuthService`/`BetterAuthStore`).

**What NOT to Mock:**
- The database. Feature tests use the real SQLite in-memory database with `RefreshDatabase`. `phpunit.xml` forces `DB_CONNECTION=sqlite` and `DB_DATABASE=:memory:`.
- Eloquent models and services that the test is meant to exercise. Prefer factories over mocks (`CLAUDE.md`).
- Cache, session, mail, queue, and broadcasting are already swapped to in-memory drivers by `phpunit.xml` (`CACHE_STORE=array`, `SESSION_DRIVER=array`, `MAIL_MAILER=array`, `QUEUE_CONNECTION=sync`, `BROADCAST_CONNECTION=null`). Do not re-mock them.

## Fixtures and Factories

**Test Data:**
```php
$theme = Theme::factory()->create(['design' => 'floral']);
$imported = Theme::factory()->create(['template_package' => [
    'source' => 'master', 'theme_id' => 'minimalis-burgundy',
    'directory' => 'templates/11111111-1111-4111-8111-111111111111', 'thumbnail' => 'thumbnail.webp',
]]);
```
(From `tests/Feature/CatalogTest.php`.)

**Factories:**
- Located in `database/factories/` (for example `InvitationFactory.php`, `OrderFactory.php`, `GuestResponseFactory.php`, `MusicTrackFactory.php`, `CustomerReviewFactory.php`). Check existing factory states before setting attributes manually (`CLAUDE.md` guidance).
- Use `fake()` or `$this->faker` consistently with neighboring tests.

**Seeders used in tests:**
- `Database\Seeders\CatalogSeeder` (`database/seeders/CatalogSeeder.php`) is used for catalog-level fixtures.
- Run artisan sync commands from a test with `$this->artisan('rimba:themes-sync')->assertSuccessful();`.

**Visual fixtures:**
- `writeVisualFixture($path, $html)` in `tests/TestCase.php` inlines stylesheets from `public/` and writes HTML under `storage/framework/testing/` for visual review.

**Node fixtures:**
- Shared fixture helpers are named `*-runtime.mjs` and `*-harness` files alongside tests (for example `tests/static-dress-code-runtime.mjs`, imported by 13 tests).

**Location:**
- PHP fixtures in `database/factories/`. Node fixtures next to the tests in `tests/`. Template packages under `resources/invitations/` are read by static tests (`tests/*renderer.test.mjs`).

## Coverage

**Requirements:** None enforced. No coverage threshold appears in `phpunit.xml`, `package.json`, or `composer.json`.

**View Coverage:**
```bash
vendor/bin/phpunit --coverage-text   # Requires a coverage driver (Xdebug or PCOV); not configured in-repo
```

## Test Types

**Unit Tests (PHP):**
- Only 2 Unit files under `tests/Unit/` (one is the Laravel placeholder `ExampleTest.php`). Use for pure domain logic with no container boot, such as `InvitationReadiness::forDetails()`.

**Feature Tests (PHP):**
- The bulk of PHP coverage. HTTP requests via `$this->get`, `$this->post`, `$this->actingAs`, admin auth via `asAdmin()`, DOM assertions via `DOMDocument`/`DOMXPath`. Feature tests exercise routes, controllers, policies, and rendering.

**Node unit and static tests:**
- Pure logic tests (`*.test.mjs`) and source-level assertions over renderers and templates. This is the largest test group by file count (125).

**Browser tests:**
- `tests/*.browser.mjs` (19 files) drive the app with Playwright-style scripts. They are excluded from `npm test`.
- `e2e/catalog.spec.js` is the Playwright spec run by `npx playwright test`. Projects: chromium and firefox by default, webkit when `CI` or `PLAYWRIGHT_WEBKIT=1` is set (`playwright.config.js`). The `webServer` runs `bash e2e/serve.sh` on `127.0.0.1:8765`.

**Integration Tests (Node):**
- `tests/*.integration.mjs` (1 file) run serially via `npm run test:runtime`.

**E2E Tests:**
- Playwright via `e2e/`. Use Playwright for multi-browser UI verification.

## Common Patterns

**Async Testing (Node):**
```js
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
test('...', async () => {
  h.poller.start();
  await settle();
  assert.equal(h.calls(), 1);
});
```
(Pattern from `tests/admin-notification-poller.test.mjs`: a fake clock and microtask flush instead of real timers.)

**Error Testing (PHP, illustrative; assertions match real usage in `tests/Feature`):**
```php
$this->post('/admin/login', ['email' => $admin->email, 'password' => 'wrong'])->assertSessionHasErrors();
$this->get('/orders/'.$other->reference)->assertForbidden();
$this->get('/undangan/'.$expired->slug)->assertNotFound();
```
Use `assertForbidden()`, `assertNotFound()`, `assertSessionHasErrors()`, and `assertRedirect()` for failure paths, matching the `abort_unless` status codes used in controllers.

**Parameterized PHP tests (illustrative shape; real usage in `tests/Feature`):**
```php
#[TestWith(['yes'])]
#[TestWith(['no'])]
public function test_guest_response_accepts_each_attendance_value(string $attendance): void { /* ... */ }
```

**Node error-path tests:**
- Assert that failures are reported and do not leak state, e.g. "network failures back off and a successful response restores the five second interval" in `tests/admin-notification-poller.test.mjs`.

## Environment for Tests

- `phpunit.xml` overrides the environment with `force="true"` for `APP_ENV=testing`, `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`, `CACHE_STORE=array`, `SESSION_DRIVER=array`, `MAIL_MAILER=array`, `QUEUE_CONNECTION=sync`, and `BCRYPT_ROUNDS=4`. Do not rely on `.env` for test behavior.
- `phpunit.mysql.xml` exists as an alternate config for MySQL-backed runs. It is not the default.
- Set `RIMBA_PAYMENTS_ENABLED=true` and `RIMBA_PAYMENTS_DEMO=false` in tests that exercise the payment flow (already forced in `phpunit.xml`).

---

*Testing analysis: 2026-12-16*
