---
last_mapped_commit: 23dc1c6e0fb9cf75b70ab69c944067a01457cf85
last_mapped_at: 2026-12-16
---
<!-- refreshed: 2026-12-16 -->
# Architecture

**Analysis Date:** 2026-12-16

## System Overview

```text
┌──────────────────────────────────────────────────────────────────────┐
│                     Browser (Blade + React islands)                   │
│  customer pages, admin console, public invitations, catalog           │
└───────────┬──────────────────────────┬───────────────────────────────┘
            │ HTTP (web)               │ HTTP (api/v1, JSON)
            ▼                          ▼
┌──────────────────────────────┐  ┌─────────────────────────────────────┐
│ Routing + Middleware          │  │ API controllers                      │
│ `routes/web.php`             │  │ `routes/api.php`                     │
│ `bootstrap/app.php`          │  │ `InvitationThemeApiController`       │
└───────────┬──────────────────┘  └───────────┬─────────────────────────┘
            ▼                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Controllers `app/Http/Controllers/`  + Form Requests `app/Http/Requests/` │
│  (thin orchestration; delegate to services; Gate/Policy authorization)│
└───────────┬──────────────────────────────────────────┬───────────────┘
            ▼                                          ▼
┌───────────────────────────────────┐   ┌──────────────────────────────────┐
│ Services `app/Services/`          │   │ Auth `app/Auth/`                 │
│ rendering, presentation, payments,│   │ Better Auth bridge, customer     │
│ template packages, uploads        │   │ user provider, admin TOTP        │
└───────────┬───────────────────────┘   └──────────────────────────────────┘
            ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Eloquent models `app/Models/` + Observers `app/Observers/`           │
│ MariaDB (migrations `database/migrations/`)                          │
└──────────────────────────────────────────────────────────────────────┘
            │ filesystem / external
            ▼
┌──────────────────────────────────────────────────────────────────────┐
│ `resources/invitations/themes/` (template packages, source + public) │
│ `storage/app/` (private uploads), `public/` (built assets)          │
│ External: Midtrans (`MidtransGateway`), Google OAuth, Better Auth    │
└──────────────────────────────────────────────────────────────────────┘
```

## Pattern Overview

**Overall:** Laravel 12 monolith (PHP 8.4) with a service layer. Server-rendered Blade pages, with React/TypeScript renderers for invitation templates built by Vite and the Node build scripts in `resources/js/build/`.

**Key Characteristics:**
- Controllers are kept thin. Business logic lives in single-purpose service classes under `app/Services/` (for example `InvitationEditorWorkspace`, `InvitationPresentation`, `MidtransGateway`).
- Authorization goes through policies (`app/Policies/InvitationPolicy.php`, `app/Policies/OrderPolicy.php`) called with `Gate::authorize(...)` inside controllers.
- Two authentication guards: `web` for customers (`app/Auth/CustomerUserProvider.php`) and a separate admin session (`app/Http/Middleware/EnsureAdminAuthenticated.php`, `app/Http/Controllers/AdminAuthController.php`).
- Invitation templates are pluggable "theme packages" (`app/Services/TemplatePackage.php`, `app/Services/MasterTemplatePackage.php`, `app/Services/ImportedTemplateRenderer.php`, `app/Services/BundledInvitationRenderer.php`) rendered either as bundled React renderers or via the native Blade shell `resources/views/invitation.blade.php`.
- Model-level side effects are handled through observers (`app/Models/Invitation.php` is `#[ObservedBy(InvitationObserver::class)]`; `app/Observers/OrderObserver.php`).
- Rate limiting is declared per route group using named limiters registered in `app/Providers/AppServiceProvider.php` (for example `login`, `admin-login`, `uploads`, `invitation-rsvp`, `invitation-api`).

## Layers

**HTTP Entry and Middleware:**
- Purpose: Route dispatch, security headers, session hygiene, locale, admin read-only sessions.
- Location: `bootstrap/app.php`, `routes/web.php`, `routes/api.php`, `app/Http/Middleware/`
- Contains: `SecurityHeaders`, `EnsureSessionIsCurrent`, `ReadOnlyAdminSession`, `SetSiteLocale`, `EnsureAdminAuthenticated`
- Depends on: Laravel framework, `config/` values
- Used by: All HTTP requests

**Controllers:**
- Purpose: Accept request, authorize, validate, call services, return view/redirect/JSON.
- Location: `app/Http/Controllers/`
- Contains: `CatalogController`, `OrderController`, `PaymentController`, `InvitationController`, `InvitationGuestController`, `GuestResponseController`, `AdminController`, `AdminThemeController`, `AdminPaymentController`, `WorkspaceThemeController`, `TemplateAssetController`, `BundledInvitationController`, `DemoPaymentController`, `InvitationThemeApiController` and others.
- Depends on: Services, Models, Form Requests, Policies
- Used by: Routes

