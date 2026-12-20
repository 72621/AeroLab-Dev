import {Showcase} from './FlightShow'
import {useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {FlightDeck} from './FlightDeck'
import css from './style.css?inline'

function load(){
  const url=new URL(import.meta.env.DEV?'./ui/gesture/tracker.ts':'./hand/tracker.js',document.baseURI)
  return import(/* @vite-ignore */ url.href) as Promise<typeof import('./tracker')>
}
export function TowerFlight({wind,area,exit,demo=false,practice=false}:{wind:number;demo?:boolean;practice?:boolean;area:number;exit:(ready:boolean|'landed')=>void}){
  const root=useRef<HTMLDivElement>(null)
  const [host,setHost]=useState<ShadowRoot>()
  useLayoutEffect(()=>{
    const el=root.current!
    setHost(el.shadowRoot??el.attachShadow({mode:'open'}))
    window.scrollTo(0,0)
  },[])
  return <div ref={root}>{host&&createPortal(<>
    <style>{css}</style>
    {demo?<Showcase label="返回塔台" close={()=>exit(false)}/>:<FlightDeck wind={wind} area={area} load={load}
      exit={practice?undefined:exit} back={practice?()=>exit(false):undefined}/>}
  </>,host)}</div>
}
