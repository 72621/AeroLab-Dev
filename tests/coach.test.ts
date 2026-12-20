import { createServer, type RequestListener } from 'node:http'
import { once } from 'node:events'
import { mentorApi } from '../coach/api'
import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { missions, simulate } from '../physics/flight'
import { ask, diagnose, localAnswer, suggest } from '../coach/mentor'

const m = missions[1]
const orange = { area:19, mass:920, power:175, alpha:21 }
const blue = { ...orange, alpha:12 }

test('同屏试飞仅改变迎角，橙机保持原样', () => {
  const f = simulate(m.initial, m)
  const answer = localAnswer('只把机翼迎角改为 12 度', f, m)
  assert.deepEqual(answer.proposal, blue)
  assert.deepEqual(suggest(f,m).design, blue)
  assert.deepEqual(f.design, orange)
  assert.deepEqual(m.initial, orange)
  const trial = simulate(answer.proposal!, m)
  assert.equal(trial.liftoff?.toFixed(1), '65.1')
  assert.equal(trial.end.height.toFixed(1), '16.7')
  assert.match(answer.text, /65\.1.*16\.7/)
})

test('三类失败解释引用实际试飞并给出单步操作', () => {
  const [a,b,c] = missions
  assert.match(diagnose(simulate(a.initial,a),a), /%.*12°/)
  assert.match(diagnose(simulate(b.initial,b),b), /21°.*14°.*12°/)
  assert.match(diagnose(simulate({...c.initial,alpha:12},c),c), /3\.2.*22/)
})

const commands: Array<[string, Partial<typeof orange> | undefined]> = [
  ['机翼面积增至22 m²', { area:22 }],
  ['功率改180 kW', { power:180 }],
  ['迎角降到12度', { alpha:12 }],
  ['机翼面积增加 20%', { area:23 }],
  ['功率提高到 180 kW', { power:180 }],
  ['功率提高到 250 kW', { power:190 }],
  ['功率提高 10 kW', { power:185 }],
  ['迎角降低到 12 度', { alpha:12 }],
  ['迎角降低3度', { alpha:18 }],
  ['机身减重100公斤', { mass:820 }],
  ['保持机翼面积不变只把迎角改为12度', { alpha:12 }],
  ['面积增加２０％，功率降低到160', { area:23,power:160 }],
  ['迎角从21度调到12度', { alpha:12 }],
  ['升力公式是什么？', undefined],
  ['保持迎角21度不变', undefined],
  ['为什么迎角21度会失速？', undefined],
]
for (const [question, patch] of commands) test(question, () => {
  const flight = simulate(m.initial, m)
  const { proposal, source } = localAnswer(question, flight, m)
  assert.equal(source, '本地计算')
  assert.deepEqual(proposal, patch ? { ...orange, ...patch } : undefined)
  assert.deepEqual(flight.design, orange)
  assert.deepEqual(m.initial, orange)
})

async function serve(t:TestContext, listener:RequestListener) {
  const server = createServer(listener).listen(0,'127.0.0.1')
  t.after(() => { server.close(); server.closeAllConnections() })
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address==='object')
  return 'http://127.0.0.1:'+address.port
}

const command = '只把迎角调到 12 度并试算'
const tool = (patch:unknown,name='simulate_design') => ({
  role:'assistant', content:null, tool_calls:[{
    id:'trial',type:'function',function:{name,arguments:JSON.stringify(patch)}
  }]
})

async function setup(t:TestContext, replies:unknown[], timeoutMs=2000) {
  const requests:{messages:{role:string,content:string,tool_call_id?:string}[]}[]=[]
  const url=await serve(t,async(req,res)=>{
    let body=''
    for await (const chunk of req) body+=chunk
    requests.push(JSON.parse(body))
    const message=replies.shift()
    if(message==='hang') return
    if(message==='disconnect') return req.socket.destroy()
    if(message==='invalid') return res.end('invalid json')
    res.end(JSON.stringify({choices:[{message}]}))
  })
  const endpoint=await serve(t,mentorApi({url,key:'test-only',model:'mock',timeoutMs}))
  const native=globalThis.fetch
  t.mock.method(globalThis,'fetch',(path:string,init:RequestInit)=>
    native(path==='/api/mentor' ? endpoint : path,init))
  Object.defineProperty(globalThis,'location',{value:new URL('http://localhost'),configurable:true})
  t.after(()=>{Reflect.deleteProperty(globalThis,'location')})
  return requests
}

