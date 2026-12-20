import {liftAt,weight} from '../ui/microflight/lesson'
import {trial} from '../rocket/brakeLab'

export const limit=30
// 记录可验证的结果。停靠 -1/0/1 = 左越界/停稳/右越界，回收 0/1/2 = 失败/硬着陆/完美。
const rules={
  lift:(n:number)=>n>=15&&n<=45,
  guess:(n:number)=>[0,1,2].includes(n),
  dock:(n:number)=>[-1,0,1].includes(n),
  brake:(n:number)=>[10,24,60].includes(n),
  landing:(n:number)=>[0,1,2].includes(n),
}
export type Activity=keyof typeof rules
export const activities=Object.keys(rules) as Activity[]
export type Notebook=Record<Activity,number[]>
export const blank=():Notebook=>({lift:[],guess:[],dock:[],brake:[],landing:[]})
export function validNotebook(data:unknown):data is Notebook{
  if(!data||typeof data!=='object'||Object.keys(data).length!==activities.length)return false
  return activities.every(k=>{
    const list=(data as Notebook)[k]
    return Array.isArray(list)&&list.length<=limit&&list.every(n=>Number.isInteger(n)&&rules[k](n))
  })
}
export function append(log:Notebook,key:Activity,value:number):Notebook{
  if(!Number.isInteger(value)||!rules[key](value))return log
  return {...log,[key]:[...log[key],value].slice(-limit)}
}

function change(values:number[],describe:(n:number)=>string){
  if(!values.length)return ''
  const first=describe(values[0]),last=describe(values.at(-1)!)
  return values.length===1?'本次'+first:'首次'+first+'，最近一次'+last
}
export function analyze(log:Notebook){
  const {lift,guess,dock,brake,landing}=log
  const heights=[...new Set(brake)]
  const missing=[60,24,10].filter(h=>!heights.includes(h))
  const ratio=(v:number)=>liftAt(v)/weight
  const good=lift.filter(v=>ratio(v)>1).length
  const right=guess.filter(v=>v===2).length
  const docks=dock.filter(v=>v===0).length
  const over=dock.filter(v=>v===1).length
  const soft=landing.filter(v=>v===2).length
  const hard=landing.filter(v=>v===1).length
  const rows=[
    {id:'lift',title:'机翼升力',attempts:lift.length,passed:good,unit:'升力超过重力',
      fact:change(lift,v=>v+' m/s，升力为重力的 '+(ratio(v)*100).toFixed(1)+'%'),
      tip:good&&good<lift.length? '你找到了升力高于与低于重力的两种空速。固定机翼和迎角，试试空速翻倍，升力变成几倍？':
        good?'已找到能托起飞机的空速。逐步降低空速，找出刚好能托起它的临界点。':'保持机翼和迎角不变，对比 30 和 32 m/s 时的升力。'},
    {id:'guess',title:'抛箱与动量',attempts:guess.length,passed:right,unit:'预测正确',
      fact:change(guess,v=>'猜小鸥'+['向左','不动','向右'][v]),
      tip:guess.at(-1)===2?'小鸥和箱子的动量方向相反。想一想，如果箱子更重，保持抛出速度不变会怎样？':'箱子向左飞，小鸥会往哪边飘？注意两者之间的相互作用。'},
    {id:'dock',title:'真空停靠',attempts:dock.length,passed:docks,unit:'停稳',
      fact:dock.length?change(dock,v=>['左侧越界','停靠成功','右侧越界'][v+1])+'。左侧越界 '+(dock.length-over-docks)+' 次，右侧越界 '+over+' 次':'',
      tip:dock.at(-1)===0?'已在目标区停稳。换一档喷气强度，再估算需要提前多远减速。':
        dock.at(-1)===-1?'飞船从左侧出了界。目标在右侧，先向左喷气，再滑行。':
        over?'飞船从右侧出了界。滑行会保持速度，试试抵达目标之前就向右喷气。':'把飞船停在 8 米处，需要让位置和速度同时达标。'},
    {id:'brake',title:'反推时机',attempts:brake.length,passed:heights.length,unit:'种高度已比较',
      fact:heights.map(h=>h+' m 反推，触地 '+trial(h).impact.toFixed(2)+' m/s').join('；'),
      tip:missing.length?'下一组试试 '+missing[0]+' 米。其他条件不变，观察触地速度和余油。':'三组已对比。试着解释为什么过早反推可能耗尽燃料，过晚又来不及减速。'},
    {id:'landing',title:'手动回收',attempts:landing.length,passed:soft,unit:'完美着陆',
      fact:landing.length?change(landing,v=>['回收失败','硬着陆','完美着陆'][v])+'。硬着陆 '+hard+' 次，回收失败 '+(landing.length-hard-soft)+' 次':'',
      tip:landing.at(-1)===2?'上次达到完美着陆。再试一轮，在保持平稳的前提下比较剩余燃料。':'把反推实验用到手动回收，观察反推高度、落点和触地速度。'},
  ] as const
  const next=rows.find(r=>r.attempts&&r.id!=='brake'&&!r.passed)
    ??rows.find(r=>r.id==='brake'?missing.length>0:!r.attempts)
    ??rows[4]
  const insight=dock.length>1&&dock[0]!==0&&dock.at(-1)===0
    ?'第一次停靠时飞船越界了，最近一次你已经能在目标区停稳。'+(heights.length?'把这次经验和反推实验联系起来想一想，为什么两种飞行器都要在抵达目标前开始减速？':'换一档喷气强度，看看刹车距离有什么变化。')
    :good>0&&good<lift.length?'你找到了升力低于和高于重力的两种情况。试着把两种空速之间的间隔缩小，找出升力刚好越过重力的那一档。'
    :heights.length===3?'你比较了三种反推时机。在这组模拟里，24 米方案的触地速度最低。试着解释为什么更早反推也可能落得更重。'
    :rows.find(r=>r.attempts)?.fact??''
  const total=rows.reduce((n,r)=>n+r.attempts,0)
  return {rows,next,total,insight}
}
export function reportFacts(log:Notebook){
  const {rows,next}=analyze(log)
  return rows.filter(r=>r.attempts).map(r=>r.title+' · 共 '+r.attempts+' 次，'+(r.id==='brake'?'共比较 '+r.passed+' 种高度':r.unit+' '+r.passed+' 次')+'。'+r.fact).join('\n')+
    '\n下一步建议练习：'+next.title+'。'+next.tip
}
