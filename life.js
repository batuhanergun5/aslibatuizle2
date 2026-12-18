import {livingAV} from './living-av.js'
import {gestures,seats} from './social.mjs'
import {zones,clothes,styles,initial,motives} from './world.mjs'
import {petPlay} from './pet.js'
import {studio} from './studio.js'
import {items,size,valid,palette,walls,floors,needs} from './objects.mjs'
const $=s=>document.getElementById(s),esc=x=>String(x??'').replace(/[<>&"']/g,m=>'&#'+m.charCodeAt(0)+';')
const button=(key,title,cls='',off=false)=>'<button type="button" data-life="'+esc(key)+'" class="'+cls+'" '+(off?'disabled':'')+'>'+title+'</button>'
const ico=(d)=>'<svg width="20" height="20" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'
const iconHome=ico('M2 11 12 2l10 9M5 9v12h14V9M10 21v-7h4v7')
const iconUser=ico('M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21c0-9 16-9 16 0')
const modal=document.createElement('dialog')
modal.id='life';modal.setAttribute('aria-label','Hesabım ve ortak ev');document.body.append(modal)
let av,menu='',lastPlay='',avatar=initial(),look,petStop,version=0,user,homes=[],home,view,tab='pet',draft,code='',owner=false,guest,working=false,token=0,pollJob,intent='',ready=false,editorVersion,manualName=false
const post=async(action,more={})=>{
 const res=await fetch('/api/family',{method:'POST',headers:{'content-type':'application/json','x-duel':'1'},body:JSON.stringify({action,...more}),signal:AbortSignal.timeout(12000)})
 const data=await res.json()
 if(!res.ok)throw Error(data.error)
 return data
}
function mount(){
 const nav=document.querySelector('#arc .wallet')
 if(!nav||$('life-links'))return
 const links=document.createElement('div');links.id='life-links'
 links.innerHTML=button('homes',iconHome+'<span>Evimiz</span>')+button('character',ico('M8 3H5L1 8l4 3 1-1v11h12V10l1 1 4-3-4-5h-3a4 4 0 0 1-8 0Z')+'<span>Karakterim</span>')+button('account',iconUser+'<span id="accountTag">Hesap</span>')
 nav.append(links)
 links.children[0].setAttribute('aria-label','Evimiz');links.children[1].setAttribute('aria-label','Karakterim');links.children[2].setAttribute('aria-label','Hesabım')
 for(const b of links.children)b.title=b.getAttribute('aria-label')
 links.onclick=e=>{
  const key=e.target.closest('[data-life]')?.dataset.life
  if(!key||working)return
  intent=key
  if(!ready){init();return}
  openRoot()
 }
 updateNav()
}
function updateNav(){
 const label=$('accountTag')
 const value=user?.label||'Hesap'
 if(label&&label.textContent!==value)label.textContent=value
}
new MutationObserver(mount).observe($('root'),{childList:true,subtree:true})
mount()
function openRoot(){
 if(!user)return auth(intent==='homes'?'joinAccount':'login')
 if(intent==='character')return creator()
 if(intent==='homes')return choose()
 account()
}
async function init(){
 try{
  const d=await post('profile')
  user=d.user;avatar=d.avatar||initial();homes=d.homes;ready=true;updateNav()
  if(intent&&!modal.open)openRoot()
 }catch{if(intent)frame('Hesabım','<p>Bağlantı kurulamadı.</p>'+button('retry','Tekrar dene'))}
}
window.addEventListener('player-ready',e=>{guest=e.detail;init()})
window.dispatchEvent(new Event('request-player'))
let lastActive=Date.now()
const idle=()=>Date.now()-lastActive>90000
for(const event of ['pointerdown','pointermove','keydown','wheel','visibilitychange'])document.addEventListener(event,()=>{lastActive=Date.now()},{passive:true})
setInterval(()=>{if(user&&!document.hidden&&!home&&!idle())post('pulse').catch(()=>{})},7500)
function toast(s){if($('life-note'))$('life-note').textContent=s}
function cleanup(){
 av?.dispose();av=null;menu='';lastPlay='';token++;version++;editorVersion=undefined;petStop?.();petStop=null;delete modal.dataset.tab;clearTimeout(pollJob);view?.dispose();view=null;home=null;draft=null;code='';manualName=false
}
function close(){cleanup();modal.close();modal.innerHTML='';intent=''}
function frame(title,body){
 cleanup();modal.className='sheet'
 modal.innerHTML='<div class="life-head"><small>BATUASLI</small>'+button('close','Kapat','quiet')+'</div><h2>'+esc(title)+'</h2>'+body+'<div id="life-note" role="status"></div>'
 if(!modal.open)modal.showModal()
}
function auth(mode){
 const reg=mode==='joinAccount',reset=mode==='reset'
 frame(reset?'Parola yenile':reg?'Hesap oluştur':'Giriş yap',
  (reg?'<p>Bu tarayıcıdaki '+(guest?.coins||0).toLocaleString('tr-TR')+' ◈ ve koleksiyonun hesabına taşınır.</p>':reset?'<p>Kayıtta verilen kurtarma kodu ile yeni bir parola belirle.</p>':'<p>Ortak evine, bakiyene ve hediyelerine eriş.</p>')+
  '<form id="account-form" data-mode="'+mode+'"><label>Kullanıcı adı<input name="username" minlength="3" maxlength="24" autocomplete="username" placeholder="3–24 karakter" required></label>'+
  (reset?'<label>Kurtarma kodu<input name="code" autocomplete="off" maxlength="40" required></label>':'')+
  '<label>'+(reset?'Yeni parola':'Parola')+'<input type="password" name="password" required minlength="10" maxlength="128" placeholder="En az 10 karakter" autocomplete="'+(reg||reset?'new-password':'current-password')+'"></label>'+
  (reg||reset?'<label>Parolayı tekrarla<input type="password" name="repeat" autocomplete="new-password" required></label>':'')+
  '<button type="submit" class="main">'+(reg?'Hesabı oluştur':reset?'Parolayı yenile':'Giriş yap')+'</button></form>'+
  '<div class="life-row">'+button(reg||reset?'login':'joinAccount',reg||reset?'Giriş yap':'Hesap oluştur','quiet')+(!reset?button('reset','Parolamı unuttum','quiet'):'')+'</div>')
}
function creator(){
 look={...avatar}
 frame('Karakterim','<div class="maker-wrap"><div class="portrait"><canvas id="face" aria-label="Döndürmek için sürükle"></canvas><span>'+esc(user.label)+'</span></div><div id="choices"></div></div><div class="life-row">'+button('clear-look','Sıfırla','quiet')+button('save-look','Karakteri kaydet','main')+'</div>')
 modal.classList.add('maker')
 view=studio($('face'),()=>{},true)
 customize()
}
function customize(){
 const row=(key,title,list)=>'<h4>'+title+'</h4><div class="options">'+list.map((n,i)=>button('look:'+key+i,n,Number(look[key])===i?'chosen':'')).join('')+'</div>'
 $('choices').innerHTML=Object.entries(clothes).map(([k,list])=>'<h4>'+({skin:'Ten',hair:'Saç rengi',shirt:'Üst',pants:'Pantolon'})[k]+'</h4><div class="swatches">'+list.map((c,i)=>'<button style="--chip:#'+c+'" aria-label="'+({skin:'Ten',hair:'Saç',shirt:'Üst',pants:'Pantolon'})[k]+' '+(i+1)+'" aria-pressed="'+(look[k]===i)+'" data-life="look:'+k+i+'"></button>').join('')+'</div>').join('')+
 row('style','Saç modeli',styles)+row('build','Vücut',['İnce','Orta','Geniş'])+row('glasses','Gözlük',['Yok','Var'])
 view.set({id:'portrait',layout:[],avatar:look},null)
}
function account(){
 frame(user.label,'<p>Oyuncu kodun · '+esc(user.id)+'</p><div class="life-row">'+button('homes','Evimiz','main')+button('character','Karakterim')+button('logout','Çıkış yap')+'</div>')
}
function reload(homeAfter=false){
 try{if(homeAfter)sessionStorage.setItem('life-open',intent)}catch{}
 location.reload()
}
function recovery(code){
 frame('Kurtarma kodun','<p>Bu tek kullanımlık kodu güvenli bir yerde sakla. Parolanı unutursan hesabını geri almak için gerekli. Bu ekran kapandıktan sonra tekrar gösterilmez.</p><output id="saved-code">'+esc(code)+'</output><div class="life-row">'+button('copy','Kopyala')+button('done','Kaydettim','main')+'</div>')
 modal.querySelector('[data-life=close]').hidden=true
}
function choose(){
 frame('Evimiz',homes.map(h=>button('enter:'+h.id,esc(h.members.map(p=>p.label).join(' & '))+'　→','home-choice')).join('')+
  (!homes.some(v=>v.members[0].id===user.id)?'<p>Mobilyalı evin ve kedin seni bekliyor. Birlikte yaşamak için diğer kişiyi evine davet edebilirsin.</p>'+button('create','Evimi oluştur','main'):'')+
  (!homes.some(v=>v.members[1]?.id===user.id)?'<form id="pair-form"><label>Davet koduyla katıl<input name="code" maxlength="20" autocomplete="off" placeholder="16 karakterli ev kodu" required></label><button type="submit">Eve katıl</button></form>':''))
}
async function transact(fn){
 if(working)return
 working=true;toast('');modal.setAttribute('aria-busy','true')
 try{await fn()}catch(e){toast(e.message||'Tekrar dene.')}
 finally{working=false;modal.removeAttribute('aria-busy')}
}
modal.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target,fields=Object.fromEntries(new FormData(f))
 transact(async()=>{
  if(f.id==='account-form'){
   const mode=f.dataset.mode
   if(mode!=='login'&&fields.repeat!==fields.password)throw Error('Parolalar eşleşmiyor.')
   if(mode==='login'&&guest?.coins>0&&!confirm('Misafir bakiyen mevcut hesaba aktarılmaz. Önce yeni hesap oluşturmak istersen iptal et. Girişe devam edilsin mi?'))return
   delete fields.repeat
   const r=await post(mode,fields)
   try{localStorage.setItem('batuasli-name',r.user.label)}catch{}
   f.reset()
   if(r.recovery)return recovery(r.recovery)
   reload(['homes','character'].includes(intent))
  }
  if(f.id==='pair-form')return launch(await post('join',fields))
  if(f.id==='cat-form'){manualName=false;await change('rename',fields)}
 })
})
function launch(r){
 cleanup();home=r.home;home.me=user.id;owner=r.owner;homes=r.homes;tab='sim'
 const mine=home.actors.find(c=>c.id===user.id)
 if(mine)Object.assign(home,home.rooms[mine.zone],{zone:mine.zone})
 modal.className='apartment'
 modal.innerHTML='<div class="life-head">'+button('homes','‹ Evler','quiet')+'<h2 id="residents"></h2>'+button('close','Kapat','quiet')+'</div>'+
 '<div class="studio-grid"><div class="viewport"><div id="theater" hidden></div><div id="cameras" hidden></div><div id="thought" hidden><i class="thought-dot"></i><i class="thought-dot"></i><i class="thought-dot"></i><div id="socialBox" role="group" aria-label="Karakter menüsü"></div></div><div id="petstage"><canvas id="mat" aria-label="Kedi bakım alanı"></canvas></div><select id="zonePick" aria-label="Oda">'+Object.entries(zones).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select><canvas id="interior"  aria-label="3D ev. Karakter menüsü için kişiye dokun, döndürmek için sürükle."></canvas><div id="camTools">'+
 [['left','↶','Sola çevir'],['right','↷','Sağa çevir'],['minus','−','Uzaklaş'],['plus','+','Yaklaş'],['top','Üstten','Üstten bak'],['reset','Sıfırla','Görünümü sıfırla']].map(([k,t,l])=>'<button type="button" data-life="cam:'+k+'" aria-label="'+l+'" title="'+l+'">'+t+'</button>').join('')+
 '</div><div id="pet-reply" aria-live="polite"></div></div><div class="side"><nav>'+button('tab:sim','Yaşam')+button('tab:pet','Kedimiz')+button('tab:decor','Dekor')+button('tab:share','Birlikte')+'</nav><div id="avbar"></div><div id="inviteBox" aria-live="polite"></div><div id="life-note" role="status"></div><div id="panel"></div></div></div>'
 if(!modal.open)modal.showModal()
 const tok=token
 av=livingAV(modal,home.id,owner,post)
 view=studio($('interior'),pick);view.set(home,draft)
 panel();pollJob=setTimeout(()=>poll(tok),1100)
}
function room(k){
 if(!home.rooms[k])return
 menu='';version++;draft=null;editorVersion=undefined
 Object.assign(home,home.rooms[k],{zone:k})
 view?.set(home,draft);panel();$('panel').scrollTop=0
}
const symbols={
 kiss:'M2 11c4 0 5-7 10-3 5-4 6 3 10 3-4 11-16 11-20 0Zm0 0c4 2 7-1 10 1 3-2 6 1 10-1',
 hug:'M12 21C-7 9 6 0 12 7c6-7 19 2 0 14ZM5 13l5 2 5-3 4 1',
 dance:'M9 17V5l11-3v13M9 9l11-3M9 17a3.5 2.8 0 1 1-7 0 3.5 2.8 0 0 1 7 0m11-2a3.5 2.8 0 1 1-7 0 3.5 2.8 0 0 1 7 0',
 five:'M12 2l3 7 7 .5-5 5 1.5 7-6.5-3.4L5.5 22 7 14.5 2 9.5 9 9Z',
 wave:'M3 13l2-3c2-1 3 2 5 3L6 6c-1-2 1-3 2-2l4 6-2-7c0-2 2-2 3 0l2 6-1-5c0-2 2-2 3 0l2 6c4 14-10 15-13 8Z'
}
const needIcons={
 hunger:'M4 3v5c0 4 6 4 6 0V3M7 3v18m11 0V3c-4 1-5 7-5 11h5',
 thirst:'M12 2S5 10 5 14a7 7 0 0 0 14 0c0-4-7-12-7-12ZM8 14q0 3 3 4',
 hygiene:'M3 13h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Zm2 0V5a3 3 0 0 1 6 0m-2 1h4m-2 3v1m4-1 1 1M6 20l-1 2m13-2 1 2',
 toilet:'M4 3h5v10H4zM4 13h16a7 7 0 0 1-6 6l1 2H7l1-3q-4-1-4-5ZM11 10h9',
 sleep:'M20.8 14.1A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14ZM16 3v5m-2.5-2.5h5M20 8v3m-1.5-1.5h3',
 fun:'M8 6h8c4 0 5 4 6 11 0 4-4 3-7-1H9c-3 4-7 5-7 1C3 10 4 6 8 6ZM6 11h4M8 9v4m7-1h.2m2.6-2h.2'
}
const cloudShape='<svg class="cloud-shell" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true"><defs>'+
 '<linearGradient id="bubble-face" x2="0.2" y2="1"><stop stop-color="#fffefa"/><stop offset=".56" stop-color="#fff7e3"/><stop offset="1" stop-color="#efd6a3"/></linearGradient>'+
 '<linearGradient id="bubble-edge" x2=".4" y2="1"><stop stop-color="#fff2b9"/><stop offset=".24" stop-color="#ca9242"/><stop offset=".53" stop-color="#ffea9e"/><stop offset="1" stop-color="#a56b24"/></linearGradient>'+
 '<path id="puff" d="M55 54C49 26 93 10 126 26C143-3 207-4 231 16C268-5 331 13 335 42C373 35 398 67 383 103C402 116 403 158 381 173C395 210 362 244 321 233C307 257 260 262 233 246C207 267 151 256 138 241C106 263 56 250 51 226C11 225-3 190 15 162C-4 144 0 106 18 94C10 70 28 49 55 54Z"/></defs>'+
 '<use href="#puff" fill="url(#bubble-face)" stroke="url(#bubble-edge)" stroke-width="4"/><use href="#puff" transform="translate(5 5) scale(.975 .96)" fill="none" stroke="#ffffff" stroke-opacity=".9" stroke-width="2"/></svg>'
