import { constrain, criticalAngle, keys, ranges, simulate, totalMass, tunnel } from '../physics/flight'
import type {Design, Flight, Mission, Proposal} from '../shared/types'

export function changes(a: Design, b: Design) {
  return keys.filter(k=>a[k]!==b[k]).map(k=>ranges[k].label+' '+a[k]+' → '+b[k]+ranges[k].unit).join('，')
}

export function diagnose(f: Flight, m: Mission): string {
  if (f.design.alpha > criticalAngle)
    return '迎角超过了本机型的 14° 失速阈值。去风洞降低迎角，观察气流分离和升力的变化。'
  if (f.liftoff === null) {
    const ratio = 100 * f.end.lift / (totalMass(f.design, m) * 9.81)
    return '跑道尽头的升力约为重量的 '+ratio.toFixed(0)+'%。增加机翼面积或调高迎角，看看能否更早离地。'
  }
  if (!f.passed) return '已经离地，但还差 '+Math.max(0,m.obstacle-f.end.height).toFixed(1)+' 米净空。提前离地能留出更多爬升距离。'
  return '离地距离 '+f.liftoff.toFixed(1)+' 米，越过终点时高 '+f.end.height.toFixed(1)+' 米。下一步试试减少能耗。'
}

// 本地对照实验优先改变一个变量。所有候选方案都由同一个物理模块验证。
export function suggest(f: Flight, m: Mission): Proposal {
  const d=f.design
  const list: Partial<Design>[] = [
    {alpha:12},{area:25},{power:m.powerCap},{mass:750},{alpha:13},{area:28},
    {alpha:12,area:22},{area:26,alpha:13},{area:26,alpha:13,power:m.powerCap},
    {mass:740,area:25,alpha:12,power:160},{mass:700,area:24,alpha:13,power:m.powerCap}
  ]
  if(f.passed) for(let i=90;i<=m.powerCap;i+=15) list.push({power:i})
  const feasible = list.map(p=>simulate({...d,...p},m))
    .filter(r=>r.passed && changes(d,r.design) && r.end.height > m.obstacle+.25)
  const count=(x: Flight)=>keys.filter(k=>x.design[k]!==d[k]).length
  feasible.sort((a,b)=> f.passed ? a.end.energy-b.end.energy :
    count(a)-count(b) || a.end.energy-b.end.energy)
  const design=feasible[0]?.design ?? d
  return {design, explanation:changes(d,design) || '保留当前设计作重复试验'}
}

export type Answer = { text: string; proposal?: Design; source: '本地计算' | '模型' }

export function localAnswer(question:string, f:Flight, m:Mission): Answer {
  const d = f.design
  const fields: [RegExp, keyof Design][] = [
    [/机翼面积|面积|机翼/, 'area'], [/迎角|攻角/, 'alpha'], [/质量|重量/, 'mass'], [/功率/, 'power']
  ]
  const next = {...d}
  for (const [pattern,key] of fields) {
    const command=question.match(new RegExp('(?:'+pattern.source+')[^，,。；、0-9]{0,10}([0-9]+(?:[.][0-9]+)?)([%％]?)'))
    if(!command) continue
    const amount=Number(command[1])*(command[2]?d[key]/100:1)
    next[key]=/减|降低|缩小/.test(command[0]) ? d[key]-amount :
      /增加|增大|提高|加大/.test(command[0]) ? d[key]+amount : amount
  }
  const trial=simulate(constrain(next,m),m)
  if(changes(d,trial.design)) return {text:changes(d,trial.design)+'。模拟结果为'+trial.reason+'，末端高度 '+trial.end.height.toFixed(1)+' 米。', proposal:trial.design, source:'本地计算'}
  if (/对比|对照|改进|优化|改装/.test(question)) {
    const plan=suggest(f,m)
    return { text:plan.explanation+'。用同一关的风和载荷比较两架飞机。', proposal:plan.design, source:'本地计算' }
  }
  if (/失速|迎角/.test(question)) return {text:'本模型的升力系数在 14° 达峰，越过峰值后气流分离加重。当前升力系数为 '+tunnel(d,30).cl.toFixed(2)+'。',source:'本地计算'}
  if (/升力|风速/.test(question)) return {text:'升力与机翼参考面积成正比，也随空速的平方变化。在迎角和机翼面积不变时，空速加倍，模型中的升力变成四倍。',source:'本地计算'}
  return {text:diagnose(f,m), source:'本地计算'}
}

export async function ask(question:string,f:Flight,m:Mission,useModel:boolean):Promise<Answer>{
  if(useModel && location.protocol!=='file:'){
    try {
      const response=await fetch('/api/mentor',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question,design:f.design,mission:m.id}),signal:AbortSignal.timeout(18000)})
      if(!response.ok) throw new Error('offline')
      const data=await response.json()
      if(typeof data.text!=='string' || !data.text.trim()) throw new Error('empty')
      return {text:data.text,proposal:data.proposal ? constrain({...f.design,...data.proposal},m):undefined,source:'模型'}
    }catch{
      const answer=localAnswer(question,f,m)
      return {...answer,text:'模型服务不可用。'+answer.text}
    }
  }
  return localAnswer(question,f,m)
}
