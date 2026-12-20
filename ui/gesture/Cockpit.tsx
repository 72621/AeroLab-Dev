import type {Flight} from './flight'
import {deck} from './flight'

function Dial({x,title,text,angle}:{x:number;title:string;text:string;angle:number}){
  return <g transform={'translate('+x+' 437)'}>
    <circle r="49" fill="#0b2034" stroke="#7194a6" strokeWidth="4"/>
    {Array.from({length:13},(_,i)=><path key={i} d="M0 -42v7" transform={'rotate('+(i*20-120)+')'} stroke="#f8eabe" strokeWidth="3"/>)}
    <path d="M-3 3L0 -36 3 3Z" fill="#ff9c47" transform={'rotate('+angle+')'}/>
    <circle r="5" fill="#ffc655"/>
    <text y="22" fontSize="18">{text}</text>
    <text y="41" fontSize="13">{title}</text>
  </g>
}
export function Cockpit({state:s,heading,runway}:{state:Flight;heading:number;runway:boolean}){
  return <svg className="canopy" viewBox="0 0 1000 500" preserveAspectRatio="none" textAnchor="middle" fontWeight="bold" fill="#fffbdf" aria-hidden="true">
    <path fill="#13283c" d="M0 0H1000V24H914L974 374H1000V500H0V374H26L86 24H0ZM112 24L56 376H944L888 24Z" fillRule="evenodd"/>
    <path d="M92 24L32 376M908 24L968 376" stroke="#547186" strokeWidth="8"/>
    <path d="M0 360L160 351H308L353 327H647L692 351H840L1000 360V500H0Z" fill="#233f54" stroke="#102436" strokeWidth="11"/>
    <path d="M0 365L160 356H310L355 332H645L690 356H840L1000 365" fill="none" stroke="#7895a2" strokeWidth="5"/>
    <path d="M464 226h24l12 9 12-9h24" stroke="#fffbd5" fill="none" strokeWidth="4"/>
    <Dial x={230} angle={Math.min(120,s.speed*3-120)} title="空速 m/s" text={s.speed.toFixed(1)}/>
    <Dial x={355} angle={(s.height-(runway?deck:0))*.72-120} title="高度 m" text={Math.round(s.height-(runway?deck:0))+''}/>
    <Dial x={645} angle={Math.max(-120,Math.min(120,s.climb*6))} title="升降 m/s" text={s.climb.toFixed(1)}/>
    <Dial x={770} angle={heading} title="航向" text={String(heading).padStart(3,'0')+'°'}/>
    <defs><clipPath id="attitude"><circle cx="500" cy="425" r="60"/></clipPath></defs>
    <g clipPath="url(#attitude)">
      <circle cx="500" cy="425" r="61" fill="#35a9dc"/>
      <g transform={'rotate('+(-s.roll)+' 500 425) translate(0 '+s.pitch*1.5+')'}>
        <path d="M430 425H570V550H430Z" fill="#ad613e"/>
        <path d="M430 425H570M480 406h40m-40 38h40" stroke="white" strokeWidth="3"/>
      </g>
    </g>
    <circle cx="500" cy="425" r="61" stroke="#101f30" strokeWidth="8" fill="none"/>
    <path d="M452 425h32l16 9 16-9h32" fill="none" stroke="#ffda4d" strokeWidth="6"/>
    <text x="500" y="354" fontSize="15">晴空 217</text>
    {[71,871].map(x=><g key={x}><rect x={x} y="407" width="59" height="32" rx="4" fill="#122a3f"/>
      <path d={'M'+(x+7)+' 423h12m5 0h12m5 0h11'} stroke="#61e5b4" strokeWidth="10"/></g>)}
  </svg>
}
