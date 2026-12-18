import assert from 'node:assert/strict'
import {petPlay} from '../public/pet.js'
let now=1000,paint
globalThis.document={hidden:false}
globalThis.Path2D=class{}
globalThis.requestAnimationFrame=fn=>{paint=fn;return 1}
globalThis.cancelAnimationFrame=()=>{}
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(t,k)=>t[k]||(()=>{})})
const canvas={clientWidth:740,getContext:()=>ctx,getBoundingClientRect:()=>({width:740,height:542,top:0,left:0}),setPointerCapture(){}}
const action=[]
const stop=petPlay(canvas,k=>action.push(k),()=>{})
function tick(n=1){for(let i=0;i<n;i++){now+=32;paint(now)}}
function input(k,x,y){canvas['onpointer'+k]({pointerId:3,clientX:x,clientY:y});tick()}
const down=(x,y)=>input('down',x,y),to=(x,y)=>input('move',x,y),up=()=>input('up',0,0)
tick()
down(72,171);up();down(72,322);to(174,407);tick(35);up()
assert.deepEqual(action,[])
down(72,171);to(174,407);tick(27);up();tick(84)
down(72,322);to(174,493);tick(27);up();tick(84)
function rub(x,y){for(let i=0;i<16;i++)to(x+(i%2?33:-33),y)}
down(347,461);rub(340,230);up()
down(340,230);rub(340,230);up()
down(340,293);to(490,214);to(590,175);up()
assert.deepEqual(action,['food','water','clean','love'])
down(590,150);rub(590,150);up()
down(580,419);to(490,382);to(470,349);up()
assert(!action.includes('joy'))
tick(260)
assert.deepEqual(action,['food','water','clean','love','rest','joy'])
stop()
console.log('PASS gestures, wrong bowl, pour duration, grooming, petting, carry to bed, sleep, ball and chase')

