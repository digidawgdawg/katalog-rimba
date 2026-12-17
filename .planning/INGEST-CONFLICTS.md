## Conflict Detection Report

Mode: new. Documents classified: 21 (2 ADR, 5 SPEC, 14 DOC, 0 PRD, 0 UNKNOWN). Precedence: ADR > SPEC > PRD > DOC. Locked ADRs in set: 1 (ADR-002), so no LOCKED-vs-LOCKED contradiction is possible.

### BLOCKERS (2)

[BLOCKER] Cross-reference cycle between ADR-001 and the customer login audit
  Found: docs/decisions/0001-customer-authentication-library.md lists docs/security/login-pelanggan-2026-11-23.md in its Referensi section, and docs/security/login-pelanggan-2026-11-23.md links back to docs/decisions/0001-customer-authentication-library.md (cycle of length 2).
  Expected: an acyclic cross-reference graph, so synthesis can order the documents.
  → Both documents were excluded from synthesis (not written to decisions.md or context.md). ADR-001 is already superseded by ADR-002 (locked false), so only the audit's content is lost from context.md. These look like benign "see also" back-links. To proceed, remove one of the two back-references (or re-run with --manifest and drop the cross_refs entry), then re-run ingest.

[BLOCKER] Cross-reference cycle between the Better Auth guide and the Google login guide
  Found: docs/better-auth.md links to docs/google-login.md (Google section), and docs/google-login.md links back to docs/better-auth.md ("Lihat juga" and the Google-flow note) (cycle of length 2).
  Expected: an acyclic cross-reference graph.
  → Both documents were excluded from synthesis (not written to context.md). Their core decisions are still covered by locked ADR-002 and docs/specs/better-auth.md, which were synthesized. Operational detail only in these guides (Node 22.13+ runtime requirement, BETTER_AUTH_* env variables, Google OAuth client setup and diagnosis) is therefore missing from the intel. To proceed, remove one back-reference or drop it via --manifest, then re-run ingest.

### WARNINGS (5)

[WARNING] Payment method: QRIS via Midtrans (SPEC) versus manual bank transfer (later documents)
  Found: SPEC.md (29 Oktober 2026) states "QRIS dipilih pengguna sebagai satu-satunya metode awal" with Midtrans recommended. docs/security/prelaunch-security-2026-11-28.md states payment at launch is "transfer manual yang diperiksa admin" and Midtrans is optional; docs/e2e-pembelian-2026-12-08/README.md exercises a bank-transfer plus proof-upload plus admin-approval flow; docs/ui/watermelon-faq-06.md mentions manual-transfer instructions. The codebase map (.planning/codebase/ARCHITECTURE.md, INTEGRATIONS.md) shows ManualTransferPayments and a config default payment_method of manual_transfer alongside MidtransGateway.
  Impact: By precedence SPEC wins, so requirements.md keeps REQ-payment-qris as written, but the implemented and documented launch path is manual transfer. The roadmapper could plan QRIS-only work or omit manual-transfer work. SPEC.md also dates from before these changes.
  → Confirm whether manual transfer is a first-class payment method (and QRIS optional) and update SPEC.md or tell us to treat it as stale, before routing.

[WARNING] Admin two-step verification (TOTP): required by SPEC, reported removed by DOCs
  Found: docs/specs/admin-mfa.md requires TOTP plus recovery codes on every admin route, and docs/specs/auth-page-photos.md gates photo replace/reset on an MFA-verified admin session. docs/admin-mfa.md (DOC) says "Fitur autentikator/OTP admin telah dihapus pada 25 November 2026 atas permintaan pemilik"; docs/security/prelaunch-security-2026-11-28.md T1 reports admin login is password-only (the sole failed criterion); docs/security/prelaunch-security-2026-11-25.md carries a header note that OTP was removed after the audit. The codebase (app/Auth/AdminTotp.php, AdminAuthController.php, ConfigureAdminTotp command) still implements TOTP, but it is conditional on `$totp->required()` rather than always enforced.
  Impact: Default precedence (SPEC > DOC) keeps the MFA constraint in constraints.md, flagged DISPUTED. That would override a later owner decision recorded in DOCs, and the code is in between (optional enforcement). Planning could assume or omit mandatory admin MFA, and the auth-page-photos spec depends on it.
  → Decide whether admin MFA is mandatory, optional (production-required only), or removed, then update docs/specs/admin-mfa.md and docs/specs/auth-page-photos.md or the DOCs to match.

[WARNING] Competing variants: homepage section structure (both inside SPEC.md)
  Found: SPEC.md "Tujuan" says the homepage is reduced to "hero, koleksi, paket, ulasan bila tersedia, dan FAQ" and that brand intro, iframe live preview, benefits, process, and closing CTA are removed. SPEC.md "catalog" and "Konten awal" say the order is "Hero, Benefit, Process, Review, Catalog, Package, FAQ, Footer".
  Impact: Synthesis cannot pick without losing intent. Recorded as REQ-home-structure-v1 and REQ-home-structure-v2 in requirements.md.
  → Choose one structure (or split into two requirements) before routing.

