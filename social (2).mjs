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
 await Promise.all([a('sync'),b('sync'),visitor('sync')])
 const creds={username:'EvSahibi',password:'Test_test_01'}
 const host=(await a('joinAccount',creds)).user
 const guest=(await b('joinAccount',{...creds,username:'Misafir'})).user
 await visitor('joinAccount',{...creds,username:'Disarida'})
 const {id:house}=await a('create')
 const {code}=await a('invite',{house})
 const start=await b('join',{code})
 const sofa=start.home.layout.find(o=>o.kind==='sofa').id
 const chair=start.home.layout.find(o=>o.kind==='chair').id
 await a('sit',{house,item:chair})
 await b('sit',{house,item:chair},400)
 await a('sit',{house,item:sofa})
 const seated=await b('sit',{house,item:sofa})
 assert.deepEqual(seated.home.actors.map(c=>c.seat),[1,2])
 await a('remove',{house,item:sofa,rev:0},400)
 await b('ask',{house,target:guest.id,kind:'kiss'},400)
 await visitor('ask',{house,target:host.id,kind:'hug'},400)
 const req=await b('ask',{house,target:host.id,kind:'dance'})
 const key=req.home.social.key
 await b('accept',{house,key},400)
 await a('accept',{house,key:'stale'},400)
 await a('dismiss',{house,key})
 await a('accept',{house,key},400)
 for(const kind of ['kiss','hug','dance','five','wave']){
  const sent=await a('ask',{house,target:guest.id,kind})
  const event=sent.home.social
  if(kind!=='wave'){
   assert.equal(event.phase,'ask')
   const accepted=await b('accept',{house,key:event.key})
   const pair=accepted.home.actors
   const [[x,z],[u,v]]=pair.map(c=>c.path.at(-1))
   assert.equal(Math.abs(x-u)+Math.abs(z-v),1)
   assert(pair.every(c=>!c.seat))
   assert.equal(accepted.home.social.phase,'play')
   assert.deepEqual((await a('read',{house})).home.social,accepted.home.social)
   await b('walk',{house,x:0,z:1},400)
  }else assert(event.solo)
  await b('stop',{house})
 }
 const opts={house,lane:'tv',session:'a'.repeat(24),join:true,video:true,audio:true}
 const view={...opts,session:'b'.repeat(24),video:false,audio:false}
 await visitor('channel',opts,400)
 await b('channel',opts,400)
 assert((await b('channel',view)).ended)
 process.env.HOME_TURN_SHARED_SECRET='test-local-only'
 process.env.HOME_TURN_URL='turn:example.invalid:3478'
 const started=await a('channel',opts)
 assert(started.turn.credential&&!JSON.stringify(started).includes('test-local-only'))
 delete process.env.HOME_TURN_URL
 delete process.env.HOME_TURN_SHARED_SECRET
 assert((await b('read',{house})).home.media.live)
 assert.equal((await b('channel',view)).peer,opts.session)
 const offer='v=0-test-host'
 await a('channel',{...opts,join:false,to:view.session,description:offer})
 assert.equal((await b('channel',view)).description,offer)
 await b('channel',{...view,join:false,to:opts.session,description:'v=0-answer'})
 assert.equal((await a('channel',opts)).description,'v=0-answer')
 await a('channel',{...opts,lane:'talk'})
 await b('channel',{...view,lane:'talk',audio:true})
 await a('channel',{...opts,leave:true})
 assert((await b('channel',view)).ended)
 const status=(await a('read',{house})).home.media
 assert(status.mic&&!status.live)
 await b('unpair',{house})
 await b('channel',view,400)
 assert(!(await a('read',{house})).home.media.talking)
 console.log('PASS invitations, acceptance, refusal, seating, paired paths, TV roles, private signalling, media isolation and unpair')
}finally{server.closeAllConnections();server.close()}
