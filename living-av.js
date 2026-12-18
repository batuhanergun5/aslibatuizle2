// One peer connection for the television and a separate one for voice & camera.
// The owner always offers. Stable audio/video slots let the two users toggle devices independently.
export function channel({lane,owner,send,tracks,onStream,onState,onEnd}){
 let stopped=false,pc=null,timer,linked='',first=true,ice=null,failures=0,description='',received=false
 const session=Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')
 const report=(s,other)=>{if(!stopped)onState(s,other)}
 const api=d=>send({lane,session,...d})
 const kinds=['audio','video']
 function reset(){
  if(pc){pc.onconnectionstatechange=pc.ontrack=null;pc.close()}
  pc=null;description='';received=false;linked='';onStream(null)
 }
 function stop(){
  if(stopped)return
  stopped=true;clearTimeout(timer);reset()
  api({leave:true}).catch(()=>{})
 }
 async function refresh(){
  if(!pc)return
  const conn=pc
  const slots=conn.getTransceivers()
  for(const [i,kind] of kinds.entries()){
   const track=tracks()?.getTracks().find(x=>x.kind===kind&&x.readyState==='live')||null
   if(slots[i]&&slots[i].sender.track!==track)await slots[i].sender.replaceTrack(track)
  }
 }
 async function publish(conn,sdp){
  await conn.setLocalDescription(sdp)
  if(conn.iceGatheringState!=='complete')await new Promise(resolve=>{
   const end=()=>{clearTimeout(id);conn.removeEventListener('icegatheringstatechange',check);resolve()}
   const check=()=>{if(conn.iceGatheringState==='complete')end()}
   const id=setTimeout(end,3800)
   conn.addEventListener('icegatheringstatechange',check)
   check()
  })
  if(!stopped&&conn===pc)description=conn.localDescription.sdp
 }
 function create(peer){
  linked=peer
  const conn=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},...(ice?[ice]:[])]})
  pc=conn
  const remote=new MediaStream()
  conn.ontrack=({track})=>{
   if(conn!==pc)return
   remote.addTrack(track);onStream(remote)
   track.onunmute=()=>{if(conn===pc)onStream(remote)}
  }
  conn.onconnectionstatechange=()=>{
   if(conn===pc&&conn.connectionState==='failed')onEnd('Doğrudan bağlantı kurulamadı. Farklı bir ağla tekrar deneyin.')
  }
  return conn
 }
 async function poll(){
  if(stopped)return
  try{
   const list=tracks()?.getTracks().filter(x=>x.readyState==='live')||[]
   const d=await api({join:first,to:linked,received,description:received&&owner?'':description,
    audio:list.some(x=>x.kind==='audio'),video:list.some(x=>x.kind==='video')})
   if(stopped){if(first)api({leave:true}).catch(()=>{});return}
   first=false;failures=0
   if(d.ended){onEnd(lane==='talk'?'Görüşme kapandı.':'Yayın sona erdi.');return}
   if(d.turn)ice=d.turn
   if(linked&&linked!==d.peer)reset()
   if(!d.peer)report(lane==='tv'?'İzleyici bekleniyor':'Diğer kişi bekleniyor',d)
   else{
    report(pc?.connectionState==='connected'?'Bağlandı':'Bağlanıyor…',d)
    if(!pc&&owner){
     const conn=create(d.peer)
     for(const kind of kinds)conn.addTransceiver(kind,{direction:lane==='tv'?'sendonly':'sendrecv'})
     await refresh()
     await publish(conn,await conn.createOffer())
    }else if(!owner&&!pc&&d.description){
     const conn=create(d.peer)
     await conn.setRemoteDescription({type:'offer',sdp:d.description})
     if(stopped)return
     for(const slot of conn.getTransceivers())slot.direction=lane==='tv'?'recvonly':'sendrecv'
     await refresh()
     await publish(conn,await conn.createAnswer())
     received=true
    }else if(owner&&pc&&!received&&d.description){
     await pc.setRemoteDescription({type:'answer',sdp:d.description})
     received=true
    }
   }
  }catch(e){
   if(stopped)return
   if(++failures>=3||e.name==='OperationError'||/erişimin|hesabına|başka bir sekme/.test(e.message)){
    onEnd(e.name==='Error'?e.message:'Bağlantı kesildi. Tekrar dene.');return
   }
   report('Bağlantı bekleniyor…')
  }
  if(!stopped)timer=setTimeout(poll,pc?.connectionState==='connected'?1350:590)
 }
 queueMicrotask(poll)
 return {stop,refresh}
}

