import { ease,liftAt,weight } from './lesson'

// 机头向右。示意流线绕过剖面，在后缘下游合拢、向下偏转。
const rows=Array.from({length:16},(_,i)=>{
  const upper=i<8
  const n=upper ? 7-i : i-8
  const offset=n*(upper?-27:27)
  const inlet=(upper?204:226)+offset
  const exit=(upper?303:320)+offset
  const curve=upper
    ? 'C810 '+inlet+' 760 '+(145+offset)+' 618 '+(168+offset)+' S340 '+(282+offset)+' 278 '+exit
    : 'C775 '+inlet+' 705 '+(243+offset)+' 618 '+(261+offset)+' S370 '+(310+offset)+' 278 '+exit
  return {path:'M1040 '+inlet+' H870 '+curve+' Q140 '+(exit+42)+' -45 '+(exit+66),upper,n}
})

function Tag({x,y,label,color}:{x:number;y:number;label:string;color:string}){
  return <g transform={`translate(${x} ${y})`}>
    <rect x="-88" y="-23" width="176" height="45" rx="9" fill="#102e44" stroke={color} strokeWidth="2"/>
    <text textAnchor="middle" y="8" fill={color} fontWeight="bold" fontSize="23">{label}</text>
  </g>
}

export function Airfoil({t,speed,experiment}:{t:number;speed:number;experiment:boolean}){
  const flow=ease(t,24,27)
  const pressure=ease(t,37.5,39)*(1-ease(t,47.6,49))
  const force=ease(t,33,35)*(1-ease(t,37.3,38))+ease(t,43,46)
  const meters=t>=48.89 || experiment
  const lift=liftAt(speed)
  const length=meters?Math.min(180,115*lift/weight):126
  // 积分平滑变速曲线，使流线在 15 → 30 m/s 的对比中加速一倍。
  const u=Math.min(1,Math.max(0,(t-50)/4))
  const drift=(t-24+4*(u**3-.5*u**4)+Math.max(0,t-54))*156
  return <svg viewBox="0 0 1000 500" aria-hidden="true">
    <defs>
      <radialGradient id="mf-night"><stop stopColor="#146489"/><stop offset="1" stopColor="#102e49"/></radialGradient>
      <pattern id="mf-grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M0 40V0H40" stroke="#b9eeff" opacity=".15" fill="none" strokeWidth="2"/>
      </pattern>
      <linearGradient id="mf-skin" x2="0" y2="1"><stop stopColor="#fff4c2"/><stop offset=".17" stopColor="#ffb43a"/><stop offset=".68" stopColor="#f97b26"/><stop offset="1" stopColor="#ae381f"/></linearGradient>
    </defs>
    <rect width="1000" height="500" fill="url(#mf-night)"/>
    <rect width="1000" height="500" fill="url(#mf-grid)"/>
    <g opacity={flow} fill="none">
      {rows.map(({path,upper,n},i)=><g key={i} opacity={1-n*.095}>
        <path d={path} stroke="#c3f6ff" strokeWidth="2" opacity=".32"/>
        <path d={path} stroke={upper?'#85edff':'#fff4c6'} strokeWidth={n<3?4:2.5} strokeLinecap="round"
          strokeDasharray="33 114 4 34" strokeDashoffset={-drift*(upper?1.12:.89)+i*47}>
          {experiment&&<animate attributeName="stroke-dashoffset" by="-181" dur={String((upper?23:30)/speed)+'s'} repeatCount="indefinite"/>}
        </path>
      </g>)}
    </g>
    <g transform={`translate(500 240) scale(${1+.48*(1-ease(t,22,25))}) translate(-500 -240)`}>
      <path d="M277 312 Q455 230 574 199 C675 172 732 177 731 207 Q728 241 600 262 L277 312Z" fill="url(#mf-skin)" stroke="#ffe9a4" strokeWidth="4"/>
      <path d="M300 306 Q520 245 730 201" stroke="#963b23" strokeWidth="3" strokeDasharray="12 8" fill="none"/>
      <path d="M660 189 Q680 210 673 244 L646 251 Q657 220 632 192Z" fill="#fff5dd"/>
      <circle cx="594" cy="229" r="10" stroke="#fff" strokeWidth="4" fill="#183752"/>
    </g>
    {t<27&&<Tag x={505} y={115} label="机翼剖面" color="#ffdf83"/>}
    {t>=27&&t<37.6&&<>
      <Tag x={856} y={127} label="← 迎面气流" color="#9ceaff"/>
      <g opacity={ease(t,29,31)}>
        <Tag x={143} y={254} label="气流下偏" color="#ffda83"/>
        <path d="M205 308L85 338m16 -19l-16 19 24 8" stroke="#ffda83" strokeWidth="6" fill="none"/>
      </g>
    </>}
    {pressure>0&&<g opacity={pressure}>
      {[0,1,2,3,4].map(i=><g key={i} transform={`translate(${400+i*65} ${267-i*15})`}>
        <path d={`M-12 ${-59-i*4}v26m-9 -10l9 10 9 -10`} stroke="#8eeaff" strokeWidth="5" fill="none"/>
        <path d={`M15 ${98+i*3}v-64m-10 11l10 -11 10 11`} stroke="#ffd875" strokeWidth="7" fill="none"/>
      </g>)}
      <Tag x={271} y={142} label="压力较低" color="#8eeaff"/>
      <Tag x={713} y={389} label="压力较高" color="#ffd875"/>
    </g>}
    {force>0&&<g opacity={force}>
      <path transform={`translate(526 243) scale(1 ${length/120})`} fill="#6bffd1" stroke="#11384b" strokeWidth="2" d="M-8 0V-94H-23L0 -120 23 -94H8V0Z"/>
      <Tag x={meters?360:526} y={meters?100:79} label={meters?'升力 '+Math.round(lift)+' N':'升力'} color="#76ffd5"/>
    </g>}
    {meters&&<>
      <Tag x={770} y={102} label={speed.toFixed(0)+' m/s'} color="#fff"/>
      <path fill="#ffb362" stroke="#11384b" strokeWidth="2" d="M518 243v90h-15l23 25 23-25h-15v-90Z"/>
      <Tag x={526} y={397} label={'重力 '+Math.round(weight)+' N'} color="#ffd092"/>
    </>}
    {meters&&!experiment&&<g>
      <rect x="38" y="350" width="301" height="112" rx="12" fill="#102e44" stroke="#49819b" strokeWidth="2"/>
      <text x="58" y="385" fill="#dbf6ff" fontSize="21">同一机翼 · 升力对比</text>
      <path d="M60 409h48" stroke="#ffce72" strokeWidth="12"/>
      <path d={'M60 436h'+48*lift/liftAt(15)} stroke="#76ffd5" strokeWidth="12"/>
      <text x="119" y="415" fill="#ffce72" fontSize="18">15 m/s</text>
      <text x="269" y="443" fill="#76ffd5" fontWeight="bold" fontSize="22">{(lift/liftAt(15)).toFixed(1)}×</text>
    </g>}
    <text x="971"  y="476" fill="#b8dbea" fontSize="18" textAnchor="end">气流与压力示意</text>
  </svg>
}