test('模型说明原因，仿真提供离地距离、终点高度及完整蓝机', async t=>{
  const calls=await setup(t,[tool({alpha:12}),{content:'迎角降低后气流重新贴附。'}])
  const result=await ask(command,simulate(orange,m),m,true)
  assert.equal(result.source,'模型')
  assert.deepEqual(result.proposal,blue)
  assert.match(result.text,/65\.1.*16\.7/)
  assert.equal(calls.length,2)
  const last=calls[1].messages.at(-1)!
  assert.equal(last.tool_call_id,'trial')
  const trial=simulate(blue,m)
  assert.deepEqual(JSON.parse(last.content),{
    design:blue,reason:trial.reason,passed:true,liftoff:trial.liftoff,end:trial.end,score:trial.score
  })
})

test('原机分析只发送一次，模型解释附带本地复盘', async t=>{
  const calls=await setup(t,[{content:'气流分离导致升力不足。'}])
  const result=await ask('分析这次试飞',simulate(orange,m),m,true)
  assert.equal(result.source,'模型')
  assert.equal(result.proposal,undefined)
  assert.match(result.text,/气流分离.*21°.*14°.*12°/)
  assert.equal(calls.length,1)
  assert.ok(!('tools' in calls[0]))
})

const failures: Array<[string,unknown[]]> = [
  ['超时',['hang']], ['断网',['disconnect']], ['无效 JSON',['invalid']],
  ['空回复',[tool({alpha:12}),{content:'   '}]],
  ['错改面积',[tool({alpha:12,area:12})]], ['超出迎角范围',[tool({alpha:66})]],
  ['未知参数',[tool({alpha:12,payload:0})]], ['字符串数值',[tool({alpha:'12'})]],
  ['未知函数',[tool({alpha:12},'run')]], ['跳过工具',[{content:'已改好。'}]],
  ['捏造距离',[tool({alpha:12}),{content:'离地距离 100 米。'}]]
]
for(const [name,replies] of failures) test(name+'时回退本地',async t=>{
  const calls=await setup(t,replies,name==='超时'?100:2000)
  const result=await ask(command,simulate(orange,m),m,true)
  assert.equal(result.source,'本地计算')
  assert.match(result.text,/模型服务不可用.*65\.1.*16\.7/)
  assert.deepEqual(result.proposal,blue)
  assert.equal(replies.length,0)
  assert.ok(calls.length>0)
})

test('离线 HTML 和禁用模型时不发送网络请求',async t=>{
  const calls=await setup(t,[])
  const flight=simulate(orange,m)
  const local=await ask(command,flight,m,false)
  Object.defineProperty(globalThis,'location',{value:new URL('file:///dist/index.html')})
  assert.deepEqual(await ask(command,flight,m,true),local)
  assert.equal(calls.length,0)
})

test('自定义服务缺少独立密钥时保持禁用',async t=>{
  const url=await serve(t,mentorApi({url:'http://localhost',model:'custom'}))
  assert.deepEqual(await (await fetch(url)).json(),{enabled:false})
})

test('分析时拒绝模型擅自发起的改装',async t=>{
  const calls=await setup(t,[tool({alpha:10})])
  const result=await ask('分析这次试飞',simulate(orange,m),m,true)
  assert.equal(result.source,'本地计算')
  assert.equal(result.proposal,undefined)
  assert.equal(calls.length,1)
})

test('自主改装超出关卡功率上限时使用本地对照方案',async t=>{
  const calls=await setup(t,[tool({power:250})])
  const result=await ask('帮我优化设计',simulate(orange,m),m,true)
  assert.equal(result.source,'本地计算')
  assert.deepEqual(result.proposal,blue)
  assert.equal(calls.length,1)
})

const principle = '飞机起飞的原理是什么'
test('起飞科普不传原机数据，允许长回答、数字和分段',async t=>{
  const text = '发动机提供推力，让飞机加速。\n'+'气流经过机翼产生升力。'.repeat(9)+'速度变为2倍，其他条件不变时升力约为4倍。'
  const calls = await setup(t,[{content:text}])
  const result=await ask(principle,simulate(orange,m),m,true)
  assert.equal(result.source,'模型')
  assert.equal(result.text,text)
  assert.equal(result.proposal,undefined)
  assert.ok(!('tools' in calls[0]))
  assert.equal(calls[0].messages.at(-1)?.content,principle)
})

for(const q of [principle,'飞机为什么能飞？','为什么迎角调到12度能改善升力？','迎角调整的原理是什么？']) {
  test('科普不触发改装或复盘 · '+q,()=>{
    const result=localAnswer(q,simulate(orange,m),m)
    assert.equal(result.proposal,undefined)
    assert.match(result.text,/升力/)
    assert.doesNotMatch(result.text,/保持其他参数|试飞成功|21°|试试把/)
  })
}

test('自然语言复盘引用本次的实际数据',async t=>{
  const calls=await setup(t,[{content:'机翼上表面出现气流分离。'}])
  const result=await ask('我的飞机为什么飞不起来？',simulate(orange,m),m,true)
  assert.match(result.text,/21°.*14°/)
  assert.equal(JSON.parse(calls[0].messages.at(-1)!.content).flight.design.alpha,21)
})

