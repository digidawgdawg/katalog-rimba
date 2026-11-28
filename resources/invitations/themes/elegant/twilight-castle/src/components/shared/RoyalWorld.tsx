/** Quiet architectural fallback beneath the original castle photograph. */
export default function RoyalWorld(){
 return <svg className="twilight-world-art" viewBox="0 0 800 900" fill="none" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
 <circle cx="620" cy="190" r="83" fill="#D9CFBA" opacity=".06"/><circle cx="620" cy="190" r="63" stroke="#E8C874" opacity=".15"/>
 <path d="M0 850 70 760 140 790 220 680 300 730 400 625 505 730 580 675 690 770 800 730V900H0Z" fill="#241C36"/>
 <path d="M120 900V640h85V520l25-36 25 36v80h62V435l30-48 31 48v165h45V355l37-64 38 64v245h61V480l29-46 30 46v160h85v260Z" fill="#171225" stroke="#E8C874" strokeOpacity=".22"/>
 <path d="m198 520 32-73 32 73m48-85 38-91 37 91m29-80 46-110 46 110m45 125 37-88 36 88" fill="#2B223D" stroke="#E8C874" strokeOpacity=".3"/>
 <path d="M348 900V749a52 52 0 0 1 104 0v151" fill="#30233E" stroke="#E8C874" strokeOpacity=".25"/>
 <path d="M388 900V767a13 13 0 0 1 26 0v133" fill="#D6B873" opacity=".14"/>
 {[{x:222,y:553},{x:339,y:469},{x:452,y:395},{x:581,y:514},{x:264,y:697},{x:506,y:690},{x:158,y:718},{x:654,y:732}].map(({x,y},i)=><path key={i} d={`M${x} ${y+22}v-14a7 7 0 0 1 14 0v14Z`} fill="#E8C874" opacity=".3"/>)}
 <path d="M0 870C170 812 240 855 400 826c180-35 256 23 400-9v83H0Z" fill="#141024"/>
 </svg>;
}
