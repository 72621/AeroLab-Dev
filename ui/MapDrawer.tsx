import { useEffect, useRef, useState } from 'react'
import type { Mode } from '../shared/types'
import { pins } from '../scene/Models'
import { Sky } from './gull/Guide'
import './map-drawer.css'

type Site=Exclude<Mode,'base'>
const notes:Record<Site,string>={
  academy:'看动画，做升力实验',
  workshop:'调整机翼、质量和动力',
  tunnel:'观察气流与失速',
  flight:'在 200 米跑道验证设计',
  tower:'指挥飞机滑行与起飞',
  rocket:'组装火箭，点火发射',
  recovery:'让火箭平稳落在平台上'
}
const route:Site[]=['academy','workshop','tunnel','flight','tower','rocket','recovery']

function Landmark({id}:{id:Mode}){
  const ink='#173952',cream='#fffbea',gold='#ffce4f',red='#eb623a',blue='#3889c1'
  return <svg className="landmark" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
    {id==='base'&&<>
      <path fill={ink} d="M1 5l7-3 8 3 7-3v17l-7 3-8-3-7 3z"/>
      <path fill="#82d7e9" d="M3 6l5-2v13l-5 2zm13 1 5-2v13l-5 2z"/>
      <path fill="#adcf62" d="M8 4l8 3v13l-8-3zM3 10l5-2v5l-5 3zm13 5 5-3v4l-5 2z"/>
      <path fill={red} stroke={ink} d="M9 4h6v2h2v5h-2v2h-2v3h-2v-3H9v-2H7V6h2z"/>
      <path fill={cream} d="M10 7h4v3h-4z"/>
    </>}
    {id==='academy'&&<>
      <path fill={ink} d="M1 5h8v1h6V5h8v15h-8v1H9v-1H1z"/>
      <path fill={cream} d="M3 3h6v1h2v14H9v-1H3zm10 1h2V3h6v14h-6v1h-2z"/>
      <path fill={blue} d="M4 7h5v1H4zm0 3h5v1H4zm0 3h4v1H4zm11-3h5v1h-5zm0 3h5v1h-5z"/>
      <path fill={red} d="M15 3h4v6l-2-2-2 2z"/>
    </>}
    {id==='workshop'&&<>
      <path fill={ink} d="M2 8h3V6h3V4h8v2h3v2h3v13H2z"/>
      <path fill={blue} d="M3 9h3V7h3V5h6v2h3v2h3v2H3z"/>
      <path fill={cream} d="M3 12h18v8h-3v-6H6v6H3z"/>
      <path fill={gold} d="M8 16h8v2H8zm3-1h2v5h-2z"/>
    </>}
    {id==='tunnel'&&<>
      <path fill={ink} d="M2 2h20v20H2z"/>
      <path fill={red} fillRule="evenodd" d="M3 3h18v18H3zM6 6v12h12V6z"/>
      {[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+' 12 12)'} fill="#90daef" d="M11 7h4v2h-2v3h-2z"/>)}
      <path fill={gold} d="M10 10h4v4h-4z"/>
    </>}
    {id==='flight'&&<>
      <path fill={ink} d="M1 6h4v3h5V2h4l3 7h4v2h2v4h-6l-3 7h-4v-7H5v2H1z"/>
      <path fill={red} d="M2 7h2v4h16v3H2zm9-4h2l2 7h-4zm0 12h4l-2 6h-2z"/>
      <path fill={cream} d="M5 11h16v1H5z"/>
    </>}
    {id==='tower'&&<>
      <path fill={ink} d="M15 1h2v5h4v5h-2v3h-3v6h3v2H5v-2h3v-6H5v-3H3V6h12z"/>
      <path fill={cream} d="M10 14h4v6h-4zM5 5h14v2H5z"/>
      <path fill={red} d="M15 1h2v2h-2zM5 5h3v2H5zm6 0h3v2h-3zm6 0h2v2h-2zM9 16h6v2H9z"/>
      <path fill="#83ddf9" d="M5 8h4v3H5zm5 0h4v3h-4zm5 0h4v3h-4z"/>
    </>}
    {id==='rocket'&&<>
      <path fill={ink} d="M11 1h2v2h2v3h2v7h2v2h2v6h-4v-2H7v2H3v-6h2v-2h2V6h2V3h2z"/>
      <path fill={cream} d="M9 6h6v11H9z"/>
      <path fill={red} d="M11 2h2v2h2v3H9V4h2zM5 16h2v3H5zm12 0h2v3h-2zM10 19h4v3h-4z"/>
      <path fill={blue} d="M10 9h4v4h-4z"/><path fill={gold} d="M11 19h2v4h-2z"/>
    </>}
    {id==='recovery'&&<>
      <path fill={ink} d="M3 5h18v13H3zM1 18h22v2H1z"/>
      <path fill={gold} d="M4 6h16v1H4zm0 10h16v1H4z"/>
      <path fill={cream} d="M7 8h2v3h6V8h2v7h-2v-2H9v2H7z"/>
      <path fill={blue} d="M2 20h5v2H2zm8 0h5v2h-5zm8 0h5v2h-5z"/>
    </>}
  </svg>
}

