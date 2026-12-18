import { criticalAngle, ranges, totalMass, tunnel } from '../physics/flight'
import type { Design, Mission } from '../shared/types'
import type { ExhibitId } from '../scene/academyKit'

export type Lesson = {
  id: ExhibitId
  name: string
  title: string
  variable: 'alpha' | 'wind' | 'area'
  metric: 'cl' | 'lift' | 'efficiency' | 'loading'
  examples: number[]
  hint: string
  question: string
  answers: string[]
  angles?: number[]
  correct: number
  explanation: string
  retry: string
}

export const lessons: Lesson[] = [
  {
    id:'alpha', name:'迎角与升力', title:'迎角越大，升力就越大吗？',
    variable:'alpha', metric:'cl', examples:[6,criticalAngle,21],
    hint:'迎角是翼弦与相对来流的夹角。保持风速和翼面积不变，拖动滑杆，找出曲线的最高点。',
    question:'这架飞机在哪个迎角的升力最大？',
    answers:['6°', criticalAngle+'°','21°'], angles:[6,criticalAngle,21], correct:1,
    explanation:'升力 L = ½ρv²SCₗ。其他条件固定时，升力和升力系数同步达到峰值。',
    retry:'比较三个角度下的升力系数，找出最大的一个。'
  },
  {
    id:'stall', name:'失速边界', title:'失速时，升力去哪了？',
    variable:'alpha', metric:'lift', examples:[12,criticalAngle,21],
    hint:'从 21° 开始，观察机翼后方的涡流。逐渐减小迎角，看看气流和升力如何变化。',
    question:'从 21° 减到 12°，升力如何变化？',
    answers:['持续减小','持续增大','先增后减'], correct:2,
    explanation:'本模型在 '+criticalAngle+'° 达到峰值。大迎角时上翼面出现大范围分离，升力下降，但仍可能大于零。',
    retry:'别只看两端，试试中间的 '+criticalAngle+'°，再和 12° 比较。'
  },
  {
    id:'lift', name:'空速效应', title:'空速翻倍，升力翻几倍？',
    variable:'wind', metric:'lift', examples:[15,30,60],
    hint:'机翼让气流向下偏转，空气也对机翼施力。固定迎角和面积，对比 15 与 30 m/s 的升力。',
    question:'风速从 15 增至 30 m/s，升力变为原来的几倍？',
    answers:['2 倍','4 倍','8 倍'], correct:1,
    explanation:'动压 q = ½ρv²。这里空气密度、面积和升力系数都固定，所以空速翻倍，升力变为 4 倍。',
    retry:'留意公式 L = ½ρv²SCₗ 中 v 的指数，再试一次。'
  },
  {
    id:'drag', name:'升阻效率', title:'升力最大时最省力吗？',
    variable:'alpha', metric:'efficiency', examples:[2,6,criticalAngle],
    hint:'升阻比 L/D 表示每单位阻力换来的升力。沿曲线寻找本模型中升阻比最高的整数迎角。',
    question:'下列哪个迎角的升阻比最高？',
    answers:['6°','2°',criticalAngle+'°'], angles:[6,2,criticalAngle], correct:0,
    explanation:'失速前，阻力系数随升力系数的平方增加。继续增大迎角时，阻力的增长会抵消升力收益。',
    retry:'比较 L/D 曲线的纵坐标。升力达到峰值之前，升阻比可能已开始下降。'
  },
  {
    id:'formula', name:'翼载荷', title:'换大机翼，飞机会更轻吗？',
    variable:'area', metric:'loading', examples:[12,18,24],
    hint:'本模型每增加 1 m² 机翼就增加 11 kg。保持机身与载荷不变，观察单位翼面积承担的质量。',
    question:'翼面积从 12 增至 24 m²，质量翼载荷变为原来的多少？',
    answers:['恰好一半','不到一半','大于一半'], correct:2,
    explanation:'质量翼载荷 m/S =（机身质量 + 载荷）/ S + 11。面积翻倍时，只有前一项减半。',
    retry:'机翼也有质量。看看面积翻倍后总质量有没有增加。'
  }
]
export const variables = {
  alpha:{...ranges.alpha, label:'机翼迎角',symbol:'α'},
  wind:{label:'试验风速',min:10,max:60,unit:'m/s',symbol:'v'},
  area:{...ranges.area,symbol:'S'}
}
export const metrics = {
  cl:{label:'升力系数 Cₗ',unit:'',precision:3},
  lift:{label:'升力 L',unit:'N',precision:0},
  efficiency:{label:'升阻比 L/D',unit:'',precision:2},
  loading:{label:'质量翼载荷',unit:'kg/m²',precision:1}
}

