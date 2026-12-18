import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { Flight, Sample } from '../shared/types'

echarts.use([LineChart,GridComponent,TooltipComponent,CanvasRenderer])
const fields = [
  ['x','滑跑与航程','m'], ['speed','地速','m/s'], ['height','高度','m'], ['lift','升力','N'], ['energy','能耗','kJ']
] as const
type Field=typeof fields[number][0]
export function Chart({a,b,time}:{a:Flight;b?:Flight;time:number}) {
  const root=useRef<HTMLDivElement>(null)
  const [field,setField]=useState<Field>('height')
  const unit=fields.find(f=>f[0]===field)![2]
  const duration=Math.max(a.end.t,b?.end.t || 0)
  useEffect(()=>{
    const graph=echarts.init(root.current!)
    const data=(f:Flight,color:string,name:string)=>({
      type:'line' as const,name,color,showSymbol:false,lineStyle:{width:2.5,color},
      data:f.samples.map((s:Sample)=>[+s.t.toFixed(3),+s[field].toFixed(2)])
    })
    graph.setOption({
      animation:false,grid:{left:58,right:30,bottom:27,top:12},
      tooltip:{trigger:'axis',confine:true},
      xAxis:{type:'value',min:0,max:duration,splitNumber:5,axisLabel:{formatter:(v:number)=>+v.toFixed(1)+'s',hideOverlap:true}},
      yAxis:{type:'value',min:0,splitNumber:3,axisLabel:{hideOverlap:true},splitLine:{lineStyle:{color:'#dde8ec'}}},
      series:[data(a,'#e66522','橙机·原始'),...(b?[data(b,'#1671cc','蓝机·对照')]:[])]
    })
    const observer=new ResizeObserver(()=>graph.resize())
    observer.observe(root.current!)
    return ()=>{observer.disconnect();graph.dispose()}
  },[field,a,b,duration])
  return <section className="chart">
    <div className="chart-menu">
      <h3>试飞曲线 <small>/ {unit}</small></h3>
      <div>{fields.map(([key,label])=><button key={key} aria-pressed={field===key} onClick={()=>setField(key)}>{label}</button>)}</div>
    </div>
    <div className="chart-legend" aria-label="曲线图例">
      <span><i className="dot"/>橙机·原始</span>
      {b&&<span><i className="dot blue"/>蓝机·对照</span>}
    </div>
    <div className="plot"><div ref={root} className="graph"/><div className="track"><i style={{left:(100*time/duration)+'%'}}/></div></div>
  </section>
}