**Form Requests:**
- Purpose: Declarative validation and custom messages (Indonesian copy).
- Location: `app/Http/Requests/` (`CheckoutRequest`, `UpdateInvitationRequest`, `StorePaymentConfirmationRequest`, `StoreGuestResponseRequest`, `StoreCustomerReviewRequest`, `UpdateAccountProfileRequest`, `UpdateAccountPasswordRequest`)
- Custom rules: `app/Rules/` (`PasswordInput`, `TrustedHttpsUrl`, `YouTubeVideoUrl`)

**Services:**
- Purpose: Domain logic, rendering, payments, file handling. 37 classes.
- Location: `app/Services/`
- Groups:
  - Invitation editing: `InvitationEditorWorkspace`, `InvitationEditorNavigation`, `InvitationEditorHelp`, `InvitationTextOverrides`, `InvitationSectionVisibility`, `InvitationReadiness`, `InvitationAppearance`, `InvitationAssetVersion`
  - Invitation rendering: `InvitationPresentation`, `InvitationTemplateContent`, `InvitationThemeConfig`, `ReactInvitationRenderer`, `BundledInvitationRenderer`, `ImportedTemplateRenderer`, `RsvpVisitor`
  - Template packages: `TemplatePackage`, `MasterTemplatePackage`, `WorkspaceThemeCatalog`, `ThemeThumbnail`, `ThemeDeletion`, `TemplateDeletionRegistry`, `CatalogPreviewProfile`, `PackageCatalog`
  - Payments: `MidtransGateway`, `ManualTransferPayments`, `DemoPayments`
  - Admin read models: `AdminOrderInbox`, `AdminOrderFeed`, `AdminCustomerActivities`, `AdminThemeNavigation`
  - Media and files: `PrivateFilePath`, `PhotoMetadata`, `UploadLimits`, `AuthPageImage`, `HomepageHeroImage`, `InstagramProfile`
- Depends on: Models, filesystem, `config/rimba.php`, HTTP client for Midtrans
- Used by: Controllers, console commands

**Models and Observers:**
- Purpose: Persistence and domain state.
- Location: `app/Models/` (`Order`, `Invitation`, `Theme`, `Plan`, `User`, `GuestResponse`, `PaymentConfirmation`, `CustomerReview`, `MusicTrack`, `SiteSetting`), `app/Observers/` (`InvitationObserver`, `OrderObserver`)
- Notifications: `app/Notifications/` (`AdminOrderActivity`, `AdminCustomerActivity`, `PasswordChanged`)

**Auth Bridge:**
- Purpose: Integrate Better Auth (Node-side auth server) with Laravel sessions and users.
- Location: `app/Auth/` (`BetterAuthService`, `BetterAuthStore`, `BetterAuthUnavailable`, `CustomerUserProvider`, `AdminTotp`), `config/better_auth.php`, `config/auth.php`
- Console: `app/Console/Commands/ConfigureAdminTotp.php`, `app/Console/Commands/CreateAdmin.php`

**Frontend (Blade + React):**
- Purpose: Customer and admin UI, invitation renderers.
- Location: `resources/views/` (Blade), `resources/views/components/` (57 Blade components, including per-theme opening scenes such as `adat-opening-scene.blade.php`), `resources/js/` (`app.js`, `renderer/`, `runtime/`, `build/`), `resources/invitations/` (theme sources)
- Build: `vite.config.js`, `package.json` scripts `build`, `build:renderers`, `build:auth`

## Data Flow

### Primary Request Path (customer checkout and payment)

1. Route `POST /checkout` (`routes/web.php`, middleware `auth:web`, `verified`, throttle `10,1`) dispatches to `OrderController::store`.
2. `app/Http/Requests/CheckoutRequest.php` validates input; `Gate`/`OrderPolicy` authorizes.
3. An `Order` is persisted (`app/Models/Order.php`); `OrderObserver` runs side effects.
4. Payment flows through `PaymentController` (`/orders/{order:reference}/pay`) which delegates to `MidtransGateway::charge()` (`app/Services/MidtransGateway.php`) or to `ManualTransferPayments` for bank transfer with proof upload (`/payment-confirmation`).
5. Midtrans webhook `POST /payments/midtrans` (excluded from CSRF in `bootstrap/app.php`) calls `PaymentController::webhook`, which updates order status through `MidtransGateway::synchronize()`.

