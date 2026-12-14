import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
process.env.DATA_DIR=mkdtempSync(join(tmpdir(),'ev-'))
process.env.PORT='0'
process.env.BIND_HOST='127.0.0.1'
const {server}=await import('../server.mjs')
if(!server.listening)await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const {db}=await import('../storage.mjs')
function client(){
 let cookie=''
 return async(action,params={},status=200)=>{
  const route=action==='sync'?'quiz':'family'
  const res=await fetch(base+'/api/'+route,{method:'POST',headers:{cookie,'content-type':'application/json','x-duel':'1'},body:JSON.stringify({action,...params})})
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
  const out=await res.json()
  assert.equal(res.status,status,action+' '+JSON.stringify(out).slice(0,100))
  return out
 }
}
try{
 const a=client(),b=client(),visitor=client(),other=client()
 const guest=(await a('sync')).player
 db.prepare('UPDATE gamers SET coins=?,bag=? WHERE id=?').run(21000,'{"phone":1}',guest.id)
 const creds={username:'Batu',password:'dummy-test-2026'}
 const created=await a('joinAccount',creds)
 assert.equal(created.user.id,guest.id)
 assert.equal((await a('sync')).player.coins,21000)
 await b('sync')
 await b('joinAccount',creds,400)
 await b('joinAccount',{...creds,username:'Aslı'})
 await visitor('sync')
 await visitor('joinAccount',{...creds,username:'Üçüncü'})
 await other('login',{...creds,password:'other-dummy-000'},400)
 await other('login',creds)
 assert.equal((await other('sync')).player.bag.phone,1)
 const start=await a('create'),house=start.id
 await visitor('read',{house},400)
 const {code}=await a('invite',{house})
 const paired=await b('join',{code})
 assert.equal(paired.home.members.length,2)
 await visitor('join',{code},400)
 await visitor('care',{house,need:'water'},400)
 await b('invite',{house},400)
 await b('care',{house,need:'water'})
 await a('care',{house,need:'joy'})
 await b('rename',{house,name:'Zeytin'})
 const pet=(await other('read',{house})).home.pet
 assert.equal(pet.name,'Zeytin')
 assert.equal(pet.log[1].by,'Aslı');assert.equal(pet.log.length,2)
 const chair={house,kind:'chair',x:4,z:7,r:0,color:'d69959',rev:0}
 await a('place',{...chair,z:8},400)
 await a('place',{...chair,x:0,z:0},400)
 const saved=await b('place',chair)
 await a('place',{...chair,x:1},400)
 assert.equal((await a('read',{house})).home.layout.at(-1).id,saved.placed)
 await a('place',{...chair,item:saved.placed,x:6,r:1,rev:1})
 await b('remove',{item:saved.placed,rev:2,house})
 await b('paint',{house,rev:3,wall:2,floor:1})
 assert.equal((await a('read',{house})).home.wall,2)
 await a('logout')
 await a('read',{house},400)
 await a('reset',{...creds,password:'demo-reset-2026',code:created.recovery})
 await other('read',{house},400)
 await other('login',creds,400)
 assert.equal((await a('sync')).player.coins,21000)
 await b('unpair',{house})
 await b('read',{house},400)
 assert.equal((await a('read',{house})).home.pet.name,'Zeytin')
 console.log('PASS accounts, migration, reset, multi-device sign-in, private pairing, joint care, layout, revision conflicts, unpairing')
}finally{server.closeAllConnections();server.close()}
