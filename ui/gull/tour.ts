import type {Pose} from './Gull'
export const tourKey='aerolab-gull-tour-v3'
export function firstVisit(){
  try{return localStorage.getItem(tourKey)!=='done'}catch{return true}
}
export function rememberVisit(){
  try{localStorage.setItem(tourKey,'done')}catch{/* 存储不可用时，本次页面仍可关闭。 */}
}

export const stops=[
  {id:'welcome',pose:'wave',name:'欢迎来到晴空岛！',text:'我是小鸥，你的飞行向导。点击岛上的地标就能出发。遇到问题，点我就好！'},
  {id:'workshop',pose:'plan',name:'设计工坊',text:'单击零件看作用，双击把它装到飞机上。装好后，还能调整机翼面积和迎角！'},
  {id:'tunnel',pose:'point',name:'虚拟风洞',text:'让空气流过机翼。慢慢增大迎角，猜猜升力会一直增加吗？'},
  {id:'flight',pose:'fly',name:'自动试飞',text:'看看飞机能不能在 200 米内起飞。还可以让两架飞机同屏比赛！'},
  {id:'tower',pose:'tower',name:'塔台',text:'你就是空中交通管制员。听清呼号，确认跑道，再给飞机放行。'},
  {id:'rocket',pose:'space',name:'火箭工坊',text:'想飞得更远？来火箭工坊，挑战发射和海上回收！'},
  {id:'academy',pose:'cheer',name:'学习工坊',text:'先跟我看一节动画微课，再亲手做实验，收集护照印章吧！'},
] as const satisfies readonly {id:string;pose:Pose;name:string;text:string}[]
export type Destination=Exclude<typeof stops[number]['id'],'welcome'>
