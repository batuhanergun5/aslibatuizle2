const el=document.createElement('section'),modal=document.createElement('dialog')
el.id='arc';modal.id='duel';document.body.append(modal)
const by=id=>document.getElementById(id)
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const money=n=>n.toLocaleString('tr-TR')+' ◈'
const btn=(a,label,cls='',off=false)=>'<button type="button" class="'+cls+'" data-act="'+clean(a)+'" '+(off?'disabled':'')+'>'+label+'</button>'
const ref=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()
let data={},game=null,screen='',timer,offset=0,stamp='',pending=false,seconds=20,opponent='',invite=new URLSearchParams(location.search).get('duel')?.toUpperCase()||'',auto=true,serial=0
el.innerHTML='<div class="wallet"><strong id="fund">◈ …</strong>'+btn('market','Market ↗')+btn('bag','Hediyeler')+'</div>'+btn('lobby','<b>ϟ</b><span>Tek Hata<small>2 kişilik bilgi yarışması</small></span><strong>Oyna →</strong>','start')+'<small id="news" role="status"></small>'
function mount(){
 const form=document.querySelector('.entrance .entry')
 if(form&&!form.contains(el))form.append(el)
}
new MutationObserver(mount).observe(by('root'),{childList:true,subtree:true});mount()
function toast(s){
 const x=by('notice')||by('news');if(x)x.textContent=s
}
function show(s){
 screen=s;stamp=''
 if(!s){modal.close();modal.innerHTML='';return}
 if(!modal.open)modal.showModal()
 render()
}
function render(){
 if(!screen||!data.player)return
 const p=data.player,g=game
 const k=JSON.stringify([screen,p,g,screen==='lobby'?data.rooms:null,data.gifts,invite,seconds])
 if(k===stamp)return
 stamp=k
 const title={lobby:'Tek Hata',game:'Tek Hata',market:'Market',bag:'Koleksiyonum'}[screen]
 const close=g&&screen==='game'&&g.mode!=='over'?'quit':'close'
 let html='<div class="top"><b>BATUASLI</b><strong>'+money(p.coins)+'</strong>'+btn(close,'Kapat','sub')+'</div><h2>'+title+'</h2>'
 if(screen==='lobby'){
  const name=by('nick')?.value??by('username')?.value??''
  const code=by('code')?.value??invite
  html+='<p>İkiniz de aynı soruyu yanıtlarsınız. Seçimler gizli kalır. Her doğru, soru değerini bakiyene ekler. İlk hatada maç biter. İkiniz de yanılırsanız berabere kalırsınız.</p><label>Oyuncu adın<input id="nick" maxlength="24" placeholder="Adını yaz" value="'+clean(name)+'"></label>'
  html+='<details><summary>15 soru değerini gör</summary><div class="ladder">'+data.values.map((n,i)=>'<div><small>'+(i+1)+'. soru</small><strong>'+money(n)+'</strong></div>').join('')+'</div><small>15. sorudan sonra her doğru 10.000.000 ◈ kazandırır.</small></details>'
  if(g&&g.mode!=='over')html+=btn('resume','Odaya dön','hot')
  else{
   html+='<div class="line"><select id="secs" aria-label="Soru süresi">'+[10,15,20,30,45,60].map(n=>'<option '+(seconds===n?'selected':'')+' value="'+n+'">'+n+' saniye</option>').join('')+'</select>'+btn('create','Oda aç','hot')+'</div><div class="line"><input id="code" maxlength="8" value="'+clean(code)+'" placeholder="Oda kodu" aria-label="Oda kodu">'+btn('join','Katıl','hot')+'</div><h3>Açık oyun odaları</h3>'
   html+=data.rooms?.map(r=>'<div class="line tile"><span>'+clean(r.name)+' · '+r.seconds+' sn<small>'+r.id+'</small></span>'+btn('join:'+r.id,'Katıl')+'</div>').join('')||'<p>Henüz açık oda yok.</p>'
  }
 }else if(screen==='game'&&g){
  const i=g.you,j=1-i,over=g.mode==='over'
  html+='<div class="line"><span>Oda '+g.id+' · '+g.seconds+' sn</span>'+btn('copy','Daveti kopyala','sub')+'</div>'
  html+='<div class="pair">'+[0,1].map(n=>'<div class="tile '+((over?g.winner:i)===n?'lit':'')+'"><small>'+(i===n?'SEN':'RAKİP')+'</small><b>'+clean(g.names[n]||'Bekleniyor…')+'</b><small>'+(g.totals?money(g.totals[n]):g.p[n]||'')+'</small></div>').join('')+'</div>'
  if(g.mode==='wait')html+='<p>Rakibini bekliyorsun. Davet bağlantısını paylaşabilir veya açık odalardan katılmasını isteyebilirsin. Oda 10 dakika açık kalır.</p>'
  if(g.mode==='ready'||over){
   if(over)html+='<div class="result">'+(g.winner===null?'Berabere':g.winner===i?'Kazandın!':clean(g.names[g.winner])+' kazandı')+'</div><p>'+g.why+' · Bu maçta kazandığın '+money(g.totals[i])+'</p>'
   else html+='<p>İkiniz de hazır olduğunuzda ortak sayaç başlayacak. Rakibin seçimini göremezsin.</p>'
   html+=btn('ready',g.ready.includes(i)?'Rakip bekleniyor…':over?'Rövanş iste':'Hazırım','hot',g.ready.includes(i))
   if(g.ready.includes(j))html+='<small>Rakibin hazır.</small>'
   if(over)html+='<div class="line">'+btn('market','Markete git')+btn('bag','Hediye gönder')+'</div>'
  }
  if(g.mode==='play'||over){
   html+='<div class="line"><b>Soru '+(g.n+1)+' · '+money(g.value)+' · '+['Isınma','Kolay','Orta','Zor','Ustalık'][g.level]+'</b>'+(over?'':'<strong id="remain"></strong>')+'</div>'
   if(!over)html+='<progress id="meter" max="'+g.seconds+'" value="'+g.seconds+'"></progress><div id="whose"></div>'
   if(g.opts)html+='<div id="quizbody"><h3>'+clean(g.question)+'</h3><div class="answers">'+g.opts.map((s,n)=>btn('pick:'+n,'<b>'+'ABCD'[n]+'</b> '+clean(s),over?(g.correct===n?'yes':g.mine===n?'no':''):g.mine===n?'selected':'',true)).join('')+'</div></div>'
   if(over)html+='<p>Doğru cevap: '+clean(g.opts[g.correct])+'</p>'
  }
 }else if(screen==='market'||screen==='bag'){
  const shop=screen==='market'
  html+='<div class="line">'+btn(shop?'bag':'market',shop?'Koleksiyonum':'Market')+btn('id','Kodum · '+p.id,'sub')+'</div><p>Yalnızca oyun içi sanal hediyeler. Oyuncu koduna dokunarak kopyalayabilirsin.</p>'
  if(!shop)html+='<label>Alıcının oyuncu kodu<input id="target" maxlength="10" value="'+clean(by('target')?.value??opponent)+'" placeholder="10 karakterli kod"></label>'
  const products=data.catalog.filter(([id])=>shop||p.bag[id])
  html+='<div class="items">'+products.map(([id,icon,name,cost])=>'<div class="tile"><div class="icon">'+icon+'</div><b>'+name+'</b><small>'+(shop?money(cost):p.bag[id]+' adet')+'</small>'+btn((shop?'buy:':'gift:')+id,shop?'Satın al':'Hediye et','',shop&&p.coins<cost)+'</div>').join('')+'</div>'
  if(!products.length)html+='<p>Henüz eşyan yok. Kazandığın jetonlarla marketten alışveriş yapabilirsin.</p>'
  if(!shop)html+='<h3>Son gelen hediyeler</h3>'+ (data.gifts.map(t=>'<p>'+clean(t.name)+' ('+t.actor+') → '+data.catalog.find(a=>a[0]===t.item)[2]+'</p>').join('')||'<small>Henüz hediye gelmedi.</small>')
  if(g?.mode==='over')html+=btn('resume','Sonuca dön')
 }
 const focus=modal.contains(document.activeElement)?document.activeElement.id:'',scroll=modal.scrollTop
 modal.innerHTML=html+'<div role="status" id="notice"></div>'
 if(focus&&by(focus))by(focus).focus()
 modal.scrollTop=scroll;tick()
}
function tick(){
 const g=game;if(!g||g.mode!=='play'||!by('meter'))return
 const now=Date.now()+offset,left=Math.max(0,(g.end-now)/1000),wait=now<g.begin||!g.opts
 if(by('quizbody'))by('quizbody').hidden=wait;by('meter').value=Math.min(left,g.seconds)
 by('remain').textContent=wait?'Hazırlan…':Math.ceil(left)+' sn'
 by('whose').textContent=wait?(g.last?'Doğru: '+g.last.text+' · +'+money(g.last.amount):'İlk soru geliyor…'):g.mine!==null?'Cevabın kilitlendi. Sonuç bekleniyor…':'Cevabını seç. İlk seçim kesindir.'
 modal.querySelectorAll('.answers button').forEach(b=>b.disabled=wait||pending||left<=0||g.mine!==null)
}
setInterval(tick,100)
async function request(action='sync',extra={}){
 if(pending)return
 const poll=action==='sync',seq=++serial,start=Date.now()
 if(!poll)pending=true
 try{
  const r=await fetch('/api/quiz',{method:'POST',headers:{'Content-Type':'application/json','X-Duel':'1'},body:JSON.stringify({action,room:game?.id,init:!data.catalog,...extra}),signal:AbortSignal.timeout(8000)})
  const out=await r.json()
  if(seq!==serial)return
  if(!r.ok)throw Error(out.error||'Bağlantı hatası')
  offset=out.now-(start+Date.now())/2
  data={...data,...out};game=out.game
  if(game?.p[1])opponent=game.p[1-game.you]
  el.querySelector('#fund').textContent=money(data.player.coins)
  el.querySelector('#news').textContent=game&&game.mode!=='over'?'Devam eden bir oyun odan var.':data.gifts?.length?'Gelen hediyeler · '+data.gifts.length:''
  if(action==='leave'){show('');invite=''}
  else if(action==='create'||action==='join'||(auto&&game)||(game?.mode==='play'&&screen!=='game')){show('game')}
  else if(auto&&invite)show('lobby')
  else if(screen==='game'&&!game){show('lobby');toast('Oda kapandı.')}
  else render()
  auto=false
  if(action==='buy'||action==='gift')toast(action==='buy'?'Koleksiyonuna eklendi.':'Hediye gönderildi.')
 }catch(e){if(seq===serial)toast(e.message||'Bağlantı kurulamadı.')}
 finally{if(!poll){pending=false;clearTimeout(timer);timer=setTimeout(loop,250)}tick()}
}
async function click(e){
 const b=e.target.closest('[data-act]');if(!b||b.disabled||pending)return
 const [a,v]=b.dataset.act.split(':')
 if(!data.player){await request();if(!data.player)return}
 if(a==='close'){if(game?.mode==='over'){show('');return request('leave')}return show('')}
 if(a==='quit'){if(game?.mode==='play'&&!confirm('Ayrılırsan maçı kaybedersin. Ayrılmak istiyor musun?'))return;return request('leave',{ticket:game.ticket})}
 if(a==='resume'||(a==='lobby'&&game))return show('game')
 if(['market','bag','lobby'].includes(a)){show(a);return request()}
 if(a==='id'||a==='copy'){
  const s=a==='id'?data.player.id:location.origin+'/?duel='+game.id
  try{await navigator.clipboard.writeText(s);toast('Kopyalandı.')}catch{prompt('Kopyala',s)}return
 }
 if(a==='pick')return request('answer',{index:Number(v),ticket:game.ticket})
 if(a==='ready')return request('ready')
 if(a==='create'||a==='join'){
  const name=by('nick').value.trim(),room=(v||by('code').value).trim().toUpperCase()
  if(!name){by('nick').focus();return toast('Oyuncu adını yaz.')}
  seconds=Number(by('secs').value);invite=room
  return request(a,{name,room,seconds})
 }
 if(a==='buy'||a==='gift'){
  const item=data.catalog.find(x=>x[0]===v),target=by('target')?.value.trim().toUpperCase()
  if(a==='gift'&&!/^[0-9A-F]{10}$/.test(target))return toast('Geçerli bir oyuncu kodu gir.')
  if(!confirm(item[2]+(a==='buy'?' · '+money(item[3])+' karşılığında satın al?':' → '+target+' kodlu oyuncuya gönder?')))return
  return request(a,{item:v,target,ref:ref()})
 }
}
el.addEventListener('click',click);modal.addEventListener('click',click)
modal.addEventListener('change',e=>{if(e.target.id==='secs')seconds=Number(e.target.value)})
modal.addEventListener('cancel',e=>{e.preventDefault();modal.querySelector('.top button')?.click()})
document.addEventListener('keydown',e=>{
 if(screen!=='game'||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
 const n=['KeyA','KeyB','KeyC','KeyD'].indexOf(e.code)
 if(n>=0)modal.querySelectorAll('.answers button')[n]?.click()
})
async function loop(){
 if(pending)return
 const before=serial
 if(screen||el.isConnected||auto)await request()
 if(serial>before+1||pending)return
 timer=setTimeout(loop,game?.mode==='play'?350:screen?1400:3500)
}
loop()
