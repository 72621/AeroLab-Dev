import {trial} from '../rocket/brakeLab'
import {grade,type State} from '../rocket/landing'
import {liftAt,weight} from '../ui/microflight/lesson'
import {outcome,target,type Ship} from '../ui/microflight/orbit'

export type Ignition={height:number;speed:number}
export type Experiment=
  | {kind:'lift';speed:number}
  | {kind:'guess';choice:number}
  | {kind:'dock';ship:Ship;power:number;seconds:number;last:number|null}
  | {kind:'brake';height:number}
  | {kind:'landing';auto:boolean;state:State;first:Ignition|null}

const within=(n:number,lo:number,hi:number)=>Number.isFinite(n)&&n>=lo&&n<=hi
export function validExperiment(e:Experiment){
  switch(e?.kind){
    case 'lift':return within(e.speed,15,45)
    case 'guess':return [0,1,2].includes(e.choice)
    case 'dock':return within(e.ship?.x,-12,20)&&within(e.ship?.v,-15,15)&&
      [1,2,3].includes(e.power)&&[.5,1,2].includes(e.seconds)&&(e.last===null||[0,1,2,3,-1,-2,-3].includes(e.last))
    case 'brake':return [10,24,60].includes(e.height)
    case 'landing':{
      const s=e.state
      return typeof e.auto==='boolean'&&s?.y===0&&within(s.x,-500,500)&&within(s.vy,-50,0)&&
        within(s.vx,-30,30)&&within(s.angle,-18,18)&&within(s.fuel,0,100)&&
        (e.first===null||(within(e.first?.height,0,86)&&within(e.first?.speed,-30,30)))
    }
    default:return false
  }
}
export function explainExperiment(e:Experiment){
  switch(e.kind){
    case 'lift':{
      const lift=liftAt(e.speed)
      return {facts:'空速 '+e.speed+' m/s · 升力 '+Math.round(lift)+' N · 重力 '+Math.round(weight)+' N',
        hint:'机翼 13 m²、迎角 12° 不变时，升力与空速的平方成正比。'+(lift>weight?'升力已经超过重力，试着降到 30 m/s，观察差距。':'升力还没超过重力，试着调到 32 m/s 看看。')}
    }
    case 'guess':return {facts:'箱子向左抛，你猜小鸥'+['向左','不动','向右'][e.choice]+'。',
      hint:(e.choice===2?'猜对了！':'小鸥会向右飘。')+'箱子受到向左的力，同时给小鸥向右的力。忽略外力，两者的总动量保持为零。'}
    case 'dock':{
      const {x,v}=e.ship
      const stop=x+v*Math.abs(v)/(2*e.power)
      const facts='位置 '+x.toFixed(2)+' m · 速度 '+v.toFixed(2)+' m/s · '+(e.last===null?'尚未操作':e.last===0?'上一步滑行':'上一步'+(e.last>0?'左喷':'右喷')+' '+Math.abs(e.last)+' m/s²')+' · 当前设置 '+e.power+' m/s²，'+e.seconds+' 秒'
      const hint=outcome(e.ship)==='outside'?'飞船驶出了实验区。重新实验，左喷后先滑行，接近 8 米时向右喷气制动。':
        outcome(e.ship)==='docked'?'停靠成功！位置和速度都符合要求。滑行保留速度，反向喷气才让速度减小。':
        v===0?'飞船静止了，但还没到目标。向'+(x<target?'左':'右')+'喷气起步，留出减速距离。':
        '关机滑行时速度不变。现在向'+(v>0?'右':'左')+'连续喷气约 '+Math.abs(v/e.power).toFixed(2)+' 秒，理论上会停在 '+stop.toFixed(2)+' m。目标是 8 m，注意每步时长。'
      return {facts,hint}
    }
    case 'brake':{
      const run=trial(e.height)
      return {facts:'开始反推高度 '+e.height+' m · 当时下降 '+run.entry.toFixed(1)+' m/s · 触地 '+run.impact.toFixed(2)+' m/s · 耗油 '+Math.round(run.spent)+'% · '+run.label,
        hint:run.emptyAt>0?'在离甲板 '+run.emptyAt.toFixed(1)+' m 时燃料已经耗尽，随后再次加速下落。对比 24 m 的结果。':
          run.impact>3?'剩下的距离不足以减速。试试在 24 m 就开始反推。':'反推距离足够，燃料也能维持到接地。对比 60 m 和 10 m，看看过早与过晚的代价。'}
    }
    case 'landing':{
      const {state:s,first}=e
      const facts=(e.auto?'自动':'手动')+'回收 · '+grade(s).label+' · '+(first?'首次反推 '+first.height.toFixed(1)+' m，当时下降 '+first.speed.toFixed(1)+' m/s':'全程未反推')+
        ' · 触地下降 '+(-s.vy).toFixed(1)+' m/s · 横速 '+Math.abs(s.vx).toFixed(1)+' m/s · 偏移 '+Math.abs(s.x).toFixed(1)+' m · 倾角 '+s.angle.toFixed(1)+'° · 余油 '+s.fuel.toFixed(1)+'%'
      const hint=!first?'这轮没有反推。下一轮在 24 m 附近按住反推，比较触地速度。':
        Math.abs(s.x)>8?'落点偏出安全区。用 A 或 D 小幅修正，观察偏移变化。':
        -s.vy>3?(s.fuel<=.001?'触地时燃料已用完，下降速度仍超标。对比反推实验里的 24 m 方案，观察耗油。':'触地下降速度超过 3 m/s。下一轮试着增加持续反推时间，比较下降速度。'):
        Math.abs(s.angle)>8||Math.abs(s.vx)>2?'下降速度达标，横速或倾角还偏大。靠近平台时提前回正。':'四项着陆指标都达标了。试着比较手动与自动的余油和落点偏移。'
      return {facts,hint}
    }
  }
}
