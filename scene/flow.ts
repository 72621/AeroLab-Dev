import { criticalAngle } from '../physics/flight'
import { wingSpan, wingX } from './blocks'

const smooth = (t:number) => {
  const u=Math.max(0,Math.min(1,t))
  return u*u*(3-2*u)
}

// 仅演示翼段附近的流动。选取机身两侧、超出平尾及桨盘的剖面。
// 流线的纵向间距、卷起的形态只为辨认流态，不用于反算气动力。
export function streamField(area:number,alpha:number) {
  const span=wingSpan(area), chord=area/span
  const a=alpha*Math.PI/180, c=Math.cos(a), s=Math.sin(a)
  const center=wingX*c, trailing=center-chord*c/2
  const separation=Math.min(1,Math.max(0,alpha-criticalAngle)/7)**.62
  return (x:number,lane:number,side:number)=>{
    const above=lane>0
    const layer=Math.abs(lane)-1
    const weight=Math.exp(-.26*layer)
    const distance=trailing-x
    const sectionZ=side*span*.365
    const lead=smooth((x-center+chord*.5)/chord)
    const bend=wingX*s+chord*s*(lead-.5)
    const bulge=Math.exp(-(((x-center)/(chord*.72))**2))
    const follow=Math.exp(-((Math.max(0,Math.abs(x-center)-chord*.5)/2.5)**2))
    const offset=(above?1:-1)*(.32+layer*.54+.19*bulge*weight)
    const downwash=s*.99*smooth(distance/3.8)
    const y=offset+bend*follow*(.68+.32*weight)-downwash
    // 失速后，上表面流线抬起。只在后缘下游形成回卷，翼面附近不摆动。
    const lift=above?separation*smooth((distance+chord*.95)/(chord*1.35)):0
    const curl=lift*smooth((distance-.14)/2.1)*weight
    const phase=distance*2.15+layer*.46+side*.32
    return {
      x:x+.91*curl*Math.sin(phase),
      y:y+lift*(.44+weight*1.16)+curl*(.76*Math.cos(phase)+.25*Math.sin(phase*.52)),
      z:sectionZ+.23*curl*Math.sin(phase*1.2),
      warm:lift
    }
  }
}
