---
last_mapped_commit: 23dc1c6e0fb9cf75b70ab69c944067a01457cf85
last_mapped_at: 2026-12-16
---
# Codebase Structure

**Analysis Date:** 2026-12-16

## Directory Layout

```
katalog-rimba/
├── app/                     # Laravel application code (Http, Services, Models, Auth, ...)
│   ├── Auth/                # Better Auth bridge, customer user provider, admin TOTP
│   ├── Console/Commands/    # Artisan commands
│   ├── Http/
│   │   ├── Controllers/     # 22 controllers, one per feature area
│   │   ├── Middleware/      # Admin guard, session, locale, security headers
│   │   ├── Requests/        # Form Requests (validation)
│   │   └── Resources/       # API resources (InvitationThemeResource)
│   ├── Models/              # Eloquent models (10)
│   ├── Notifications/       # Mail/database notifications
│   ├── Observers/           # Model observers (Invitation, Order)
│   ├── Policies/            # Gate policies (Invitation, Order)
│   ├── Providers/           # AppServiceProvider (rate limiters, view/gate setup)
│   ├── Rules/               # Custom validation rules
│   └── Services/            # Domain services (37 classes)
├── bootstrap/               # app.php (routing, middleware, exceptions), providers.php, cache/
├── config/                  # Laravel config plus better_auth.php and rimba.php
├── database/
│   ├── factories/           # Model factories
│   ├── migrations/          # 23 migrations, timestamped
│   └── seeders/             # CatalogSeeder, DatabaseSeeder, DemoReviewSeeder
├── docs/                    # Project documentation and e2e screenshots
├── e2e/                     # End-to-end test scripts
├── lang/                    # en.json (translation strings)
├── public/                  # Web root, built assets, public images
├── resources/
│   ├── invitations/         # Invitation template packages and shared library
│   │   ├── _shared/         # components/, lib/, styles/ shared by all themes
│   │   ├── themes/          # adat/, elegant/, floral/, minimalist/ (one folder per theme)
│   │   ├── library-history/ # Archived template history
│   │   └── README.md
│   ├── js/                  # app.js, renderer/, runtime/, build/ (Node build scripts)
│   └── views/               # Blade templates (pages, admin/, components/, errors/)
├── routes/                  # web.php, api.php, console.php
├── storage/                 # app/ (private uploads), framework/ (cache, sessions), logs/, screenshots/
├── tasks/                   # Task notes
├── tests/                   # Node test suites (*.test.mjs, *.browser.mjs) and Feature/ (PHP)
├── vendor/                  # Composer dependencies (generated)
├── node_modules/            # npm dependencies (generated)
├── assets/                  # Source design assets
├── vite.config.js           # Vite build config
├── phpunit.xml, phpunit.mysql.xml  # PHPUnit configs
├── playwright.config.js     # Playwright config
├── package.json             # Node scripts and dependencies
└── composer.json            # PHP dependencies
```

## Directory Purposes

**`app/Http/Controllers/`:**
- Purpose: One controller per feature area.
- Contains: `CatalogController`, `OrderController`, `PaymentController`, `DemoPaymentController`, `InvitationController`, `InvitationGuestController`, `GuestResponseController`, `CustomerReviewController`, `AccountController`, `AuthController`, `GoogleAuthController`, `AdminController`, `AdminAuthController`, `AdminNotificationController`, `AdminPaymentController`, `AdminThemeController`, `WorkspaceThemeController`, `TemplateAssetController`, `BundledInvitationController`, `AuthPageImageController`, `MusicTrackController`, `InvitationThemeApiController`, plus the abstract base `Controller.php`.
- Key files: `app/Http/Controllers/InvitationController.php` (editor and public invitation), `app/Http/Controllers/PaymentController.php`, `app/Http/Controllers/AdminController.php`.