function HandMark(){
  return <svg aria-hidden="true" className="landmark" viewBox="0 0 24 24" shapeRendering="crispEdges">
    <path fill="#173952" d="M3 11h4V4h3V2h4v2h3v3h4v11h-2v3h-2v2H9v-3H7v-2H5v-3H3z"/>
    <path fill="#fffbea" d="M5 12h2v2h2V6h1v5h2V4h1v7h2V6h1v6h2V9h1v8h-2v2H9v-2H7v-2H5z"/>
    <path fill="#2a98c3" d="M10 19h7v2h-7zM1 3h2v4H1zm2-2h3v2H3zm17 1h2v3h-2z"/>
  </svg>
}

export function MapDrawer({mode,go,gesture=false,onGesture}:{mode:Mode;go:(id:Mode)=>void;gesture?:boolean;onGesture:()=>void}){
  const drawer=useRef<HTMLDialogElement>(null)
  const [open,setOpen]=useState(false)
  const [preview,setPreview]=useState<Mode>()
  useEffect(()=>{
    if(!open||!preview||mode!=='base')return
    const pin=document.querySelector('.island-map [data-guide="'+preview+'"]')
    pin?.classList.add('atlas-highlight')
    return ()=>pin?.classList.remove('atlas-highlight')
  },[open,preview,mode])
  function visit(id:Mode){
    drawer.current?.close()
    if(id!==mode||gesture)go(id)
  }
  return <>
    {mode==='base'&&<button className="map-tab gesture-tab" onClick={onGesture}>
      <HandMark/><span>手势驾驶</span>
    </button>}
    <button className="map-tab" aria-label="地图入口" aria-haspopup="dialog" aria-expanded={open}
      onClick={()=>{drawer.current?.showModal();setOpen(true)}}>
      <Landmark id="base"/><span>地图入口</span>
    </button>
    <dialog ref={drawer} className="map-drawer" aria-labelledby="atlas-title"
      onClose={()=>{setOpen(false);setPreview(undefined)}}
      onClick={e=>{if(e.target===drawer.current)drawer.current.close()}}>
      <div className="atlas-sheet">
        <div className="atlas-art">
          <Sky/>
          <button aria-label="关闭地图入口" onClick={()=>drawer.current?.close()}>×</button>
        </div>
        <div className="atlas-heading"><h2 id="atlas-title">晴空岛地图</h2>
          {mode!=='base'&&<button onClick={()=>visit('base')}>返回全岛 ↗</button>}
        </div>
        <div className="atlas-stops" role="navigation" aria-label="岛上目的地">
          <button data-site="gesture" aria-current={gesture?'page':undefined}
            onClick={()=>{drawer.current?.close();onGesture()}}>
            <span className="atlas-tile"><HandMark/></span>
            <span>手势驾驶<small>用手掌控制俯仰和滚转</small></span>
            {gesture?<b>当前</b>:<i aria-hidden="true">›</i>}
          </button>
          {route.map(id=><button key={id} data-site={id} aria-current={!gesture&&mode===id?'page':undefined}
            onFocus={()=>setPreview(id)} onBlur={()=>setPreview(undefined)} onPointerEnter={()=>setPreview(id)}
            onPointerLeave={()=>setPreview(undefined)} onClick={()=>visit(id)}>
            <span className="atlas-tile"><Landmark id={id}/></span>
            <span>{pins.find(p=>p.mode===id)?.name}<small>{notes[id]}</small></span>
            {!gesture&&mode===id?<b>当前</b>:<i aria-hidden="true">›</i>}
          </button>)}
        </div>
      </div>
    </dialog>
  </>
}
