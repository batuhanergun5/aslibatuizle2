import {items,valid,size} from './objects.mjs'
export const zones={lounge:'Salon',kitchen:'Mutfak',bath:'Banyo',bedroom:'Yatak odası',music:'Müzik odası'}
export const clothes={
 skin:['ffdbba','e6a875','c3825a','925e41','633d32'],
 hair:['312527','794837','b96d3b','e7bc72','714352','a4a1a2'],
 shirt:['407f7d','e6a347','cc6e6a','537ba0','504454','eee2cf','272934'],
 pants:['3e4758','664c42','939c80','ebe2ce','28232d']
}
export const styles=['Kısa','Dalgalı','Uzun','Topuz','Kazınmış']
export const motives={
 hunger:['Tokluk',4,'Yemek ye','kitchen','fridge kitchen oven table'],
 thirst:['Su dengesi',3,'Su iç','kitchen','cooler sink kitchen'],
 hygiene:['Temizlik',6,'Duş al','bath','shower tub'],
 toilet:['Tuvalet',5,'Tuvalete git','bath','toilet'],
 sleep:['Enerji',8,'Uyu','bedroom','bed sofa'],
 fun:['Eğlence',5,'Eğlen','music','piano guitar tv arcade drums shelf desk']
}
export const initial=(i=0)=>({skin:i?0:1,hair:i?1:0,style:i?2:1,shirt:i?2:0,pants:i?4:0,glasses:false,build:1})
export function avatarOK(a){
 return a&&Object.keys(a).length===7&&Object.keys(clothes).every(k=>Number.isInteger(a[k])&&!!clothes[k][a[k]])&&Number.isInteger(a.style)&&!!styles[a.style]&&[0,1,2].includes(a.build)&&typeof a.glasses==='boolean'
}
const plan={
 lounge:[['rug',3,3],['sofa',3,2],['coffee',4,4],['chair',7,4,3],['lamp',2,2],['shelf',0,0],['plant',6,2],['tv',9,2,3],['basket',8,6],['cactus',9,7],['fire',0,3,1],['console',7,0]],
 kitchen:[['fridge',0,0],['oven',1,0],['kitchen',2,0],['sink',5,0],['coffeeBar',7,0],['cooler',9,0],['island',2,3],['stool',2,4],['stool',4,4],['table',7,4],['stool',6,4],['stool',9,5],['stool',8,3],['plant',0,6]],
 bath:[['shower',0,0],['bathSink',3,0],['washer',5,0],['linen',6,0],['toilet',9,1,3],['tub',0,4,1],['plant',0,7],['hamper',8,5],['rug',3,3],['cactus',7,0]],
 bedroom:[['wardrobe',0,0],['bed',4,0],['side',3,0],['side',6,0],['lamp',7,0],['plant',9,0],['chest',0,4,1],['rug',3,3],['mirror',9,4,3],['bench',4,5],['chair',8,6,3]],
 music:[['piano',0,0],['stool',1,1],['guitar',3,0],['drums',6,1],['speaker',9,0],['speaker',5,0],['desk',0,4,1],['chair',1,4,3],['arcade',9,5,3],['rug',3,3],['sofa',3,6,2],['plant',0,7]]
}
export function newRooms(){
 return Object.fromEntries(Object.keys(zones).map((key,i)=>[key,{wall:[0,1,2,3,4][i],floor:[0,2,3,1,3][i],rev:0,layout:plan[key].map(([kind,x,z,r=0],n)=>({id:key+n,kind,x,z,r,color:items[kind][3]}))}]))
}
const free=(room,x,z)=>valid({x,z,r:0,kind:'basket'},room.layout)
export function route(room,start,x,z,target){
 const [w,h]=target?size(target):[1,1],path=[],seen=new Set()
 if(!free(room,...start)){
  let best=Infinity,near
  for(let j=0;j<80;j++){
   let X=j%10,Z=j/10|0,d=Math.abs(X-start[0])+Math.abs(Z-start[1])
   if(d<best&&free(room,X,Z)){near=[X,Z];best=d}
  }
  if(!near)return null
  start=near
 }
 path.push([start])
 while(path.length){
  const p=path.shift(),[u,v]=p.at(-1)
  const dist=Math.max(x-u,0,u-x-w+1)+Math.max(z-v,0,v-z-h+1)
  if(dist===(target?1:0))return p
  for(let [i,j] of [[u+1,v],[u-1,v],[u,v+1],[u,v-1]]){
   const k=i+j*10
   if(seen.has(k)||!free(room,i,j))continue
   seen.add(k);path.push([...p,[i,j]])
  }
 }
 return null
}
export function position(c,t){
 const f=Math.max(0,(t-c.start)/340),p=c.path,i=Math.min(Math.floor(f),p.length-1),[x,z]=p[i],[u,v]=p[i+1]||p[i]
 return [x+(u-x)*(f-i),z+(v-z)*(f-i),i<p.length-1?Math.atan2(u-x,v-z):c.turn,i<p.length-1]
}
export function command(s,c,d,t,automatic=false){
 const key=d.zone,room=s.rooms[key]
 if(!Object.hasOwn(zones,key))return false
 const obj=d.item&&room.layout.find(o=>o.id===d.item)
 let x=obj?obj.x:d.x,z=obj?obj.z:d.z
 if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x>=10||z>=8)return false
 const task=d.task||null
 if(task==='sleep'&&obj?.kind==='sofa'&&Object.values(s.actors||{}).some(a=>a!==c&&a.zone===key&&a.item===obj.id&&(a.task||a.seat)))return false
 if(task&&(!obj||!Object.hasOwn(motives,task)||!motives[task][4].split(' ').includes(obj.kind)))return false
 const start=c.zone===key?position(c,t).slice(0,2).map(Math.round):[5,7]
 const p=route(room,start,x,z,obj)
 if(!p)return false
 const [u,v]=p.at(-1),[w,h]=obj?size(obj):[1,1]
 const arrive=t+(p.length-1)*340
 Object.assign(c,{seat:null,zone:key,path:p,start:t,arrive,turn:obj?Math.atan2(x+(w-1)/2-u,z+(h-1)/2-v):.64,task,item:obj?.id||null,finish:arrive+(task?3600:0),auto:automatic,next:arrive+16000})
 return true
}
export function seek(s,c,task,t,auto=false){
 const m=motives[task]
 if(!Object.hasOwn(motives,task))return false
 for(let zone of new Set([m[3],...Object.keys(zones)])){
  for(let k of m[4].split(' '))for(let o of s.rooms[zone].layout)if(o.kind===k&&command(s,c,{task,item:o.id,zone},t,auto))return true
 }
 return false
}
export function actor(i,t){
 return {zone:'lounge',path:[[4+i*2,6]],start:t,turn:.64,arrive:t,finish:t,updated:t,next:t+12000,auto:false,task:null,values:{hunger:68,thirst:76,hygiene:84,toilet:80,sleep:73,fun:61}}
}
function step(s,c,t,inactive){
 const hours=Math.max(0,t-c.updated)/3600000
 for(let [k,m] of Object.entries(motives))c.values[k]=Math.max(0,c.values[k]-100*hours/m[1])
 c.updated=t
 if(c.seat){
  if(s.rooms[c.zone].layout.some(o=>o.id===c.item)&&!inactive)return
  c.seat=null;c.item=null
 }
 if(s.social?.phase==='ask'&&t<s.social.until)return
 if(s.social?.phase==='play'&&t<s.social.until&&(!s.social.solo||s.actors[s.social.from]===c))return
 if(c.task&&c.finish<=t){
  const room=s.rooms[c.zone]
  if(room.layout.some(o=>o.id===c.item)){
   c.values[c.task]=100;c.last={task:c.task,auto:c.auto,at:c.finish}
  }
  c.task=null;c.item=null
 }
 if(!c.task&&c.finish<=t&&inactive){
  for(const key of Object.keys(motives).sort((a,b)=>c.values[a]-c.values[b])){
   if(c.values[key]<46&&seek(s,c,key,t,true))return
  }
 }
 if(!c.task&&c.next<=t){
  const room=s.rooms[c.zone],start=c.path.at(-1)
  const options=[]
  for(let i=0;i<80;i++){
   const x=i%10,z=i/10|0,dist=Math.abs(x-start[0])+Math.abs(z-start[1])
   if(dist>=2&&dist<=5&&free(room,x,z))options.push([x,z])
  }
  if(options.length){
   let [x,z]=options[Math.floor(t/1000)%options.length]
   const visit=inactive&&Math.floor(t/16000)%4===0
   const keys=Object.keys(zones)
   const zone=visit?keys[(keys.indexOf(c.zone)+1)%keys.length]:c.zone
   if(!command(s,c,{zone,x,z},t,true))c.next=t+10000
  }
 }
}
export function advance(s,c,t,seen){
 // On return, resolve unattended time in bounded steps without running a permanent game loop.
 const start=Math.max(c.updated,t-86400000)
 for(let x=start+300000;x<t;x+=300000)step(s,c,x,x-seen>15000)
 step(s,c,t,t-seen>15000)
}