**`app/Services/`:**
- Purpose: All non-trivial domain logic. Flat directory, no subfolders.
- Contains: Invitation editor, presentation and renderers, template packages, payments, admin read models, file and media helpers.
- Key files: `app/Services/InvitationPresentation.php`, `app/Services/InvitationEditorWorkspace.php`, `app/Services/MasterTemplatePackage.php`, `app/Services/MidtransGateway.php`, `app/Services/ReactInvitationRenderer.php`.

**`app/Models/`:**
- Purpose: Eloquent models with casts and relationships.
- Contains: `Order.php`, `Invitation.php`, `Theme.php`, `Plan.php`, `User.php`, `GuestResponse.php`, `PaymentConfirmation.php`, `CustomerReview.php`, `MusicTrack.php`, `SiteSetting.php`.

**`resources/views/`:**
- Purpose: Blade page templates.
- Contains: Top-level pages (`home.blade.php`, `catalog.blade.php`, `checkout.blade.php`, `dashboard.blade.php`, `editor.blade.php`, `invitation.blade.php`, `react-invitation.blade.php`, `bundled-invitation.blade.php`, `native-invitation-desktop.blade.php`, `order.blade.php`, `receipt.blade.php`, `payment-demo.blade.php`, `auth.blade.php`, `account.blade.php`), `admin/` (console pages, `admin/sections/` and `admin/partials/` for fragments), `components/` (57 reusable components), `errors/`.
- Key files: `resources/views/components/admin-layout.blade.php`, `resources/views/components/customer-workspace.blade.php`.

**`resources/views/components/`:**
- Purpose: Reusable Blade components.
- Naming: kebab-case file names. Per-theme opening scenes are named `<theme-prefix>-opening-scene.blade.php` (for example `adat-opening-scene.blade.php`, `celeste-opening-scene.blade.php`, `emerald-opening-scene.blade.php`).
- Admin components use the `admin-` prefix (`admin-content-field.blade.php`, `admin-pagination.blade.php`).

**`resources/invitations/themes/`:**
- Purpose: Invitation template packages, grouped by style family.
- Layout per theme: `<family>/<theme-slug>/` containing `src/components/sections/`, `src/components/shared/`, `src/lib/`, `public/images/`, `assets/`, and sometimes `assets/source/`.
- Families present: `adat/` (dayak, insang-kencana, melayu, prada-melati, serambi-kencana, sagara-pasundan, warm-narrative, and others), `elegant/` (twilight-castle, bleu-vow-scroll, cherie-rouge-scroll, and others), `floral/` (soft-bloom, pavilion-romance, jardin-reverie-scroll, roseraie-scroll, and others), `minimalist/` (noir-vow, vellum-vow-scroll, lumiere-note-scroll, forma-vow-scroll, aurea-vow-scroll, and others).
- Shared code: `resources/invitations/_shared/` (`components/`, `lib/`, `styles/`). Import shared modules from a theme with a relative path to `_shared/lib/...`, for example `useInvitationReducedMotion.ts`, `master-motion.mjs`, `calendar-date.ts`.

**`resources/js/`:**
- `app.js`: Vite entry for the Laravel app.
- `renderer/`: React renderers (`bundled-renderer.tsx`, `source-template.tsx`, `floral-template.tsx`, `renderer-navigation.ts`, `renderer-local-assets.ts`).
- `runtime/`: Runtime loader and supervisor (`rimba-runtime.mjs`, `runtime-supervisor.mjs`, `original-preview-runtime.mjs`).
- `build/`: Node build scripts (`build-renderers.mjs`, `build-auth.mjs`, `build-catalog-thumbnail.mjs`, `build-brand-icons.mjs`, `build-noir-renderer.mjs`, `build-preview-phone-asset.mjs`, `build-catalog-cover.mjs`, `invitation-copy-registry.mjs`) with its own `package.json`.
- `build/node_modules/` is generated; do not edit.

