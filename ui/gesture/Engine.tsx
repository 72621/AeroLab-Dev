import {useEffect,useRef,useState} from 'react'

// 两层低频谐波模拟螺旋桨转速，只在用户按下按钮后启用。
function createMotor(){
  const ctx=new AudioContext()
  const gain=ctx.createGain()
  gain.gain.value=0
  gain.connect(ctx.destination)
  const tones=[1,2].map(n=>{
    const voice=ctx.createOscillator()
    voice.type=n===1?'triangle':'sine'
    voice.connect(gain)
    voice.start()
    return voice
  })
  const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),air=ctx.createGain()
  const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  wind.buffer=noise;wind.loop=true
  filter.type='lowpass';filter.frequency.value=950
  air.gain.value=0
  wind.connect(filter).connect(air).connect(ctx.destination)
  wind.start()
  const effects=ctx.createGain()
  effects.connect(ctx.destination)
  return {ctx,gain,tones,air,effects}
}
export function Engine({speed,paused,event=''}:{speed:number;paused:boolean;event?:string}){
  const motor=useRef<ReturnType<typeof createMotor>|null>(null)
  const [on,setOn]=useState(false)
  useEffect(()=>()=>{void motor.current?.ctx.close()},[])
  useEffect(()=>{
    if(!motor.current)return
    const {ctx,gain,tones,air,effects}=motor.current
    effects.gain.value=on?1:0
    const rpm=Math.min(1,speed/48)
    air.gain.setTargetAtTime(on&&!paused ? .044*rpm*rpm : 0,ctx.currentTime,.12)
    gain.gain.setTargetAtTime(on&&!paused ? .018+.016*rpm : 0,ctx.currentTime,.08)
    tones.forEach((v,i)=>v.frequency.setTargetAtTime((38+rpm*42)*(i+1),ctx.currentTime,.16))
  },[on,speed,paused])
  useEffect(()=>{
    if(!motor.current||!event||!on)return
    const {ctx,effects}=motor.current
    const notes=event==='停稳'?[523,659,784,1047]:event==='重试'?[392,294]:
      event==='接地'?[95,63]:event==='拉平'?[660]:event==='离地'?[392,523]:[784,1047]
    notes.forEach((hz,i)=>{
      const t=ctx.currentTime+i*.105,voice=ctx.createOscillator(),env=ctx.createGain()
      voice.frequency.value=hz
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(.045,t+.012)
      env.gain.exponentialRampToValueAtTime(.0001,t+.3)
      voice.connect(env).connect(effects)
      voice.start(t);voice.stop(t+.31)
    })
  },[event])
  if(!window.AudioContext)return null
  return <button aria-pressed={on} onClick={()=>{
    motor.current??=createMotor()
    void motor.current.ctx.resume()
    setOn(!on)
  }}>飞行音效{on?'开':'关'}</button>
}
