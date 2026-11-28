const LOCAL = process.env.NEXT_PUBLIC_RENDERER_BASE ?? "";

/** Small watercolor corners sit on the paper margin, outside the media surface. */
export default function BotanicalCorners() {
  return <span className="warm-botanical-corners" aria-hidden="true">
    <img className="corner-first" src={`${LOCAL}/images/motion/gallery-sakura-corner.webp`} alt="" loading="lazy" decoding="async" />
    <img className="corner-last" src={`${LOCAL}/images/motion/gallery-sakura-corner.webp`} alt="" loading="lazy" decoding="async" />
  </span>;
}