### Invitation Render Path (public guest view)

1. `GET /u/{invitation:slug}` (`routes/web.php`) → `InvitationController::show`.
2. `InvitationPresentation` (`app/Services/InvitationPresentation.php`) builds the view model, using `InvitationTemplateContent` and `InvitationThemeConfig`.
3. Renderer selection: `ReactInvitationRenderer::origin()` and `::present()` decide between a bundled renderer (`BundledInvitationRenderer`, route `/renderers/{key}`), a master template package (`MasterTemplatePackage`), or an imported template (`ImportedTemplateRenderer`). Output is `resources/views/invitation.blade.php`, `react-invitation.blade.php`, or `bundled-invitation.blade.php`.
4. Assets are served through `TemplateAssetController` (`/desain/{theme}/{filename}`) or `WorkspaceThemeController` (`/tema/{key}/...`), with versioning from `InvitationAssetVersion`.
5. RSVP: `POST /u/{invitation:slug}/rsvp` → `GuestResponseController::store` using `StoreGuestResponseRequest` and `RsvpVisitor`.

### Customer Editing Path

1. `GET /invitations/{invitation}/edit` → `InvitationController::edit` → `InvitationEditorWorkspace::data()` returns the editor view `resources/views/editor.blade.php`.
2. Live preview: `POST /invitations/{invitation}/preview` (throttle `120,1`) → `InvitationController::previewChanges`.
3. Save: `PUT /invitations/{invitation}` → `UpdateInvitationRequest` → service updates → redirect with flash via `InvitationEditorWorkspace::afterChange()`.
4. Publish: `POST /invitations/{invitation}/publish` runs `InvitationReadiness` checks.

### Admin Path

1. Admin login is separate: `/admin/login` (`AdminAuthController`, optional TOTP via `AdminTotp`).
2. All `/admin/*` routes sit behind `EnsureAdminAuthenticated` (`routes/web.php`, line ~106).
3. `AdminController::index` handles `/admin/{section}` for section pages; read models come from `AdminOrderInbox`, `AdminOrderFeed`, `AdminCustomerActivities`.
4. Notifications are polled at `/admin/notifications/feed` (`AdminNotificationController`).

**State Management:**
- Server state: database rows plus Laravel session (`config/session.php`). Cache store per `config/cache.php`.
- Admin sessions are read-only in some contexts (`ReadOnlyAdminSession` middleware, prepended in `bootstrap/app.php`).
- Client state: React islands in `resources/js/renderer/` and `resources/js/runtime/` manage invitation runtime state; `resources/invitations/_shared/lib/useInvitationReducedMotion.ts` and related hooks handle motion preferences.

## Key Abstractions

**Theme (template):**
- Purpose: A purchasable invitation design, stored as a `Theme` row plus a filesystem package.
- Examples: `app/Models/Theme.php`, `resources/invitations/themes/{adat,elegant,floral,minimalist}/<slug>/`
- Pattern: Each theme folder has `src/` (React source with `components/sections`, `components/shared`, `lib`), `public/images`, `assets/`, and a `renderer` build output. Manifest-driven via `TemplatePackage`.

**Invitation:**
- Purpose: A customer's wedding invitation, linked to an `Order`, a `Theme`, and a `User`.
- Examples: `app/Models/Invitation.php`, `app/Policies/InvitationPolicy.php`, `app/Observers/InvitationObserver.php`
- Pattern: Lifecycle states (draft, published, expired) via helpers `isExpired()`, `isPublic()`, `acceptsRsvp()`.

**Order / Payment:**
- Purpose: Purchase and payment state machine.
- Examples: `app/Models/Order.php` (`isPaid()`, `allowsInvitationAccess()`, `isManualTransfer()`), `app/Models/PaymentConfirmation.php`, `app/Services/MidtransGateway.php`, `app/Services/ManualTransferPayments.php`
- Pattern: Payment provider adapters are selected per order (`payment_type`, `payment_bank`). Demo payments use `app/Services/DemoPayments.php` and `DemoPaymentController`.

**Renderer:**
- Purpose: Turn theme plus invitation data into HTML/JS output.
- Examples: `app/Services/ReactInvitationRenderer.php`, `app/Services/BundledInvitationRenderer.php`, `resources/js/renderer/bundled-renderer.tsx`, `resources/js/renderer/source-template.tsx`
- Pattern: Build-time compile via `resources/js/build/build-renderers.mjs`; runtime loads through `resources/js/runtime/rimba-runtime.mjs` and `runtime-supervisor.mjs`.

## Entry Points

