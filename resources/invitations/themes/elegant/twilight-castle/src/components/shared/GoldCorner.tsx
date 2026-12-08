import { GoldFiligree } from "./RoyalOrnaments";

// Ornamen sudut emas. Filigri digambar untuk sudut kiri-atas; sudut lain
// dicermin via transform. Gerak masuknya memakai properti `translate`
// (independen dari transform cermin), jadi tiap sudut meluncur dari arahnya
// sendiri; dijalankan oleh [data-tw-decor] milik SectionCastleDecor.
const TRANSFORMS: Record<string, string> = {
  tl: "none",
  tr: "scaleX(-1)",
  bl: "scaleY(-1)",
  br: "scale(-1, -1)",
};
const POS: Record<string, React.CSSProperties> = {
  tl: { top: 0, left: 0 },
  tr: { top: 0, right: 0 },
  bl: { bottom: 0, left: 0 },
  br: { bottom: 0, right: 0 },
};

export default function GoldCorner({
  corner = "tl",
  size = "clamp(84px, 24vw, 150px)",
}: {
  corner?: "tl" | "tr" | "bl" | "br";
  size?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`tw-enter tw-enter-corner tw-corner-${corner}`}
      style={{ position: "absolute", width: size, pointerEvents: "none", zIndex: 1, color: "var(--gold-light)", opacity: 0.85, ...POS[corner] }}
    >
      <div style={{ transform: TRANSFORMS[corner] }}><GoldFiligree /></div>
    </div>
  );
}
