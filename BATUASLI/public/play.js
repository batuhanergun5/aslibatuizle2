const marks={
 market:'M4 8h16l1.5 13h-19L4 8ZM8 10V6a4 4 0 0 1 8 0v4',
 bag:'M4 11v10h16V11M2 7h20v4H2zM12 7v14M12 7C3 8 4 2 7.5 2 10 2 12 7 12 7s2-5 4.5-5C20 2 21 8 12 7Z',
 cup:'M6 3h12v5c0 9-12 9-12 0V3ZM6 5H2v2q0 5 6 5M18 5h4v2q0 5-6 5M12 15v4M7 21h10M9 21l1-2h4l1 2',
 arrow:'M4 12h16M14 6l6 6-6 6',
 rose:'M12 22v-9M12 20q0-5 8-5-2 5-8 5ZM12 18q-1-4-7-4 2 4 7 4ZM6 5c0 13 12 10 12 0-3 0-8 2-8 7M6 5q4 0 7 3M8 5Q12 0 16 5',
 teddy:'M6 8C0 6 6 0 9 4c1-1 5-1 6 0 3-4 9 2 3 4 1 7-13 7-12 0ZM9 8h.1M15 8h.1M11 10h2M8 12q-8 5-2 6M16 12q8 5 2 6M9 19a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0M15 19a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M9 20h6',
 buds:'M6 11C1 11 1 4 5 4c3 0 5 2 5 6v9a1.5 1.5 0 0 1-3 0v-8H6ZM18 11c5 0 5-7 1-7-3 0-5 2-5 6v9a1.5 1.5 0 0 0 3 0v-8h1ZM6 7v1M18 7v1',
 watch:'M8 5l1-3h6l1 3M8 19l1 3h6l1-3M5 9q0-4 4-4h6q4 0 4 4v6q0 4-4 4H9q-4 0-4-4zM21 10v2M12 8v4l3 2',
 phone:'M5 5q0-3 3-3h8q3 0 3 3v14q0 3-3 3H8q-3 0-3-3zM10 5h4M10 19h4',
 mac:'M4 16V5q0-1 1-1h14q1 0 1 1v11M2 16h20l-2 3H4zM10 16l1 1h2l1-1',
 ring:'M7 9a7 7 0 1 0 10 0M12 10l-5-5 2-3h6l2 3-5 5ZM7 5h10M12 10l-2-5 2-3 2 3z',
 bike:'M8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M22 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M4 15l1-5h5l2 5h2l3-7M19 18 16 4h-4M4 9h6M17 7h3v2h-2',
 car:'M3 11l3-6h12l3 6M3 11h18l1 2v5H2v-5zM4 18v2h3v-2M17 18v2h3v-2M5 14h3M16 14h3M3 10H1M21 10h2',
 home:'M2 11 12 2l10 9M5 9v12h14V9M10 21v-7h4v7',
 villa:'M2 21h20M4 21V9l11-6v18M15 10h6v11M7 12h5M7 16h5M18 13v4M2 10l14-8',
 boat:'M2 14l20-3-4 7H6l-4-4ZM5 13l2-5h8l3 4M10 8V4h3l2 4M2 21q2-2 5 0t5 0 5 0 5 0',
 plane:'M14 10V5q0-3-2-3t-2 3v5l-8 5v2l8-2v4l-3 2v1l5-1 5 1v-1l-3-2v-4l8 2v-2z',
 island:'M2 21q10-6 20 0H2ZM10 18q1-6-2-10M3 12q0-6 5-4-5-3-6-1 1-5 6-2 0-4 5-3l-3 4q6-3 8 2l-7 1 4 4-7-5-5 4ZM21 14a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
}
function glyph(id){
 const item=!['market','bag','cup','arrow'].includes(id)
 return '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="'+(item?'url(#foil-'+id+')':'currentColor')+'" stroke-width="'+(item?'1.16':'1.5')+'" stroke-linecap="round" stroke-linejoin="round">'+(item?'<defs><linearGradient id="foil-'+id+'" x2="1" y2="0.45"><stop stop-color="#b77a33"/><stop offset=".26" stop-color="#fff1b4"/><stop offset=".6" stop-color="#c69750"/><stop offset=".88" stop-color="#ffe9a8"/><stop offset="1" stop-color="#b9884b"/></linearGradient></defs>':'')+'<path d="'+marks[id]+'"/></svg>'
}
let priorScreen='',priorQuestion=''
function enterPanel(){
 const identity=game?.opts?game.ticket:''
 const changed=priorScreen!==screen
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const nodes=changed?modal.querySelectorAll(':scope > :not(#notice):not(.items),.items > .tile'):identity&&priorQuestion!==identity?modal.querySelectorAll('#quizbody h3,.answers button'):[]
  nodes.forEach((x,i)=>x.animate([{opacity:0,transform:'translateY(13px)'},{opacity:1,transform:'translateY(0)'}],{duration:changed?390:205,delay:Math.min(i,10)*(changed?32:15),fill:'backwards',easing:'cubic-bezier(.2,.72,.22,1)'}))
 }
 priorScreen=screen;priorQuestion=identity
}

