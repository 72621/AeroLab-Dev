import { useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Plane } from './Models'
import { axleY } from './blocks'
import { criticalAngle } from '../physics/flight'
import type { Design } from '../shared/types'

// 同一架体素飞机，正交投影到分层的像素海岸上。
function Aircraft({design,paused}:{design:Design; paused:boolean}){
  const {width,height}=useThree(state=>state.size)
  const scale=Math.min(width/13.8,height/6.7)
  return <>
    <hemisphereLight args={['#fffeeb','#c1dafa',1.65]}/>
    <directionalLight position={[4,9,4]} intensity={2.1} color="#fff2dc"/>
    <directionalLight position={[-3,3,-5]} intensity={.75} color="#b9f4ff"/>
    <group scale={scale} rotation={[.35,-.42,0,'XYZ']}>
      <group rotation-z={design.alpha*Math.PI/180}>
        <group position-y={-axleY}>
          <Plane area={design.area} power={design.power} paused={paused}/>
        </group>
      </group>
    </group>
  </>
}

function Shore(){
  return <svg className="shore" aria-hidden="true" viewBox="0 0 240 112" preserveAspectRatio="none" shapeRendering="crispEdges">
    <defs>
      <g id="puff">
        <path fill="#c1ecff" d="M0 11h4V8h5V5h4V2h10v3h5v3h7v3h4v3H0z"/>
        <path fill="#fffef3" d="M0 10h4V7h5V4h4V1h3V0h6v2h3v5h6v2h4v2H24V9h-7v2H0z"/>
        <path fill="#e4faff" d="M4 11h12V9h8v2h8v2H4z"/>
      </g>
      <g id="pine">
        <path fill="#1c5265" d="M-1 0v-8h2v8z"/>
        <path fill="#147468" d="M-3-2v-3h1v-3h1v-3h2v3h1v3h1v3z"/>
        <path fill="#54ab68" d="M-1-11h2v3h1v3h1v2H0v-4h-1z"/>
      </g>
      <g id="islet">
        <path fill="#9ce6d7" d="M-3 2h6v-2h43v2h7v2H-3z"/>
        <path fill="#467288" d="M0 2v-5h7v-4h6v-4h14v3h4v2h5v4h6v2h4v2z"/>
        <path fill="#739399" d="M25-7h6v3h4v4h-6v-3h-4zm-11-1h4v7h-4z"/>
        <path fill="#2d8369" d="M-1-1v-4h7v-4h7v-3h14v2h4v2h5v3h3v3h-7v-2h-8v-3H11v3H5v3z"/>
        <path fill="#8ac75c" d="M3-5v-2h4v-3h6v-3h14v2h4v2h4v3h-6v-2h-8v-2h-9v2H8v3z"/>
        <path fill="#ffe0a0" d="M0 1h8v-2h5v2h23v-2h5v1h5v2H0z"/>
        {[2,7,11,30,36].map((x,i)=><use key={x} href="#pine" transform={'translate('+x+' '+[-3,-7,-9,-8,-3][i]+') scale('+[.75,1.1,.65,.78,.6][i]+')'}/>)}
      </g>
    </defs>
    <g className="cloud-bank">
      <use href="#puff" transform="translate(-7 29) scale(1.34)"/>
      <use href="#puff" transform="translate(52 13) scale(.68)"/>
      <use href="#puff" transform="translate(167 20) scale(.94)"/>
      <use href="#puff" transform="translate(214 35) scale(1.42)"/>
      <use href="#puff" transform="translate(14 60) scale(.63)"/>
      <use href="#puff" transform="translate(179 64) scale(.75)"/>
    </g>
    <path fill="#a0d9df" d="M0 79h8v-4h9v-4h6v3h8v4h7v-3h12v4h6v4h12v-5h5v-4h7v-4h7v4h7v5h8v4h9v-3h17v-3h9v-6h7v-3h9v4h8v6h17v-4h8v-3h12v5h8v3h9v-7h6v-5h19v24H0z"/>
    <path fill="#76becd" d="M0 83h40v-3h8v-2h8v3h4v3h24v-3h6v-3h9v4h7v3h29v-4h19v-4h8v-3h7v4h8v4h9v-3h6v-3h20v5h28v10H0z"/>
    <path fill="#59cddc" d="M0 86h240v26H0z"/>
    <path fill="#30b0d0" d="M0 94h240v18H0z"/>
    <path fill="#258fbf" d="M0 104h240v8H0z"/>
    {Array.from({length:70},(_,i)=><rect key={i} x={(i*73)%240} y={86+i*19%26} width={2+i*17%10} height={i%7===0?1.5:.65} fill={i%3?'#a5f5ea':'#fffce4'} opacity={i%4?.7:1}/>)}
    <use href="#islet" transform="translate(150 91) scale(.48)"/>
    <use href="#islet" transform="translate(-5 100) scale(1.12)"/>
    <g transform="translate(18 86)">
      <path fill="#254a64" d="M-4 0v-6h1v-9h-2v-2h2v-5h6v5h2v2H3v9h1v6z"/>
      <path fill="#fff4d6" d="M-2-15h4v9h1v6h-6v-6h1z"/>
      <path fill="#f8653d" d="M-2-12h4v4h-4zm-1 7h6v3h-6zm-1-17v-1h2v-2h4v2h2v1z"/>
      <path fill="#ffd351" d="M-2-21h4v3h-4z"/>
      <path fill="#35536b" d="M-1-3h2v3h-2zM0-25v-3h1v3z"/>
    </g>
    <use href="#islet" transform="translate(253 105) scale(-1.31 1.31)"/>
    <use href="#islet" transform="translate(221 104) scale(.85)"/>
    {[0,1,2].map(i=><path key={i} fill="#276484" transform={'translate('+(44+i*7)+' '+[43,40,44][i]+')'} d="M0 0h2v1h1V0h2v1H4v1H1V1H0z"/>)}
  </svg>
}

