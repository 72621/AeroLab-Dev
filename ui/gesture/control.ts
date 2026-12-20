export type Point={x:number;y:number;z:number}
export type Axes={pitch:number;roll:number}
export const level=():Axes=>({pitch:0,roll:0})
const deg=180/Math.PI
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export function readHand(p:Point[]){
  if(p.length!==21||p.some(v=>![v.x,v.y,v.z].every(Number.isFinite)))return null
  const wrist=p[0],mid=p[9],a=p[5],b=p[17]
  if(distance(wrist,mid)<.025||distance(a,b)<.02)return null
  const folded=[8,12,16,20].filter(i=>distance(p[i],wrist)<distance(p[i-2],wrist)*.94).length
  // Camera image is mirrored. A lowered right wing corresponds to a positive bank.
  const left=a.x>b.x?a:b,right=left===a?b:a
  const roll=deg*Math.atan2(right.y-left.y,left.x-right.x)
  const pitch=deg*Math.atan2(wrist.y-mid.y,Math.hypot(mid.z-wrist.z,mid.x-wrist.x))
  return {pitch,roll,fist:folded>=3}
}
export function command(raw:Axes,neutral:Axes,gain:number,zone:number):Axes{
  const axis=(n:number,max:number)=>Math.abs(n)<=zone?0:Math.sign(n)*Math.min(max,Math.max(0,Math.abs(n)-zone)*gain)
  return {pitch:axis(raw.pitch-neutral.pitch,28),roll:axis(raw.roll-neutral.roll,55)}
}
export function smooth(value:Axes,target:Axes,dt:number,tau:number){
  const k=1-Math.exp(-dt/tau)
  value.pitch+=(target.pitch-value.pitch)*k
  value.roll+=(target.roll-value.roll)*k
}
export const signal=(age:number)=>age>=1800?'pause':age>=280?'level':'live'
export function stable(samples:Axes[]){
  if(samples.length<6)return null
  const mean=level()
  for(const p of samples){mean.pitch+=p.pitch;mean.roll+=p.roll}
  mean.pitch/=samples.length;mean.roll/=samples.length
  return samples.every(p=>Math.abs(p.pitch-mean.pitch)<7&&Math.abs(p.roll-mean.roll)<7)?mean:null
}
