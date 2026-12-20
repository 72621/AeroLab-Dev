import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent, MouseEvent } from 'react'
import { Gull, type Pose } from './Gull'
import { collision, glide, inside, MIN_BUMP, rebound, velocity, type Vec } from './motion'
import { firstVisit, rememberVisit } from './tour'

type Props={
  mentor:()=>void
  chat:()=>void
  archive:()=>void
  tour:()=>void
  reset:()=>void
  labels:boolean
  toggleLabels:()=>void
  count:number
  hint:string
}
const facts=[
  '迎角太大时，气流会从机翼表面分离，升力反而会下降。去风洞里试试吧！',
  '向着风起飞，飞机用更低的地速就能获得相同的空速。找找跑道旁的风向袋！',
  '我飞远路时会借助上升气流滑翔，滑翔机也会这样节省能量。',
  '火箭自己带着氧化剂，所以到了没有空气的太空，发动机依然能工作。'
]
const moods:Pose[]=['rest','wave','rest','think','rest','fly','rest','plan']
type Point={x:number;y:number}
const reactions:Record<string,Pose>={workshop:'plan',tunnel:'point',flight:'fly',tower:'tower',rocket:'space',recovery:'space',academy:'teach'}
const greeting='我是小鸥，点我一起探索晴空岛！'
export function MapGull({mentor,chat,archive,tour,reset,labels,toggleLabels,count,hint}:Props){
  const root=useRef<HTMLDivElement>(null)
  const bird=useRef<HTMLButtonElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  const drag=useRef<{id:number;start:Point;origin:Point;trail:(Point&{t:number})[];moved:boolean}|undefined>(undefined)
const reboundRef=useRef<number>(0)
  const [position,place]=useState<Point>()
  const [moving,setMoving]=useState(false)
  const [open,setOpen]=useState(false)
  const [welcome,setWelcome]=useState(firstVisit)
  const [fact,setFact]=useState(-1)
  const [happy,pet]=useState(0)
  const [speaking,speak]=useState(false)
  useEffect(()=>{
    if(!open&&!welcome)return
    speak(true)
    const timer=setTimeout(()=>speak(false),1900)
    return ()=>clearTimeout(timer)
  },[open,welcome,fact,happy])
  const [hover,setHover]=useState(false)
  const [nearby,reactTo]=useState<Pose>()
  const [tick,setTick]=useState(0)

  const [view,resize]=useState(()=>({w:window.innerWidth,h:window.innerHeight}))
  const left=(position?.x??0)<view.w/2
  useEffect(()=>{
    if(!welcome)return
    rememberVisit()
    const t=setTimeout(()=>setWelcome(false),7000)
    return ()=>clearTimeout(t)
  },[welcome])
  useEffect(()=>{
    if(moving||open||hover||welcome)return
    const t=setInterval(()=>setTick(i=>(i+1)%moods.length),3600)
    return ()=>clearInterval(t)
  },[moving,open,hover,welcome])
  useEffect(()=>{
    if(!happy)return
    const t=setTimeout(()=>pet(0),1550)
    return ()=>clearTimeout(t)
  },[happy])
  useEffect(()=>{
    function fit(){
      resize({w:window.innerWidth,h:window.innerHeight})
      place(p=>p&&clamp(p))
    }
    function outside(e:globalThis.PointerEvent){
      if(!root.current?.contains(e.target as Node)){
        setOpen(false)
        setWelcome(false)
      }
    }
    function look(e:globalThis.PointerEvent){
      const target=(e.target as Element).closest<HTMLElement>('[data-guide]')
      reactTo(target?reactions[target.dataset.guide!]:undefined)
    }
    document.addEventListener('pointerover',look)
    function escape(e:KeyboardEvent){
      if(e.key==='Escape'&&open){setOpen(false);bird.current?.focus()}
    }
    window.addEventListener('resize',fit)
    document.addEventListener('pointerdown',outside,true)
    document.addEventListener('keydown',escape)
    return ()=>{
      document.removeEventListener('pointerover',look)
      window.removeEventListener('resize',fit)
      document.removeEventListener('pointerdown',outside,true)
      document.removeEventListener('keydown',escape)
    }
  },[open])
  useLayoutEffect(()=>{
    if(!(open||welcome)||!root.current||!menu.current)return
    const r=root.current.getBoundingClientRect(), box=menu.current
    const above=r.top>box.offsetHeight+14
    const beside=!above&&r.bottom+box.offsetHeight>view.h-14
    const x=beside?(left?r.right+6:r.left-6-box.offsetWidth):r.left+r.width/2-68
    const y=above?r.top-box.offsetHeight-6:beside?r.top:r.bottom+6
    box.style.left=Math.max(10,Math.min(view.w-box.offsetWidth-10,x))+'px'
    box.style.top=Math.max(10,Math.min(view.h-box.offsetHeight-10,y))+'px'
    box.dataset.tail=beside?'none':above?'below':'above'
    box.style.setProperty('--tail',Math.max(20,Math.min(box.offsetWidth-30,r.left+r.width/2-box.offsetLeft))+'px')
  },[open,welcome,view,position,happy,fact,labels])
  function clamp(p:Point){
    const size=root.current?.offsetWidth??90
    return {x:Math.max(6,Math.min(window.innerWidth-size-6,p.x)),y:Math.max(6,Math.min(window.innerHeight-size-6,p.y))}
  }
  function start(e:PointerEvent<HTMLButtonElement>){
    if(!e.isPrimary||e.button!==0)return
    const {left:x,top:y}=root.current!.getBoundingClientRect()
    drag.current={id:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:{x,y},trail:[{x:e.clientX,y:e.clientY,t:e.timeStamp}],moved:false}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e:PointerEvent<HTMLButtonElement>){
    const d=drag.current
    if(!d||e.pointerId!==d.id||!e.buttons)return
    const dx=e.clientX-d.start.x,dy=e.clientY-d.start.y
    if(!d.moved&&Math.hypot(dx,dy)<6)return
    d.moved=true
    d.trail.push({x:e.clientX,y:e.clientY,t:e.timeStamp})
    if(d.trail.length>12)d.trail.shift()
    setOpen(false);setWelcome(false);setMoving(true)
    place(clamp({x:d.origin.x+dx,y:d.origin.y+dy}))
  }
  function finish(release?:Point&{t:number}){
    const d=drag.current
    drag.current=undefined
    setMoving(false);setTick(0)
    if(!d?.moved||!position)return
    const last=d.trail[d.trail.length-1]
    const v=velocity(d.trail,release??{x:last.x,y:last.y,t:last.t})
    const size=root.current?.offsetWidth??90
    const speed=Math.hypot(v.x,v.y)
    if(speed>=MIN_BUMP){
      const hit=collision(position,v,{w:window.innerWidth,h:window.innerHeight,size})
      if(hit)animateRebound(hit.at,hit.outgoing)
      else animateFling(position,v,{w:window.innerWidth,h:window.innerHeight,size})
    }
  }
  function wallOf(prevV:Vec,at:Vec,
    b:{w:number;h:number;size:number},out:Vec):Vec{
    const maxX=b.w-b.size-6,maxY=b.h-b.size-6
    const fx=out.x!==prevV.x,fy=out.y!==prevV.y
    const wx=fx?(prevV.x<0?6:maxX):at.x
    const wy=fy?(prevV.y<0?6:maxY):at.y
    return {x:wx,y:wy}
  }
  // 松手时不在边上：先按弹性滑行撞到边框，再转衰减回弹（四个方向都触发）
  function animateFling(from:Vec,vel:Vec,b:{w:number;h:number;size:number}){
    cancelAnimationFrame(reboundRef.current)
    setMoving(true)
    let last=performance.now(),p={...from},v={...vel}
    const step=(now:number)=>{
      const dt=Math.min(.05,(now-last)/1000);last=now
      const prev={...v}
      const seg=glide(p,v,dt,b)
      if(seg.hit){
        const wall=wallOf(prev,seg.at,b,seg.v)
        animateRebound(wall,seg.v)
        return
      }
      p=seg.at;v=seg.v
      place(inside(seg.at,b))
      if(Math.hypot(v.x,v.y)>=55&&now-last<3000)reboundRef.current=requestAnimationFrame(step)
      else setMoving(false)
    }
    reboundRef.current=requestAnimationFrame(step)
  }
  function animateRebound(at:Vec,v:Vec){
    cancelAnimationFrame(reboundRef.current)
    const size=root.current?.offsetWidth??90
    const b={w:window.innerWidth,h:window.innerHeight,size}
    setMoving(true)
    let last=performance.now(),p={...at},vel={...v}
    const step=(now:number)=>{
      const dt=Math.min(.05,(now-last)/1000);last=now
      const next=rebound(p,vel,dt*.45,b)
      p=next.at;vel=next.v
      place(inside(next.at,b))
      if(Math.hypot(vel.x,vel.y)>=55&&now-last<3000)reboundRef.current=requestAnimationFrame(step)
      else setMoving(false)
    }
    reboundRef.current=requestAnimationFrame(step)
  }
  function action(fn:()=>void){
    setOpen(false);setWelcome(false);setTick(0);pet(0);fn()
  }
  const pose=moving?'fly':happy?'cheer':open?fact<0?'point':'teach':hover||welcome?'wave':nearby??moods[tick]
  return <div ref={root} className={'map-gull'+(left?'':' facing-left')+(moving?' carrying':'')}
    style={position?{left:position.x,top:position.y}:undefined}>
    <button className="pet" aria-expanded={open} aria-label="小鸥，打开互动菜单" title="点我聊聊，拖动可以换位置"
      ref={bird} onPointerDown={start} onPointerMove={move}
      onPointerUp={()=>setMoving(false)}
      onPointerCancel={()=>finish()} onPointerEnter={()=>setHover(true)} onPointerLeave={()=>setHover(false)}
      onClick={e=>{
        const moved=e.detail!==0&&drag.current?.moved
        finish({x:e.clientX,y:e.clientY,t:e.timeStamp})
        if(moved)return
        setWelcome(false);setFact(-1);setOpen(!open)
      }}>
      <span className="gull-shadow"/>
      <span className={'gull-motion pose-'+pose}><Gull pose={pose} talking={speaking&&(open||welcome)}/></span>
      {happy>0&&<svg key={happy} className="gull-love" viewBox="0 0 11 9" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#fa544f" stroke="#fff" strokeWidth=".7" d="M1 2h1V1h2v1h1v1h1V2h1V1h2v1h1v3H9v1H8v1H7v1H4V7H3V6H2V5H1Z"/>
      </svg>}
    </button>
    {(welcome||open)&&<div className="bird-chat" ref={menu}>
      {welcome?<button className="hello-gull" onClick={()=>{setWelcome(false);setOpen(true)}}>{greeting}</button>:<>
        <div className="heading"><strong>小鸥 · 飞行向导</strong><button aria-label="收起对话" onClick={()=>action(()=>bird.current?.focus())}>×</button></div>
        <p aria-live="polite">{happy?'啾！下次起飞，我来给你领航！':fact<0?hint:facts[fact]}</p>
        <div className="bird-options">
          <button onClick={()=>action(tour)}>带我逛逛</button>
          <button onClick={()=>action(chat)}>自由对话</button>
          <button onClick={()=>action(mentor)}>问导师</button>
          <button onClick={()=>{pet(0);setFact((fact+1)%facts.length)}}>讲个冷知识</button>
          <button onClick={()=>pet(n=>n+1)}>摸摸头 ♡</button>
          <button onClick={()=>action(archive)}>飞行档案{count?' · '+count:''}</button>
          <button onClick={()=>action(toggleLabels)}>{labels?'隐藏地标':'显示地标'}</button>
        </div>
        <div className="bird-tools"><span>拖动旋转 · 双指或滚轮缩放</span>
          <button onClick={()=>action(()=>{place(undefined);reset()})}>复位</button>
        </div>
      </>}
    </div>}
  </div>
}