**`routes/`:**
- `web.php`: All browser routes (142 lines). Groups: `guest:web`, `auth:web`, `auth:web` + `verified`, public invitation routes, `EnsureAdminAuthenticated` admin group under `/admin`.
- `api.php`: `api/v1` prefix, two invitation endpoints.
- `console.php`: Artisan closures and schedule definitions.

**`database/migrations/`:**
- Purpose: Schema history. Framework tables (`0001_01_01_*`) followed by domain tables dated 2026-10 to 2026-11.
- Naming: `YYYY_MM_DD_HHMMSS_<action>_<table>.php`, for example `2026_11_26_084617_add_guest_list_to_invitations_table.php`.

**`tests/`:**
- Purpose: Mostly Node-based tests (`*.test.mjs`) for renderers, editor behavior, and motion; `*.browser.mjs` for Playwright browser checks; `*.integration.mjs` for runtime tests. `tests/Feature/` holds PHPUnit feature tests (123 files).
- Naming: `<feature-or-theme>-<aspect>.test.mjs`, for example `catalog-navigation.test.mjs`, `cherie-rouge-renderer.test.mjs`, `customer-editor.test.mjs`.
- Commands: `npm test` runs Node tests, `npm run test:runtime` runs integration tests.

**`storage/`:**
- `app/`: Private files (`PrivateFilePath` writes to the `local` disk). Not web-accessible.
- `framework/`: Cache, sessions, views, compiled files.
- `logs/`: Application logs.
- `screenshots/`: Generated screenshots.

**`public/`:**
- Web root. Contains built Vite output and public assets. Do not hand-edit build output.

**`docs/`:**
- Project docs and `e2e-pembelian-2026-12-08/` screenshots from an end-to-end purchase run.

## Key File Locations

**Entry Points:**
- `public/index.php`: Laravel HTTP front controller.
- `artisan`: Console entry.
- `bootstrap/app.php`: Application configuration (routing, middleware, exception rendering).
- `routes/web.php`: Browser route map.
- `resources/js/app.js`: Frontend Vite entry.

**Configuration:**
- `config/rimba.php`: Application-specific settings.
- `config/better_auth.php`: Better Auth bridge settings.
- `config/services.php`: Third-party services (Midtrans, Google).
- `vite.config.js`: Vite and Laravel plugin setup.
- `phpunit.xml`: PHPUnit config. `playwright.config.js`: Playwright config.
- `.env.example`: Environment template. Do not read `.env`.

**Core Logic:**
- `app/Services/InvitationPresentation.php`: Invitation view model.
- `app/Services/InvitationEditorWorkspace.php`: Editor data and post-change flow.
- `app/Services/ReactInvitationRenderer.php`: Renderer selection.
- `app/Services/MidtransGateway.php`: Payment gateway.
- `app/Providers/AppServiceProvider.php`: Rate limiters and boot logic.

**Testing:**
- `tests/Feature/`: PHPUnit feature tests.
- `tests/*.test.mjs`: Node tests for renderers and frontend logic.
- `tests/*.browser.mjs`: Playwright browser tests.
- `playwright-report/`, `test-results/`: Generated test output.

## Naming Conventions

**Files:**
- PHP classes: PascalCase, matching the class name (`InvitationEditorWorkspace.php`).
- Blade views: kebab-case (`customer-workspace.blade.php`, `admin-theme-delete.blade.php`).
- Theme folders and slugs: kebab-case (`insang-kencana`, `noir-vow`, `twilight-castle`).
- React/TS modules: kebab-case for files in `resources/js/renderer/` and `resources/invitations/_shared/lib/` (`useRimbaRenderer.ts`, `master-motion.mjs`). Hooks use `use` prefix in camelCase.
- Tests: kebab-case with a suffix: `.test.mjs`, `.browser.mjs`, `.integration.mjs`, PHPUnit `*Test.php`.
- Migrations: timestamp prefix plus snake_case action.

**Directories:**
- PHP directories: PascalCase (`Http/Controllers`, `Observers`).
- Frontend and theme directories: kebab-case or lowercase (`resources/invitations/themes/adat/`, `components/sections`).

