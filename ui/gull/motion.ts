// 小鸥拖拽物理：速度采样窗口、边缘碰撞回弹、松手滑行。
// 与 ui/gull/MapGull.tsx 配合；全部函数与帧率无关（内部按解析指数积分）。

export type Vec={x:number;y:number}
export type Box={w:number;h:number;size:number}
export type Hit={at:Vec;outgoing:Vec}

const RESTITUTION=.78 // 撞墙反弹恢复系数（仅反弹方向分量）
const DRAG=4          // 速度指数衰减系数（1/秒），回弹与滑行共用
export const MIN_BUMP=380  // 低于该速度（px/s）视为慢拖，不触发碰撞/回弹
const MAX_GAP_MS=150  // velocity 采样时效：距松手超过该时长视为已停住
const STEP=1/240      // 固定子步长（秒），保证任意帧率结果一致
const MAX_SPEED=2400  // 速度采样上限

export function inside(p:Vec,b:Box):Vec{
  const maxX=b.w-b.size-6,maxY=b.h-b.size-6
  return {x:Math.max(6,Math.min(maxX,p.x)),y:Math.max(6,Math.min(maxY,p.y))}
}

// 松手速度：有历史段用最后一段；只有一个采样点时用“按下点→松手点”。
// 超过 MAX_GAP_MS 没移动就返回零速（停住再松手不滑行、不触发回弹）。
export function velocity(trail:(Vec&{t:number})[],p?:Vec&{t:number}):Vec{
  const last=trail.at(-1)
  if(!last)return {x:0,y:0}
  const prev=trail.at(-2)
  const fresh=p!==undefined&&p.t-last.t<=MAX_GAP_MS
  if(!fresh)return {x:0,y:0}
  const a=prev??last,b=prev?last:p!
  const dt=Math.max(1,b.t-a.t)
  let vx=(b.x-a.x)/dt*1000,vy=(b.y-a.y)/dt*1000
  const s=Math.hypot(vx,vy)
  if(s>MAX_SPEED){vx*=MAX_SPEED/s;vy*=MAX_SPEED/s}
  return {x:vx,y:vy}
}

export function collision(p:Vec,v:Vec,b:Box):Hit|undefined{
  if(Math.hypot(v.x,v.y)<MIN_BUMP)return undefined
  const maxX=b.w-b.size-6,maxY=b.h-b.size-6
  const left=p.x<=6&&v.x<0,right=p.x>=maxX&&v.x>0,top=p.y<=6&&v.y<0,bottom=p.y>=maxY&&v.y>0
  if(!(left||right||top||bottom))return undefined
  return {
    at:{x:right?maxX:left?6:p.x,y:bottom?maxY:top?6:p.y},
    outgoing:{
      x:left||right?-v.x*RESTITUTION:v.x,
      y:top||bottom?-v.y*RESTITUTION:v.y,
    },
  }
}

function integrate(p:Vec,v:Vec,dt:number,b:Box,bounce:number):{at:Vec;v:Vec;hit:boolean}{
  let x=p.x,y=p.y,vx=v.x,vy=v.y,hit=false
  const maxX=b.w-b.size-6,maxY=b.h-b.size-6
  // 起点贴墙且速度朝外：先就地反射（回弹语义，避免积分跑出边界）
  if(x<=6&&vx<0){vx=-vx*bounce;hit=true}
  if(x>=maxX&&vx>0){vx=-vx*bounce;hit=true}
  if(y<=6&&vy<0){vy=-vy*bounce;hit=true}
  if(y>=maxY&&vy>0){vy=-vy*bounce;hit=true}
  // 解析到达时间：x(t)=x0+vx0/K*(1-e^-Kt)，可达当且仅当 |v|/K > 距离
  const cross=(q:number,vel:number,lo:number,hi:number)=>{
    if(vel>0&&q<hi){const reach=(hi-q)*DRAG;if(vel>reach)return -Math.log(1-reach/vel)/DRAG}
    if(vel<0&&q>lo){const reach=(q-lo)*DRAG;if(-vel>reach)return -Math.log(1-reach/(-vel))/DRAG}
    return Infinity
  }
  let t=0,guard=0
  while(t<dt-1e-12){
    if(++guard>1024)break
    const left=dt-t
    const tx=cross(x,vx,6,maxX),ty=cross(y,vy,6,maxY)
    const tc=Math.min(tx,ty)
    if(tc===Infinity||tc>=left){
      const d=Math.exp(-DRAG*left)
      x+=vx/DRAG*(1-d);y+=vy/DRAG*(1-d)
      vx*=d;vy*=d
      t=dt
    }else{
      const d=Math.exp(-DRAG*tc)
      x+=vx/DRAG*(1-d);y+=vy/DRAG*(1-d)
      vx*=d;vy*=d
      if(tx===ty){x=vx<0?6:maxX;y=vy<0?6:maxY;vx=-vx*bounce;vy=-vy*bounce;hit=true}
      else if(tx<ty){x=vx<0?6:maxX;vx=-vx*bounce;hit=true}
      else{y=vy<0?6:maxY;vy=-vy*bounce;hit=true}
      t+=tc
    }
  }
  return {at:{x,y},v:{x:vx,y:vy},hit}
}

// 松手滑行：撞墙弹性反射（bounce=1），用于判断“滑到边缘”。
export function glide(p:Vec,v:Vec,dt:number,b:Box):{at:Vec;v:Vec;hit:boolean}{
  return integrate(p,v,dt,b,1)
}

// 撞边回弹：撞墙按 RESTITUTION 反射并持续衰减。
export function rebound(at:Vec,v:Vec,dt:number,b:Box):{at:Vec;v:Vec}{
  return integrate(at,v,dt,b,RESTITUTION)
}
