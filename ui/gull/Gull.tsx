// 在 gull.svg 的原始像素网格上延伸身体。所有动作共用帽子、耳机和脸部。
export type Pose = 'wave'|'plan'|'point'|'fly'|'tower'|'space'|'cheer'|'think'|'teach'|'rest'|'dizzy'|'nap'

const ink='#143245', white='#fff8e3', shade='#b5d9de', red='#f16440', yellow='#ffcf50'
function Star({x,y}:{x:number;y:number}){
  return <path fill={yellow} transform={`translate(${x} ${y})`} d="M-1 -4h2v3h3v2H1v3h-2V1h-3v-2h3z"/>
}
function Wing({left=false}:{left?:boolean}){
  return <g transform={left?'translate(41 0) scale(-1 1)':undefined}>
    <path fill={ink} d="M27 27h5v-2h3v-2h3v-2h3v-2h4v7h-2v4h-3v3h-4v2h-6v-2h-3Z"/>
    <path fill={white} d="M29 29h4v-2h3v-2h3v-2h3v-1h1v3h-2v4h-3v2h-4v2h-5Z"/>
    <path fill={shade} d="M32 31h3v-2h3v-2h3v2h-3v2h-2v2h-4Z"/>
  </g>
}
function Head({pose,talking}:{pose:Pose;talking:boolean}){
  return <g transform="translate(6 0)">
    <path fill={ink} d="M8 23v-2H6V11h3V8h3V5h8v2h3v2h2v5h3v2h2v5h-6v4H8z"/>
    <path fill={white} d="M10 13h13v8h-2v3h-9v-4h-2z"/>
    <path fill="#ffbc3d" d="M22 16h5v2h2v2h-8v-2h1z"/>
    {talking&&<g className="gull-beak">
      <path fill={ink} d="M21 19h8v4h-8z"/><path fill="#ee9330" d="M22 21h6v1h-6z"/>
    </g>}
    {pose==='dizzy'?<path className="gull-spiral" fill="none" stroke={ink} strokeWidth="1" d="M18.5 16.5h1v-2h-3v4h5v-5h-6"/>:
      pose==='nap'?<path fill={ink} d="M16 16h1v1h3v-1h1v2h-5z"/>:
      pose==='cheer'?<path fill={ink} d="M17 17v-2h1v-1h3v1h1v2h-2v-1h-1v1z"/>:
      <path className="gull-eye" fill={ink} d="M18 14h2v3h-2z"/>}
    <path fill={red} d="M9 9h13v3H9zm3-2h8v2h-8z"/>
    <path fill="#234e70" d="M5 13h7v8H5zm5-2h16v2H10z"/>
    <path fill={yellow} d="M7 14h3v5H7zm8-7h3v2h-3z"/>
    <path fill={ink} d="M10 20h3v1h3v-1h3v2h-7v-1h-2z"/>
    {pose==='tower'&&<path fill={ink} d="M5 13V6h1V3h2v10zm12 7h4v3h-4z"/>}
  </g>
}

