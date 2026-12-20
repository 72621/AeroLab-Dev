import { constrain, criticalAngle, keys, ranges, simulate, totalMass } from '../physics/flight'
import type {Design, Flight, Mission, Proposal} from '../shared/types'

export function changes(a: Design, b: Design) {
  return keys.filter(k=>a[k]!==b[k]).map(k=>ranges[k].label+' '+a[k]+' → '+b[k]+ranges[k].unit).join('，')
}

function wingAction(d: Design, m: Mission) {
  if (d.area < ranges.area.max) return '把机翼面积增至 '+Math.min(ranges.area.max, Math.max(22,d.area+1))+' m²'
  if (d.power < m.powerCap) return '把功率提高到 '+m.powerCap+' kW'
  if (d.mass > ranges.mass.min) return '将机身减重 10 kg'
  return '在风洞对比临界迎角附近的升力'
}

export function diagnose(f: Flight, m: Mission): string {
  if (f.design.alpha > criticalAngle)
    return '迎角 '+f.design.alpha+'° 超过了本机型的 '+criticalAngle+'° 失速阈值。保持其他参数不变，把迎角调到 12°。'
  if (f.liftoff === null) {
    const ratio = 100 * f.end.lift / (totalMass(f.design, m) * 9.81)
    const action = f.design.alpha < 12 ? '把迎角调到 12°' : wingAction(f.design,m)
    return '未能离地，跑道尽头的升力约为重量的 '+ratio.toFixed(0)+'%。试试'+action+'。'
  }
  if (!f.passed) return '已经离地，但还差 '+Math.max(0,m.obstacle-f.end.height).toFixed(1)+' 米净空。试试'+wingAction(f.design,m)+'。'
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
  const design=feasible[0]?.design ?? {...d}
  return {design, explanation:changes(d,design) || '保留当前设计作重复试验'}
}

export type Answer = { text: string; proposal?: Design; source: '本地计算' | '模型' }

// 先确定完整字段名，再匹配紧邻的操作，避免“机翼”吞掉后面的迎角或功率。
export function requestedDesign(question:string, d:Design, m:Mission):Design | undefined {
  const text = question.normalize('NFKC').replace(/\s/g,'')
  const next = {...d}
  const fields:Record<string,keyof Design> = {
    机翼迎角:'alpha', 迎角:'alpha', 攻角:'alpha', 机翼面积:'area', 面积:'area', 机翼:'area',
    质量:'mass', 重量:'mass', 减重:'mass', 功率:'power'
  }
  const pattern = /(机翼迎角|机翼面积|迎角|攻角|面积|机翼|质量|重量|减重|功率)(?:从\d+(?:\.\d+)?(?:度|°|kg|kW|m2)?)?(增加|增大|提高|加大|降低|减少|减小|缩小|调低|调高|调|改|设定|设|变|加|减|增|降)?(到|至|成|为|=)?([+-]?\d+(?:\.\d+)?)(%?)/gi
  let matched = false
  for (const hit of text.matchAll(pattern)) {
    const [full,field,op,target,raw,percent] = hit
    const key = fields[field]
    const before = text.slice(0, hit.index)
    if (/(保持|保留|不要改|不变更|不改)$/.test(before) ||
        /^(度|°|kg|kW|m2)?不变/i.test(text.slice(hit.index!+full.length))) continue
    if (!op && !target && field!=='减重' && /为什么|为何|多少|吗|[?]/.test(text)) continue
    const amount = Number(raw)*(percent ? d[key]/100 : 1)
    if (!Number.isFinite(amount)) continue
    const relative = !target && (field==='减重' || /增|提|加|减|降|缩|调低|调高/.test(op))
    const decrease = field==='减重' || /减|低|降|缩/.test(op)
    next[key] = relative ? d[key]+(decrease ? -amount : amount) : amount
    matched = true
  }
  return matched ? constrain(next,m) : undefined
}