**Web routes:**
- Location: `routes/web.php` (142 lines), registered in `bootstrap/app.php` with health check `/up`.
- Triggers: Browser HTTP requests.
- Responsibilities: Public catalog, auth, customer dashboard, checkout, invitation editor, public invitations, admin console.

**API routes:**
- Location: `routes/api.php`, prefix `api/v1`, names `api.v1.*`.
- Triggers: External clients reading an invitation or submitting RSVP.
- Responsibilities: `GET /api/v1/invitations/{slug}`, `POST /api/v1/invitations/{slug}/rsvp`.

**Console:**
- Location: `routes/console.php`, commands in `app/Console/Commands/` (`CacheThemeThumbnails`, `ConfigureAdminTotp`, `CreateAdmin`, `RuntimeConfig`, `SyncWorkspaceThemes`).
- Triggers: `php artisan <command>`.

**Vite / Node entry:**
- Location: `resources/js/app.js` (Vite input), `resources/js/build/*.mjs` (renderer, auth, thumbnail, icon builds).

## Architectural Constraints

- **Threading:** PHP request-per-process model. Long-running renderer work is offloaded to Node build scripts and the runtime supervisor (`resources/js/runtime/runtime-supervisor.mjs`), not to PHP threads.
- **Global state:** `app/Providers/AppServiceProvider.php` registers rate limiters and view composers at boot. `config/rimba.php` holds app-wide settings read via `config()`.
- **CSRF exception:** Only `payments/midtrans` is excluded from `preventRequestForgery` (`bootstrap/app.php`). Any new webhook needs the same explicit exemption.
- **Cookie exception:** `CatalogController::CATALOG_DENSITY_COOKIE` is excluded from encryption (`bootstrap/app.php`).
- **Trusted hosts:** Restricted to the `APP_URL` host in `bootstrap/app.php`.
- **Private files:** Uploaded proofs and invitation media go through `PrivateFilePath` on the `local` disk, not `public/`.
- **Circular imports:** Not detected at the PHP namespace level. Watch `ReactInvitationRenderer` <-> `MasterTemplatePackage` <-> `WorkspaceThemeCatalog`, which call each other through the container.

## Anti-Patterns

### Services resolved through `app()` inside other services

**What happens:** Some services call `app(BundledInvitationRenderer::class)` or `app(MasterTemplatePackage::class)` directly (for example in `app/Services/ReactInvitationRenderer.php` lines ~17-21).
**Why it's wrong:** Hides dependencies, makes tests need the container, and makes the renderer selection path hard to follow.
**Do this instead:** Inject the dependency through the constructor, as `ReactInvitationRenderer` already does for `InvitationThemeConfig`, `WorkspaceThemeCatalog`, and `InvitationAppearance`.

### Large controllers with inline validation messages

**What happens:** `app/Http/Controllers/InvitationController.php::updateTemplate()` calls `$request->validate()` inline with custom messages, while `UpdateInvitationRequest` exists for the update path.
**Why it's wrong:** Validation rules are split across two places, which makes it easy to drift.
**Do this instead:** Put new validation in a Form Request under `app/Http/Requests/`, following the existing pattern in `StoreGuestResponseRequest`.

## Error Handling

**Strategy:** Laravel exception handler configured in `bootstrap/app.php`. Validation failures redirect back with errors. JSON is returned for `api/*` or `expectsJson()`.

**Patterns:**
- `PostTooLargeException` is rendered with `resources/views/errors/413.blade.php` and a return URL (`bootstrap/app.php`).
- Authentication outages raise `app/Auth/BetterAuthUnavailable.php`.
- Payment failures are recorded on the order and surfaced through `app/Services/MidtransGateway.php` and `OrderController` flash messages.
- `SecurityHeaders::apply()` runs on every exception response (`bootstrap/app.php`).

## Cross-Cutting Concerns

**Logging:** Laravel `Log` facade, channels configured in `config/logging.php`. Payment and auth events are logged from services and `AppServiceProvider` listeners on `Login`, `Logout`, `Failed`, and `PasswordReset`.
**Validation:** Form Requests in `app/Http/Requests/`, custom rules in `app/Rules/`.
**Authentication:** Customer guard `web` with Better Auth bridge (`app/Auth/BetterAuthService.php`) plus Google OAuth (`GoogleAuthController`). Admin guard with optional TOTP (`app/Auth/AdminTotp.php`).
**Authorization:** Policies in `app/Policies/`, `Gate::authorize()` in controllers, `EnsureAdminAuthenticated` for admin routes.
**Rate limiting:** Named limiters in `app/Providers/AppServiceProvider.php`, applied with `->middleware('throttle:...')` in routes.

---

*Architecture analysis: 2026-12-16*
