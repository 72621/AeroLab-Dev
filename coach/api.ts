import type { Connect } from 'vite'
import { constrain, missions, simulate } from '../physics/flight'
import type {Design} from '../shared/types'

type Config = { url: string; key: string; model: string }

// 仅由本地 Node 服务加载。浏览器不能读取密钥，模型只能调用下方的教学仿真。
export function mentorApi(config:Config): Connect.NextHandleFunction {
  return async (req,res) => {
    const enabled=!!(config.key && config.url && config.model)
    const reply=(code:number,body:unknown)=>{
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
      res.end(JSON.stringify(body))
    }
    if(req.method==='GET') return reply(200,{enabled})
    if(!enabled) return reply(503,{enabled})
    if(req.method!=='POST' || !req.headers['content-type']?.startsWith('application/json') ||
      (req.headers.origin && req.headers.origin!=='http://'+req.headers.host)) return reply(403,{})
    try{
      let payload=''
      req.setEncoding('utf8')
      for await(const chunk of req){payload+=chunk;if(payload.length>5000)return reply(413,{})}
      const data=JSON.parse(payload)
      const mission=missions.find(m=>m.id===data.mission)
      if(!mission || !data.design || typeof data.question!=='string' || data.question.length>500)return reply(400,{})
      const design=constrain(data.design,mission)
      const run=(params:Design)=>{
        const {end,reason,liftoff,score,design}=simulate(params,mission)
        return {end,reason,liftoff,score,design}
      }
      const messages:unknown[]=[
        {role:'system',content:'你是云端造物局的教学导师。仅讨论这款游戏。以中文在100字内结合试飞数据回答。提出具体改装前先调用 simulate_design，基于返回值解释。area 为平方米，mass 为不含机翼和载荷的机身质量 kg，power 为 kW，alpha 为度，超过14度视作失速。'},
        {role:'user',content:JSON.stringify({question:data.question,mission,flight:run(design)})}
      ]
      const tools=[{type:'function',function:{name:'simulate_design',description:'调整一个或多个参数并进行同一关试飞',parameters:{
        type:'object',additionalProperties:false,properties:{area:{type:'number'},mass:{type:'number'},power:{type:'number'},alpha:{type:'number'}}
      }}}]
      const request=async (allowTool:boolean)=>{
        const r=await fetch(config.url,{method:'POST',headers:{Authorization:'Bearer '+config.key,'Content-Type':'application/json'},
          body:JSON.stringify({model:config.model,messages,...(allowTool?{tools,parallel_tool_calls:false}:{})}),
          signal:AbortSignal.timeout(8000)})
        if(!r.ok)throw new Error('backend')
        return (await r.json()).choices[0].message
      }
      let answer=await request(true)
      let proposal:Design|undefined
      if(answer.tool_calls?.length===1 && answer.tool_calls[0].function.name==='simulate_design'){
        const call=answer.tool_calls[0]
        proposal=constrain({...design,...JSON.parse(call.function.arguments)},mission)
        messages.push(answer,{role:'tool',tool_call_id:call.id,content:JSON.stringify(run(proposal))})
        answer=await request(false)
      }
      reply(200,{text:answer.content,proposal})
    }catch{reply(502,{error:'模型服务暂不可用'})}
  }
}
