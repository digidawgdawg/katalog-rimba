import { Dove, DoveFlock, Floral, Gebyok, Gunungan, HeritageArt, Kupu, Mountains, Particles, Pepohonan } from "./Ornaments";

/** Cover scene, after the camera has passed the gateway: its carved crown still frames the sky,
 *  three doves cross it as the gateway fades,
 *  pale trees part to either side of a joglo in morning mist under a ceplok batik veil,
 *  gold gunungan and a rose bed at its foot, drifting motes, a dove and a butterfly. */
export default function HeritageScene({className='',eager=false}:{className?:string;eager?:boolean}){
  return <div className={`jg-heritage-scene ${className}`} data-jg-ambient aria-hidden="true">
    <Mountains className="jg-scene-mountains"/>
    <span className="jg-scene-veil"/>
    <span className="jg-scene-mist"/>
    <Pepohonan side="left" className="jg-scene-trees"/>
    <Pepohonan side="right" className="jg-scene-trees"/>
    <span className="jg-scene-house"><HeritageArt kind="joglo" className="jg-scene-joglo" eager={eager}/></span>
    <Gunungan className="jg-scene-gunungan jg-scene-gunungan-left"/>
    <Gunungan className="jg-scene-gunungan jg-scene-gunungan-right"/>
    <Floral className="jg-scene-floral"/>
    <Gebyok className="jg-scene-gebyok"/>
    <Particles className="jg-scene-particles"/>
    <Dove className="jg-scene-dove"/>
    <span className="jg-scene-flock"><DoveFlock className="jg-flock-dove"/></span>
    <Kupu className="jg-scene-kupu jg-scene-kupu-one"/>
  </div>;
}