export function trialText(d:Design, trial:Flight) {
  const lift = trial.liftoff === null ? '未离地' : '离地距离 '+trial.liftoff.toFixed(1)+' 米'
  return (changes(d,trial.design) || '参数不变')+'。'+trial.reason+'，'+lift+'，终点高度 '+trial.end.height.toFixed(1)+' 米。'
}

export type Turn = { question:string; text:string }
export const historyLimit = 4

// 前后端共用意图判断。含数字的原理问题也不能直接执行改装。
export function intentOf(question:string, d:Design, m:Mission) {
  const q = question.replace(/\s/g,'')
  const instruct = /试算|试飞一下|帮我(?:把|调|改|优化|设计|造)|给我(?:设计|一套改装|一个方案)|请把/.test(q)
  if (!instruct) {
    if (/原理|什么是|科普|解释一下概念|如何产生|举个例子/.test(q)) return 'learn'
    if (/复盘|诊断|分析.*(?:试飞|失败|原因|飞机|这次)|(?:我的|我这|这架|这次|当前|橙机|本次).*(?:为什么|为何|怎么|飞不起|失败|没能|失速|离地)|(?:为什么|为何).*(?:我的|这架|这次|橙机)|飞不起来|没能离地/.test(q)) return 'review'
    if (/是什么|为什么|为何|怎么回事|有什么区别|会怎样|有什么影响|会发生什么/.test(q)) return 'learn'
  }
  if (instruct || requestedDesign(question,d,m) || /优化|改装|改进|对照|对比试飞|怎么调|如何调|改造|给.*方案|设计一架/.test(q)) return 'trial'
  return 'learn'
}

function teach(question:string, history:Turn[]) {
  const previous = history.at(-1)
  const followUp = /^(那|它|这|再|继续|能不能|为什么|为啥)/.test(question)
  const topic = followUp && previous && !/失速|迎角|攻角|速度|空速|升力|起飞|阻力|风速/.test(question)
    ? question+' '+previous.question : question
  if (/火箭.*(太晚|减速需要多少距离)/.test(question)) return '速度不能瞬间降下来。需要的距离取决于起始速度和减速过程中合力的变化。在本课模拟里，10 米才反推时，触地速度仍有 8.41 m/s。对比 24 米的结果，看看多出的距离有什么作用。'
  if (/火箭.*(过早|耗尽燃料)/.test(question)) return '过早反推会让火箭在高处就进入缓降。持续抵抗重力需要消耗燃料。在本课的 60 米方案里，燃料在离平台约 19.3 米时耗尽，火箭又开始加速下落。'
  if (/火箭.*还在下降/.test(question)) return '速度决定现在往哪儿飞，合力决定速度怎么变。火箭原先向下运动，向上的合力先让下降速度变小。只有下降速度降到零，火箭才会停止下落。'
  if (/火箭.*选择反推时机/.test(question)) return '要同时考虑高度、速度、可用推力和剩余燃料。三种模拟方案里，24 米开始反推既留出了减速距离，也有足够燃料维持缓降。换一组初始条件，合适的高度也会改变。'
  if (/火箭.*(回收|着陆|降落)/.test(question)) return '回收时，火箭向下喷气，获得向上的推力。推力足够大时，下降速度会减小。还要控制点火时机和推力，让接近平台时的下降速度足够小。'
  if (/氧化剂|火箭.*氧气/.test(question)) return '化学火箭可以自带燃料和氧化剂，例如液氢和液氧。两者反应产生高温气体，经喷管高速排出，不用吸入外界空气。'
  if (/抛箱|扔箱|箱子/.test(question)) return '忽略外力，小鸥和箱子的总动量保持为零。小鸥向左推箱子，箱子同时向右推小鸥。分开后两者动量大小相等、方向相反，质量大的一方速度更小。'
  if (/(飞船|真空|太空|火箭).*(关机|关闭|关掉|停下|滑行|惯性|减速)/.test(question)) return '合外力为零时，飞船保持原来的速度运动。关机只会撤去推力。向右飞时，向右喷气能产生向左的推力，让飞船减速，停稳时就该关机了。'
  if (/动量守恒/.test(question)) return '系统受到的合外力为零时，总动量不变。比如把火箭和喷出的气体一起看，气体获得向后的动量，火箭就会获得相应的向前动量。'
  if (/火箭|真空.*喷气/.test(question)) return '火箭把气体高速向后喷出，气体同时给火箭向前的推力。火箭和喷出的气体相互作用，不需要借助周围的空气，所以在真空中也能加速。'
  if (/叫什么/.test(question) && previous?.text.includes('失速')) return '这种现象叫失速。迎角超过临界值，机翼表面出现大范围气流分离，升力明显下降。'
  if (/失速|迎角|攻角/.test(topic))
    return '迎角是机翼与迎面气流之间的夹角。适当增大迎角，机翼能把更多空气向下偏转，升力通常会增大。迎角过大时，气流会大面积脱离机翼表面，升力反而下降，这就是失速。本游戏把临界迎角设为 '+criticalAngle+'°，真实机翼的临界值会不同。'
  if (/风速|空速|速度|公式/.test(topic))
    return '升力公式为 L = ½ρv²SCₗ。ρ 是空气密度，v 是相对空气的速度，S 是机翼面积，Cₗ 是升力系数。其他条件不变时，空速变为 2 倍，升力就变为 4 倍。'
  if (/起飞|能飞|飞起来|升力|飞行|离地/.test(topic))
    return '发动机提供推力，让飞机沿跑道加速。气流经过机翼时被向下偏转，机翼上下表面的压力分布产生向上的升力。\n\n随着空速增加，升力通常也会增大。当向上的合力足以克服重力，飞机就能离开跑道。'
  if (/阻力/.test(topic)) return '阻力是空气对飞机运动的阻碍，方向与相对空气的运动方向相反。它来自表面摩擦、前后压力差，以及机翼产生升力时带来的诱导阻力等。'
  return '本地导师可以讲解起飞、升力、迎角、失速和阻力，也能分析当前试飞。更深入的追问需要连接模型。'
}

