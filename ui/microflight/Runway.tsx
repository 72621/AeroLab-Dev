import { Canvas, useThree } from '@react-three/fiber'
import { Plane } from '../../scene/Models'
import { axleY } from '../../scene/blocks'
import { ease, flight, gate, plane, sampleRun, weight } from './lesson'

function Aircraft({x,y,scale,turn,bank,pitch,t}:{x:number;y:number;scale:number;turn:number;bank:number;pitch:number;t:number}){
  const unit=useThree(s=>s.size.width)/1000
  return <>
    <hemisphereLight args={['#fffbe7','#aecbe9',1.85]}/>
    <directionalLight position={[5,9,3]} intensity={2.05} color="#fff1d3"/>
    <directionalLight position={[-4,2,-5]} intensity={1.2} color="#bbf7ff"/>
    <group position={[(x-500)*unit,(250-y)*unit,0]} scale={unit*scale} rotation={[bank,turn,pitch,'ZXY']}>
      <group position-y={-axleY}>
        <Plane area={plane.area} incidence={plane.alpha} power={plane.power} rotor={t*15+Math.sin(t)*2}/>
      </group>
    </group>
  </>
}

function Coastline({t,travel,drop}:{t:number;travel:number;drop:number}){
  const pan=travel*.08+905+108*ease(t,4,11)
  return <svg viewBox="0 0 1000 500" aria-hidden="true" shapeRendering="crispEdges">
    <defs>
      <linearGradient id="mf-sky" x2="0" y2="1">
        <stop stopColor="#2288ce"/><stop offset=".46" stopColor="#7dd9fa"/><stop offset=".72" stopColor="#fff4cd"/><stop offset="1" stopColor="#ffdb94"/>
      </linearGradient>
      <linearGradient id="mf-water" x2="0" y2="1"><stop stopColor="#43c7cd"/><stop offset="1" stopColor="#147cb4"/></linearGradient>
      <g id="mf-cloud">
        <path fill="#e0f4fa" d="M0 54h24V41h20V21h36V7h53v15h17v14h24v14h35v14H0Z"/>
        <path fill="#fffdf0" d="M0 53h16V39h30V16h19V6h19V0h42v10h13v14h-22v10H94v8H62v13H0ZM122 44h19V32h24v8h12v9h18v5h-73Z"/>
        <path fill="#b7dff6" d="M29 64h148v7H56v6H29zM181 71h45v5h-45z"/>
      </g>
      <g id="mf-islet">
        <path fill="#fff6d7" d="M-10 3h282v6H-10Z"/>
        <path fill="#367597" d="M0 4v-18h20v-14h17v-18h38v9h30v-32h38v-12h31v16h14v28h45v21h20V4Z"/>
        <path fill="#146a70" d="M16 -8v-20h23v-27h35v10h28v-27h18v-19h52v10h11v18h15v20h34v22h-44v-8h-46v15H96v-6H69v12Z"/>
        <path fill="#80bc65" d="M31 -42h14v-18h28v9h17v10H54v8H31ZM100 -65v-13h18v-18h50v11h16v6h-51v14Z"/>
        <path fill="#f0d183" d="M12 2h197v-7h37v-7h-62v6H14Z"/>
      </g>
    </defs>
    <rect width="1000" height="500" fill="url(#mf-sky)"/>
    <g transform={`translate(0 ${drop*.53})`}>
      <circle cx="816" cy="105" r="75" fill="#ffedb3" opacity=".22"/>
      <circle cx="816" cy="105" r="54" fill="#fff6ce"/>
      {[[-45,84,1.36],[312,39,.61],[675,124,.51],[875,145,1.43],[465,170,.44]].map(([x,y,k],i)=>
        <use key={i} href="#mf-cloud" transform={`translate(${((x+1600-t*(1+k)-pan*.28)%1600+400)%1600-400} ${y}) scale(${k})`}/>)}
      <path fill="#a3d6dc" d="M0 239h35v-22h17v-12h48v8h30v20h22v19h51v-11h42v-16h52v21h32v17h138v-19h46v-22h45v-13h39v14h56v20h66v23h65v-42h31v-16h22v-12h59v29h34v22h60v56H0Z"/>
      <rect y="263" width="1000" height="237" fill="url(#mf-water)"/>
      {Array.from({length:74},(_,i)=><rect key={i} x={(i*157+1100-pan*.5+t*.4)%1100-48} y={266+i*41%120} width={6+i*7%33} height={i%3?2:4} fill={i%2?'#b2f9e4':'#ffffff'} opacity=".63"/>)}
      {[0,1].map(i=><g key={i} transform={`translate(${i*1280-pan%1280} 0)`}>
        <use href="#mf-islet" transform="translate(38 301) scale(.83)"/>
        <use href="#mf-islet" transform="translate(990 295) scale(-.69 .69)"/>
        <g transform="translate(151 224)">
          <path fill="#234a62" d="M-19 1v-13h6v-40h-6v-6h6v-20h-4v-6h9v-5h5v-15h6v15h5v5h9v6h-4v20h6v6h-6v40h6V1Z"/>
          <path fill="#fffae3" d="M-9 -51H9V0H-9Z"/>
          <path fill="#ff6548" d="M-9 -43H9v10H-9ZM-9 -20H9v10H-9ZM-9 -84H9v5H-9Z"/>
          <path fill="#ffcf5c" d="M-8 -74H8v14H-8Z"/>
        </g>
        {[720,775,819].map((x,j)=><g key={j} transform={`translate(${x} ${240+j*4}) scale(${1-j*.12})`}>
          <rect x="-3" width="6" height="37" fill="#fffcec"/>
          <g transform={`rotate(${t*47+j*30})`}>{[0,120,240].map(r=>
            <path key={r} d="M-2 0L-3 -21 0 -36 3 -12 2 0Z" fill="#fffdf0" transform={'rotate('+r+')'}/>)}</g>
        </g>)}
      </g>)}
    </g>
    <g transform={'translate(0 '+drop+')'}>
      <path d="M0 330H1000V500H0Z" fill="#70b668"/>
      <path fill="#b7d965" d="M0 332h1000v14H0z"/>
      <path fill="#334d67" d="M0 350h1000v117H0z"/>
      <path fill="#506a80" d="M0 358h1000v98H0z"/>
      <path stroke="#f8e9a5" strokeWidth="4" d="M0 362h1000M0 452h1000"/>
      <path stroke="#fffaed" strokeWidth="10" strokeDasharray="95 92" strokeDashoffset={travel} d="M0 419h1000"/>
      {Array.from({length:10},(_,i)=><g key={i} transform={`translate(${i*128-travel%128} 0)`}>
        <path fill="#243b52" d="M0 351v-12h5v12Z"/><path fill="#ffcc4c" d="M-3 336H9v6H-3Z"/>
        <path fill="#a9d863" d="M8 481h25v6H8ZM72 473h44v5H72Z"/>
      </g>)}
    </g>
  </svg>
}

