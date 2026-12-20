import { useEffect, useState } from 'react'
import {record} from './journal'
import { advance, initial, outcome, target } from './orbit'

export function useDock(){
  const [ship,setShip]=useState(initial)
  const [step,setStep]=useState<{a:number;s:number}|null>(null)
  const [last,setLast]=useState<number|null>(null)
  const [power,setPower]=useState(2)
  const [seconds,setSeconds]=useState(1)
  useEffect(()=>{
    if(!step)return
    const {s,a}=step
    setLast(a)
    const start=performance.now(),from=ship
    let id=0
    function frame(now:number){
      const dt=Math.min(s,Math.max(0,(now-start)/1000))
      const next=advance(from,a,dt)
      setShip(next)
      const result=outcome(next)
      if(dt>=s||result==='outside'){
        if(result!=='open')record('dock',result==='docked'?0:next.x<0?-1:1)
        setStep(null)
      }
      else id=requestAnimationFrame(frame)
    }
    id=requestAnimationFrame(frame)
    return ()=>cancelAnimationFrame(id)
  },[step])
  function reset(){setLast(null);setStep(null);setShip(initial);setPower(2);setSeconds(1)}
  return {ship,last,step,setStep,power,setPower,seconds,setSeconds,reset}
}
type Dock=ReturnType<typeof useDock>
export function DockTask({dock,play}:{dock:Dock;play:()=>void}){
  const {ship,step,setStep,power,setPower,seconds,setSeconds,reset}=dock
  const status=outcome(ship)
  const locked=!!step||status!=='open'
  return <div className="mf-task mf-dock">
    <h2>停在 8 米处</h2>
    <p>每步结束暂停计时，速度保留。误差 ≤ 0.25 m，速率 ≤ 0.1 m/s。</p>
    <strong>喷气强度 · 加速度</strong>
    <div className="mf-presets">{[1,2,3].map(n=><button key={n} disabled={locked} aria-pressed={power===n} onClick={()=>setPower(n)}>{n} m/s²</button>)}</div>
    <strong>单步时长</strong>
    <div className="mf-presets">{[.5,1,2].map(n=><button key={n} disabled={locked} aria-pressed={seconds===n} onClick={()=>setSeconds(n)}>{n} 秒</button>)}</div>
    <div className="mf-presets">{['← 左喷','滑行','右喷 →'].map((name,i)=><button key={name} disabled={locked} onClick={()=>setStep({a:(1-i)*power,s:seconds})}>{name}</button>)}</div>
    <p role="status">{step?'执行中…':status==='docked'?'停稳了！你掌握了反向喷气。':status==='outside'?'驶出实验区，重试时早点减速。':ship.v===0?(ship.x<target?'向左喷气，向右出发。':'向右喷气，向左返回。'):
      '按当前强度，'+(ship.v>0?'右喷':'左喷')+'约 '+Math.abs(ship.v/power).toFixed(2)+' 秒可停下。'}</p>
    <details><summary>查看停靠提示</summary>用 2 m/s² 左喷 1 秒，滑行 3 秒到 7 米处，再右喷 1 秒。</details>
    <div className="mf-presets"><button onClick={reset}>重新实验</button><button disabled={!!step} onClick={play}>{status==='docked'?'继续播放':'跳过实验'} →</button></div>
  </div>
}
export function GuessTask({answer,choose,play}:{answer:number;choose:(i:number)=>void;play:()=>void}){
  return <div className="mf-task">
    <h2>小鸥会往哪儿飘？</h2>
    <p>小鸥和箱子起初都静止。箱子往左扔，小鸥呢？</p>
    <div className="mf-presets">{['← 向左','不动','向右 →'].map((text,i)=><button key={i} aria-pressed={answer===i} onClick={()=>choose(i)}>{text}</button>)}</div>
    <p role="status">{answer<0?'先猜一猜，再看慢动作。':answer===2?'猜对啦！箱子也在向右推小鸥。':'再想想，箱子也会给小鸥一个反方向的力。'}</p>
    <button className="primary" onClick={play}>{answer<0?'直接看结果':'看慢动作'} →</button>
  </div>
}
