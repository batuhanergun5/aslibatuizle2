import {fork} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
if(process.argv[2]==='test-child'){
 const {server}=await import('../server.mjs')
 if(!server.listening)await once(server,'listening')
 process.send(server.address().port)
 process.on('message',()=>{server.closeAllConnections();server.close(()=>process.exit())})
}else{
 const data=mkdtempSync(join(tmpdir(),'batuasli-restart-'))
 let worker,url,cookie=''
 async function start(){
  worker=fork(fileURLToPath(import.meta.url),['test-child'],{env:{...process.env,DATA_DIR:data,PORT:'0',BIND_HOST:'127.0.0.1'}})
  const [port]=await once(worker,'message')
  url='http://127.0.0.1:'+port+'/api/'
 }
 async function stop(){const done=once(worker,'exit');worker.send('stop');await done}
 async function api(action,d={}){
  const r=await fetch(url+(action==='sync'?'quiz':'family'),{method:'POST',headers:{cookie,'x-duel':'1','content-type':'application/json'},body:JSON.stringify({action,...d})})
  assert.equal(r.status,200)
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  return r.json()
 }
 await start()
 try{
  const credentials={username:'TestLocal',password:'temporary-demo'}
  const before=await api('sync');await api('joinAccount',credentials)
  const {id:house}=await api('create')
  await api('paint',{house,rev:0,wall:3,floor:1})
  const avatar={skin:0,hair:4,style:3,shirt:2,pants:2,glasses:true,build:2}
  await api('avatar',{avatar})
  await api('paint',{house,zone:'kitchen',rev:0,wall:4,floor:1})
  await api('care',{house,need:'food'})
  await stop();cookie=''
  await start()
  await api('login',credentials)
  assert.equal((await api('sync')).player.id,before.player.id)
  const {home}=await api('read',{house})
  assert.deepEqual(home.actors[0].avatar,avatar)
  assert.equal(home.rooms.kitchen.wall,4)
  assert.equal(home.wall,3);assert.equal(home.floor,1);assert.equal(home.pet.log[0].key,'food')
  console.log('PASS new process, same directory, no cookie: account, decor and pet history restored')
 }finally{if(worker.connected)await stop()}
}
