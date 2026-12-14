import {tickSocial,joined,interact} from './public/social.mjs'
import {signal,flags,clearChannels} from './channels.mjs'
import {zones,avatarOK,initial,newRooms,actor,advance,command,seek} from './public/world.mjs'
import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {db} from './storage.mjs'
import {items,needs,valid,starter,palette,walls,floors} from './public/objects.mjs'
const hex=n=>randomBytes(n).toString('hex'),hash=x=>createHash('sha256').update(x).digest('hex')
const run=(q,...v)=>db.prepare(q).run(...v),one=(q,...v)=>db.prepare(q).get(...v),all=(q,...v)=>db.prepare(q).all(...v)
const fail=(v,msg)=>{if(!v)throw new Error(msg,{cause:'user'})}
const now=()=>Date.now()
db.exec(`
CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,username TEXT UNIQUE NOT NULL,label TEXT NOT NULL,salt TEXT NOT NULL,pwd TEXT NOT NULL,recovery TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS avatars(id TEXT PRIMARY KEY, appearance TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS logins(key TEXT PRIMARY KEY,actor TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS logins_actor ON logins(actor);
CREATE TABLE IF NOT EXISTS houses(id TEXT PRIMARY KEY,owner TEXT UNIQUE NOT NULL,partner TEXT,invite TEXT UNIQUE,until INTEGER,state TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS house_partner ON houses(partner);`)
const readCookie=req=>req.headers.get('cookie')?.match(/(?:^|;\s*)duel=([A-Fa-f0-9]{64})(?:;|$)/)?.[1]
export function identity(req){
 const token=readCookie(req)
 if(!token)return
 const key=hash(token)
 const session=one('SELECT actor FROM logins WHERE key=? AND expires>?',key,now())
 if(session)return {id:session.actor,account:true,key}
 return one('SELECT id FROM gamers WHERE secret=? AND id NOT IN (SELECT id FROM accounts)',key)
}
function setSession(req,headers,id){
 const token=hex(32).toUpperCase()
 run('DELETE FROM logins WHERE expires<=?',now())
 if(id)run('INSERT INTO logins VALUES(?,?,?)',hash(token),id,now()+2592000000)
 headers['Set-Cookie']='duel='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(id?2592000:0)+(req.headers.get('x-forwarded-proto')==='https'?'; Secure':'')
}
const account=id=>one('SELECT id,label FROM accounts WHERE id=?',id)
const crypt=promisify(scrypt)
const attempts=new Map()
let jobs=0
async function credentials(d){
 const label=String(d.username||'').trim().normalize('NFC'),username=label.toLocaleLowerCase('tr')
 fail(/^[\p{L}\p{N}_.-]{3,24}$/u.test(label),'Kullanıcı adı 3–24 karakter olmalı. Harf, sayı, nokta, tire ve alt çizgi kullanabilirsin.')
 fail(typeof d.password==='string'&&d.password.length>=10&&d.password.length<=128,'Parola 10–128 karakter olmalı.')
 const entry=attempts.get(username)
 if(entry&&entry.until>now())fail(entry.count<8,'Biraz bekle ve 10 dakika sonra tekrar dene.')
 else attempts.set(username,{count:0,until:now()+600000})
 if(attempts.size>3000)for(const [k,m] of attempts)if(m.until<=now())attempts.delete(k)
 fail(jobs<2,'Şu an yoğunluk var. Birkaç saniye sonra tekrar dene.')
 attempts.get(username).count++
 const a=one('SELECT * FROM accounts WHERE username=?',username)
 const salt=d.action==='login'&&a?a.salt:hex(16)
 let pwd
 jobs++
 try{pwd=await crypt(d.password,salt,64,{N:32768,r:8,p:3,maxmem:67108864})}finally{jobs--}
 if(d.action==='login')fail(a&&timingSafeEqual(pwd,Buffer.from(a.pwd,'hex')),'Kullanıcı adı veya parola yanlış.')
 if(d.action==='reset')fail(a&&a.recovery===hash(String(d.code||'').trim().toUpperCase()),'Kullanıcı adı veya kurtarma kodu yanlış.')
 return {a,label,username,salt,pwd:pwd.toString('hex')}
}
const houses=id=>all('SELECT id,owner,partner FROM houses WHERE owner=? OR partner=?',id,id)
const members=h=>[account(h.owner),...(h.partner?[account(h.partner)]:[])]
const homeList=id=>houses(id).map(h=>({id:h.id,members:members(h)}))
function appearance(id,i=0){
 const row=one('SELECT appearance FROM avatars WHERE id=?',id)
 return row?JSON.parse(row.appearance):initial(all('SELECT id FROM houses WHERE partner=?',id).length?1:0)
}
function create(id){
 fail(!one('SELECT id FROM houses WHERE owner=?',id),'Zaten bir evin var.')
 const key=hex(8),state={rooms:newRooms(),pet:{name:'Tarçın',updated:now(),values:{food:72,water:60,love:84,joy:65,clean:77,rest:90},log:[]}}
 run('INSERT INTO houses(id,owner,state) VALUES(?,?,?)',key,id,JSON.stringify(state))
 return key
}
function homeAction(id,d){
 const a=d.action
 let room=d.house
 if(a==='create')room=create(id)
 if(a==='join'){
  const h=one('SELECT * FROM houses WHERE invite=? AND until>? AND partner IS NULL',hash(String(d.code||'').trim().toUpperCase()),now())
  fail(h&&h.owner!==id,'Davet geçersiz, kullanılmış veya süresi dolmuş.')
  fail(!one('SELECT id FROM houses WHERE partner=?',id),'Önce katıldığın diğer evden ayrıl.')
  run('UPDATE houses SET partner=?,invite=NULL,until=NULL WHERE id=?',id,h.id)
  room=h.id
 }
 fail(typeof room==='string','Ev seç.')
 const h=one('SELECT * FROM houses WHERE id=? AND (owner=? OR partner=?)',room,id,id)
 fail(h,'Bu eve erişimin yok.')
 const owner=h.owner===id,s=JSON.parse(h.state),p=s.pet,t=now()
 if(a==='channel')return signal(room,owner,d,t)
 const result={id:room,owner}
 if(!s.rooms){
  const {layout,wall,floor,rev}=s
  s.rooms=newRooms()
  s.rooms.lounge={layout,wall,floor,rev}
  for(const k of ['layout','wall','floor','rev'])delete s[k]
 }
 const zone=d.zone||'lounge'
 fail(typeof zone==='string'&&Object.hasOwn(zones,zone),'Bir oda seç.')
 const area=s.rooms[zone]
 const people=members(h)
 s.actors??={}
 tickSocial(s,t)
 for(const [i,m] of people.entries()){
  const c=s.actors[m.id]??=actor(i,t)
  advance(s,c,t,c.seen||t-20000)
  if(id===m.id&&d.idle!==true){
   c.seen=t
   if(!d.pulse)c.inHome=t
  }
 }
 const mine=s.actors[id]
 if(['ask','dismiss','accept','sit','stop'].includes(a))interact(s,id,{...d,zone},t)
 if(['do','walk','place','remove'].includes(a))fail(!joined(s,t)&&s.social?.phase!=='ask','Önce etkileşimi sonlandır.')
 if(a==='walk'||a==='do'){
  fail(!mine.task||mine.finish<=t,'Önce mevcut etkinliği tamamla.')
  const ok=a==='walk'?command(s,mine,{zone,x:d.x,z:d.z},t):
    (d.item?command(s,mine,{zone,item:d.item,task:d.task},t):seek(s,mine,d.task,t))
  fail(ok,'Geçiş kapalı veya uygun eşya yok. Başka bir yer seç.')
 }
 if(a==='invite'){
  fail(owner&&!h.partner,'Daveti yalnızca ev sahibi boş yer varsa oluşturabilir.')
  result.code=hex(8).toUpperCase()
  run('UPDATE houses SET invite=?,until=? WHERE id=?',hash(result.code),t+900000,room)
 }
 if(a==='unpair'){
  fail(h.partner,'Eşleşme bulunamadı.')
  if(joined(s,t))interact(s,id,{action:'stop'},t)
  s.social=null;clearChannels(room)
  delete s.actors[h.partner]
  run('UPDATE houses SET partner=NULL,invite=NULL,until=NULL,state=? WHERE id=?',JSON.stringify(s),room)
  return {homes:homeList(id)}
 }
 for(const [key,[,hours]] of Object.entries(needs))p.values[key]=Math.max(0,p.values[key]-Math.max(0,t-p.updated)/3600000*100/hours)
 p.updated=t
 if(a==='care'){
  fail(Object.hasOwn(needs,d.need),'Bakım seç.')
  fail(p.values[d.need]<99.5,'Şu an buna ihtiyacı yok.')
  p.values[d.need]=Math.min(100,p.values[d.need]+35)
  p.log.unshift({at:t,by:account(id).label,key:d.need})
  p.log.length=Math.min(12,p.log.length)
 }else if(a==='rename'){
  const name=String(d.name||'').trim()
  fail(/^[\p{L}\p{N} ._-]{1,20}$/u.test(name),'Adı 1–20 karakter olarak yaz.')
  p.name=name
 }else if(['place','remove','paint'].includes(a)){
  fail(d.rev===area.rev,'Diğer oyuncu evi değiştirdi. Düzen yenilendi, tekrar dene.')
  if(a==='paint'){
   fail(walls[d.wall]&&floors[d.floor]&&Number.isInteger(d.wall)&&Number.isInteger(d.floor),'Renk seç.')
   area.wall=d.wall;area.floor=d.floor
  }else{
   const ix=area.layout.findIndex(o=>o.id===d.item)
   if(ix>=0)fail(!Object.values(s.actors).some(c=>c.zone===zone&&c.item===d.item&&(c.task||c.seat)),'Bu eşya şu an kullanılıyor.')
   if(a==='remove'){
    fail(ix>=0,'Eşya bulunamadı.');area.layout.splice(ix,1)
   }else{
    const {kind,x,z,r,color}=d
    fail(typeof kind==='string'&&Object.hasOwn(items,kind)&&[x,z,r].every(Number.isInteger)&&r>=0&&r<=3,'Geçersiz yerleşim.')
    fail(color===items[kind][3]||palette.includes(color),'Geçersiz renk.')
    fail(d.item?ix>=0&&area.layout[ix].kind===kind:area.layout.length<40,'Eşya bulunamadı veya ev dolu.')
    const o={id:d.item||hex(5),kind,x,z,r,color}
    fail(valid(o,area.layout),'Burada yeterli boş yer yok.')
    if(ix>=0)area.layout[ix]=o;else area.layout.push(o)
    result.placed=o.id
   }
  }
  area.rev++
 }
 run('UPDATE houses SET state=? WHERE id=?',JSON.stringify(s),room)
 const actors=people.map((m,i)=>({...s.actors[m.id],...m,avatar:appearance(m.id,i),online:t-(s.actors[m.id].inHome||0)<15000}))
 return {...result,home:{...area,zone,social:s.social||null,media:flags(room,owner,t),id:room,pet:p,members:people,actors,now:t,rooms:s.rooms},homes:homeList(id)}
}
export async function family(req){
 const headers={'Cache-Control':'no-store'}
 if(req.headers.get('x-duel')!=='1')return new Response(null,{status:403})
 try{
  const d=await req.json(),me=identity(req)
  fail(d&&typeof d.action==='string','Geçersiz işlem.')
  const a=d.action
  const cred=['joinAccount','login','reset'].includes(a)?await credentials(d):null
  db.exec('BEGIN IMMEDIATE')
  try{
   let out={}
   if(cred){
    const {label,username,salt,pwd}=cred
    const current=one('SELECT * FROM accounts WHERE username=?',username)
    let id=current?.id
    if(a==='joinAccount'){
     fail(!current,'Bu kullanıcı adı zaten alınmış.')
     fail(me&&!me.account&&identity(req)?.id===me.id,'Önce sayfayı yenile.')
     id=me.id;out.recovery=hex(16).toUpperCase()
     run('INSERT INTO accounts VALUES(?,?,?,?,?,?)',id,username,label,salt,pwd,hash(out.recovery))
     run('UPDATE gamers SET secret=?,name=? WHERE id=?',hash(hex(32)),label,id)
    }else{
     fail(current&&current.pwd===cred.a.pwd,'Oturumu tekrar aç.')
     if(a==='reset'){
      out.recovery=hex(16).toUpperCase()
      run('UPDATE accounts SET salt=?,pwd=?,recovery=? WHERE id=?',salt,pwd,hash(out.recovery),id)
      run('DELETE FROM logins WHERE actor=?',id)
     }
    }
    attempts.delete(username);setSession(req,headers,id);out.user=account(id)
   }else if(a==='logout'){
    if(me?.account)run('DELETE FROM logins WHERE key=?',me.key)
    setSession(req,headers,null)
   }else if(a==='profile'){
    out.user=me?.account?account(me.id):null;out.homes=out.user?homeList(me.id):[]
    if(out.user)out.avatar=appearance(me.id)
   }else if(a==='avatar'){
    fail(me?.account&&avatarOK(d.avatar),'Karakter bilgilerini kontrol et.')
    run('INSERT OR REPLACE INTO avatars VALUES(?,?)',me.id,JSON.stringify(d.avatar))
    out.avatar=d.avatar
   }else if(a==='pulse'){
    if(me?.account)for(const h of houses(me.id))homeAction(me.id,{action:'read',house:h.id,pulse:true})
   }else{
    fail(me?.account,'Önce hesabına giriş yap.')
    out=homeAction(me.id,d)
   }
   db.exec('COMMIT');return Response.json(out,{headers})
  }catch(e){db.exec('ROLLBACK');throw e}
 }catch(e){
  if(e.cause!=='user')console.error(e.message)
  return Response.json({error:e.cause==='user'?e.message:'İşlem tamamlanamadı.'},{status:400,headers})
 }
}
