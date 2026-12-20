import {validNotebook,reportFacts,activities} from './notebook'
import {validExperiment,explainExperiment} from './experiment'
import type { RequestListener } from 'node:http'
import { constrain, criticalAngle, keys, missions, ranges, simulate } from '../physics/flight'
import type { Design, Flight, Mission } from '../shared/types'
import { changes, diagnose, historyLimit, intentOf, requestedDesign, trialText, type Turn } from './mentor'

type Config = { url?:string; key?:string; model?:string; timeoutMs?:number }
const deepseekUrl = 'https://api.deepseek.com/chat/completions'

// 只允许把系统中的 DeepSeek 密钥发送到官方地址。自定义后端需独立完整配置。
function resolveBackend(config:Config) {
  const {url,key,model} = config
  if (url || key || model) return url && key && model ? {url,key,model} : undefined
  const secret = process.env.DEEPSEEK_API_KEY?.trim()
  if (secret) return {url:deepseekUrl,key:secret,model:'deepseek-flash'}
}

function summary({design,reason,passed,liftoff,end,score}:Flight) {
  return {design,reason,passed,liftoff,end,score}
}

function parseProposal(args:string, current:Design, mission:Mission, expected?:Design) {
  const patch = JSON.parse(args)
  if (!patch || typeof patch !== 'object' || Array.isArray(patch) || !Object.keys(patch).length)
    throw new Error('empty tool arguments')
  for (const k of Object.keys(patch)) {
    if (!keys.includes(k as keyof Design) || !Number.isFinite(patch[k])) throw new Error('invalid field')
  }
  const next = constrain({...current,...patch}, mission)
  // 明确指令以本地取整、限幅后的结果为准。自主建议必须在关卡范围内。
  if (expected) {
    if (changes(expected,next)) throw new Error('instruction mismatch')
  } else if (keys.some(k => k in patch && (patch[k]<ranges[k].min ||
    patch[k]>(k==='power' ? mission.powerCap : ranges[k].max)))) throw new Error('out of range')
  return next
}

// 允许解释引用本次仿真的迎角和游戏临界值。距离、高度等结果统一由程序附上。
function validExplanation(text:string, flight:Flight, trial?:Flight) {
  const angles = [flight.design.alpha, criticalAngle, trial?.design.alpha]
  const rest = text.normalize('NFKC').replace(/[+-]?\d+(?:\.\d+)?\s*[°度]/g,
    token => angles.includes(parseFloat(token)) ? '' : token)
  return text.length<=100 && !/\d|成功|失败|通过|未离地|离地距离|终点高度/.test(rest)
}