export function localAnswer(question:string, f:Flight, m:Mission, history:Turn[]=[]): Answer {
  const d = f.design
  const intent = intentOf(question,d,m)
  if (intent==='learn') return {text:teach(question,history),source:'本地计算'}
  if (intent==='review') return {text:diagnose(f,m),source:'本地计算'}
  const next = requestedDesign(question,d,m) ?? suggest(f,m).design
  const trial = simulate(next,m)
  return {text:trialText(d,trial),proposal:changes(d,trial.design) ? trial.design : undefined,source:'本地计算'}
}

export async function ask(question:string,f:Flight,m:Mission,useModel:boolean,history:Turn[]=[]):Promise<Answer>{
  if(useModel && globalThis.location?.protocol!=='file:'){
    try {
      const response=await fetch('/api/mentor',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question,design:f.design,mission:m.id,history:history.slice(-historyLimit).map(({question,text})=>({question,text}))}),signal:AbortSignal.timeout(18000)})
      if(!response.ok) throw new Error('offline')
      const data=await response.json()
      if(typeof data.text!=='string' || !data.text.trim()) throw new Error('empty')
      const proposal:Design | undefined = data.proposal
      const canPropose = intentOf(question,f.design,m)==='trial'
      if (proposal && !canPropose) throw new Error('unexpected proposal')
      const expected = canPropose ? requestedDesign(question,f.design,m) : undefined
      if (proposal && (!keys.every(k=>Number.isFinite(proposal[k])) || changes(proposal,constrain(proposal,m))))
        throw new Error('invalid proposal')
      if (expected && changes(expected,proposal ?? f.design)) throw new Error('instruction mismatch')
      return {text:data.text,proposal,source:'模型'}
    }catch{
      const answer=localAnswer(question,f,m,history)
      return {...answer,text:'模型服务不可用。'+answer.text}
    }
  }
  return localAnswer(question,f,m,history)
}