export function livingAV(modal,house,owner,post,preview=false){
 const $=id=>modal.querySelector('#'+id)
 const svg=d=>'<svg width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
 const icon={
  tv:'M2 4h20v14H2zM8 21h8M12 18v3',
  cam:'M2 5h13v14H2zM15 10l7-4v12l-7-4',
  voice:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6'
 }
 const btn=(key,text,cls='')=>'<button type="button" class="'+cls+'" data-av="'+key+'">'+text+'</button>'
 const bar=$('avbar')
 bar.innerHTML='<div class="av-tabs">'+[['tv','TV'],['cam','Kamera'],['voice','Sesli sohbet']].map(([k,n])=>btn(k,svg(icon[k])+n)).join('')+'</div><div id="avtools" hidden></div><div id="avmsg" role="status"></div>'
 const tvFrame=$('theater'),cams=$('cameras')
 tvFrame.innerHTML='<video id="homeScreen" autoplay playsinline></video><div id="screenbar"><span id="screenstate"></span>'+btn('hear','Sesi aç')+btn('size','Küçült')+btn('full','Tam ekran')+btn('end',owner?'Bitir':'Kapat')+'</div>'
 cams.innerHTML='<video id="farCam" playsinline muted autoplay hidden></video><video id="nearCam" playsinline autoplay muted hidden></video><audio id="farAudio" autoplay></audio>'
 const screen=$('homeScreen'),near=$('nearCam'),far=$('farCam'),audio=$('farAudio'),tools=$('avtools')
 const local=new MediaStream()
 let closed=false,tab='',info={},tv=null,source=null,talk=null,remote=null,other={},talkState='',tvState='',busy=false,shareUrl='',last=''
 const send=more=>post('channel',{house,...more})
 const active=k=>local.getTracks().find(v=>v.kind===k&&v.readyState==='live')
 function say(s=''){if(!closed)$('avmsg').textContent=s}
 function bind(el,stream){
  if(el.srcObject!==stream)el.srcObject=stream
  if(stream&&el.paused)el.play().catch(()=>{})
 }
 function display(){
  if(closed)return
  const v=!!active('video'),m=!!active('audio'),live=!!tv||info.live
  for(const b of bar.querySelectorAll('.av-tabs button')){
   const k=b.dataset.av
   b.setAttribute('aria-pressed',String(k===tab))
   b.classList.toggle('on',Boolean(k==='tv'?live:k==='cam'?v||info.camera:m||info.mic))
  }
  near.hidden=!v;far.hidden=!remote||!other.video||!remote.getVideoTracks().length
  cams.hidden=near.hidden&&far.hidden
  bind(near,v?local:null)
  bind(far,far.hidden?null:remote)
  if(!other.audio||!remote)bind(audio,null)
  else bind(audio,remote)
  tvFrame.hidden=!tv
  $('screenstate').textContent=tvState
  $('screenbar').querySelector('[data-av=hear]').hidden=owner||!screen.muted&&!screen.paused
  tools.hidden=!tab
  let body=''
  if(tab==='tv'){
   if(tv)body='<p>'+tvState+'</p>'+btn('expand','Yayını göster')+btn('end',owner?'Yayını bitir':'İzlemeyi bırak')
   else if(owner)body='<h4>Televizyon</h4><p>Bir ekran, pencere veya sekme seç. Film sesi için sekme sesini de paylaş.</p>'+btn('share','Yayını başlat','main')+btn('file','Video dosyası seç')+'<input type="file" id="avfile" accept="video/*" hidden>'
   else body='<h4>Televizyon</h4>'+(live?btn('watch','Canlı yayını izle','main'):'<p>Ev sahibi henüz yayın açmadı.</p>')
  }else if(tab){
   const cam=tab==='cam'
   body='<p>'+(talk?talkState:(info.talking?'Diğer kişi görüşmede.':'Görüşmeye katıldığında yalnızca ev arkadaşınla bağlanırsın.'))+'</p>'+
    (cam?btn('video',v?'Kamerayı kapat':'Kamerayı aç'):btn('audio',m?'Mikrofonu kapat':'Mikrofonu aç'))+
    (talk?btn('leave','Görüşmeden çık'):btn('listen',cam?'Sadece izle':'Sadece dinle'))
   if(talk&&!cam)body+='<div class="av-volume">'+btn('sound',audio.muted?'Sesi aç':'Sessize al')+'<input type="range" min="0" max="1" step=".05" value="'+audio.volume+'" aria-label="Sohbet sesi"></div>'
   if(talk&&other.audio&&audio.paused)body+=btn('resume','Sohbet sesini başlat')
  }
  if(body!==last){tools.innerHTML=body;last=body}
 }
 function endTV(msg=''){
  const connection=tv;tv=null
  if(document.fullscreenElement===tvFrame)document.exitFullscreen().catch(()=>{})
  connection?.stop()
  source?.getTracks().forEach(t=>t.stop());source=null
  screen.pause();screen.srcObject=null;screen.removeAttribute('src');screen.load()
  if(shareUrl)URL.revokeObjectURL(shareUrl)
  shareUrl='';tvState='';tvFrame.classList.remove('mini')
  if(owner)info.live=false
  say(msg);display()
 }
 function openTV(){
  tvFrame.classList.remove('mini')
  $('screenbar').querySelector('[data-av=size]').textContent='Küçült'
 }
 function startTV(){
  openTV();tvState=owner?'Yayın açık':'Bağlanıyor…'
  screen.controls=!owner||!!shareUrl
  screen.muted=!shareUrl
  if(owner&&!shareUrl)bind(screen,source)
  if(preview){
   tv={stop(){}};tvState='Yalnızca yerel önizleme'
  }else{
   tv=channel({lane:'tv',owner,send,tracks:()=>source,
    onStream:s=>{if(!owner)bind(screen,s)},
    onState:s=>{tvState=s;display()},onEnd:endTV})
  }
  if(source)source.getVideoTracks()[0].onended=()=>{if(tv)endTV('Yayın bitti.')}
  display()
 }
 async function share(file){
  if(tv||busy||!owner)return
  busy=true
  try{
   if(file){
    const capture=screen.captureStream||screen.mozCaptureStream
    if(!capture)throw Error('Bu tarayıcıda videoyu başka bir sekmede açıp sekmeyi paylaş.')
    shareUrl=URL.createObjectURL(file);screen.src=shareUrl;screen.muted=false
    await screen.play()
    if(closed)return
    source=capture.call(screen)
    if(!source.getVideoTracks().length)throw Error('Video açılamadı. Sekme paylaşımını deneyin.')
    screen.onended=()=>{if(shareUrl)endTV('Video bitti.')}
   }else{
    if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Ekran paylaşmak için masaüstü tarayıcıda HTTPS ile aç.')
    source=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30,max:60}},audio:true,systemAudio:'include',selfBrowserSurface:'exclude'})
   }
   if(closed){endTV();return}
   startTV()
  }catch(e){endTV(mediaError(e))}
  finally{busy=false}
 }
 function mediaError(e){
  if(e.name==='NotAllowedError')return 'İzin verilmedi veya seçim iptal edildi.'
  if(e.name==='NotFoundError')return 'Aygıt bulunamadı.'
  if(e.name==='NotReadableError')return 'Aygıt kullanımda olabilir. Tekrar dene.'
  return e.message||'Medya açılamadı.'
 }
 function leave(msg=''){
  local.getTracks().forEach(t=>{local.removeTrack(t);t.stop()})
  const connection=talk;talk=null;remote=null;other={};talkState=''
  connection?.stop();say(msg);display()
 }
 function join(){
  if(talk||closed)return
  talkState='Bağlanıyor…'
  if(preview){talk={refresh:async()=>{},stop(){}};talkState='Yerel deneme · İkinci kişi için sunucuyu aç.'}
  else talk=channel({lane:'talk',owner,send,tracks:()=>local,
   onStream:s=>{remote=s;display()},
   onState:(s,d)=>{talkState=s;other=d||{};display()},onEnd:leave})
  display()
 }
 async function device(k){
  if(busy)return
  busy=true
  try{
   const old=active(k)
   if(old){local.removeTrack(old);old.stop()}
   else{
    if(!navigator.mediaDevices?.getUserMedia)throw Error('Kamera ve mikrofon için HTTPS gerekli.')
    const stream=await navigator.mediaDevices.getUserMedia(k==='video'?{video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}}}:{audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
    const track=stream.getTracks()[0]
    if(closed){track.stop();return}
    local.addTrack(track)
    track.onended=()=>{local.removeTrack(track);talk?.refresh().catch(()=>leave());display()}
   }
   join();await talk.refresh()
  }catch(e){say(mediaError(e))}
  finally{busy=false;display()}
 }
 function tvMenu(){
  say();tab='tv'
  if(tv)openTV()
  else if(!owner&&info.live)startTV()
  display()
 }
 function click(e){
  const key=e.target.closest('[data-av]')?.dataset.av
  if(e.target===near||e.target===far){e.target.classList.toggle('focus');return}
  if(!key||closed)return
  say()
  if(['tv','cam','voice'].includes(key)){
   tab=tab===key?'':key
   if(tab==='tv'&&tv)openTV()
  }
  if(key==='share')return share()
  if(key==='file')return $('avfile').click()
  if(key==='watch'&&!owner&&!tv&&info.live)startTV()
  if(key==='expand')openTV()
  if(key==='size'){
   const small=tvFrame.classList.toggle('mini')
   e.target.textContent=small?'Büyüt':'Küçült'
  }
  if(key==='hear'){
   screen.muted=false;screen.play().then(display).catch(()=>say('Sesi başlatmak için videoya dokun.'))
  }
  if(key==='full'){
   if(document.fullscreenElement===tvFrame)document.exitFullscreen()
   else if(tvFrame.requestFullscreen)tvFrame.requestFullscreen().catch(()=>say('Tam ekran kullanılamıyor.'))
   else screen.webkitEnterFullscreen?.()
  }
  if(key==='end')return endTV()
  if(key==='video'||key==='audio')return device(key)
  if(key==='listen')join()
  if(key==='leave')return leave()
  if(key==='sound')audio.muted=!audio.muted
  if(key==='resume'||key==='sound'&&!audio.muted)audio.play().then(display).catch(()=>say('Sohbet sesi bekleniyor.'))
  display()
 }
 modal.addEventListener('click',click)
 tools.oninput=e=>{if(e.target.type==='range')audio.volume=Number(e.target.value)}
 tools.onchange=e=>{if(e.target.files?.[0]){const file=e.target.files[0];e.target.value='';share(file)}}
 function dispose(){
  if(closed)return
  closed=true;modal.removeEventListener('click',click);window.removeEventListener('pagehide',dispose)
  leave();endTV();bind(near,null);bind(far,null);bind(audio,null)
 }
 window.addEventListener('pagehide',dispose)
 display()
 return {tvMenu,dispose,engaged:()=>!!(tv||talk),update(data){info=data||{};display()},collapse(){tab='';display()}}
}

