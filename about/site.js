// Pixel sky behind the same plane and island models used by AeroLab.
const $ = id => document.getElementById(id)
const canvas = $('weather')
const ctx = canvas.getContext('2d')
function landscape() {
  if (!ctx) return
  const small = innerWidth <= 740
  const pixel = small ? 2 : Math.max(2, Math.round(innerWidth / 460))
  const w = canvas.width = Math.round(canvas.clientWidth / pixel)
  const h = canvas.height = Math.round(canvas.clientHeight / pixel)
  const horizon = Math.round(h - $('intro').querySelector('.island').clientHeight * .75 / pixel)
  let seed = 57
  function random(){ seed = seed * 16807 % 2147483647; return seed / 2147483647 }
  function rect(x,y,a,b,c) {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b))
  }
  const sky = ctx.createLinearGradient(0,0,0,horizon)
  sky.addColorStop(0,'#6ccafa')
  sky.addColorStop(.55,'#a4e1fa')
  sky.addColorStop(1,'#e5faff')
  rect(0,0,w,h,sky)
  function cloud(x,y,k,opacity=1){
    const rows = [[0,-2,69,2],[4,-5,60,4],[9,-8,48,4],[16,-11,35,6],[22,-15,25,7],[27,-18,15,7],[53,-8,9,4],[47,-9,8,6],[11,-9,9,4],[19,-13,7,4],[33,-19,6,3]]
    ctx.globalAlpha=opacity
    for(const [dx,dy,a,b] of rows)rect(x+dx*k,y+dy*k,a*k,b*k,'#fffdf3')
    for(const [dx,dy,a,b] of [[1,-1,68,2],[10,-3,43,3],[13,-5,21,3],[25,-7,14,3],[30,-10,7,5],[32,-12,4,5],[39,-5,5,2],[49,-4,10,3],[45,-6,7,3],[60,-2,5,2],[6,2,12,1],[69,-2,5,1]])rect(x+dx*k,y+dy*k,a*k,b*k,'#d8f5ff')
    for(const [dx,dy,a] of [[-4,0,10],[23,-4,11],[13,-2,15],[44,1,13],[71,-1,5],[29,-7,8]])rect(x+dx*k,y+dy*k,a*k,Math.max(1,k*.8),'#fffdfb')
    ctx.globalAlpha=1
  }
  cloud(-36,h*.14,.81,.86)
  cloud(w*.39,h*.125,small?.46:.64,.74)
  cloud(w*.82,h*.23,small?.93:1.62)
  if(!small)cloud(w*.67,h*.16,.43,.85)
  cloud(w-46,horizon-h*.08,1.49,.94)
  cloud(w*.32,horizon-15,small?.46:1.07,.77)
  cloud(-35,horizon-8,small?.92:1.54)
  cloud(w*.055,horizon-5,.72,.98)
  cloud(w*.23,horizon-2,.59,.87)
  for(let i=0;i<w/4;i++) {
    const x=random()*w,y=horizon-random()*h*.105
    rect(x,y,1+random()*8,1,'#ffffff69')
  }
  function birds(x,y,k){
    for(const [dx,dy] of [[0,0],[8,-5],[17,-2]]) {
      const xx=x+dx*k, yy=y+dy*k
      for(const [sx,sy,a] of [[0,0,2],[2,1,1],[3,2,1],[4,1,1],[5,0,2]])
        rect(xx+sx*k,yy+sy*k,a*k,k,'#397da3')
    }
  }
  if(!small)birds(.57*w,.18*h,1)
  birds(small?.04*w:.23*w,horizon-19,1)
  const water=ctx.createLinearGradient(0,horizon,0,h)
  water.addColorStop(0,'#5cd6e5')
  water.addColorStop(.3,'#33bdde')
  water.addColorStop(1,'#168cc4')
  rect(0,horizon,w,h-horizon,water)
  rect(0,horizon,w,1,'#82edee')
  for(let i=0;i<w*(h-horizon)/32;i++){
    const x=random()*w,y=horizon+random()*(h-horizon),d=(y-horizon)/(h-horizon)
    const color=['#ffffff9c','#8cfff492','#0d76bb55','#ffffff5c','#64e4f4ab'][i%5]
    rect(x,y,1+random()*(3+d*5),1,color)
    if(i%8===0)rect(x-2,y+1,2,1,color)
  }
  if(!small){
    // Distant headlands and a little sailboat in the foreground.
    const shore=(x,y,k)=>{
      for(const [dx,dy,a,b,c] of [[-5,1,48,1,'#e7ffed'],[0,-1,38,3,'#fde6a4'],[2,-3,33,3,'#62b598'],[6,-5,23,3,'#50ad92'],[9,-8,9,3,'#51b99a'],[11,-11,5,3,'#60bd98'],[22,-7,5,4,'#399786'],[15,-6,8,5,'#339690'],[3,-2,26,1,'#a2d877']])
        rect(x+dx*k,y+dy*k,a*k,b*k,c)
    }
    shore(-13,horizon+3,1.35)
    shore(w*.35,horizon+2,.76)
    const x=Math.round(w*.17),y=Math.round(horizon+(h-horizon)*.58)
    rect(x-13,y+2,26,1,'#b7fcff')
    rect(x-8,y,16,1,'#fffbd6')
    rect(x-7,y+1,13,2,'#1d5f7e')
    rect(x-1,y-15,1,15,'#37576a')
    for(let i=0;i<7;i++)rect(x-2-i,y-15+i*2,1+i,2,i===4?'#ff8141':'#fffce9')
    for(let i=0;i<5;i++)rect(x,y-11+i*2,1+i,2,'#ffcb4e')
    rect(x-4,y-16,4,2,'#fb6632')
  }
}
new ResizeObserver(landscape).observe(document.querySelector('.beach'))
window.addEventListener('resize',landscape)
landscape()

