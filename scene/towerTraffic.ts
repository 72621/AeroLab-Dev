// 教学动画中的位置，坐标对应塔台窗外的跑道和 A 滑行道。
export type TowerView = { stage: number; started: number; closeUp: boolean; boarding?: number }
export const movementTime = [0, 2400, 2400, 5700, 2000]
export const groundY = -11
export const runwayAngle = .19
export const runwayX = (z: number) => 11 + (z + 53) * Math.tan(runwayAngle)
const smooth = (v: number) => v*v*(3-2*v)
export function trafficAt(stage: number, progress: number) {
  const t = Math.max(0,Math.min(progress,1))
  const hold = -1.4
  const taxi = stage === 0 ? 0 : stage === 1 ? smooth(t) : 1
  let x = -10*(1-taxi) + hold*taxi
  let z = -41, height = 0, yaw = 0, pitch = 0
  const truckX = runwayX(-68) + (stage < 2 ? 0 : stage === 2 ? smooth(t)*31 : 31)
  if (stage === 3 && t < .36) {
    // 贝塞尔曲线的起点切向沿滑行道，终点切向与跑道一致。
    const u = t/.36, v=1-u, bend=12*Math.tan(runwayAngle)
    x = hold*v*v + 2*v*u*(11+bend) + u*u*11
    z = -41-12*u*u
    yaw = Math.atan2(12*u,v*(11-hold+bend)-u*bend)
  } else if (stage >= 3) {
    const u = stage === 3 ? (t-.36)/.64 : 1
    const distance = 44*u + 85*u*u + (stage === 4 ? t*110 : 0)
    z = -53-distance
    x = runwayX(z)
    yaw = Math.PI/2 + runwayAngle
    height = Math.max(0,distance-69)*.24
    pitch = .19 * Math.min(1,Math.max(0,(distance-56)/18))
  }
  return {x,z,height,yaw,pitch,truckX}
}

export const boardTime=4200
export function boardProgress(start:number,now:number){
  const t=Math.min(1,Math.max(0,(now-start)/boardTime))
  return {t,taxi:.36*smooth(Math.min(1,t/.67))}
}
