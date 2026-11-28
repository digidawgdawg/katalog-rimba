import { asset } from "@/lib/assets";

export function KencanaCorners() {
  return <div className="ik-corners" aria-hidden="true">
    <img src={asset("kencana-corner-v2.webp")} width={800} height={785} alt="" loading="lazy" decoding="async" draggable={false} />
    <img src={asset("kencana-corner-v2.webp")} width={800} height={785} alt="" loading="lazy" decoding="async" draggable={false} />
  </div>;
}
export function KencanaBand() {
  return <img className="ik-tenun-band" src={asset("kencana-band-v2.webp")} width={1100} height={149} alt="" aria-hidden="true" loading="lazy" decoding="async" draggable={false} />;
}
export function KencanaFabric() {
  return <img className="ik-fabric" src={asset("kencana-fabric-v2.webp")} width={700} height={846} alt="" aria-hidden="true" loading="lazy" decoding="async" draggable={false} />;
}