// The vertical axis is exaggerated. Give orange and blue separate lanes if both land at the same point.
const range = $('alpha'), blue = $('bluePlane'), orange = $('orangePlane')
const replay = $('replay'), orangeTrial = trials[21]
let frameId=0
function move(plane,track,t,offset=0){
  const i=Math.min(track.length-1, Math.floor(t))
  const [x,y]=track[i], [u,v]=track[i+1]??track[i]
  const k=t-i
  const altitude=y+(v-y)*k
  plane.style.left=(x+(u-x)*k)/2+'%'
  plane.style.bottom=altitude/24*100+'%'
  plane.style.transform='translate(-50%,'+(4+offset)+'%) rotate('+(altitude>.25?-8:0)+'deg)'
}
function draw(t){
  const b=trials[range.value]
  const low=b.track[Math.min(Math.floor(t),b.track.length-1)][1]<6
  move(blue,b.track,t,low?-45:0)
  move(orange,orangeTrial.track,t,low?45:0)
  const points=b.track.slice(0,Math.floor(t)+1)
  $('path').setAttribute('d','M'+points.map(([x,y])=>x+','+(24-y)).join(' L'))
}
function stop(){
  cancelAnimationFrame(frameId)
  frameId=0
  replay.lastElementChild.textContent='回放试飞'
  draw(60)
}
function update(){
  const a=range.valueAsNumber, b=trials[a]
  range.style.setProperty('--fraction',a/24*100+'%')
  range.setAttribute('aria-valuetext',a+' 度')
  $('deg').textContent=$('blue').textContent=a+'°'
  $('lift').textContent=b.takeoff===null?'未离地':b.takeoff.toFixed(1)+' m'
  $('height').textContent=b.height.toFixed(1)+' m'
  $('result').textContent=a>14?'蓝机也进入失速区。试着把迎角减小到 14° 或以下。':
    b.passed?'蓝机越过了 3 米标杆，橙机没有离地。':
    b.takeoff===null?'两架飞机都没离地。试着增大蓝机迎角，看看升力够不够。':'蓝机离地了，但还没越过 3 米标杆。试着再增大一点迎角。'
  stop()
}
range.addEventListener('input',update)
replay.addEventListener('click',()=>{
  if(frameId)return stop()
  const start=performance.now()
  replay.lastElementChild.textContent='结束回放'
  function frame(now){
    const t=Math.max(0,(now-start)/115)
    if(t>=Math.max(trials[range.value].track.length,orangeTrial.track.length)-1) return stop()
    draw(t)
    frameId=requestAnimationFrame(frame)
  }
  frameId=requestAnimationFrame(frame)
})
update()
const navigation=Array.from(document.querySelectorAll('nav a'))
function markSection(){
  const active=navigation.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=innerHeight*.35).pop()
  for(const a of navigation) {
    if(a===active)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
addEventListener('scroll',markSection,{passive:true})
markSection()

const film=$('film')
const player=film.querySelector('video')
if (film.showModal) {
  $('watch').addEventListener('click',e=>{
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    film.showModal()
    player.play().catch(()=>{})
  })
  $('close').addEventListener('click',()=>film.close())
  film.addEventListener('click',e=>{if(e.target===film)film.close()})
  film.addEventListener('close',()=>{
    if (film.open) return
    player.pause()
    if(location.hash==='#film')history.replaceState(null,'',location.pathname+location.search)
  })
  function followLink(){
    if(location.hash==='#film' && !film.open)film.showModal()
    else if(location.hash!=='#film' && film.open)film.close()
  }
  window.addEventListener('hashchange',followLink)
  followLink()
}
