import {useRef,useState} from 'react'
import type { Design } from '../shared/types'
import { partIds, type PartId } from '../scene/blocks'
import { AssemblyScene, PartIcon } from '../scene/AssemblyScene'
import { Gull } from './gull/Gull'
import './assembly.css'

const parts:Record<PartId,{name:string;job:string;why:string}>={
  body:{name:'机身',job:'连接和承载',why:'机身把机翼、尾翼和动力组连成一体，也装载人员和货物。载得越重，平飞时需要的升力就越大。'},
  wing:{name:'主翼',job:'产生升力',why:'机翼使气流向下偏转，空气给机翼向上的作用力。其他条件相同时，增大翼面积通常能增加升力。'},
  tail:{name:'尾翼',job:'稳定飞行方向',why:'水平尾翼帮助控制机头抬起或低下，垂直尾翼帮助机头保持航向。它们离重心较远，小小的力也能让飞机转动。'},
  cabin:{name:'驾驶舱',job:'观察与操纵',why:'飞行员透过舷窗观察跑道，从仪表读取空速和高度，再用操纵杆、脚蹬和油门控制飞机。'},
  gear:{name:'起落架',job:'地面支撑与缓冲',why:'机轮让飞机能沿跑道滑跑，减震装置在落地时吸收冲击，保护机身。试试转动模型，从下方看看轮子。'},
  engine:{name:'动力组',job:'提供向前的推力',why:'发动机带动螺旋桨，把空气向后加速，空气便给飞机向前的推力。速度上来后，主翼就能产生更多升力。'}
}
type Props={
  design:Design
  installed:PartId[]
  change:(next:PartId[])=>void
  tune:()=>void
  launch:()=>void
}
export function Assembly({design,installed,change,tune,launch}:Props){
  const [selected,select]=useState<PartId>()
  const last=useRef<{id:PartId;time:number}|undefined>(undefined)
  const done=installed.length===partIds.length
  const info=selected&&parts[selected]
  const fitted=selected&&installed.includes(selected)
  function install(id:PartId){
    select(id)
    last.current=undefined
    if(!installed.includes(id))change([...installed,id])
  }
  function choose(id:PartId,detail:number){
    select(id)
    const time=performance.now()
    if(detail===2||(last.current?.id===id&&time-last.current.time<400)){
      install(id)
    }else last.current={id,time}
  }
  function clear(){
    select(undefined);last.current=undefined;change([])
  }
  return <div className="assembly">
    <section className="blueprint" aria-label="飞机装配图">
      <div className="plan-caption">
        <strong><i/>{done?'组装完成':'飞机组装'}</strong>
        <span className="build-meter">{partIds.map((id,index)=><i key={id} className={index<installed.length?'filled':''}/>)}</span>
        <output aria-label="已装零件">{installed.length} / {partIds.length}</output>
      </div>
      <AssemblyScene design={design} selected={selected} installed={installed}/>
      <div className="plan-actions">
        <button disabled={!installed.length} onClick={()=>{
          select(installed.at(-1));last.current=undefined;change(installed.slice(0,-1))
        }}>↶ 撤销</button>
        <button disabled={!installed.length} onClick={clear}>重新组装</button>
      </div>
      <div className="part-brief" aria-live="polite">
        <Gull pose={done?'cheer':selected?'teach':'plan'}/>
        <div><h2>{info?<>{info.name}<span>{info.job}</span></>:done?'六组零件已就位！':installed.length?'继续组装':'选一个零件，开始组装'}</h2>
          <p>{info?.why??(done?'转动飞机检查各个部件，再去调校参数，或者直接试飞，看看它能否在跑道内离地。':'单击零件，看看它有什么用。双击就能装到虚线标出的位置。六组零件可以按任意顺序安装，拖动蓝图能转动飞机。')}</p>
        </div>
      </div>
    </section>
    <aside className="parts-bin" aria-label="飞机零件">
      <div className="heading"><h1>零件架</h1><span>单击看作用 · 双击安装</span></div>
      <div className="parts-grid">
        {partIds.map((id,i)=>{
          const on=installed.includes(id)
          return <button key={id} className={'part'+(on?' mounted':'')} data-part={id}
            aria-label={parts[id].name+(on?'，已安装':'，未安装')} aria-pressed={id===selected}
            onClick={e=>choose(id,e.detail)} onDoubleClick={()=>install(id)}>
            <span aria-hidden="true">{on?'✓':'0'+(i+1)}</span>
            <PartIcon id={id} design={design}/>
            <b>{parts[id].name}</b>
          </button>
        })}
      </div>
      {done?<div className="assembly-next">
        <button className="secondary" onClick={tune}>调校参数</button>
        <button className="primary" onClick={launch}>自动试飞 →</button>
      </div>:<>
        <button className="primary fit-piece" disabled={!selected||!!fitted} onClick={()=>selected&&install(selected)}>
          {fitted?'✓ 已安装'+info?.name:selected?'安装'+info?.name:'请选择零件'}
        </button>
        <button className="skip-kit" onClick={tune}>使用整机，直接调参 →</button>
      </>}
    </aside>
  </div>
}