test('请求设计一架更容易起飞的飞机时生成蓝机',()=>{
  const result=localAnswer('帮我设计一架更容易起飞的飞机',simulate(orange,m),m)
  assert.deepEqual(result.proposal,blue)
})

test('追问只传最近四轮的问答文本，保留角色顺序',async t=>{
  const calls=await setup(t,[{content:'迎角太大会造成气流分离。'}])
  const history=Array.from({length:6},(_,i)=>({question:'问题'+i,text:'回答'+i,proposal:blue}))
  await ask('那为什么不能一直增大呢？',simulate(orange,m),m,true,history)
  assert.deepEqual(calls[0].messages.slice(1,-1),history.slice(-4).flatMap(turn=>[
    {role:'user',content:turn.question},{role:'assistant',content:turn.text}
  ]))
})

test('模型断线后仍回答起飞原理，保留本地追问',async t=>{
  await setup(t,['disconnect'])
  const flight=simulate(orange,m)
  const result=await ask(principle,flight,m,true)
  assert.equal(result.source,'本地计算')
  assert.match(result.text,/推力.*升力/)
  assert.equal(result.proposal,undefined)
  const next=await ask('那为什么不能一直增大呢？',flight,m,false,[{question:'什么是迎角？',text:'机翼与气流的夹角。'}])
  assert.match(next.text,/失速/)
})

test('明确的改装指令不携带上次复盘的数字',async t=>{
  const calls=await setup(t,[tool({alpha:12}),{content:'升力恢复。'}])
  const result=await ask(command,simulate(orange,m),m,true,[{question:'分析这次试飞',text:'上次试了 10°。'}])
  assert.equal(result.source,'模型')
  assert.equal(calls[0].messages.length,2)
  assert.deepEqual(result.proposal,blue)
})

test('追问举例不发起试算',async t=>{
  const calls=await setup(t,[{content:'可以观察纸飞机的滑翔。'}])
  const result=await ask('给我一个例子',simulate(orange,m),m,true,[{question:principle,text:'飞机靠机翼获得升力。'}])
  assert.equal(result.source,'模型')
  assert.ok(!('tools' in calls[0]))
})

test('允许解释复述已验证的迎角和临界值',async t=>{
  await setup(t,[tool({alpha:12}),{content:'迎角从 21° 降到 12 度后，低于 14° 的临界值，升力恢复。'}])
  const result=await ask(command,simulate(orange,m),m,true)
  assert.equal(result.source,'模型')
  assert.deepEqual(result.proposal,blue)
})

test('模型给出不匹配的角度时回退',async t=>{
  await setup(t,[tool({alpha:12}),{content:'迎角降至 10° 后升力恢复。'}])
  const result=await ask(command,simulate(orange,m),m,true)
  assert.equal(result.source,'本地计算')
  assert.deepEqual(result.proposal,blue)
})

test('实验复盘只发送重算的事实，不带飞机参数，不能触发改装',async t=>{
  const requests=await setup(t,[{content:'反推时机影响减速距离。'}])
  const send=(height:number)=>fetch('/api/mentor',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({experiment:{kind:'brake',height,extra:'fake'},question:'帮我改装飞机'})})
  assert.equal((await send(99)).status,400)
  assert.equal((await send(10)).status,200)
  assert.equal(requests.length,1)
  assert.ok(!('tools' in requests[0]))
  const text=requests[0].messages.at(-1)!.content
  assert.match(text,/8.41/)
  assert.doesNotMatch(text,/fake|mission|design/)
})

test('学习报告单独校验，模型只接收摘要，不得调试飞工具',async t=>{
  const calls=await setup(t,[{content:'两次尝试之间升力增加了。'},tool({alpha:12})])
  const notebook={lift:[15,32],guess:[],dock:[1,0],brake:[],landing:[]}
  const send=(data:unknown)=>fetch('/api/mentor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  for(const data of [{notebook,history:[]},{notebook,question:'帮我改装飞机'},{notebook:{...notebook,brake:[70]}},
      {notebook:{...notebook,lift:[],dock:[]}},{notebook:{...notebook,name:'name'}}])
    assert.equal((await send(data)).status,400)
  assert.equal((await send({notebook})).status,200)
  assert.equal(calls.length,1)
  assert.equal(calls[0].messages.length,2)
  assert.ok(!('tools' in calls[0]))
  const prompt=calls[0].messages[1].content
  assert.match(prompt,/右侧越界.*停靠成功/)
  assert.doesNotMatch(prompt,/mission|design|notebook|\[15,32\]/)
  assert.equal((await send({notebook})).status,502)
})