const bubbleBody=(person,inside,own)=>'<div class="cloud-content">'+cloudShape+
 '<div class="cloud-title"><strong>'+esc(person.label)+'</strong><span>'+(own?'İhtiyaçlar':'Etkileşim')+'</span>'+
 '<button data-life="hide-menu" aria-label="Balonu kapat" type="button">'+ico('M6 6l12 12M6 18 18 6')+'</button></div>'+inside+'</div>'
function thoughtContent(person,me,event){
 const own=person.id===me.id
 let inside=''
 if(own){
  inside='<div class="thought-grid">'+Object.entries(motives).map(([k,[title,,verb]])=>{
   const value=Math.round(person.values[k])
   const busy=!!me.task||['ask','play'].includes(event?.phase)
   return '<button type="button" class="motive" data-life="task:'+k+'" aria-label="'+verb+' · '+title+' %'+value+'" '+(busy?'disabled':'')+'>'+
    ico(needIcons[k])+'<span><b>'+verb+'</b><span class="gauge"><i style="width:'+value+'%;background:'+(value<30?'#bb5038':value<55?'#ca831e':'#448467')+'"></i></span></span><em>%'+value+'</em></button>'
  }).join('')+'</div>'
 }else if(!person.online||person.task||me.task){
  inside='<p>'+(!person.online?'İkiniz de bu evde aktifken davet gönderebilirsin.':'Etkinlik bittiğinde davet gönderebilirsin.')+'</p>'
 }else{
  inside='<div class="thought-grid gestures">'+Object.entries(gestures).map(([key,[name]])=>button('ask:'+key,ico(symbols[key])+name)).join('')+'</div>'
 }
 return bubbleBody(person,inside,own)
}
function contact(id){
 const person=home.actors.find(a=>a.id===id)
 if(!person||tab!=='sim')return
 if(menu===id){menu='';renderSocial();return}
 if(home.social?.phase==='play'||home.social?.phase==='ask')return
 if(home.zone!==person.zone)room(person.zone)
 av?.collapse()
 menu=id;renderSocial()
}
// Place each cloud relative to the projected head, even when the camera or actor moves.
function placeThought({x,y,r},id){
 const wrap=$('thought'),box=$('socialBox'),screen=$('interior')
 if(!wrap||!id||id!==menu||wrap.hidden)return
 const w=wrap.clientWidth,h=wrap.clientHeight,bw=box.offsetWidth,bh=box.offsetHeight
 if(!bw||!bh||!w||!h)return
 const bound=(v,a,b)=>Math.max(a,Math.min(v,b))
 const compact=w<650||h<420
 const space=h<350?26:compact?35:48,pad=5
 const end=h-(h<=270?5:$('camTools').offsetHeight+6)
 const height=bh+space+r+pad
 const freeSide=Math.max(x,w-x)>bw+space+r+pad
 let side='up',left,top,baseX,baseY
 if(y<height-65&&freeSide)side=x<w/2?'right':'left'
 else if(y<height&&end-y>height+2*r)side='down'
 const aimX=bound(x,r+6,w-r-6)
 const aimY=side==='up'?bound(y,Math.min(height,end-r),end-r):bound(y,r+6,end-r)
 const dx=Math.round(aimX-x),dy=Math.round(aimY-y)
 screen.style.translate=dx+'px '+dy+'px'
 x+=dx;y+=dy
 if(side==='left'||side==='right'){
  const sign=side==='right'?1:-1
  left=bound(x+sign*(space+r)-(sign>0?0:bw),pad,w-bw-pad)
  top=bound(y-bh*.61,pad,end-bh)
  baseX=left+(sign>0?.04:.96)*bw
  baseY=bound(y-13,top+bh*.3,top+bh*.7)
 }else{
  const up=side==='up'
  top=bound(y+(up?-r-space-bh:r+space),pad,h-pad-bh)
  left=bound(x-bw*(x<w/2?.38:.62),pad,w-bw-pad)
  baseX=bound(x+(left+bw/2>x?1:-1)*22,left+bw*.22,left+bw*.78)
  baseY=top+(up?.954:.06)*bh
 }
 box.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0)'
 const vx=baseX-x,vy=baseY-y,length=Math.max(1,Math.hypot(vx,vy))
 const start=Math.min(length*.61,r+5)
 for(const [i,dot] of Array.from(wrap.querySelectorAll('.thought-dot')).entries()){
  const m=(start+(length-start)*[.08,.33,.686][i])/length
  const wobble=i===1?-2:i===2?1:0
  dot.style.transform='translate3d('+Math.round(x+vx*m+wobble)+'px,'+Math.round(y+vy*m)+'px,0) translate(-50%,-50%)'
 }
 wrap.style.visibility='visible'
 if(wrap.dataset.focus==='true'){
  delete wrap.dataset.focus
  box.querySelector('button:not(:disabled)')?.focus({preventScroll:true})
 }
 box.style.setProperty('--tip-x',Math.round(baseX-left)+'px')
 box.style.setProperty('--tip-y',Math.round(baseY-top)+'px')
}
function showThought(person,me,event){
 const wrap=$('thought'),box=$('socialBox')
 if(!person||!menu||person.zone!==home.zone||tab!=='sim'){
  menu=''
  if(!wrap.hidden){
   if(box.contains(document.activeElement)){
    const shortcut=Array.from($('panel').querySelectorAll('button')).find(btn=>btn.dataset.life==='contact:'+box.dataset.target)
    shortcut?.focus({preventScroll:true})
   }
   view?.track(null);wrap.hidden=true;wrap.style.visibility='hidden'
   box.innerHTML='';box._html='';box.dataset.target='';delete wrap.dataset.focus
   $('interior').style.translate=''
  }
  return
 }
 const html=thoughtContent(person,me,event)
 const changed=box.dataset.target!==menu
 if(changed){wrap.style.visibility='hidden';wrap.hidden=false;box.dataset.target=menu}
 if(html!==box._html){
  const key=document.activeElement?.dataset?.life
  const old=box.contains(document.activeElement)
  box.innerHTML=html;box._html=html
  if(!changed)box.firstElementChild.style.animation='none'
  if(old&&key)Array.from(box.querySelectorAll('button')).find(b=>b.dataset.life===key)?.focus({preventScroll:true})
 }
 if(changed)view?.track(menu,placeThought)
}


