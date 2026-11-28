"use client";

import { Component, type ReactNode } from "react";
import FailureReport from "./FailureReport";

export function InvitationFailure({ reset, whatsapp }: { reset: () => void; whatsapp?: string }) {
  return <main className="warm-invitation-failure">
    <h1>Undangan gagal ditampilkan</h1>
    <p>Silakan coba lagi. Jika masih gagal, salin laporan untuk developer.</p>
    <button className="btn-warm" type="button" onClick={reset}>Coba lagi</button>
    <FailureReport section="undangan" kind="render" whatsapp={whatsapp} />
  </main>;
}

/** The bundled renderer also needs a boundary; Next's error route is not mounted there. */
export default class InvitationBoundary extends Component<{ children: ReactNode; whatsapp?: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <InvitationFailure whatsapp={this.props.whatsapp} reset={() => this.setState({ failed: false })} /> : this.props.children;
  }
}
