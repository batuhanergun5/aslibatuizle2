import {createHmac} from 'node:crypto'
// Signalling only. Audio, camera and display tracks are never put in the house database.
const channels=new Map()
const ttl=22000
const verify=(ok,msg)=>{if(!ok)throw Error(msg,{cause:'user'})}
function active(key,now){
 const pair=channels.get(key)
 if(!pair)return {}
 for(const side of ['host','guest'])if(pair[side]?.at<now-ttl)delete pair[side]
 if(!pair.host&&!pair.guest)channels.delete(key)
 return pair
}
setInterval(()=>{for(const k of channels.keys())active(k,Date.now())},30000).unref()
export function clearChannels(id){
 for(const lane of ['tv','talk'])channels.delete(id+'/'+lane)
}
export function flags(id,owner,t){
 const tv=active(id+'/tv',t),talk=active(id+'/talk',t)
 const other=talk[owner?'guest':'host']
 return {live:!!tv.host?.video,watching:!!tv.guest,talking:!!other,camera:!!other?.video,mic:!!other?.audio}
}
export function signal(id,owner,d,t){
 verify(['tv','talk'].includes(d.lane)&&typeof d.session==='string'&&/^[a-f0-9]{24}$/.test(d.session),'Geçersiz görüşme.')
 const key=id+'/'+d.lane,pair=active(key,t),self=owner?'host':'guest',them=owner?'guest':'host'
 const peer=pair[them],me=pair[self]
 if(d.leave){
  if(me?.session===d.session)delete pair[self]
  return {left:true}
 }
 if(!me&&!d.join)return {ended:true}
 if(d.lane==='tv'){
  verify(owner?d.video===true:!d.video&&!d.audio,'Yayını yalnızca ev sahibi açabilir.')
  if(!owner&&!peer)return {ended:true}
 }
 verify(!me||me.session===d.session||d.join,'Bu görüşme başka bir sekmede açıldı.')
 const local=me?.session===d.session?me:{session:d.session}
 local.at=t;local.audio=d.audio===true;local.video=d.video===true
 if(d.description&&peer&&d.to===peer.session){
  const sdp=d.description
  verify(typeof sdp==='string'&&sdp.length<50000&&sdp.startsWith('v=0'),'Görüşme bilgisi geçersiz.')
  local.sdp=sdp;local.to=peer.session
 }
 pair[self]=local
 channels.set(key,pair)
 const out={peer:peer?.session||'',audio:!!peer?.audio,video:!!peer?.video}
 if(peer?.to===local.session&&!d.received)out.description=peer.sdp
 if(process.env.HOME_TURN_URL&&process.env.HOME_TURN_SHARED_SECRET&&d.join){
  const username=(Math.floor(t/1000)+3600)+':'+local.session
  const credential=createHmac('sha1',process.env.HOME_TURN_SHARED_SECRET).update(username).digest('base64')
  out.turn={urls:process.env.HOME_TURN_URL,username,credential}
 }
 return out
}

