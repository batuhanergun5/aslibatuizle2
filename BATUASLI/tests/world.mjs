import assert from 'node:assert/strict'
import {items,valid} from '../public/objects.mjs'
import {zones,newRooms,avatarOK,initial,actor,advance,position,command,motives,seek} from '../public/world.mjs'
const s={rooms:newRooms()}
assert.equal(Object.keys(items).length,40)
assert.equal(Object.keys(zones).length,5)
assert(avatarOK(initial()))
assert(!avatarOK({...initial(),hair:123}))
for(const area of Object.values(s.rooms))for(const o of area.layout)assert(valid(o,area.layout),o.kind)
const t=Date.now()
for(const k of Object.keys(motives)){
 const c=actor(0,t)
 assert(seek(s,c,k,t),k)
 assert.equal(c.zone,motives[k][3])
 for(const [x,z] of c.path)assert(valid({kind:'basket',x,z,r:0},s.rooms[c.zone].layout))
 advance(s,c,c.finish-1,c.finish)
 assert(c.values[k]<100)
 advance(s,c,c.finish,c.finish)
 assert.equal(c.values[k],100)
 assert.equal(c.task,null)
}
let c=actor(0,t)
assert(!command(s,c,{zone:'bath',x:0,z:0},t))
assert(command(s,c,{zone:'bath',x:4,z:4},t))
assert.equal(position(c,t+50)[3],true)
assert.deepEqual(position(c,c.finish).slice(0,2),[4,4])
c=actor(0,t)
c.values.thirst=20
advance(s,c,t+16000,t+15000)
assert(!c.task)
advance(s,c,t+32000,t+15000)
assert.equal(c.task,'thirst')
assert(c.auto)
advance(s,c,c.finish,t)
assert(c.last.auto&&c.values.thirst===100)
advance(s,c,t+48*3600000,t)
assert(Object.values(c.values).every(v=>v>25&&v<=100))
console.log('PASS 5 rooms, 40 items, pathfinding, activities, active and unattended needs, 48h catch-up')