export function Runway({t}:{t:number}){
  const final=t>=gate
  const run=sampleRun(t)
  const away=ease(t,71,78)
  const zoom=ease(t,20,23)
  const side=ease(t,4,12)
  const scale=final ? 54-9*away : 57+5*side+95*zoom
  const bank=final ? .045+.31*away : .19-.15*side+.28*zoom
  const y=390-scale*axleY-(final?run.height*scale+away*71:0)
  const x=final?440+112*away:685-194*side
  const travel=final?run.x*54:Math.max(0,t-9)**2*7
  const drop=final?ease(t,72,79)*218:0
  const ratio=run.lift/weight
  return <div className="mf-run">
    <Coastline t={t} travel={travel} drop={drop}/>
    <svg viewBox="0 0 1000 500" aria-hidden="true"><ellipse cx={x} cy={390+drop} rx={scale*3.7} ry="17" opacity=".34" fill="#081a34"/></svg>
    <div className="mf-model">
      <Canvas orthographic dpr={[1,1.5]} camera={{position:[0,0,1600],near:100,far:3000}} frameloop="demand" gl={{alpha:true,antialias:true}}>
        <Aircraft {...{x,y,scale,bank,t}} pitch={.1*away} turn={final?-.15-.6*away:-.72+.68*side}/>
      </Canvas>
    </div>
    <svg viewBox="0 0 1000 500" fontWeight="900" aria-hidden="true">
      {!final&&<g opacity={1-ease(t,4,6)}>
        <rect x="56" y="83" width="146" height="38" rx="5" fill="#ffda73"/>
        <text x="73" y="110" fill="#143a56" fontSize="21">小鸥飞行课</text>
        <g fill="#fffdf2" stroke="#1a506f" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke" fontSize="72">
          <text x="49" y="205">飞机为什么</text><text x="49" y="288">能飞？</text>
        </g>
      </g>}
      {!final&&<g opacity={ease(t,6,8)*(1-ease(t,10,11))}>
        <text x="500" y="111" stroke="#fffcef" strokeWidth="6" paintOrder="stroke" textAnchor="middle" fill="#134360" fontSize="40">{Math.round(weight/9.81).toLocaleString("en-US")} kg 的飞机，谁来托住它？</text>
      </g>}
      {!final&&<g opacity={ease(t,11,12)*(1-ease(t,20,21))}>
        {[0,1,2].map(i=><path key={i} d={`M690 ${228+i*71}h-530`} stroke="#fff" strokeWidth="4" opacity=".72" strokeDasharray="40 68" strokeDashoffset={t*160}/>)}
        <path d="M714 292h154v-15l38 24-38 24v-15H714Z" fill="#58ffe1" stroke="#173d56" strokeWidth="3"/>
        <text x="784" y="267" fontSize="30" fill="#123751" stroke="#fffbee" strokeWidth="5" paintOrder="stroke">推力</text>
        <g opacity={ease(t,16,17)}>
          <path d="M240 292H129v-15l-38 24 38 24v-15h111Z" fill="#ffba68" stroke="#173d56" strokeWidth="3"/>
          <text x="137" y="267" fontSize="30" fill="#123751" stroke="#fffbee" strokeWidth="5" paintOrder="stroke">阻力</text>
        </g>
      </g>}
      {final&&<g opacity={1-ease(t,76,78)}>
        <rect x="38" y="39" width="298" height="92" rx="12" fill="#11334ce8"/>
        <text x="58" y="77" fontSize="23" fill="white">空速　{run.speed.toFixed(1)} m/s</text>
        <text x="58" y="111" fontSize="23" fill="#8ff5dc">升力 / 重力　{Math.round(ratio*100)}%</text>
        <g transform={`translate(${x} ${y}) scale(1 ${ratio})`}>
          <path d="M-10 0v-153h-14L0 -182l24 29H10V0Z" fill="#47ffce" stroke="#133955" strokeWidth="3"/>
        </g>
        {run.height>0&&<text x="655" y="96" fontSize="32" fill="#143650">{flight.liftoff?.toFixed(1)} m 离地</text>}
      </g>}
    </svg>
  </div>
}
