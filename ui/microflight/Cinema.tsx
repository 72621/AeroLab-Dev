import {useState} from 'react'
import {Gull} from '../gull/Gull'
import {trial} from '../../rocket/brakeLab'
import {clock} from './lesson'
import {heights,compareHeight,medals,useRecords,temporary,lengths,type Film} from './records'
import {Review} from './Review'

const titles=['飞机为什么能飞？','没有空气，火箭靠什么飞？','火箭为什么能稳稳地降落？']
const awards=['升力观察员','星际领航员','回收实验员']
const goals=['调节空速，让升力超过重力','控制喷气，停稳在 8 米处','比较三个反推高度的触地速度']
function Cover({index:i}:{index:number}){
  return <svg viewBox="0 0 160 82" shapeRendering="crispEdges" aria-hidden="true">
    <rect width="160" height="82" fill={['#78d4ed','#132f57','#ffb16a'][i]}/>
    {i===1?<>{Array.from({length:38},(_,j)=><rect key={j} x={j*73%158} y={(j*j*11)%80} width="1.5" height="1.5" fill="white"/>)}
      <circle cx="147" cy="123" r="69" fill="#2a80b7" stroke="#89f1ff" strokeWidth="4"/>
      <path fill="#58ceab" d="M108 70h26v-6h13v5h13v13h-48z"/></>:<>
      <path fill="#fff9df" d="M8 26h6v-5h8v-6h13v6h6v5h8v5H8zm95 12h9v-6h8v-5h12v5h9v6h13v5h-51z"/>
      <path fill="#288fbb" d="M0 65h160v17H0z"/><path stroke="#a9f4ff" strokeWidth="2" d="M4 72h24m15 6h14m60-7h30"/>
    </>}
    {i===0?<g transform="translate(79 40) rotate(-13)" stroke="#193853" strokeWidth="2">
      <path fill="#ff903a" d="M-44 1l-9-17h9l13 12H0l-13-19H0L22-5H38V7h-75z"/>
      <path fill="#fff6d2" d="M-4 -6v-9h19l9 9zM-23 5h44L-8 23h-15L-7 8z"/>
      <path d="M40-16v34M35 1h9" strokeWidth="4"/>
    </g>:<g transform={i===1?'translate(80 39) rotate(-18)':'translate(80 30) rotate(-90) scale(.69)'}>
      <path d={i===1?"M-26-6h-15v3h-14v6h14v3h15":"M-26-6h-15v3h-4v6h4v3h15"} fill="#ff7137"/>
      <path d="M-26-3h-14v6h14" fill="#fff2a2"/>
      <path d="M-25-9v-10h7l12 9H16v3h8v4h6v6h-6v4h-8v3H-6l-12 9h-7V9z" fill="#fff8df" stroke="#183752" strokeWidth="2"/>
      <path d="M-21-9h6V9h-6zM14-9h4v3h5v3h6v6h-6v3h-5v3h-4z" fill="#ff7839"/>
      <rect x="-6" y="-6" width="12" height="12" fill="#37cdec" stroke="#183752" strokeWidth="3"/>
    </g>}
    {i===2&&<><path fill="#153957" d="M48 62h64l-7 10H55z"/><path d="M49 62h62" stroke="#ffdb61" strokeWidth="3" strokeDasharray="5 3"/></>}
  </svg>
}
function Badge({i,won}:{i:number;won:boolean}){
  return <span className={'medal'+(won?' won':'')}>
    <svg viewBox="0 0 24 28" width="34" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#e75b39" d="M5 15h14v13l-7-4-7 4z"/>
      <path fill="#ffcc4c" stroke="#173550" strokeWidth="2" d="M6 1h12v3h4v14h-4v3H6v-3H2V4h4z"/>
      <path fill="#183752" d={['M4 11l8-6 8 6v4l-8-5-8 5z','M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z','M10 5h4v6h4l-6 5-6-5h4zM5 16h14v2H5z'][i]}/>
    </svg>{awards[i]}{won?' ✓':''}
  </span>
}
type Props={report:()=>void;back:()=>void;open:(film:Film,time:number)=>void;recover:()=>void;training:boolean;train:(active:boolean)=>void}
export function Cinema({report,back,open,recover,training,train}:Props){
  const records=useRecords()
  const flags=medals(records)
  const count=flags.filter(Boolean).length
  const [cert,setCert]=useState(false)
  const [name,setName]=useState('')
  const [pick,setPick]=useState<number>()
  const run=pick?trial(pick):null
  function screen(next:boolean){train(next);window.scrollTo(0,0)}
  return <section className="cinema">
    <header><button onClick={training?()=>screen(false):back}>‹ {training?'放映厅':'学习岛'}</button>
      <h1>{training?'反推时机实验':'小鸥科学放映厅'}</h1><b>徽章 {count} / 3</b></header>
    {training?<div className="cine-lab">
      <Cover index={2}/>
      <div><h2>从多高开始反推，落地最轻？</h2>
        <p>同一枚模拟火箭从 86 米处下降。选择一个高度，从那里开始持续反推，低速辅助会自动收小推力。</p>
        {heights.map(h=>{
          const result=records.recovery.includes(h)?trial(h):null
          return <button key={h} aria-pressed={pick===h} onClick={()=>{setPick(h);compareHeight(h)}}>
            <b>{h} m</b><span>{result?result.label+' · '+result.impact.toFixed(2)+' m/s · 耗油 '+Math.round(result.spent)+'%':'点击试验 →'}</span>
          </button>
        })}
        {run&&<><p role="status">{run.emptyAt>0?'燃料在离甲板 '+run.emptyAt.toFixed(1)+' 米时耗尽，火箭又加速下落了。':run.impact>3?'开始反推时速度仍有 '+run.entry.toFixed(1)+' m/s，剩余距离不够减速。':'火箭有足够的距离减速，也有燃料维持缓降。'}</p><Review data={{kind:'brake',height:run.height}}/></>}
        <button className="primary" onClick={recover}>去海上回收挑战 →</button>
      </div>
    </div>:<div className="cine-grid">
      {titles.map((title,i)=>{
        const id=i===0?'lift':i===1?'orbit':'descent'
        const record=records[id]
        const resume=record.time>0&&record.time<lengths[id]
        return <article key={title}>
          <Cover index={i}/>
          <div><small>0{i+1}　{['航空 · 动画微课','航天 · 动画微课','回收 · 动画微课'][i]}</small>
            <h2>{title}</h2><p>{goals[i]}</p>
            <Badge i={i} won={flags[i]}/>
            <progress max={lengths[id]} value={record.best}/>
            <small>{'最远播放 '+clock(record.best)+' / '+clock(lengths[id])}</small>
            <footer><button className="primary" onClick={()=>open(id,resume?record.time:0)}>
              {resume?'继续 '+clock(record.time):record.time?'再看一次':'开始播放'} →</button>
              {resume&&<button onClick={()=>open(id,0)}>从头看</button>}
            </footer>
            {i===2&&<button className="cine-back" onClick={()=>screen(true)}>反推实训 · 已比较 {records.recovery.length} / 3 组 →</button>}
          </div>
        </article>
      })}
    </div>}
    <div className="cine-note"><Gull pose={count===3?'cheer':'point'}/>
      <span>{flags[2]&&training?'获得回收实验员徽章！ ':''}{count===3?'三枚科学徽章已集齐！':'完成各站实验即可获得徽章，集齐三枚解锁纪念证书。'}{temporary?'记录仅在本次页面有效。':'进度保存在此浏览器。'}</span>
      <button className="journal-link" onClick={report}>我的学习报告 ↗</button>
      {count===3&&<button className="primary" onClick={()=>setCert(true)}>领取纪念证书</button>}
    </div>
    {cert&&<Certificate name={name} change={setName} close={()=>setCert(false)}/>}
  </section>
}
function Certificate({name,change,close}:{name:string;change:(s:string)=>void;close:()=>void}){
  return <dialog ref={el=>{if(el&&!el.open)el.showModal()}} className="cine-cert" onCancel={close}>
    <div><small>AEROLAB　★　云端造物局</small><Gull pose="cheer"/>
      <h2>小小航空航天工程师</h2><h3>{name.trim()||'小小探索家'}</h3>
      <p>完成升力、真空推进和反推时机三项科学实验</p>
      <footer>{awards.map((a,i)=><Badge key={a} i={i} won/>)}</footer>
    </div>
    <footer><input aria-label="证书昵称" placeholder="填写昵称（可选）" value={name} maxLength={12} onChange={e=>change(e.target.value)}/>
      <button className="primary" onClick={()=>window.print()}>打印 / 存为 PDF</button>
      <button onClick={close}>关闭</button></footer>
  </dialog>
}
