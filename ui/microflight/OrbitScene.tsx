import { Gull } from '../gull/Gull'
import { ease, ramp } from './lesson'
import { cues } from './orbitCues'
import { demo, guessAt, type Ship } from './orbit'

const gold='#ffcf58',mint='#6cf5da'
const stars=Array.from({length:94},(_,i)=><path key={i} transform={'translate('+((i*367)%1000)+' '+((i*i*53+13)%500)+')'} opacity={.35+i%5*.14} fill="#c9f5ff" d={i%9?'M0 0h4v4H0z':'M0 -8h4v6h6v4H4v6H0V2h-6v-4h6z'}/>)
function Arrow({x,y,left=false,color}:{x:number;y:number;left?:boolean;color:string}){
  return <path transform={'translate('+x+' '+y+') scale('+(left?-1:1)+' 1)'} fill={color} d="M0 -5h104v-13l26 18-26 18V5H0z"/>
}
function Rocket({t,a}:{t:number;a:number}){
  return <g shapeRendering="crispEdges" stroke="#0d233e" strokeWidth="5">
    {a!==0&&<g transform={'scale('+Math.sign(a)+' 1)'} stroke="none">
      {Array.from({length:18},(_,i)=>{
        const p=(t*1.9+i*.379)%1
        return <rect key={i} x={-80-p*145} y={(i%7-3)*(3+8*p)} width={22-14*p} height="6" opacity={1-p} fill={i%2?gold:'#a3f8ff'}/>
      })}
      <path fill="#ff7836" d="M-68 -19h-36v6h-19v6h-24V6h23v7h20v6h36z"/>
      <path fill="#fff9b9" d="M-68 -11h-32v6h-19V5h19v6h32z"/>
    </g>}
    <path fill="#ff8139" d="M-51 -18v-37h19v8h14v10H0v74h-18v10h-14v8h-19V18z"/>
    <path fill="#849fbb" d="M-74 -23h22v46h-22z"/>
    <path fill="#fff9df" d="M-58 -32h87v6h17v7h14v9h11v20H60v9H46v7H29v6h-87z"/>
    <path fill="#a4c9da" stroke="none" d="M-55 15h108v2H43v7H26v5h-81z"/>
    <path fill="#fe8740" stroke="none" d="M-44 -29h13v58h-13zM41 -23h3v6h14v9h10V8H58v9H44v6h-3z"/>
    <path fill="#38bdda" d="M-9 -16h24v6h6v20h-6v6H-9v-6h-6v-20h6z"/>
    <path stroke="white" d="M-6 -7H5"/>
  </g>
}
function Station(){
  return <g transform="translate(918 250) scale(1 .62)" shapeRendering="crispEdges" stroke="#132641" strokeWidth="5">
    <rect x="-18" y="-112" width="36" height="224" fill="#98b9d1"/>
    {[-130,80].map(y=><g key={y} transform={'translate(-68 '+y+')'}>
      <rect width="136" height="50" fill="#375fb0" stroke={gold}/>
      <path d="M33 2v46M68 2v46M103 2v46M2 25h132" stroke="#71bfef" strokeWidth="3"/>
    </g>)}
    <path d="M-43 -37h86v74h-86zM-88 -18h45v36h-45z" fill="#e2eff2"/>
    <path d="M-86 0h40M-32 0h64" stroke="#39b8ca" strokeWidth="13"/>
  </g>
}
export function OrbitScene({t,manual,a}:{t:number;manual?:Ship;a:number}){
  const at=(i:number)=>cues[i].at
  const thrown=ramp(t,guessAt,at(7))
  const entry=ease(t,at(1),at(3))
  const home=t>=at(17)
  const ship=manual??demo(t)
  const thrust=manual?a:t<at(13)||t>=at(16)?0:t<at(14)?1:t<at(15)?0:-1
  const burn=ease(t,at(8),at(12))
  const dock=t>=at(12)&&!home
  const x=180+ship.x*72
  const descent=ease(t,at(17),at(18)+3)
  return <div className="orbit-stage">
    <svg viewBox="0 0 1000 500" fill="white" textAnchor="middle" fontSize="30" fontWeight="800">
      <defs>
        <linearGradient id="skyOrbit" x2="0" y2="1">
          <stop stopColor="#091730"/><stop offset="1" stopColor="#275685"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="500" fill="url(#skyOrbit)"/>
      <g transform={'translate(0 '+(entry*50-50)+')'}>{stars}</g>
      {!home&&<g transform={'translate(0 '+(entry*159+68*ease(t,at(4),at(6)))+')'} shapeRendering="crispEdges">
        <circle cx="500" cy="1340" r="1074" fill="#62dbff" opacity=".3"/>
        <circle cx="500" cy="1340" r="1060" fill="#197bb4" stroke="#99ecff" strokeWidth="13"/>
        <path fill="#4ecbb2" d="M205 336h61v-18h98v11h84v26h-42v23h-75v42h-60v-35h-66zM710 321h28v13h57v16h35v22h-91v-15h-29z"/>
        <path stroke="#ddffff" strokeWidth="13" d="M77 388h176m220-76h95m-120 15h159m33 56h136m-646 51h294"/>
      </g>}
      {t<at(3)?<>
        <text x="500" y="91" fontSize="47">没有空气，火箭靠什么飞？</text>
        <g transform={'translate('+(372+290*entry)+' '+(226-50*entry)+') scale(1.34)'}><Rocket t={t} a={1}/></g>
        <path fill="#fff7df" stroke="#123450" strokeWidth="4" transform={'translate('+(630+520*entry)+' 333)'} d="M0 0h41l-24-39h20l52 39h29l16 10-13 9H0l-15-35h12z"/>
      </>:t<at(8)?<>
        <text x="500" y="73">{t<=guessAt?'向左扔箱子，小鸥会怎样？':t<at(7)?'相互作用的力，方向相反':'总动量保持为零'}</text>
        <g transform={'translate('+(426-280*thrown)+' 246) rotate('+(-48*thrown)+')'} shapeRendering="crispEdges">
          <rect x="-54" y="-54" width="108" height="108" fill="#d87739" stroke="#10243c" strokeWidth="9"/>
          <path d="M-43 -43h86v86h-86zM-43 -43l86 86m0-86l-86 86" fill="none" stroke={gold} strokeWidth="11"/>
        </g>
        {t>guessAt&&<>
          <Arrow x={420-190*thrown} y={143} left color={gold}/><Arrow x={590+100*thrown} y={143} color={mint}/>
          <text x="229" y="395" fill={gold}>{t<at(7)?'箱子向左':'1 kg × (−2 m/s)'}</text>
          <text x="754" y="395" fill={mint}>{t<at(7)?'小鸥向右':'2 kg × (+1 m/s)'}</text>
          {t>=at(7)&&<text x="500" y="461">−2 + 2 = 0 kg·m/s</text>}
        </>}
      </>:t<at(12)?<>
        <text x="500" y="76" fontSize="39">{t<at(9)?'把箱子换成气体…':t<at(11)?'推力来自喷气':'燃料 + 氧化剂，随箭携带'}</text>
        <g transform={'translate('+(430+210*burn*burn)+' 240) scale(1.8)'}><Rocket t={t} a={1}/></g>
        <Arrow x={380} y={359} left color={gold}/><Arrow x={620} y={359} color={mint}/>
        <text x="315" y="410" fill={gold}>气体向后</text><text x="685" y="410" fill={mint}>火箭加速向前</text>
      </>:dock?<>
        <text x="500" y="60">{manual?'真空实验 · 向右为正':t<at(13)?'目标：停靠空间站':thrust>0?'左喷 · 向右加速':thrust<0?'右喷 · 向右减速':ship.v>0?'关机 · 匀速滑行':'反向喷气，成功停稳'}</text>
        <Station/>
        <rect x="738" y="138" width="36" height="210" fill={mint} opacity=".22"/>
        <path stroke={mint} strokeDasharray="9 6" strokeWidth="4" d="M756 130v220"/>
        <path stroke="#b4dcff" strokeWidth="3" d="M36 340h864"/>
        {Array.from({length:13},(_,i)=><g key={i} transform={'translate('+(36+72*i)+' 340)'}>
          <path stroke="white" strokeWidth="3" d="M0 0v12"/>
          {i%2===0&&<text y="47" fill={i===10?mint:'white'}>{i-2}</text>}
        </g>)}
        <g transform={'translate('+x+' 250) scale(.8)'}><Rocket t={manual?t+ship.v*.32:t} a={thrust}/></g>
        <path fill={gold} d={'M'+x+' 337l-10 -22h20z'}/>
        {ship.v!==0&&<Arrow x={x} y={167} left={ship.v<0} color={gold}/>}
        <text x="500" y="453" fontSize="36" fill={gold}>位置 {ship.x.toFixed(2)} m　速度 {ship.v.toFixed(2)} m/s</text>
      </>:<>
        <rect width="1000" height="500" fill="#5bb8e7" opacity={.3+.7*descent}/>
        <path fill="#2477b1" d="M0 408h1000v100H0z"/>
        <path stroke="#8ddbfc" strokeWidth="7" d="M50 446h160m50 20h120m255-13h130m21-22h160"/>
        <path fill="#183550" d="M352 380h296l-36 51H388z"/>
        <path stroke={gold} strokeWidth="10" strokeDasharray="21 8" d="M355 384h290"/>
        <g transform={'translate(500 '+(128+175*descent)+') rotate(-90)'}><Rocket a={descent<1?1:0} t={t}/></g>
        <text x="500" y="62" stroke="#173452" strokeWidth="7" paintOrder="stroke" fontSize="36">有了重力，怎么轻轻着陆？</text>
      </>}
    </svg>
    {t>=at(2)&&t<at(8)&&<div style={{position:'absolute',width:'21%',top:'30%',left:(t<at(3)?15+31*ease(t,at(2),at(3)):46+14*thrown)+'%'}}><Gull pose="space"/></div>}
  </div>
}
