import {position,command,route} from './world.mjs'
import {valid} from './objects.mjs'

export const gestures={
 kiss:['Öp','Seni öpmek istiyor','Bir öpücük',4800],
 hug:['Sarıl','Sana sarılmak istiyor','Sarılıyorsunuz',6300],
 dance:['Dansa davet et','Seni dansa davet ediyor','Birlikte dans',17000],
 five:['Çak bir beşlik','Seninle beşlik çakmak istiyor','Çak bir beşlik',4000],
 wave:['El salla','Sana el sallıyor','Selamlaşıyorsunuz',4300]
}
export const seats={sofa:2,chair:1,stool:1,bench:2}
const check=(v,m)=>{if(!v)throw Error(m,{cause:'user'})}
export const joined=(s,t)=>s.social?.phase==='play'&&t<s.social.until
function notice(s,t,msg){
 s.social={phase:'note',message:msg,until:t+3600}
}
export function tickSocial(s,t){
 const e=s.social
 if(!e||e.until>t)return
 if(e.phase==='ask'&&t-e.until<3000)return notice(s,t,'Davetin süresi doldu.')
 if(e.phase==='play'&&!e.solo){
  for(const c of Object.values(s.actors)){
   c.values.fun=Math.min(100,c.values.fun+(e.kind==='dance'?25:9))
  }
 }
 s.social=null
}
function hold(c,t){
 const [x,z,turn]=position(c,t)
 Object.assign(c,{path:[[Math.round(x),Math.round(z)]],turn,task:null,item:null,seat:null,start:t,arrive:t,finish:t,next:t+18000})
}
function meet(s,e,t){
 const one=s.actors[e.from],two=s.actors[e.to],zone=e.zone,room=s.rooms[zone]
 // Choose two reachable neighbouring cells, preferring a small combined walking distance.
 const origin=c=>c.zone===zone?position(c,t).slice(0,2).map(Math.round):[5,7]
 const a=origin(one),b=origin(two)
 const cells=[]
 for(let x=0;x<10;x++)for(let z=0;z<8;z++)if(valid({kind:'basket',x,z,r:0},room.layout)){
  cells.push({x,z,pa:route(room,a,x,z),pb:route(room,b,x,z)})
 }
 let best=Infinity,p,q
 for(const u of cells)for(const v of cells){
  if(!u.pa||!v.pb||Math.abs(u.x-v.x)+Math.abs(u.z-v.z)!==1)continue
  const cost=u.pa.length+v.pb.length+Math.max(u.pa.length,v.pb.length)*.5+(u.x===v.x?.32:0)
  if(cost<best){best=cost;p=u;q=v}
 }
 check(p&&q,'Yan yana durabileceğiniz boş bir alan gerekli.')
 const start=t+650
 command(s,one,{zone,x:p.x,z:p.z},start)
 command(s,two,{zone,x:q.x,z:q.z},start)
 one.turn=Math.atan2(q.x-p.x,q.z-p.z);two.turn=one.turn+Math.PI
 const at=Math.max(one.arrive,two.arrive)+300,until=at+gestures[e.kind][3]
 for(const c of [one,two]){c.finish=until;c.next=until+16000}
 Object.assign(e,{phase:'play',at,until})
}
export function interact(s,id,d,t){
 const mine=s.actors[id],e=s.social,action=d.action
 if(action==='stop'){
  if(joined(s,t)&&!e.solo)for(const c of Object.values(s.actors))hold(c,t)
  else hold(mine,t)
  if(e&&e.phase!=='note')notice(s,t,'Etkileşim sona erdi.')
  return
 }
 if(action==='dismiss'||action==='accept'){
  check(e?.phase==='ask'&&e.key===d.key&&e.until>t,'Bu davet artık geçerli değil.')
  if(action==='dismiss')return notice(s,t,e.from===id?'Davet geri çekildi.':'Davet reddedildi.')
  check(e.to===id,'Daveti yalnızca diğer kişi kabul edebilir.')
  check(!mine.task&&!s.actors[e.from].task,'Önce etkinliği bitirin.')
  check(t-(s.actors[e.from].inHome||0)<15000,'Davet eden kişi şu an çevrimdışı.')
  return meet(s,e,t)
 }
 check(!joined(s,t)&&e?.phase!=='ask','Önce devam eden etkileşimi sonlandır.')
 check(!mine.task,'Önce mevcut etkinliği bitir.')
 if(action==='ask'){
  const other=Object.keys(s.actors).find(k=>k!==id)
  check(other&&other===d.target&&Object.hasOwn(gestures,d.kind),'Diğer ev arkadaşını ve bir etkileşim seç.')
  const c=s.actors[other]
  check(!c.task,'Diğer kişi şu an meşgul.')
  check(t-(c.inHome||0)<15000,'Diğer kişi şu an çevrimdışı.')
  const invite=s.social={from:id,to:other,zone:c.zone,key:t.toString(36),phase:'ask',kind:d.kind,until:t+30000}
  if(d.kind==='wave'){
   s.social={...invite,phase:'play',zone:mine.zone,at:t+600,until:t+4900,solo:true}
   mine.next=t+21500
  }
  return
 }
 if(action==='sit'){
  const o=s.rooms[d.zone]?.layout.find(v=>v.id===d.item)
  check(o&&Object.hasOwn(seats,o.kind),'Bir koltuk seç.')
  const occupied=Object.values(s.actors).find(c=>c!==mine&&c.zone===d.zone&&c.item===o.id&&(c.seat||c.task==='sleep'))
  check(!occupied||seats[o.kind]===2&&occupied.seat,'Bu yer dolu.')
  check(command(s,mine,{zone:d.zone,item:o.id},t),'Koltuğa giden yol kapalı.')
  mine.seat=occupied?(occupied.seat===1?2:1):1
  return
 }
}

