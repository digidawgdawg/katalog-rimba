/** Approximate arc length once per layout, so dots appear as the drawn curve reaches them. */
function curveLength(start,control1,control2,end){
  let length=0,previous=start;
  for(let step=1;step<=64;step++){
    const t=step/64,u=1-t;
    const point=[0,1].map(axis=>u*u*u*start[axis]+3*u*u*t*control1[axis]+3*u*t*t*control2[axis]+t*t*t*end[axis]);
    length+=Math.hypot(point[0]-previous[0],point[1]-previous[1]);previous=point;
  }
  return length;
}

export function rundownLine(positions){
  // The ink keeps an unhurried, readable pace without making guests wait for the last row.
  const durationMs=Math.min(4200,1400+positions.length*350);
  if(!positions.length)return {path:'',height:0,markers:[],durationMs};
  let path='M21 0',length=0,previous=0;
  const distances=[];
  positions.forEach((y,index)=>{
    if(index===0){path+=`L21 ${y}`;length+=y;}
    else{
      const x=21+(index%2?-24:24),gap=y-previous;
      const c1=[x,previous+gap/3],c2=[x,y-gap/3];
      path+=`C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} 21 ${y}`;
      length+=curveLength([21,previous],c1,c2,[21,y]);
    }
    distances.push(length);previous=y;
  });
  const height=previous+30,x=21+(positions.length%2?-12:12);
  path+=`C${x} ${previous+10} ${x} ${previous+20} 21 ${height}`;
  length+=curveLength([21,previous],[x,previous+10],[x,previous+20],[21,height]);
  return {path,height,durationMs,markers:positions.map((y,index)=>({y,progress:distances[index]/length,delayMs:Math.round(distances[index]/length*durationMs)}))};
}
