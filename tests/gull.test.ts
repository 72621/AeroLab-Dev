import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { firstVisit, rememberVisit, stops, tourKey } from '../ui/gull/tour'

test('向导只保存自己的首次访问标识',t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const data=new Map([['aerolab-takeoff-v1','1']])
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(k:string)=>data.get(k),setItem:(k:string,v:string)=>data.set(k,v)
  }})
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  })
  assert.equal(firstVisit(),true)
  rememberVisit()
  assert.equal(firstVisit(),false)
  assert.equal(data.get('aerolab-takeoff-v1'),'1')
  assert.equal(data.get(tourKey),'done')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked')}})
  assert.equal(firstVisit(),true)
  assert.doesNotThrow(rememberVisit)
})

test('小鸥欢迎和六站导览都有独立语音，终点通往学习工坊',()=>{
  assert.equal(stops[0].id,'welcome')
  assert.equal(stops.at(-1)?.id,'academy')
  assert.equal(new Set(stops.map(s=>s.id)).size,7)
  for(const stop of stops){
    const file=readFileSync(new URL('../ui/gull/'+stop.id+'.mp3',import.meta.url))
    assert.ok(file.length>1000)
  }
})
