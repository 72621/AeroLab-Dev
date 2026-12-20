import { useEffect } from 'react'
import { Gull } from './Gull'
import './arrival.css'

// Three offset banks break up the edges as the fog opens over the runway.
function Fog() {
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" shapeRendering="crispEdges">
    <path fill="#b5dfed" d="M0 0H89V8H94V18H99V26H93V32H86V40H81V52H87V58H95V65H100V79H92V88H86V96H81V100H0Z"/>
    <path fill="#d8f1f6" d="M0 0H84V10H90V16H95V24H89V29H78V35H73V48H77V56H83V63H92V71H96V77H85V83H80V92H72V100H0Z"/>
    <path fill="#f4fcfb" d="M0 0H79V14H86V21H77V25H68V31H63V49H69V58H75V67H88V74H77V79H69V86H61V100H0Z"/>
    <path fill="#e2f5fa" d="M0 12H16V8H29V15H43V21H52V28H34V25H17V30H0ZM0 73H20V67H33V63H45V69H57V75H35V79H0Z"/>
  </svg>
}

export function Arrival({finish}:{finish:()=>void}) {
  useEffect(()=>{
    const timer=window.setTimeout(finish,6100)
    return ()=>window.clearTimeout(timer)
  },[finish])
  return <div className="arrival" onAnimationEnd={e=>{
    if(e.animationName==='arrival-end')finish()
  }}>
    <div className="arrival-mist" aria-hidden="true"><Fog/><Fog/></div>
    <div className="arrival-shadow"/>
    <div className="arrival-bird">
      <Gull pose="fly" className="incoming"/>
      <Gull pose="wave" className="landed"/>
    </div>
    <button type="button" onClick={finish}>跳过开场 »</button>
  </div>
}