export function sample(lesson: Lesson, design: Design, wind: number, mission: Mission, value: number){
  const plane={...design}
  if(lesson.variable==='wind') wind=value
  else plane[lesson.variable]=value
  const data=tunnel(plane,wind)
  const mass=totalMass(plane,mission)
  const efficiency=data.lift/data.drag, loading=mass/plane.area
  const y={...data, efficiency, loading}[lesson.metric]
  return {plane,wind,mass,...data,efficiency,loading,y}
}

export function explain(lesson: Lesson, data: ReturnType<typeof sample>){
  const {plane,wind,mass,lift,cl,efficiency,loading}=data
  const peak=tunnel({...plane,alpha:criticalAngle},wind)
  const force=Math.round(lift)+' N'
  if(lesson.id==='formula')
    return '机翼每加大 1 m²，总质量增加 11 kg，但分摊机身和货物质量的面积也变大了。现在用 '+mass+' kg 除以 '+plane.area+' m²，每平方米承担 '+loading.toFixed(1)+' kg。'
  if(lesson.id==='lift')
    return '风速越大，每秒流过机翼的空气越多，气流速度的改变量也越大。本模型中动压与空速的平方成正比，'+wind+' m/s 时的升力是 15 m/s 时的 '+((wind/15)**2).toFixed(2)+' 倍。'
  if(data.stalled)
    return '迎角超过 '+criticalAngle+'°，气流大范围脱离上翼面，翼面压差减小。升力从峰值 '+Math.round(peak.lift)+' N 降到 '+force+'，下降了 '+Math.round(100*(1-lift/peak.lift))+'%。试着把迎角减到 12°，观察升力恢复。'
  if(lesson.id==='drag')
    return '当前每 1 N 阻力对应 '+efficiency.toFixed(2)+' N 升力。大迎角下，机翼产生更多升力的同时也产生更大的诱导阻力，所以单看升力会错过效率最高的点。'
  if(plane.alpha===criticalAngle)
    return '机翼让来流向下偏转，空气对机翼施加向上的力。本模型在这里达到升力峰值 '+force+'。再增加 1°，看看上翼面气流还能否贴着机翼流动。'
  return '气流贴着机翼流动时，增大迎角会让气流向下偏转得更多，机翼受到的向上作用力随之增加。现在升力系数为 '+cl.toFixed(3)+'，升力为 '+force+'。试试 '+criticalAngle+'° 和 21°。'
}

export function initialValue(lesson: Lesson, design: Design, wind: number){
  if(lesson.id==='stall')return 21
  if(lesson.variable==='wind')return wind
  return design[lesson.variable]
}

const progressKey='aerolab-lessons-v1'
export function readProgress(): ExhibitId[]{
  try {
    const list=JSON.parse(localStorage.getItem(progressKey) || '[]')
    if(Array.isArray(list))return lessons.map(l=>l.id).filter(id=>list.includes(id))
  }catch{ /* 浏览器禁用存储时仍可完成全部课程。 */ }
  return []
}
export function saveProgress(completed:ExhibitId[]){
  try{localStorage.setItem(progressKey,JSON.stringify(completed))}catch{ /* 保留本次会话的进度。 */ }
}
