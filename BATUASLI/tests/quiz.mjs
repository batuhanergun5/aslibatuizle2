import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import questions from '../questions.mjs'
process.env.DATA_DIR=mkdtempSync(join(tmpdir(),'duel-'))
process.env.PORT='0'
process.env.BIND_HOST='127.0.0.1'
const {server}=await import('../server.mjs')
if(!server.listening)await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
let now=Date.now(),room
const clock=Date.now
Date.now=()=>now
function client(){
 let cookie=''
 return async(action='sync',d={},status=200)=>{
  const res=await fetch(base+'/api/quiz',{method:'POST',headers:{cookie,'x-duel':'1','content-type':'application/json'},body:JSON.stringify({action,room,...d})})
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
  const data=await res.json()
  assert.equal(res.status,status,data.error)
  return data
 }
}
try{
 const a=client(),b=client(),c=client()
 const pages=await Promise.all(['/','/app.js','/play.js','/play.css','/api/quiz','/questions.mjs'].map(p=>fetch(base+p)))
 assert.deepEqual(pages.map(r=>r.status),[200,200,200,200,404,404])
 assert((await pages[0].text()).includes('/play.js'))
 const [pa,pb]=await Promise.all([a(),b(),c()])
 assert.notEqual(pa.player.id,pb.player.id)
 room=(await a('create',{name:'Batu',seconds:10})).game.id
 assert.equal((await b()).rooms[0].id,room)
 await b('join',{name:'Aslı'});await c('join',{name:'X'},400)
 await a('ready');await b('ready')
 const rows=questions.flat()
 assert.equal(new Set(rows.map(x=>x[0])).size,1000)
 async function next(){
  now+=2300
  const [{game:g},{game:h}]=await Promise.all([a(),b()])
  assert.equal(g.question,h.question);assert.deepEqual(g.opts,h.opts);assert.equal(g.end,h.end)
  assert(!('key'in g||'answers'in g||'correct'in h))
  const index=g.opts.indexOf(rows.find(r=>r[0]===g.question)[1])
  assert(index>=0);return {ticket:g.ticket,index}
 }
 let q=await next()
 await a('answer',q);await a('answer',q,400)
 let other=await b();assert.equal(other.game.mine,null);assert.equal(other.player.coins,0)
 assert(!('answers'in other.game))
 assert.equal((await b('answer',q)).player.coins,2000)
 q=await next()
 const [r1,r2]=await Promise.all([a('answer',q),b('answer',{...q,index:(q.index+1)%4})])
 const end=await a(),loser=await b()
 assert.equal(end.player.coins,7000);assert.equal(loser.player.coins,2000);assert.equal(end.game.winner,0)
 assert.equal(end.game.mine,q.index);assert(!('answers'in end.game))
 await a('answer',q);assert.equal((await a()).player.coins,7000)
 const buy={ref:'A'.repeat(32),item:'teddy'}
 await a('buy',buy);assert.equal((await a('buy',buy)).player.coins,5000)
 await a('buy',{item:'villa',ref:'C'.repeat(32)},400)
 const gift={ref:'B'.repeat(32),item:'teddy',target:pb.player.id}
 await a('gift',gift);await a('gift',gift)
 assert.equal((await a()).player.bag.teddy,0);assert.equal((await b()).player.bag.teddy,1)
 await a('ready');await b('ready');q=await next();await b('answer',q)
 now+=11000;assert.equal((await a()).game.winner,1);assert.equal((await b()).player.coins,4000)
 await a('ready');await b('ready');now+=14000;assert.equal((await a()).game.winner,null)
 await a('ready');await b('ready')
 for(let i=0;i<16;i++){q=await next();await Promise.all([a('answer',q),b('answer',q)])}
 assert.equal((await a()).game.value,10000000);assert.equal((await a()).game.n,16)
 console.log('PASS: HTTP, privacy, timer, 16 rounds, scoring, balances, replay, market and gifts')
}finally{Date.now=clock;server.closeAllConnections();server.close()}
