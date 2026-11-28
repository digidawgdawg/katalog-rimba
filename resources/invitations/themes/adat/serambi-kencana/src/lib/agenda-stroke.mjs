export function agendaStroke(positions){
  const height=(positions.at(-1)??0)+28,duration=Math.min(9000,3000+positions.length*600);
  return {height,duration,path:`M4.5 0V${height}`,delays:positions.map(y=>Math.round(y/height*duration))};
}