export function mentorApi(config:Config): RequestListener {
  const backend = resolveBackend(config)
  return async (req,res) => {
    const reply=(code:number,body:unknown)=>{
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
      res.end(JSON.stringify(body))
    }
    if(req.method==='GET') return reply(200,{enabled:!!backend})
    if(!backend) return reply(503,{enabled:false})
    if(req.method!=='POST' || !req.headers['content-type']?.startsWith('application/json') ||
      (req.headers.origin && req.headers.origin!=='http://'+req.headers.host)) return reply(403,{})
    try{
      let payload=''
      req.setEncoding('utf8')
      for await(const chunk of req){payload+=chunk;if(payload.length>32000)return reply(413,{})}
      const data=JSON.parse(payload)
      const journal=data.notebook
      if(journal!==undefined){
        if(!validNotebook(journal)||!activities.some(k=>journal[k].length)||Object.keys(data).length!==1)return reply(400,{})
        data.question='请根据这些课堂记录写一份我的科学学习报告。'
      }
      const experiment=data.experiment
      if(experiment!==undefined&&!validExperiment(experiment))return reply(400,{})
      const report=journal?{facts:reportFacts(journal)}:experiment?explainExperiment(experiment):undefined
      const mission=report?missions[0]:missions.find(m=>m.id===data.mission)
      if(!mission || (!report&&!keys.every(k=>Number.isFinite(data.design?.[k]))) ||
         typeof data.question!=='string' || !data.question.trim() || data.question.length>500) return reply(400,{})
      const design=report?mission.initial:constrain(data.design,mission)
      const history:Turn[]=data.history ?? []
      if(!Array.isArray(history) || history.length>historyLimit || history.some(turn=>
        typeof turn?.question!=='string' || turn.question.length>500 ||
        typeof turn.text!=='string' || turn.text.length>1600)) return reply(400,{})
      const intent=report?'learn':intentOf(data.question,design,mission)
      const allowTrial=intent==='trial'
      const flight=intent==='learn' ? undefined : simulate(design,mission)
      const expected=allowTrial ? requestedDesign(data.question,design,mission) : undefined
      const tutor='你是云端造物局的航空导师小鸥。用自然、易懂的中文回答航空和本游戏问题。结合对话理解追问，以最新问题为准。使用纯文本，区分教学设定与真实航空。'
      const instruction=journal
        ? '你正在给学生写专属学习报告。用第二人称写两三小段纯文本，限200字。根据提供的实测摘要指出一个具体表现或有证据的变化，用对应物理原理解释，再给出一个下一次可验证的小挑战。优先用两项有记录的实验作联系。反推高度比较属于探索，不能说成错误或成功率。每项仅保留最近30次，不推测未记录的行为、原因、能力、性格或成绩。不编造数据，不给现实飞行操作指导，不使用 Markdown。'
        : report
        ? '这是虚拟航空航天实验。根据给出的实测记录和本地分析回答学生的问题，指出一项具体观察，解释物理原因并给出下一轮可验证的建议。不能假设未记录的操作、杜撰数值或提供真实飞行操作指导。只讨论该实验，不改装飞机。纯文本，限140字。'
        : intent==='learn'
        ? '直接回答所问的原理或概念，先说结论，再解释原因，可用比喻、数字或小实验。通常用两三小段，控制在220字内。讲解升力时，压力分布和气流向下偏转是同一作用的两种描述，不能相加，也避免等时到达的误解。举例优先用虚拟风洞，避免危险实验和实际飞行操作指导。不要使用 Markdown 标记。不要主动诊断或改装当前飞机，不编造试飞数据。'
        : (allowTrial ? '调用一次 simulate_design，只传要改的字段，遵守 expected。' : '只分析当前飞机，禁止改装。')+
          'area 为平方米，mass 为机身质量 kg，power 为 kW，alpha 为度。游戏超过'+criticalAngle+'度失速。只用一句简短中文解释物理原因，不写数字、成败结论或操作建议，程序会追加实测数据。例如：迎角过大使气流分离，升力随之下降。'
      // 已明确的数值指令独立试算，避免把历史方案或试飞读数当成新参数。
      const context=expected ? [] : history
      const messages:unknown[]=[
        {role:'system',content:tutor+instruction},
        ...context.flatMap(turn=>[{role:'user',content:turn.question},{role:'assistant',content:turn.text}]),
        {role:'user',content:report?JSON.stringify({question:data.question,...report}):flight ? JSON.stringify({question:data.question,mission,flight:summary(flight),expected}) : data.question}
      ]
      const tools=[{type:'function',function:{name:'simulate_design',description:'按目标值进行同一关试飞',parameters:{
        type:'object',additionalProperties:false,properties:Object.fromEntries(keys.map(k=>[k,{
          type:'number',description:ranges[k].label+' '+ranges[k].unit,minimum:ranges[k].min,
          maximum:k==='power' ? mission.powerCap : ranges[k].max
        }]))
      }}}]
      const signal=AbortSignal.timeout(config.timeoutMs ?? 14000)
      const request=async (allowTool:boolean)=>{
        const r=await fetch(backend.url,{method:'POST',redirect:'error',signal,
          headers:{Authorization:'Bearer '+backend.key,'Content-Type':'application/json'},
          body:JSON.stringify({model:backend.model,messages,
            ...(backend.url===deepseekUrl ? {thinking:{type:'disabled'}} : {}),
            ...(allowTool ? {tools} : {})})})
        if(!r.ok)throw new Error('backend')
        return (await r.json()).choices[0].message
      }
      let answer=await request(allowTrial)
      let trial:Flight | undefined
      if(answer.tool_calls?.length){
        const [call]=answer.tool_calls
        if(!allowTrial || answer.tool_calls.length!==1 || !call.id || call.function.name!=='simulate_design')
          throw new Error('unexpected tool')
        trial=simulate(parseProposal(call.function.arguments,design,mission,expected),mission)
        messages.push(answer,{role:'tool',tool_call_id:call.id,content:JSON.stringify(summary(trial))})
        answer=await request(false)
      } else if(allowTrial) throw new Error('missing trial')
      const explanation=answer.content?.trim().replace(/\*\*([^*\n]+)\*\*/g,'$1')
      if(answer.tool_calls?.length || !explanation || explanation.length>1500) throw new Error('invalid explanation')
      if(flight && !validExplanation(explanation,flight,trial))
        throw new Error('invalid flight summary')
      const facts=trial ? trialText(design,trial) : flight ? diagnose(flight,mission) : ''
      const proposal=trial && changes(design,trial.design) ? trial.design : undefined
      reply(200,{text:explanation+(facts?' '+facts:''),proposal})
    }catch{reply(502,{error:'模型服务暂不可用'})}
  }
}

