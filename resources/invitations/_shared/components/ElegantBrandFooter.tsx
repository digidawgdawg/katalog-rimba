import RimbaLogo from "./RimbaLogo";

/** Twilight-style branding in document flow, with ink following the theme's accent contrast. */
export default function ElegantBrandFooter({ locale = "id" }: { locale?: "id" | "en" }) {
  return <footer className="elegant-brand-footer" lang={locale} aria-label="Rimba Digital">
    <RimbaLogo size={38} className="elegant-brand-logo" />
  </footer>;
}
