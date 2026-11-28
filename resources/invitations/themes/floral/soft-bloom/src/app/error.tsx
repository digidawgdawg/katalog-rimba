"use client";

export default function InvitationError({ reset }: { reset: () => void }) {
  return <main style={{ minHeight: "100svh", display: "grid", placeContent: "center", padding: "32px", textAlign: "center", background: "var(--bg)", color: "var(--text)" }}><h1>Undangan belum dapat ditampilkan</h1><p>Silakan coba kembali beberapa saat lagi atau hubungi pemilik undangan.</p><button type="button" onClick={reset}>Coba lagi</button></main>;
}