[WARNING] Competing variants: homepage hero content and call to action
  Found: (v1) SPEC.md "Konten awal, Hero": one headline, "tidak memakai deskripsi atau tombol tambahan". (v2) SPEC.md "Deskripsi" and "CTA katalog beranda": a description plus a "Jelajahi Katalog" button to /katalog; "Beranda hanya menampilkan judul, deskripsi singkat, dan tombol katalog". (v3) docs/specs/customer-guidance.md (26 November 2026): "Beranda mempunyai tombol Mulai buat undangan".
  Impact: Three different hero acceptance criteria; none can be chosen without losing intent. Recorded as REQ-home-hero-cta-v1, -v2, -v3 in requirements.md.
  → Choose one hero definition (v3 is the latest and reported implemented) or combine explicitly into one requirement before routing.

[WARNING] Competing variants: package section display on mobile and desktop (both inside SPEC.md)
  Found: SPEC.md "Tujuan": "Paket mobile tampil vertikal dengan rincian fitur yang dapat dibuka". SPEC.md "Konten awal": all benefits shown open "tanpa accordion atau batas tiga fitur" so that nothing needs an extra click.
  Impact: Opposite requirements for feature-detail disclosure. Recorded as REQ-home-package-section-v1 and -v2 in requirements.md.
  → Choose one (the later SPEC.md paragraph appears to be the implemented one) before routing.

### INFO (8)

[INFO] Auto-resolved: ADR-002 (locked) supersedes ADR-001 (Fortify)
  Note: docs/decisions/0001-customer-authentication-library.md was superseded by docs/decisions/0002-better-auth.md on 24 November 2026 (ADR-001 locked: false). ADR-002 wins and is written to decisions.md. ADR-001 itself was not synthesized because of the cycle blocker above. docs/security/prelaunch-security-2026-11-24.md T1 still recommends the "Laravel/Fortify" strategy; ADR-002 wins.

[INFO] Auto-resolved: stale statements in the 24 November pre-launch report
  Note: docs/security/prelaunch-security-2026-11-24.md says the Better Auth dependency is not wired in (T4) and that Google PKCE and state expiry are missing (O6). Locked ADR-002, docs/specs/better-auth.md and docs/security/prelaunch-security-2026-11-28.md (X5) describe Better Auth as the active engine and Google with single-use state and PKCE. ADR and SPEC win; the 24 November report is kept in context.md as history.

[INFO] Auto-resolved: framework and tool versions
  Note: SPEC.md and several DOCs cite Laravel 13.39.0, PHP 8.4.15, Node 24.11.1. .planning/codebase/STACK.md records Laravel 13.45.0 installed (PHP 8.4.x). Versions are noted in constraints.md as a SPEC snapshot (29 Oktober 2026); the codebase map is current-state evidence. SPEC.md also still says "Tidak ada repository Git" and status "belum selesai", which are out of date.

[INFO] Auto-resolved: application database engine
  Note: SPEC.md specifies MySQL for the application database. docs/e2e-pembelian-2026-12-08/README.md and .planning/codebase/ARCHITECTURE.md show MariaDB (MySQL-compatible) in local use, with SQLite in-memory for PHPUnit and a separate SQLite store for Better Auth sessions (ADR-002). SPEC wins; no change to constraints.md. Verify MySQL-compatible behavior on the real target before launch, as SPEC.md requires.

[INFO] Auto-resolved: Kisah plan price in test data
  Note: SPEC.md lists Kisah at Rp300.000; the 8 December end-to-end test data records Rp299.000. SPEC wins in requirements.md. Prices are admin-editable per SPEC.md, so the seeded value may simply differ.

[INFO] Auto-resolved: Google login state and button
  Note: SPEC.md (identity) says Google login is disabled via GOOGLE_LOGIN_ENABLED=false "termasuk tombol dan endpoint-nya". docs/ui/customer-auth-library.md and docs/security/prelaunch-security-2026-11-25.md (T7) describe the Google button as visible but disabled while the endpoint refuses requests. SPEC wording is kept in requirements.md (REQ-google-login-flag). Locked ADR-002 and docs/specs/better-auth.md still define how Google sessions are created when the feature is enabled, so there is no direct contradiction.

[INFO] Handling of PRD-like content inside SPEC documents
  Note: No document is classified PRD. SPEC.md and docs/specs/customer-guidance.md contain requirement-style prose (the classifier flagged this). It was extracted into requirements.md with origin SPEC, and technical contracts into constraints.md. If a separate PRD is written later it would rank below these SPECs under the default precedence.

[INFO] Tier-level classification confidence
  Note: Three classifications carried medium confidence (docs/admin-dashboard-design.md, docs/specs/customer-guidance.md, docs/security/prelaunch-security-2026-11-24.md). All three have manifest_override true, so the manifest type was applied as authoritative. No UNKNOWN or low-confidence classification exists.