function Air({alpha,wind}:{alpha:number;wind:number}){
  const separation=Math.min(1,Math.max(0,(alpha-criticalAngle)/7))
  return <svg className="sky-trails" aria-hidden="true" viewBox="0 0 720 336" preserveAspectRatio="none">
    {[-2,-1,0,1,2].map(i=>{
      const y=155+21*i, rise=13+alpha*.7, wake=i<=0?separation:0
      const path='M745 '+y+' H580 C480 '+y+' 440 '+(y-rise)+' 387 '+(y-rise)+
        ' S255 '+(y+alpha-70*wake)+' 214 '+(y+alpha-43*wake)+
        (wake ? ' c-60 65 24 25 -15 -7 s-73 46 -113 22 H-20' : ' H-20')
      return <g key={i} fill="none" stroke={wake?'#ff7637':'#fff'}>
        <path d={path} opacity=".32" strokeWidth="1.5"/>
        <path d={path} strokeWidth="3" strokeDasharray="30 110" style={{animationDuration:60/wind+'s',animationDelay:i*.24+'s'}}/>
      </g>
    })}
  </svg>
}

export function Coast({design,wind}:{design:Design;wind:number}){
  const [paused,setPaused]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [supported]=useState(()=>!!document.createElement('canvas').getContext('webgl2'))
  const stall=design.alpha>criticalAngle
  return <div className={'coast'+(paused?' still':'')}>
    <Shore/>
    <Air alpha={design.alpha} wind={wind}/>
    {supported?<div className="sky-plane">
      <Canvas orthographic camera={{position:[0,0,900],near:.1,far:2000,zoom:1}} gl={{alpha:true,antialias:false}} dpr={1} frameloop={paused?'demand':'always'}>
        <Aircraft design={design} paused={paused}/>
      </Canvas>
    </div>:<div className="no-plane">当前浏览器未启用 WebGL 2，可继续操作下方仪表。</div>}
    <div className={'flow-state'+(stall?' stall':'')}><i/>{stall?'气流分离':design.alpha===criticalAngle?'临界迎角':'气流附着'}</div>
    <button className="freeze" onClick={()=>setPaused(!paused)} aria-label={paused?'播放动画':'暂停动画'}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d={paused?'M3 1l11 7-11 7z':'M3 2h3v12H3zm7 0h3v12h-3z'}/></svg>
    </button>
    <span className="wind-tag">←　来流 {wind} m/s</span>
  </div>
}
