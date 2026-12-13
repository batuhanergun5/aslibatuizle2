import {randomBytes,randomInt,createHash} from 'node:crypto'
import {db} from './storage.mjs'
import bank from './questions.mjs'
const values=[2000,5000,7500,10000,20000,30000,50000,100000,200000,300000,500000,1000000,2000000,4000000,10000000]
const catalog=[
 ['rose','🌹','Kırmızı gül',500],['teddy','🧸','Peluş ayıcık',2000],['buds','🎧','AirPods',10000],
 ['watch','⌚','Apple Watch',25000],['phone','📱','iPhone',85000],['mac','💻','MacBook',120000],
 ['ring','💍','Pırlanta yüzük',180000],['bike','🛵','Scooter',250000],['car','🚗','Spor araba',1500000],
 ['home','🏠','Ev',4000000],['villa','🏡','Havuzlu villa',12000000],['boat','🛥️','Yat',24000000],
 ['plane','✈️','Özel uçak',50000000],['island','🏝️','Özel ada',100000000]
]
db.exec(`
CREATE TABLE IF NOT EXISTS gamers(id TEXT PRIMARY KEY,secret TEXT UNIQUE,name TEXT,coins INTEGER NOT NULL DEFAULT 0 CHECK(coins>=0),bag TEXT DEFAULT '{}');
CREATE TABLE IF NOT EXISTS duels(id TEXT PRIMARY KEY,a TEXT,b TEXT,state TEXT,expires INTEGER);
CREATE INDEX IF NOT EXISTS duel_exp ON duels(expires);
CREATE TABLE IF NOT EXISTS trades(ref TEXT PRIMARY KEY,actor TEXT,target TEXT,item TEXT,price INTEGER,created INTEGER);
CREATE INDEX IF NOT EXISTS gift_target ON trades(target,created);`)
const one=(s,...v)=>db.prepare(s).get(...v),all=(s,...v)=>db.prepare(s).all(...v),run=(s,...v)=>db.prepare(s).run(...v)
const hex=n=>randomBytes(n).toString('hex').toUpperCase(),hash=s=>createHash('sha256').update(s).digest('hex')
const profile=id=>one('SELECT id,name,coins,bag FROM gamers WHERE id=?',id)
const check=(v,msg)=>{if(!v)throw new Error(msg,{cause:'client'})}
const save=g=>run('INSERT OR REPLACE INTO duels VALUES(?,?,?,?,?)',g.id,g.p[0],g.p[1]||null,JSON.stringify(g),g.exp)
function pick(g,now){
 const level=Math.min(4,Math.floor(g.n/3)),rows=bank[level]
 if(g.level!==level||!g.deck?.length){
  g.deck=rows.map((_,i)=>i)
  for(let i=g.deck.length-1;i>0;i--){let j=randomInt(i+1);[g.deck[i],g.deck[j]]=[g.deck[j],g.deck[i]]}
  if(g.level===level&&g.deck.at(-1)===g.index)g.deck.unshift(g.deck.pop())
 }
 g.index=g.deck.pop();g.level=level
 const [q,a,...rest]=rows[g.index]
 g.key=randomInt(4);rest.splice(g.key,0,a);g.opts=rest;g.question=q
 g.answers=[null,null];g.value=values[Math.min(g.n,values.length-1)];g.ticket=hex(8);g.begin=now+2200;g.end=g.begin+g.seconds*1000;g.exp=g.end
}
function settle(g,now,quit=-1){
 if(g.mode!=='play')return
 const ok=g.answers.map(x=>x===g.key)
 for(let i=0;i<2;i++){
  if(ok[i]){
   run('UPDATE gamers SET coins=coins+? WHERE id=?',g.value,g.p[i])
   g.totals[i]+=g.value
  }
 }
 if(quit<0&&ok.every(Boolean)){
  g.last={text:g.opts[g.key],amount:g.value}
  g.n++;pick(g,now)
 }else{
  g.mode='over';g.winner=quit>=0?1-quit:ok[0]?0:ok[1]?1:null
  g.why=quit>=0?'Oyuncu ayrıldı':g.answers.includes(null)?'Süre doldu':'Yanlış cevap'
  g.exp=now+3600000;g.ready=[]
 }
 save(g)
}
function expire(now){
 for(const row of all('SELECT state FROM duels WHERE expires<=?',now)){
  const g=JSON.parse(row.state)
  if(g.mode==='play')settle(g,now)
  else run('DELETE FROM duels WHERE id=?',g.id)
 }
}
setInterval(()=>expire(Date.now()),1000).unref()
const room=id=>JSON.parse(one('SELECT state FROM duels WHERE id=?',id)?.state||'null')
const busy=id=>all('SELECT state FROM duels WHERE a=? OR b=?',id,id).map(x=>JSON.parse(x.state)).find(x=>x.mode!=='over')
function trade(me,d,now){
 const product=catalog.find(x=>x[0]===d.item)
 check(product&&/^[A-F0-9]{32}$/.test(String(d.ref)),'Geçersiz işlem.')
 const ref=me.id+':'+d.ref
 if(one('SELECT ref FROM trades WHERE ref=?',ref))return
 const bag=JSON.parse(me.bag),key=product[0],price=product[3]
 let target=null
 if(d.action==='buy'){
  check(me.coins>=price,'Bakiyen yetersiz.')
  me.coins-=price;bag[key]=(bag[key]||0)+1
 }else{
  check((bag[key]||0)>0,'Bu eşya koleksiyonunda yok.')
  check(typeof d.target==='string'&&d.target!==me.id,'Başka bir oyuncu seç.')
  const other=profile(d.target);check(other,'Oyuncu bulunamadı.')
  const inv=JSON.parse(other.bag);inv[key]=(inv[key]||0)+1;bag[key]--
  target=other.id;run('UPDATE gamers SET bag=? WHERE id=?',JSON.stringify(inv),target)
 }
 run('UPDATE gamers SET bag=?,coins=? WHERE id=?',JSON.stringify(bag),me.coins,me.id)
 run('INSERT INTO trades VALUES(?,?,?,?,?,?)',ref,me.id,target,key,target?0:price,now)
}
function handle(me,d,now){
 const action=d.action,id=me.id
 let g=typeof d.room==='string'?room(d.room):null
 if(action==='buy'||action==='gift')trade(me,d,now)
 if(action==='create'||action==='join'){
  check(!busy(id),'Önce açık oyununu tamamla.')
  const name=String(d.name||'').trim().slice(0,24);check(name,'Oyuncu adını yaz.')
  run('UPDATE gamers SET name=? WHERE id=?',name,id)
  if(action==='create'){
   check([10,15,20,30,45,60].includes(d.seconds),'Süreyi seç.')
   let code;do{code=hex(4)}while(room(code))
   g={id:code,p:[id],names:[name],mode:'wait',exp:now+600000,seconds:d.seconds,ready:[],n:0}
  }else{
   check(g?.mode==='wait'&&g.p[0]!==id,'Oda dolu veya kapanmış.')
   g.p.push(id);g.names.push(name);g.mode='ready';g.exp=now+180000
  }
  save(g)
 }
 if(['ready','answer','leave'].includes(action)){
  check(g?.p.includes(id),'Oda kapandı.')
  let i=g.p.indexOf(id)
  if(action==='leave'){
   check(g.mode!=='play'||d.ticket===g.ticket||(!d.ticket&&now<g.begin),'Oyun durumu değişti.')
   if(g.mode==='play'){settle(g,now,i)}
   else if(g.mode==='over'){g.ready=g.ready.filter(x=>x!==i);save(g)}
   else if(g.mode!=='over')run('DELETE FROM duels WHERE id=?',g.id)
   g=null
  }else if(action==='ready'){
   check(['ready','over'].includes(g.mode),'Oyun zaten başladı.')
   check(!busy(id)||busy(id).id===g.id,'Başka bir odadasın.')
   check(g.p.every(pid=>!busy(pid)||busy(pid).id===g.id),'Rakibin başka bir odaya geçti.')
   if(!g.ready.includes(i))g.ready.push(i)
   if(g.ready.length===2){
    Object.assign(g,{mode:'play',totals:[0,0],n:0,ready:[],last:null,winner:null,why:null})
    pick(g,now)
   }
   save(g)
  }else if(g.mode==='play'){
   check(d.ticket===g.ticket&&now>=g.begin&&g.answers[i]===null,'Cevap kilitlendi veya soru değişti.')
   check(Number.isInteger(d.index)&&d.index>=0&&d.index<4,'Geçersiz şık.')
   g.answers[i]=d.index
   if(g.answers.every(v=>v!==null))settle(g,now)
   else save(g)
  }
 }
 if(!d.room&&action==='sync')g=busy(id)||null
 if(!g?.p.includes(id))g=null
 const player=profile(id);player.bag=JSON.parse(player.bag)
 let game=null
 if(g){
  const {key,deck,index,answers,...view}=g
  game={...view,you:g.p.indexOf(id),mine:answers?.[g.p.indexOf(id)]??null}
  if(g.mode==='over')game.correct=key
  if(g.mode==='play'&&now<g.begin){delete game.opts;delete game.question;delete game.ticket}
 }
 const result={now,player,game}
 if(!g||g.mode!=='play'||d.init){
  result.catalog=catalog;result.values=values
  result.rooms=all("SELECT id,json_extract(state,'$.names[0]') name,json_extract(state,'$.seconds') seconds FROM duels WHERE b IS NULL AND a<>?",id)
  result.gifts=all('SELECT gamers.name,actor,item,created FROM trades JOIN gamers ON gamers.id=trades.actor WHERE target=? ORDER BY created DESC LIMIT 10',id)
 }
 return result
}
export async function quiz(req){
 const headers={'Cache-Control':'no-store'}
 if(req.headers.get('x-duel')!=='1')return new Response(null,{status:403})
 try{
  const d=await req.json()
  if(!d||typeof d.action!=='string')return new Response(null,{status:400})
  let token=req.headers.get('cookie')?.match(/(?:^|;\s*)duel=([A-F0-9]{64})(?:;|$)/)?.[1]
  let me=token&&one('SELECT * FROM gamers WHERE secret=?',hash(token))
  if(!me){
   check(d.action==='sync','Oturum yenilendi. Sayfayı tekrar aç.')
   token=hex(32);let id;do{id=hex(5)}while(profile(id))
   run('INSERT INTO gamers(id,secret,name) VALUES(?,?,?)',id,hash(token),'Oyuncu')
   me=profile(id)
   headers['Set-Cookie']='duel='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000'+(req.headers.get('x-forwarded-proto')==='https'?'; Secure':'')
  }
  const now=Date.now();expire(now)
  db.exec('BEGIN IMMEDIATE')
  try{
   const result=handle(profile(me.id),d,now)
   db.exec('COMMIT');return Response.json(result,{headers})
  }catch(e){db.exec('ROLLBACK');throw e}
 }catch(e){
  if(e.cause!=='client')console.error(e.message)
  return Response.json({error:e.cause==='client'?e.message:'İşlem tamamlanamadı.'},{status:400,headers})
 }
}