export function Gull({pose='rest',talking=false,className=''}:{pose?:Pose;talking?:boolean;className?:string}){
  const open=pose==='fly'||pose==='cheer'
  const space=pose==='space'
  return <svg className={'pixel-gull '+className} viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true">
    <g transform={open?'translate(3 -2)':undefined}>
      {space&&<g>
        <path fill={ink} d="M8 23V10h2V6h4V3h5V1h11v2h5v3h3v4h2v11h-2v4h-4v3H12v-5Z"/>
        <path fill="#84deee" d="M10 22V10h2V7h4V5h4V3h9v2h5v3h2v3h2v9h-2v4H13v-2Z"/>
        <path fill="#fff" d="M31 6h3v2h-3zm4 4h2v5h-2z"/>
        <path fill={ink} d="M7 25h8v13H7Z"/><path fill="#84deee" d="M9 27h5v9H9Z"/>
      </g>}
      {pose==='wave'&&<g className="gull-wave"><Wing/></g>}
      {open&&<g className="gull-wings"><g className="gull-wing-right"><Wing/></g><g className="gull-wing-left"><Wing left/></g></g>}
      {pose==='point'&&<g>
        <path fill={ink} d="M27 26h19v5h-5v2H28Z"/><path fill={white} d="M30 28h14v1h-5v2h-9Z"/>
        <path fill={yellow} d="M38 24h2v-3h2v-3h2v-3h2v4h-2v3h-2v3h-4z"/>
      </g>}
      <path fill={ink} d="M13 23h16v3h3v5h2v6h-3v3h-4v2h-9v-2h-5v-3H9v-2H5v-4h8Z"/>
      <path fill={shade} d="M15 25h12v3h3v4h2v4h-3v2h-4v2h-6v-2h-5v-3h-4v-2h5Z"/>
      <path fill={white} d="M19 26h9v2h2v4h2v4h-4v2h-8v-2h-3v-6h2Z"/>
      {pose!=='fly'&&[14,24].map(x=><g key={x} transform={`translate(${x} 39)`}>
        <path fill={ink} d="M1 0h5v3h3v1h1v3H0V3h1Z"/>
        <path fill="#ffac32" d="M3 2h2v2h3v1H2V4h1Z"/>
      </g>)}
      <Head pose={pose} talking={talking}/>
      <path fill={ink} d="M10 22h19v1h2v5H15v2H8v-2H3v-5h7Z"/>
      <path fill={red} d="M5 25h7v-2h15v1h2v2H13v2H9v-2H5Z"/>
      {!open&&<g>
        <path fill={ink} d="M13 27h8v2h2v4h-3v2h-4v2H9v-5h2v-3h2Z"/>
        <path fill={white} d="M15 29h5v3h-3v2h-6v-1h2v-2h2Z"/>
        <path fill={shade} d="M11 34h5v1h-5z"/>
      </g>}
      {pose==='plan'&&<g>
        <path fill={ink} d="M18 29h10v1h4v-2h10v12H31v2H19Z"/>
        <path fill="#388ab5" d="M20 31h8v1h2v8h-9Zm12 0h2v-1h6v8h-8z"/>
        <path fill={white} d="M22 35h2v-2h1v2h3v1h-3v2h-1v-2h-2zm12-2h5v1h-5zm0 3h3v1h-3z"/>
      </g>}
      {pose==='tower'&&<g>
        <path fill={ink} d="M29 28h7v-6h2v6h1v10H29Z"/>
        <path fill="#4c86a4" d="M31 30h6v6h-6Z"/><path fill={yellow} d="M32 31h4v2h-4Z"/>
        <path fill={white} d="M30 34h5v3h-5Z"/>
      </g>}
      {pose==='space'&&<g>
        <path fill={ink} d="M21 29h10v7H21Z"/><path fill="#6ecce1" d="M22 30h7v4h-7Z"/>
        <path fill={red} d="M23 31h2v2h-2Z"/><Star x={43} y={7}/>
      </g>}
      {pose==='think'&&<path fill={ink} d="M36 4h9v2h2v5h-2v2h-3v3h-3v-5h3V9h2V7h-6v2h-3V6h1zm3 14h3v3h-3z"/>}
      {pose==='teach'&&<g>
        <path fill={ink} d="M29 26h7v-6h2v-5h2v-5h2V5h2v6h-2v5h-2v5h-2v12h-9Z"/>
        <path fill={white} d="M31 28h5v3h-5Z"/><path fill={yellow} d="M40 3h5v5h-5Z"/>
      </g>}
      {pose==='cheer'&&<><Star x={4} y={12}/><Star x={38} y={9}/></>}
      {pose==='fly'&&<path fill="#fff8e3" d="M0 9h9v2H0zm2 5h5v2H2z"/>}
    </g>
  </svg>
}