const el=document.createElement('section'),modal=document.createElement('dialog')
el.id='arc';modal.id='duel';document.body.append(modal)
const by=id=>document.getElementById(id)
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const money=n=>n.toLocaleString('tr-TR')+' ◈'
const btn=(a,label,cls='',off=false)=>'<button type="button" class="'+cls+'" data-act="'+clean(a)+'" '+(off?'disabled':'')+'>'+label+'</button>'
const ref=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()
let data={},game=null,screen='',timer,offset=0,stamp='',pending=false,seconds=20,opponent='',invite=new URLSearchParams(location.search).get('duel')?.toUpperCase()||'',auto=true,serial=0
el.innerHTML='<nav aria-label="Oyuncu" class="wallet"><strong title="Oyun bakiyesi" aria-label="Oyun bakiyesi" id="fund">◈ …</strong>'+btn('market',glyph('market')+'<span>Market</span>')+btn('bag',glyph('bag')+'<span>Hediyeler</span>')+'</nav>'+btn('lobby',glyph('cup')+'<span>Tek Hata</span><small>Bilgi yarışması</small>'+glyph('arrow'),'start')+'<small id="news" role="status"></small>'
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
 if(!s){priorScreen='';priorQuestion='';modal.close();modal.innerHTML='';return}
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
 modal.dataset.page=screen
 modal.setAttribute('aria-label',title)
 const close=g&&screen==='game'&&g.mode!=='over'?'quit':'close'
 let html='<div class="top"><b>BATUASLI</b><strong>'+money(p.coins)+'</strong>'+btn(close,'Kapat','sub')+'</div><h2>'+title+'</h2>'
 if(screen==='lobby'){
  const name=by('nick')?.value??by('username')?.value??''
  const code=by('code')?.value??invite
  html+='<p>Aynı soru, gizli seçimler. Her doğru bakiyene eklenir. İlk hatada maç biter. İki hatada berabere kalırsınız.</p><label>Oyuncu adın<input id="nick" maxlength="24" placeholder="Adını yaz" value="'+clean(name)+'"></label>'
  html+='<details><summary>Ödül tablosu</summary><div class="ladder">'+data.values.map((n,i)=>'<div><small>'+(i+1)+'. soru</small><strong>'+money(n)+'</strong></div>').join('')+'</div><small>15. sorudan sonra her doğru 10.000.000 ◈ kazandırır.</small></details>'
  if(g&&g.mode!=='over')html+=btn('resume','Odaya dön','hot')
  else{
   html+='<div class="line"><select id="secs" aria-label="Soru süresi">'+[10,15,20,30,45,60].map(n=>'<option '+(seconds===n?'selected':'')+' value="'+n+'">'+n+' saniye</option>').join('')+'</select>'+btn('create','Oda aç','hot')+'</div><div class="line"><input id="code" maxlength="8" value="'+clean(code)+'" placeholder="Oda kodu" aria-label="Oda kodu">'+btn('join','Katıl','hot')+'</div><h3>Açık oyun odaları</h3>'
   html+=data.rooms?.map(r=>'<div class="line tile"><span>'+clean(r.name)+' · '+r.seconds+' sn<small>'+r.id+'</small></span>'+btn('join:'+r.id,'Katıl')+'</div>').join('')||'<p>Açık oda yok.</p>'
  }
 }else if(screen==='game'&&g){
  const i=g.you,j=1-i,over=g.mode==='over'
  html+='<div class="line"><span>Oda '+g.id+' · '+g.seconds+' sn</span>'+btn('copy','Daveti kopyala','sub')+'</div>'
  html+='<div class="pair">'+[0,1].map(n=>'<div class="tile '+((over?g.winner:i)===n?'lit':'')+'"><small>'+(i===n?'SEN':'RAKİP')+'</small><b>'+clean(g.names[n]||'Bekleniyor…')+'</b><small>'+(g.totals?money(g.totals[n]):g.p[n]||'')+'</small></div>').join('')+'</div>'
  if(g.mode==='wait')html+='<p>Rakibini bekliyorsun. Davet bağlantısını paylaşabilir veya açık odalardan katılmasını isteyebilirsin. Oda 10 dakika açık kalır.</p>'
  if(g.mode==='ready'||over){
   if(over)html+='<div class="result">'+(g.winner===null?'Berabere':g.winner===i?'Kazandın!':clean(g.names[g.winner])+' kazandı')+'</div><p>'+g.why+' · Bu maçta kazandığın '+money(g.totals[i])+'</p>'
   else html+='<p>İkiniz de hazır olduğunuzda süre başlar.</p>'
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
  html+='<div class="line">'+btn(shop?'bag':'market',shop?'Koleksiyonum':'Market')+btn('id','Kodum · '+p.id,'sub')+'</div><p>Hediyeler yalnızca oyun içinde kullanılır.</p>'
  if(!shop)html+='<label>Alıcının oyuncu kodu<input id="target" maxlength="10" value="'+clean(by('target')?.value??opponent)+'" placeholder="10 karakterli kod"></label>'
  const products=data.catalog.filter(([id])=>shop||p.bag[id])
  html+='<div class="items">'+products.map(([id,icon,name,cost])=>'<div class="tile"><div class="icon">'+glyph(id)+'</div><b>'+name+'</b><small>'+(shop?money(cost):p.bag[id]+' adet')+'</small>'+btn((shop?'buy:':'gift:')+id,shop?'Satın al':'Hediye et','',shop&&p.coins<cost)+'</div>').join('')+'</div>'
  if(!products.length)html+='<p>Henüz eşyan yok. Kazandığın jetonlarla marketten alışveriş yapabilirsin.</p>'
  if(!shop)html+='<h3>Son gelen hediyeler</h3>'+ (data.gifts.map(t=>'<p>'+clean(t.name)+' ('+t.actor+') → '+data.catalog.find(a=>a[0]===t.item)[2]+'</p>').join('')||'<small>Henüz hediye gelmedi.</small>')
  if(g?.mode==='over')html+=btn('resume','Sonuca dön')
 }
 const openDetails=screen==='lobby'&&modal.querySelector('details')?.open
 const focus=modal.contains(document.activeElement)?document.activeElement.id:'',scroll=modal.scrollTop
 modal.innerHTML=html+'<div role="status" id="notice"></div>'
 if(openDetails&&modal.querySelector("details"))modal.querySelector("details").open=true
 if(focus&&by(focus))by(focus).focus()
 modal.scrollTop=screen===priorScreen?scroll:0;tick();enterPanel()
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
  if(auto)window.dispatchEvent(new CustomEvent('player-ready',{detail:data.player}))
  if(game?.p[1])opponent=game.p[1-game.you]
  el.querySelector('#fund').textContent=money(data.player.coins)
  el.querySelector('#news').textContent=game&&game.mode!=='over'?'Maçına dönmek için Tek Hata’yı aç.':''
  el.querySelector('[data-act=bag]').classList.toggle('received',!!data.gifts?.length)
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
window.addEventListener('request-player',()=>{if(data.player)window.dispatchEvent(new CustomEvent('player-ready',{detail:data.player}))})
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