**Routes:**
- Named routes use dot-separated names matching the area: `admin.themes.edit`, `orders.pay`, `invitations.publish`, `api.v1.invitations.show`.

## Where to Add New Code

**New customer feature (page + logic):**
- Route: `routes/web.php` inside the appropriate group (`auth:web`, `verified`).
- Controller: `app/Http/Controllers/<Feature>Controller.php`.
- Validation: `app/Http/Requests/<Action><Feature>Request.php`.
- Logic: `app/Services/<Feature>.php` (flat, no subfolder).
- View: `resources/views/<feature>.blade.php`; reusable parts in `resources/views/components/`.
- Tests: `tests/Feature/<Feature>Test.php`. Frontend tests: `tests/<feature>.test.mjs`.

**New admin section:**
- Add a case to `AdminController::index` (routed by `/admin/{section}`), or a dedicated controller under `app/Http/Controllers/Admin*.php`.
- Views in `resources/views/admin/` and `resources/views/admin/sections/`.
- Routes go in the `EnsureAdminAuthenticated` group in `routes/web.php`.

**New invitation template (theme):**
- Source: `resources/invitations/themes/<family>/<theme-slug>/` with `src/components/sections/`, `src/components/shared/`, `public/images/`.
- Shared helpers: `resources/invitations/_shared/lib/`, `_shared/components/`.
- Register in the database via `database/seeders/CatalogSeeder.php` or the admin theme importer (`AdminThemeController::import`, `app/Services/ImportedTemplateRenderer.php`).
- Renderer tests: `tests/<theme-slug>-renderer.test.mjs` (follow `cherie-rouge-renderer.test.mjs`).

**New model:**
- Model: `app/Models/<Name>.php`. Migration: `database/migrations/<timestamp>_create_<table>_table.php`. Factory: `database/factories/<Name>Factory.php`. Seeder entries in `database/seeders/`.

**New Service:**
- Implementation: `app/Services/<Name>.php`. Inject via constructor. Keep the flat layout.

**New Form Request:**
- `app/Http/Requests/<Name>Request.php`. Custom rules go in `app/Rules/`.

**New Artisan command:**
- `app/Console/Commands/<Name>.php`. Use `php artisan make:command` (see `CLAUDE.md`).

**New API endpoint:**
- `routes/api.php` under `api/v1`, controller in `app/Http/Controllers/`, JSON resource in `app/Http/Resources/`.

**New frontend renderer helper:**
- Shared: `resources/invitations/_shared/lib/<name>.ts` or `.mjs`. Renderer-only: `resources/js/renderer/`.

**Utilities:**
- Shared PHP helpers: `app/Services/` (there is no `app/Support/`; do not create a new base folder without approval, per `CLAUDE.md`).
- Shared frontend helpers: `resources/invitations/_shared/lib/`.

## Special Directories

**`vendor/`:**
- Purpose: Composer dependencies. Generated: Yes. Committed: No.

**`node_modules/`:**
- Purpose: npm dependencies. Generated: Yes. Committed: No.

**`storage/app/`:**
- Purpose: Private uploads (payment proofs, invitation media). Generated: Yes at runtime. Committed: No.

**`public/`:**
- Purpose: Web root and built assets (`public/build` from Vite). Generated: Partly. Committed: Partly (check `.gitignore`).

**`resources/invitations/themes/*/*/assets/generated/`:**
- Purpose: Generated theme assets (for example `dayak/assets/generated`, `jardin-reverie-scroll/assets/generated`). Generated: Yes. Committed: Yes.

**`resources/invitations/themes/*/*/assets/source/`:**
- Purpose: Source artwork used to derive `public/images`. Generated: No. Committed: Yes.

**`.planning/`:**
- Purpose: GSD planning documents, including this `codebase/` map. Generated: Yes. Committed: Per project policy.

---

*Structure analysis: 2026-12-16*