function renderSocial(){
 const me=home.actors.find(c=>c.id===user.id),event=home.social
 av?.update(home.media)
 const invite=$('inviteBox'),person=home.actors.find(c=>c.id===menu)
 let notice=''
 if(event?.phase==='ask'){
  const own=event.from===user.id
  const other=home.actors.find(c=>c.id===(own?event.to:event.from))
  notice='<div class="prompt"><strong>'+esc(other?.label)+'</strong> · '+(own?'Davet gönderildi':gestures[event.kind][1])+ '<div>'+
  (!own?button('accept:'+event.key,'Kabul et','yes'):'')+button('dismiss:'+event.key,own?'Geri çek':'Reddet','quiet')+'</div></div>'
  menu=''
 }else if(event?.phase==='play'){
  if(lastPlay!==event.key&&!event.solo&&tab==='sim'&&home.zone!==event.zone){
   Object.assign(home,home.rooms[event.zone],{zone:event.zone});$('zonePick').value=event.zone;view?.set(home,draft)
  }
  lastPlay=event.key
  notice='<div class="prompt live-pair">'+(home.now<event.at?'Yaklaşıyorsunuz…':gestures[event.kind][2])+
    (tab!=='sim'||home.zone!==event.zone?button('watch-pair:'+event.zone,'Göster','quiet'):'')+button('stop','Bitir','quiet')+'</div>'
  menu=''
 }else if(event?.phase==='note')notice='<div class="prompt">'+esc(event.message)+'</div>'
 showThought(person,me,event)
 if(invite._html!==notice){invite.innerHTML=notice;invite._html=notice}
}
function actorPanel(){
 const me=home.actors.find(c=>c.id===user.id)
 const rows=home.actors.map(c=>{
  const where=zones[c.zone]
  return '<div class="who"><div><b>'+esc(c.label)+(c.id===user.id?' · Sen':'')+'</b><small>'+where+' · '+(c.online?'Aktif':home.now-(c.seen||0)<15000?'Ev dışında':'Otomatik')+'</small></div>'+
  '<div>'+(c.zone!==home.zone?button('follow:'+c.zone,'Göster','quiet'):'')+button('contact:'+c.id,c.id===user.id?'İhtiyaçlar':'Etkileşim','pair-link', ['ask','play'].includes(home.social?.phase))+'</div></div>'
 }).join('')
 const labels={hunger:'Yemek yiyor',thirst:'Su içiyor',fun:'Eğleniyor',sleep:'Uyuyor',hygiene:'Yıkanıyor',toilet:'Tuvalette'}
 const walking=home.now<me.arrive
 const status=home.social?.phase==='play'?'':walking?'Yürüyor · '+zones[me.zone]:me.seat?'Oturuyorsun':me.task?labels[me.task]:''
 const last=me.last?.auto?'Sen yokken · '+motives[me.last.task][0]+' ihtiyacı karşılandı.':''
 const snip=rows+(status?'<div class="activity">'+status+button('stop',me.seat?'Ayağa kalk':'Durdur','quiet')+'</div>':'')+
  '<p class="thought-tip">İhtiyaçların için kendi karakterine, birlikte bir şey yapmak için ev arkadaşına dokun.</p>'+(last?'<p>'+last+'</p>':'')
 const p=$('panel')
 if(p._last!==snip){p.innerHTML=snip;p._last=snip}
}
async function poll(tok){
 if(tok!==token||!home)return
 if(!working&&!document.hidden){
  const checkRev=home.rev,stamp=version
  try{
   const result=await post('read',{house:home.id,zone:home.zone,idle:idle()&&!av?.engaged()})
   if(tok!==token)return
   if(!working&&stamp===version&&checkRev===home.rev&&result.home.rev>=home.rev){
    const last=home.pet.log[0]?.at
    const different=home.rev!==result.home.rev||home.members.length!==result.home.members.length||home.pet.name!==result.home.pet.name
    home=result.home;home.me=user.id;homes=result.homes;view?.set(home,draft);renderSocial()
    if(home.members.length===2)code=''
    if(last!==home.pet.log[0]?.at){view?.react(home.pet.log[0]?.key);react()}
    if(different&&draft&&editorVersion!==home.rev){draft=null;toast('Ev güncellendi. Eşyayı yeniden seç.')}
    if(different||last!==home.pet.log[0]?.at){view?.set(home,draft);if(!manualName)panel()}
    else if(tab==='pet'&&!manualName)levels()
    else if(tab==='sim')actorPanel()
   }
  }catch(e){
   if(tok!==token)return
   if(e.message.includes('erişimin')||e.message.includes('giriş yap')){close();init();return}
   toast('Bağlantı bekleniyor…')
  }
 }
 if(tok===token)pollJob=setTimeout(()=>poll(tok),home?.social?.phase==='ask'?670:1050)
}
function levels(){
 for(const key in needs){
  const v=Math.round(home.pet.values[key])
  const m=$('level-'+key);if(m){m.value=v;m.parentElement.querySelector('small').textContent=v+'%'}
 }
}
const history={food:'mama verdi',water:'suyu tazeledi',joy:'oyun oynadı',love:'sevdi',clean:'tüylerini taradı',rest:'uyuttu'}
const reply={food:'Mmm…',water:'Şıp şıp!',joy:'Hadi oynayalım!',love:'Mırrr…',clean:'Pırıl pırıl!',rest:'Zzz…'}
function react(){
 const box=$('pet-reply'),log=home.pet.log[0]
 if(!box||!log)return
 box.textContent=home.pet.name+' · '+reply[log.key]
 box.getAnimations().forEach(a=>a.cancel())
 box.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.8},{opacity:0}],1800)
}
function panel(){
 const p=home.pet,s=$('panel')
 s.classList.toggle('editing',!!draft)
 $('residents').textContent=home.members.map(x=>x.label).join(' & ')
 modal.querySelectorAll('.side nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.life==='tab:'+tab)))
 renderSocial();modal.dataset.tab=tab;$('zonePick').value=home.zone
 if(tab!=='sim')s._last=null
 if(tab!=='pet'&&petStop){petStop();petStop=null}
 if(tab==='sim'){actorPanel();return}
 if(tab==='pet'){
  const old=$('how')?.textContent
  s.innerHTML=(manualName?'<form id="cat-form"><input aria-label="Kedi adı" name="name" maxlength="20" value="'+esc(p.name)+'" required><button>Kaydet</button></form>':'<div class="life-row"><h3>'+esc(p.name)+'</h3>'+button('rename','Adını değiştir','quiet')+'</div>')+'<p id="how"></p>'+
   Object.entries(needs).map(([k,[name]])=>'<div class="need"><span>'+name+'</span><meter id="level-'+k+'" min="0" max="100" low="30" high="70" optimum="100"></meter><small></small></div>').join('')+
   '<h4>Bakım günlüğü</h4>'+(p.log.slice(0,6).map(e=>'<div class="record"><span>'+esc(e.by)+' '+history[e.key]+'</span><small>'+new Date(e.at).toLocaleString('tr-TR',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'})+'</small></div>').join('')||'<p>İlk bakımı sen yap.</p>')
  levels()
  if(!petStop)petStop=petPlay($('mat'),need=>transact(()=>change('care',{need})),note=>{if($('how'))$('how').textContent=note})
  else $('how').textContent=old||''
 }else if(tab==='share'){
  s.innerHTML='<h3>Ev halkı</h3>'+home.members.map((m,i)=>'<div class="record">'+esc(m.label)+'<small>'+(i?'Ev arkadaşı':'Ev sahibi')+'</small></div>').join('')+
   (home.members.length===2?'<p>İkiniz de evi düzenleyebilir ve '+esc(p.name)+' ile ilgilenebilirsiniz.</p>'+button('unpair',owner?'Ev paylaşımını sonlandır':'Bu evden ayrıl'): '<p>Davet kodunu diğer kişiye gönder. Hesabına girip Evimiz bölümünde bu kodu kullanabilir. Kod tek kullanımlıktır ve 15 dakika geçerlidir.</p>'+
   (code?'<output id="saved-code">'+code+'</output>'+button('copy','Kopyala'):'')+button('invite',code?'Kodu yenile':'Davet kodu oluştur','main'))
 }else{
  let chips=(list,k,chosen)=>'<div class="swatches">'+list.map((c,i)=>'<button type="button" data-life="'+k+':'+i+'" style="--chip:#'+c+'" aria-label="Renk '+(i+1)+'" aria-pressed="'+(chosen===i)+'"></button>').join('')+'</div>'
  if(draft){
   const colors=[items[draft.kind][3],...palette]
   const ok=valid(draft,home.layout)
   s.innerHTML='<div class="life-row"><h3>'+items[draft.kind][0]+'</h3>'+button('cancel','Vazgeç','quiet')+'</div><p>Yerleştirmek için zemine dokun veya okları kullan.</p>'+
   '<div class="directions">'+[['up','↑'],['left','←'],['spin','↻'],['right','→'],['down','↓']].map(([v,t])=>button('shift:'+v,t)).join('')+'</div>'+
   '<h4>Renk</h4>'+chips(colors,'color',colors.indexOf(draft.color))+
   '<div class="life-row">'+(draft.id?button('remove','Kaldır'):'')+button('save',ok?'Yerleştir':'Yer uygun değil','main',!ok)+'</div>'
  }else{
   s.innerHTML='<h4>Odadaki eşyalar</h4><select id="selected" aria-label="Eşya düzenle"><option value="">Eşya seç veya modeline dokun</option>'+home.layout.map((o,i)=>'<option value="'+o.id+'">'+(i+1)+' · '+items[o.kind][0]+'</option>').join('')+'</select>'+
   '<h4>Duvar</h4>'+chips(walls,'wall',home.wall)+'<h4>Zemin</h4>'+chips(floors,'floor',home.floor)+
   '<h4>Mobilya ekle</h4><div class="shelf">'+Object.entries(items).map(([k,[name,w,h]])=>button('new:'+k,name+' <small>'+w+'×'+h+'</small>')).join('')+'</div>'
  }
 }
}
function pick(id,point){
 if(working)return
 toast('')
 if(id?.startsWith('actor:')){
  if(tab==='sim')return contact(id.slice(6))
  return
 }
 if(menu){menu='';renderSocial();return}
 if(tab==='sim'&&id!=='cat'){
  const o=home.layout.find(o=>o.id===id)
  if(o&&o.kind!=='rug'){
   if(o.kind==='tv'){av?.tvMenu();return}
   if(Object.hasOwn(seats,o.kind))return transact(()=>change('sit',{item:id}))
   const task=Object.keys(motives).find(k=>motives[k][4].split(' ').includes(o.kind))
   if(task)return transact(()=>change('do',{task,item:id}))
   return toast(items[o.kind][0]+' · Dekor sekmesinden düzenleyebilirsin.')
  }
  const [x,z]=point.map(Math.floor)
  if(x>=0&&x<10&&z>=0&&z<8)return transact(()=>change('walk',{x,z}))
  return
 }
 if(tab==='share')return
 if(draft){
  const [w,d]=size(draft)
  draft.x=Math.max(0,Math.min(10-w,Math.round(point[0]-w/2)))
  draft.z=Math.max(0,Math.min(8-d,Math.round(point[1]-d/2)))
 }else if(id==='cat'){tab='pet';view?.react('love')}
 else if(id){$('panel').scrollTop=0;draft={...home.layout.find(o=>o.id===id)};editorVersion=home.rev;tab='decor'}
 view?.set(home,draft);panel()
}
modal.addEventListener('change',e=>{if(e.target.id==='zonePick'){if(working)e.target.value=home.zone;else room(e.target.value)}else if(e.target.id==='selected'&&e.target.value)pick(e.target.value)})
async function change(action,extra={}){
 version++
 const result=await post(action,{house:home.id,zone:home.zone,rev:editorVersion??home.rev,...extra})
 if(action==='unpair'){homes=result.homes;return choose()}
 home=result.home;home.me=user.id;owner=result.owner;homes=result.homes
 if(['do','stop','walk','sit','ask'].includes(action))menu=''
 if(action==='accept'){tab='sim';manualName=false;menu=''}
 if(['do','accept','sit'].includes(action)){
  const zone=home.actors.find(c=>c.id===user.id).zone
  Object.assign(home,home.rooms[zone],{zone})
 }
 if(result.code)code=result.code
 if(action==='care'){view?.react(extra.need);react()}
 draft=null;editorVersion=home.rev;view?.set(home,null);panel();if(action==='place'||action==='remove')$('panel').scrollTop=0
}
modal.addEventListener('pointerdown',e=>{
 if(menu&&!e.target.closest('#thought,#interior,#camTools,[data-life^="contact:"]')){
  menu='';renderSocial()
 }
})
modal.addEventListener('cancel',e=>{
 e.preventDefault()
 if(menu){menu='';renderSocial();return}
 if(!working&&!$('saved-code'))close()
})
modal.addEventListener('click',e=>{
 const b=e.target.closest('[data-life]');if(!b||working)return
 const [key,v]=b.dataset.life.split(':')
 transact(async()=>{
  if(key==='close')return close()
  if(key==='done')return reload(['homes','character'].includes(intent))
  if(key==='retry'){close();return init()}
  if(['login','joinAccount','reset'].includes(key))return auth(key)
  if(key==='logout'){await post('logout');try{localStorage.removeItem('batuasli-name')}catch{}return reload()}
  if(key==='homes'){homes=(await post('profile')).homes;return choose()}
  if(key==='enter'||key==='create')return launch(await post(key==='enter'?'read':'create',{house:v}))
  if(key==='copy'){
   try{await navigator.clipboard.writeText($('saved-code').textContent);toast('Kopyalandı.')}catch{toast('Kodu seçerek kopyalayabilirsin.')}return
  }
  if(key==='unpair'){
   if(confirm('Ortak erişim sona erecek. Ev ve kedi ev sahibinde kalacak. Devam edilsin mi?'))return change('unpair')
   return
  }
  if(key==='invite')return change('invite')
  if(key==='character')return creator()
  if(key==='look'){
   const field=v.slice(0,-1),n=Number(v.at(-1))
   look[field]=field==='glasses'?!!n:n;return customize()
  }
  if(key==='clear-look'){look=initial();return customize()}
  if(key==='save-look'){const result=await post('avatar',{avatar:look});avatar=result.avatar;close();return}
  if(key==='contact'){contact(v);if(menu&&e.detail===0)$('thought').dataset.focus='true';return}
  if(key==='hide-menu'){menu='';return renderSocial()}
  if(key==='watch-pair'){tab='sim';manualName=false;return room(v)}
  if(key==='ask')return change('ask',{target:menu,kind:v})
  if(key==='accept'||key==='dismiss')return change(key,{key:v})
  if(key==='task')return change('do',{task:v})
  if(key==='stop')return change('stop')
  if(key==='follow')return room(v)
  if(key==='cam')return view?.move(v)
  if(key==='rename'){manualName=true;panel();modal.querySelector('#cat-form input').select();return}
  if(key==='tab'){menu='';av?.collapse();tab=v;draft=null;manualName=false;$('panel').scrollTop=0}
  if(key==='new'){
   $('panel').scrollTop=0
   editorVersion=home.rev
   const o={kind:v,x:0,z:0,r:0,color:items[v][3]}
   let found=false
   for(let i=0;i<80;i++){o.x=i%10;o.z=Math.floor(i/10);if(valid(o,home.layout)){found=true;break}}
   if(!found){o.x=0;o.z=0}
   draft=o
  }
  if(key==='shift'){
   if(v==='spin')draft.r=(draft.r+1)%4
   let [w,h]=size(draft)
   draft.x=Math.max(0,Math.min(10-w,draft.x+(v==='right'?1:v==='left'?-1:0)))
   draft.z=Math.max(0,Math.min(8-h,draft.z+(v==='down'?1:v==='up'?-1:0)))
  }
  if(key==='color')draft.color=[items[draft.kind][3],...palette][+v]
  if(key==='cancel'){draft=null;$('panel').scrollTop=0}
  if(key==='wall'||key==='floor')return change('paint',{rev:home.rev,wall:home.wall,floor:home.floor,[key]:+v})
  if(key==='save')return change('place',{...draft,item:draft.id})
  if(key==='remove')return change('remove',{item:draft.id})
  view?.set(home,draft);panel()
 })
})
try{if(sessionStorage.getItem('life-open')){intent=sessionStorage.getItem('life-open')==='character'?'character':'homes';sessionStorage.removeItem('life-open');if(ready)openRoot()}}catch{}