// 小鸥自由对话：与导师端点共用同一后端密钥，不做意图解析，直接多轮问答。
export function gullChatApi(config:Config):RequestListener{
  const backend=resolveBackend(config)
  return async(req,res)=>{
    const reply=(code:number,body:unknown)=>{
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
      res.end(JSON.stringify(body))
    }
    if(req.method==='GET')return reply(200,{enabled:!!backend})
    if(!backend)return reply(503,{enabled:false})
    if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||
      (req.headers.origin&&req.headers.origin!=='http://'+req.headers.host))return reply(403,{})
    try{
      let payload=''
      req.setEncoding('utf8')
      for await(const chunk of req){payload+=chunk;if(payload.length>40000)return reply(413,{})}
      const data=JSON.parse(payload)
      const messages=data?.messages
      const mode=typeof data?.mode==='string'?data.mode.slice(0,20):''
      if(!Array.isArray(messages)||messages.length<1||messages.length>20||
        messages.some((t:unknown)=>!t||(t as{role?:unknown}).role!=='user'&&(t as{role?:unknown}).role!=='assistant'||
          typeof (t as{content?:unknown}).content!=='string'||!(t as{content:string}).content.trim()||
          (t as{content:string}).content.length>2000))return reply(400,{})
      const system='你是云端造物局的航空助手小鸥，一只活泼的小海鸥。用简体中文和用户自由聊天：航空知识、AeroLab 玩法、飞机改装思路或轻松闲聊都行；回答简洁，一般不超过 300 字；用纯文本，不用 Markdown。教学设定（如临界迎角 14°）与真实航空要区分开，不提供真实飞行操作指导。'+(mode?'用户当前在「'+mode+'」页面。':'')
      const signal=AbortSignal.timeout(config.timeoutMs??20000)
      const r=await fetch(backend.url,{method:'POST',redirect:'error',signal,
        headers:{Authorization:'Bearer '+backend.key,'Content-Type':'application/json'},
        body:JSON.stringify({model:backend.model,messages:[{role:'system',content:system},...messages],
          ...(backend.url===deepseekUrl?{thinking:{type:'disabled'}}:{})})})
      if(!r.ok)throw new Error('backend')
      const choice=(await r.json()).choices?.[0]?.message
      const text=choice?.content?.trim()
      if(!text||text.length>2000)throw new Error('empty reply')
      reply(200,{reply:text,source:'模型'})
    }catch{reply(502,{error:'模型服务暂不可用'})}
  }
}
