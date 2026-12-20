import {Effects,cue} from './Effects'
import {Replay} from './Replay'
import {capture,type Frame} from './recording'
import {Chart,instruction} from './Nav'
import {checkpoint,flyRoute,itinerary} from './route'
import {useEffect,useRef,useState} from 'react'
import {Gull} from '../gull/Gull'
import {spawn,advance,bearing,floor,ceiling,launch,departure,rotateSpeed,deck,type Departure} from './flight'
import {Sky} from './Sky'
import {command,level,readHand,signal,smooth,stable,type Axes,type Point} from './control'
import type {HandLandmarker} from '@mediapipe/tasks-vision'
import {Engine} from './Engine'
import {Cockpit} from './Cockpit'

const keys=['w','a','s','d']
const fingers=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]
function Skeleton({points}:{points:Point[]}){
  const xy=(p:Point)=>[(1-p.x)*320,p.y*240]
  return <svg viewBox="0 0 320 240" aria-label="镜像手部骨架">
    {points.length===21&&<>
      {fingers.map((row,i)=><polyline key={i} fill="none" stroke="#75eed1" strokeWidth="3" points={row.map(j=>xy(points[j]).join(',')).join(' ')}/>)}
      {points.map((p,i)=><circle key={i} cx={xy(p)[0]} cy={xy(p)[1]} r="4" fill="#ffcd51"/>)}
    </>}
  </svg>
}
type Props={wind?:number;area?:number;back?:()=>void;exit?:(airborne:boolean|'landed')=>void;load:()=>Promise<typeof import('./tracker')>}
export function FlightDeck({wind=0,area=15,exit,back,load}:Props){
  const [tour,setTour]=useState(()=>!exit&&new URLSearchParams(location.search).get('route')==='1')
  const [assist,setAssist]=useState(true)
  const recording=useRef<Frame[]>([])
  const [review,setReview]=useState(false)
  const route=useRef(itinerary())
  const [progress,report]=useState(itinerary)
  const runway=!!exit||tour
  const offline=location.protocol==='file:'
  const initial=():Departure=>runway?departure(wind):{...spawn(),phase:'free'}
  const [cockpit,setCockpit]=useState(runway)
  const pose=useRef(level()),held=useRef(new Set<string>()),video=useRef<HTMLVideoElement>(null)
  const flight=useRef(initial())
  const [axes,display]=useState(initial)
  const [flying,fly]=useState(false)
  const [cruise,setCruise]=useState(42)
  const [points,draw]=useState<Point[]>([])
  const [side,view]=useState(false)
  const [paused,pause]=useState(false)
  const [camera,enable]=useState(false)
  const [status,say]=useState('')
  const [gain,setGain]=useState(1.25),[zone,setZone]=useState(5),[tau,setTau]=useState(130)
  const settled=axes.phase==='stop'||progress.leg==='complete'||progress.leg==='retry'
  const config=useRef({gain,zone,tau,paused,flying,cruise,tour,assist,settled})
  config.current={gain,zone,tau,paused,flying,cruise,tour,assist,settled}
  const [move,changeMode]=useState(!!back)
  const mode=useRef(move),reset=useRef(0)
  const neutral=useRef<Axes|null>(null)
  const [calibrated,ready]=useState(false)
  const [preview,show]=useState(false)
  function calibrate(){reset.current++;neutral.current=null;ready(false);pause(false)}
  function restart(next=tour){
    setTour(next)
    recording.current=[]
    route.current=itinerary()
    report({...route.current})
    held.current.clear()
    pose.current=level()
    flight.current=next||exit?departure(wind):{...spawn(),phase:'free'}
    display({...flight.current})
    fly(false);pause(false)
  }
  function switchMode(next:boolean){
    held.current.clear()
    calibrate()
    if(flying)pause(true)
    show(false);draw([])
    say(next?'正在打开摄像头…':'');enable(next)
  }
  useEffect(()=>{
    let stopped=false,frame=0,last=performance.now(),lastPaint=0,lastDetect=0,lastVideo=-1
    let device:MediaStream|undefined,model:HandLandmarker|undefined
    let generation=reset.current
    let seen=0,fist=0,cal:Axes[]=[],target=level()
    const screen=video.current!,down=held.current
    function fail(text:string){
      if(stopped)return
      switchMode(false);say(text)
    }
    async function start(){
      if(!navigator.mediaDevices?.getUserMedia)return fail('请通过 localhost 或 HTTPS 打开摄像头。')
      try{
        device=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:false})
        if(stopped){device.getTracks().forEach(t=>t.stop());return}
        device.getVideoTracks()[0].onended=()=>fail('摄像头连接中断，可以重新开启。')
        screen.srcObject=device
        await screen.play()
      }catch(e){
        return fail(e instanceof DOMException&&e.name==='NotAllowedError'?'未获得摄像头权限，请在浏览器中允许后重试。':'未找到可用摄像头，请检查设备是否被占用。')
      }
      if(stopped)return
      say('正在加载本地识别模型…')
      try{
        model=await (await load()).tracker()
        if(stopped){model.close();return}
        say('请将一只手放入画面')
      }catch{fail('识别模型加载失败，请刷新重试。')}
    }
    function detect(now:number){
      if(!model||screen.readyState<2||now-lastDetect<50||lastVideo===screen.currentTime)return
      lastDetect=now;lastVideo=screen.currentTime
      const result=model.detectForVideo(screen,now)
      const hand=readHand(result.worldLandmarks[0]??[])
      draw(result.landmarks[0]??[])
      if(!hand){cal=[];fist=0;return}
      seen=now
      if(mode.current){
        const center=result.landmarks[0][9]
        hand.pitch=(.5-center.y)*125
        hand.roll=(.5-center.x)*175
      }
      if(hand.fist){
        cal=[];fist ||= now
        say('握拳 · 保持半秒暂停')
        if(now-fist>500)pause(true)
        return
      }
      fist=0
      if(!neutral.current){
        say('保持舒适的平飞姿势…')
        cal.push(hand);cal=cal.slice(-10)
        if(cal.length===10){
          neutral.current=stable(cal)
          if(neutral.current){ready(true);cal=[]}
        }
        return
      }
      say('手势已连接')
      target=command(hand,neutral.current,config.current.gain,config.current.zone)
    }
    function tick(now:number){
      const dt=Math.max(0,Math.min(now-last,100));last=now
      const settings=config.current
      if(!settings.paused){
        if(camera){
          if(generation!==reset.current){
            generation=reset.current;cal=[];fist=0;target=level();say('请将一只手放入画面')
          }
          try{detect(now)}catch{return fail('识别中断，请重新开启摄像头。')}
          const state=signal(now-seen)
          if(!neutral.current||state!=='live')target=level()
          if(neutral.current&&state!=='live'){
            say('手势丢失 · 自动回平')
            if(state==='pause'){pause(true);say('手势丢失，请重新校准')}
          }
        }else{
          target={pitch:(+down.has('w')- +down.has('s'))*22,roll:(+down.has('d')- +down.has('a'))*42}
        }
        smooth(pose.current,target,dt,settings.tau)
        if(settings.flying&&!settings.settled){
          if(!camera||neutral.current){
            if(settings.tour){
              flyRoute(flight.current,route.current,pose.current,dt/1000,wind,settings.assist)
              capture(recording.current,flight.current,route.current,settings.assist)
            }
            else if(exit)launch(flight.current,pose.current,dt/1000,settings.cruise,wind)
            else advance(flight.current,pose.current,dt/1000,settings.cruise)
          }
        }else if(!exit&&!settings.tour)Object.assign(flight.current,pose.current)
        if(!settings.settled&&now-lastPaint>=65){
          const snapshot={...flight.current}
          display(snapshot)
          if(settings.tour)report({...route.current})
          lastPaint=now
        }
      }
      frame=requestAnimationFrame(tick)
    }
    const press=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return
      if(!camera&&keys.includes(e.key.toLowerCase()))down.add(e.key.toLowerCase())
      if(e.code==='Escape'&&!e.repeat)pause(true)
    }
    function release(e:KeyboardEvent){down.delete(e.key.toLowerCase())}
    function blur(){down.clear();if(document.hidden||config.current.flying)pause(true)}
    window.addEventListener('keydown',press);window.addEventListener('keyup',release)
    window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur)
    if(camera)void start()
    frame=requestAnimationFrame(tick)
    return ()=>{
      stopped=true;cancelAnimationFrame(frame);down.clear()
      window.removeEventListener('keydown',press);window.removeEventListener('keyup',release)
      window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur)
      device?.getTracks().forEach(t=>t.stop());screen.srcObject=null;model?.close()
    }
  },[camera])
  const free=axes.phase==='free'
  const stopped=axes.phase==='stop'
  const done=progress.leg==='complete'
  const retry=progress.leg==='retry'
  const frozen=settled
  const event=tour?cue(axes,progress):''
  const heading=(bearing(axes.heading)+(runway?20:0))%360
  const hint=stopped?'错过抬轮时机 · 已自动停机':!flying?'跑道 02 · 已获放行':axes.phase==='roll'
    ?axes.speed<rotateSpeed?'滑跑中 · 等待空速达到 29 m/s':camera?'现在抬头 · 抬高手掌':'现在抬头 · 按住 W 或抬头'
    :free?tour?instruction(axes,progress):'':'辅助爬升 · 保持航向'
  if(review)return <Replay frames={recording.current} area={area} close={()=>{setReview(false);pause(false)}}/>
  return <main className={back?'practice':undefined}>
    <header> {back?<button className="exit" onClick={back}>返回塔台</button>:exit?<button className="exit" onClick={()=>exit(done?'landed':free&&!tour)}>{done?'返回塔台复位':tour?'退出环飞，返回塔台':free?'返回塔台移交':'退出接管'}</button>:<a href="./">‹ 云端造物局</a>}<h1>晴空 217 · {tour?'海岛环飞':runway?'跑道 02':back?'手势驾驶':'自由飞行'}</h1><b>{runway?'118.70 MHz':'自由飞行'}</b></header>
    <div className="layout">
      <section>
        <div className="routebar">
          <button aria-pressed={tour} disabled={flying&&!frozen} onClick={()=>restart(!tour)}>{tour?'退出环飞':'海岛环飞'}</button>
          {tour?<><span>穿越六门 · 返航 02</span><label><input type="checkbox" checked={assist} onChange={e=>setAssist(e.target.checked)}/>松手领航</label></>:<span>{flying?'回到起点后可切换航线':'约 2 分 20 秒 · 穿越六门，返航着陆'}</span>}
        </div>
        <div className="stage">
          <Sky gate={tour?progress.index:undefined} flight={flight} side={side} cockpit={cockpit} area={area} paused={paused||frozen}/>
          {cockpit&&<Cockpit state={axes} heading={heading} runway={runway}/>}
          {tour&&<Chart s={axes} r={progress}/> }
          <div className="tape">
            <b>航向 {String(heading).padStart(3,'0')}°</b>
            <span>高度 {Math.round(axes.height-(runway?deck:0))} m</span>
            <span>空速 {axes.speed.toFixed(1)} m/s</span>
          </div>
          <div className="hud"><strong>{paused?'Ⅱ 已暂停':camera?'● 手势操控':'键盘 / 触控'}</strong>
            <div className="views"><button onClick={()=>setCockpit(!cockpit)}>{cockpit?'外部视角':'驾驶舱'}</button>
            {!cockpit&&<button onClick={()=>view(!side)}>{side?'切回追尾':'侧后视角'} ↗</button>}</div></div>
          <Effects event={event}/>
          <div className="notice">{paused&&!frozen?'已暂停':camera&&!calibrated?'等待手掌校准':runway&&hint?hint:!flying?'姿态练习 · 点击开始飞行':axes.height<floor+8?'低空保护 · 抬头爬升':axes.height>ceiling-8?'高度上限 · 压低机头':''}</div>
          <div className="gauges" hidden={cockpit}>{(['pitch','roll'] as const).map((k,i)=><div key={k}>
            {i?'滚转':'俯仰'}　{Math.round(axes[k])}°<span><i style={{left:50+axes[k]*(i?.86:1.7)+'%'}}/></span>
          </div>)}</div>
        </div>
        <div className="flightbar">
          <button className="primary" disabled={camera&&!calibrated&&!flying} onClick={()=>{
            if(stopped||done){restart();return}
            if(retry){
              checkpoint(flight.current,route.current)
              capture(recording.current,flight.current,route.current,assist)
              held.current.clear();pose.current=level()
              display({...flight.current});report({...route.current})
              if(camera)calibrate()
              else pause(false)
              return
            }
            if(!flying){
              if(tour)capture(recording.current,flight.current,route.current,assist)
              fly(true);pause(false)
            }
            else if(paused&&camera)calibrate()
            else pause(!paused)
          }}>{done?'再次环飞':retry?'重试航段':stopped?'重新排队':!flying?(runway?'开始滑跑':'开始飞行'):paused?(camera?'校准并继续':'继续飞行'):'暂停飞行'}</button>
          {tour&&frozen&&<button className="review" onClick={()=>{
            if(camera)switchMode(false)
            pause(true)
            setReview(true)
          }}>{camera?'关摄像头并回放':'飞行回放'}</button>}
          <span>航程 <b>{(axes.distance/1000).toFixed(2)} km</b></span>
          <span>升降 <b>{axes.climb.toFixed(1)} m/s</b></span>
          <Engine event={event} speed={axes.speed} paused={paused||frozen}/>
          <button onClick={()=>restart()}>回到起点</button>
        </div>
        <div className="coach"><Gull pose={paused?'rest':camera?'fly':'point'}/>
          <p>{status&&!camera?status:back&&!camera&&!flying?'开启摄像头，掌心朝向镜头，在画面中央停一下。校准后移动手掌练习转向，也可以用 W、A、S、D 或下方按钮。':tour&&(!camera||calibrated)?(
            done?'晴空 217 已停稳！接地下沉率 '+progress.impact.toFixed(1)+' m/s。可以关闭松手领航，再挑战一次。':
            retry?'点击重试航段，从目标前方 300 米重新切入。之前的飞行时间保留。':
            stopped?'点击重新排队。下次在空速达到 29 m/s 后抬头。':!free?'空速达到 29 m/s 后抬头，离地后回平。穿过金色航标，沿航线返回跑道 02。':
            progress.leg!=='tour'?'自动对准跑道，等到提示亮起，再抬高手掌或按 W 拉平，减小接地时的下降速度。':
            assist?'回到中立姿势或松开按键，我会帮你对准金色航标。转弯时注意观察航向变化。':'手动穿门，按提示调整航向和高度。最后一门沿跑道方向进入。'
          ):runway&&!camera?(free?'晴空 217 已离地。继续自由飞行，或返回塔台完成移交。':stopped?'点击回到起点再试。空速达 29 m/s 时按住 W 抬头。':'自动加速，空速达 29 m/s 后按住 W 或「抬头」离地。爬升到安全高度后可自由转弯。'):camera&&move?'掌心朝向镜头，手指朝上。在画面中央校准，再上下左右移动手掌。握拳半秒暂停。':camera?'掌心朝下，指尖朝屏幕，手指稍张开。抬高指尖抬头，压低一侧手掌向该侧滚转。握拳半秒暂停。':'按住 W / S 抬头或低头，A / D 左右滚转。松开自动回平，也可以点击右侧开启手势。'}</p>
        </div>
        <div className="actions">
          {!camera&&keys.map((k,i)=><button key={k} disabled={paused||frozen} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);held.current.add(k)}}
            onLostPointerCapture={()=>held.current.delete(k)}>{k.toUpperCase()} {['抬头','左倾','低头','右倾'][i]}</button>)}
          {camera&&<button onClick={calibrate}>重新校准</button>}
          {!flying&&<button onClick={()=>paused&&camera?calibrate():pause(!paused)}>{paused?(camera?'校准并继续':'继续'):'暂停'}</button>}
        </div>
      </section>
      <aside>
        <h2>手势识别 <small>{calibrated?'已校准':'单手模式'}</small></h2>
        <div className="monitor">
          <video playsInline muted ref={video} style={{opacity:preview?1:0}}/>
          <Skeleton points={points}/>
          {!camera&&<Gull pose="wave"/>}
          <span role="status">{camera&&paused?'已暂停 · 点击继续':status||'摄像头未开启'}</span>
        </div>
        <button className="primary" disabled={offline} onClick={()=>switchMode(!camera)}>{camera?'关闭摄像头':'开启摄像头'}</button>
        {camera&&<div className="modes">{['倾斜手掌','移动手掌'].map((label,i)=><button key={label} aria-pressed={move===!!i} onClick={()=>{mode.current=!!i;changeMode(!!i);calibrate()}}>{label}</button>)}</div>}
        {camera&&<label><input type="checkbox" checked={preview} onChange={e=>show(e.target.checked)}/> 显示镜像画面</label>}
        <small>{offline?'离线单文件支持键盘和触控。手势模式请使用本地服务器或 HTTPS。':'画面仅在本机处理，不录制、不上传。'}</small>
        <h2>操控调校</h2>
        {tour?<small>环飞巡航空速固定为 36 m/s</small>:<label>巡航空速<output>{cruise} m/s</output>
          <input type="range" aria-label="巡航空速" min="30" max="65" value={cruise} onChange={e=>setCruise(e.target.valueAsNumber)}/></label>}
        {[[ '灵敏度',gain,.5,2.5,.05,setGain,'×'],['中心死区',zone,0,15,1,setZone,'°'],['平滑时间',tau,30,350,10,setTau,' ms']].map(row=>{
          const [name,value,min,max,step,set,unit]=row as [string,number,number,number,number,(v:number)=>void,string]
          return <label key={name}>{name}<output>{value}{unit}</output>
            <input type="range" aria-label={name} min={min} max={max} step={step} value={value} onChange={e=>set(e.target.valueAsNumber)}/></label>
        })}
        <button onClick={()=>{setCruise(42);setGain(1.25);setZone(5);setTau(130)}}>恢复默认</button>
      </aside>
    </div>
  </main>
}
