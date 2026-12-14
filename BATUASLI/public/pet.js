// Coordinates use a fixed virtual play mat, independently of device pixels.
export function petPlay(canvas,complete,explain){
 const g=canvas.getContext('2d'),{sin,cos,PI,min,max,hypot,abs}=Math
 const W=740,H=542,dist=(u,v)=>hypot(u.x-v.x,u.y-v.y),clamp=(x,a,b)=>max(a,min(b,x))
 const cat={x:340,y:254},bed={x:590,y:175},ball={x:580,y:419,vx:0,vy:0}
 const tools={food:{x:72,y:171},water:{x:72,y:322},clean:{x:347,y:461}}
 const bowls={food:{x:174,y:407},water:{x:174,y:493}}
 const note='Paketi ve sürahiyi kendi kaplarının üzerinde bir saniye tut. Tarağı kedinin üzerinde gezdir. Sevmek için okşa, uyutmak için yatağa taşıyıp okşa. Topu sürükleyip fırlat.'
 let meal=null,mode='',pt={},prev={},grab,span=0,stroke=0,dragged=false,inBed=false,asleep=false,flight=false,run=false,amount=0,drop=0,feedback='',until=0,pointer=-1,done=false,anim,was=0
 const bg='#392921',dark='#251911',honey='#f8d695',terra='#e68946'
 function rr(x,y,w,h,r,c,b){
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()
  if(b){g.lineWidth=2;g.strokeStyle=b;g.stroke()}
 }
 function oval(x,y,w,h,c){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fill()
 }
 function path(d,c,b,w=3){
  let p=new Path2D(d)
  if(c){g.fillStyle=c;g.fill(p)}
  if(b){g.strokeStyle=b;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke(p)}
 }
 function text(s,x,y,color=honey,n=17){
  g.fillStyle=color;g.textAlign='center';g.font='600 '+n+'px "Segoe UI",sans-serif';g.fillText(s,x,y)
 }
 function world(e){
  const b=canvas.getBoundingClientRect()
  return {x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height,t:performance.now()}
 }
 function paw(x,y,k,c){
  g.save();g.translate(x,y);g.scale(k,k);oval(0,5,10,7,c)
  for(let i=-1;i<3;i++)oval(i*7-3.5,-6+abs(i-.5)*3,2.7,4,c)
  g.restore()
 }
 function tool(k,x,y,tip=0){
  g.save();g.translate(x,y);g.rotate(tip)
  if(k==='clean'){
   rr(-55,-10,106,20,10,'#b87c43','#f6c887')
   rr(-56,-25,59,47,12,'#e6ae63','#ffe3a2')
   for(let i=-44;i<0;i+=10)path('M'+i+' -14v28',null,'#5b3625',4)
   oval(39,0,4,4,bg)
  }else if(k==='food'){
   path('M-33 -46H32L29 -27 39 42H-39L-28 -27Z','#db8241','#ffcf81')
   path('M-31 -33H30M-33 33H34',null,'#84401f',4)
   oval(0,3,24,23,'#ffeac3');paw(0,2,1.27,'#a94e2c')
  }else{
   rr(-42,-23,40,48,13,'#456f83','#bae2ef')
   rr(-33,-14,23,29,7,'#253235')
   path('M-26 -34H14L44 -45 29 -14 28 33Q0 45 -27 33Z','#72afc4','#c8ecfa')
   path('M-22 -3Q0 4 23 -3V30Q0 38 -22 30Z','#356e90')
   path('M-14 -23V21',null,'#acf0fb',4)
  }
  g.restore()
 }
 function kitty(t){
  const blink=asleep||!!meal&&meal.dining||t%4<.16||mode==='stroke'&&stroke>15
  const fur='#f39b51',milk='#ffebcc',tip=sin(t*2.3)*15
  g.save();g.translate(cat.x,cat.y+(meal?.dining?7*sin(t*10):run?sin(t*24)*4:sin(t*2)*1.4))
  oval(0,74,81,16,'#24140f58')
  path('M38 55Q93 76 88 12 Q85 -7 '+(100+tip)+' -14',null,'#e57d33',22)
  oval(99+tip,-14,12,12,milk)
  oval(0,30,59,59,'#de7d36');oval(0,43,37,42,milk)
  for(let i of [-1,1]){
   oval(i*32,68+(run?i*8*sin(t*24):0),20,17,fur)
   oval(i*32,75+(run?i*8*sin(t*24):0),19,11,milk)
  }
  rr(-48,20,96,13,6,'#31776e');oval(0,35,10,10,'#f7cd62')
  g.save();g.translate(0,asleep?14:0);g.rotate(asleep?-.21:run?.07*sin(t*12):.015*sin(t*2))
  for(let i of [-1,1]){
   g.save();g.scale(i,1)
   path('M20 -69L58 -100Q67 -108 68 -85L70 -26Z',fur,'#cf733b',2)
   path('M34 -61L59 -87L61 -43Z','#e58273')
   g.restore()
  }
  oval(0,-24,75,60,fur)
  for(let i=-1;i<=1;i++)oval(i*16,-70,5,i===0?14:10,'#c56930')
  for(let i of [-1,1]){
   g.save();g.scale(i,1)
   if(blink)path('M14 -24Q26 -14 38 -24',null,dark,5)
   else{oval(28,-22,10,13,dark);oval(25,-27,3.6,4,'white')}
   oval(48,-6,11,6,'#eb8162')
   oval(12,3,21,15,milk)
   path('M0 1Q6 12 14 5',null,dark,2.5)
   path('M46 0L83 -6M46 7L80 15',null,'#6d3820',2)
   g.restore()
  }
  path('M-7 -4Q0 -9 7 -4L0 3Z','#854031')
  g.restore();g.restore()
  if(asleep)text('Z z z',cat.x+45,cat.y-79-6*sin(t*2),cream,21)
 }
 const cream='#fff1d4'
 function award(key){
  feedback={food:'Mama hazır',water:'Taze su',love:'Mırrr…',rest:'Tatlı rüyalar',joy:'Yakaladı!',clean:'Yumuşacık'}[key]
  until=performance.now()+1800;complete(key)
 }
 function render(ms){
  if(done)return
  anim=requestAnimationFrame(render)
  if(ms-was<24||document.hidden||!canvas.clientWidth)return
  let dt=min(.045,(ms-was)/1000),t=ms/1000;was=ms
  if(meal){
   const phase=(ms-meal.start)/1000
   const blend=clamp(min(phase/.53,(2.55-phase)/.61),0,1),u=blend*blend*(3-2*blend)
   const dest=phase<1.94?meal:{x:340,y:254}
   cat.x=dest.x+(meal.target.x-dest.x)*u
   cat.y=dest.y+(meal.target.y-100-dest.y)*u
   meal.dining=phase>.53&&phase<1.94
   if(phase>=2.55)meal=null
  }
  if(flight){
   ball.x+=ball.vx*dt;ball.y+=ball.vy*dt
   if(ball.x<43||ball.x>W-43)ball.vx*=-.8
   if(ball.y<63||ball.y>H-43)ball.vy*=-.8
   ball.x=clamp(ball.x,43,W-43);ball.y=clamp(ball.y,63,H-43)
   ball.vx*=Math.exp(-1.72*dt);ball.vy*=Math.exp(-1.72*dt)
   let d=dist(ball,cat),k=min(1,dt*292/max(1,d))
   cat.x+=(ball.x-cat.x)*k;cat.y+=(ball.y-cat.y)*k
   if(d<44&&hypot(ball.vx,ball.vy)<295){
    flight=false;run=false;award('joy');ball.x=580;ball.y=419
    Object.assign(cat,{x:clamp(cat.x,272,440),y:clamp(cat.y,172,315)})
   }
  }
  g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
  g.clearRect(0,0,W,H)
  const grad=g.createRadialGradient(350,250,5,350,250,490)
  grad.addColorStop(0,'#67452c');grad.addColorStop(1,'#241a17')
  rr(0,0,W,H,31,grad)
  for(let i=0;i<10;i++){
   g.fillStyle='#00000020';g.fillRect(0,i*62,W,2);g.fillRect(93+(i%3)*196,i*62,2,62)
  }
  oval(364,261,206,155,'#413631');oval(364,261,202,151,'#96674e');oval(364,261,193,142,'#dcc493');oval(364,261,189,138,'#5a776e')
  for(let i=0;i<32;i++)oval(364+178*cos(i*PI/16),261+127*sin(i*PI/16),3,3,'#c0b98a')
  oval(590,192,120,73,'#412621');oval(590,170,120,75,'#b56e46');oval(590,170,110,62,'#e49a62');oval(590,173,96,52,'#efc891')
  text('Yatak',590,73)
  for(const k of ['food','water']){
   let b=bowls[k],pour=mode===k&&dist(pt,b)<76
   if(pour){
    amount+=dt
    if(amount>.72&&!drop){
     drop=1;award(k)
    }
   }else if(mode===k&&!drop)amount=0
   oval(b.x,b.y+8,61,25,pour?'#f6cf78':'#442618')
   oval(b.x,b.y,59,26,k==='food'?'#d97e4d':'#84b4cc');oval(b.x,b.y-5,49,18,'#362521')
   if(mode===k&&amount>0||meal?.k===k||ms<until&&feedback===(k==='food'?'Mama hazır':'Taze su')){
    let a=mode===k?min(amount/.72,1):meal?.k===k?clamp(1.36-(ms-meal.start)/1430,0,1):1
    if(k==='water')oval(b.x,b.y-5,45*a,15*a,'#6ac5e8')
    else for(let i=0;i<32*a;i++)oval(b.x+sin(i*3.5)*35,b.y-6+cos(i*4.3)*11,6,4,'#e6ae57')
    if(pour)for(let i=0;i<11;i++)oval(b.x-12+sin(i*13+t)*7,b.y-60+((i*6+t*127)%54),4,4,k==='food'?'#efb56c':'#93def4')
   }else text(k==='food'?'Mama':'Su',b.x,b.y+1,k==='food'?'#f0c38a':'#a4dff9',16)
  }
  kitty(t)
  for(const [k,u] of Object.entries(tools)){
   if(mode!==k)tool(k,u.x,u.y)
   text({food:'Mama',water:'Su',clean:'Tarak'}[k],u.x,u.y+(k==='clean'?54:65))
  }
  if(!flight&&mode!=='ball')text('Top',580,481)
  oval(ball.x,ball.y+21,27,9,'#0004');oval(ball.x,ball.y,27,27,'#e97756')
  oval(ball.x-9,ball.y-11,8,6,'#ffb889');path('M'+(ball.x-21)+' '+(ball.y+14)+'q28 3 40 -31',null,cream,4)
  if(tools[mode]){
   let pour=bowls[mode]&&dist(pt,bowls[mode])<76
   tool(mode,pour?bowls[mode].x-51:pt.x,pour?bowls[mode].y-79:pt.y,pour?1.1:0)
  }
  if(stroke>0||amount>0){
   const a=clamp(stroke?stroke/(mode==='clean'?245:145):amount/.72,0,1)
   rr(232,24,276,9,5,'#292017');rr(232,24,276*a,9,5,honey)
  }
  if(ms<until){rr(270,45,200,37,18,'#291e18ed');text(feedback,370,70,cream,18)}
 }
 function hint(){
  explain(({food:'Paketi mama kabının üzerinde tut.',water:'Sürahiyi su kabının üzerinde tut.',clean:'Tarağı tüylerinde ileri geri gezdir.',ball:'Topu hızlıca sürükleyip bırak.',stroke:inBed?'Uyuyana kadar başını okşa.':'Okşa veya gövdesinden tutup yatağa taşı.',carry:'Kediyi yatağın üzerine bırak.'})[mode]||note)
 }
 canvas.onpointerdown=e=>{
  if(pointer!==-1||flight||meal)return
  const p=world(e);pt=prev=grab=p
  mode=Object.keys(tools).find(k=>dist(tools[k],p)<58)||''
  if(dist(p,ball)<48)mode='ball'
  else if(!mode&&dist(p,cat)<93)mode='stroke'
  if(!mode)return
  pointer=e.pointerId;canvas.setPointerCapture(pointer);asleep=false
  if(mode==='ball')ball.vx=ball.vy=0
  dragged=false;span=0;stroke=0;amount=0;drop=0;hint()
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==pointer)return
  pt=world(e);let dx=pt.x-prev.x,dy=pt.y-prev.y,ds=hypot(dx,dy)
  span+=ds
  if(mode==='ball'){
   ball.x=clamp(pt.x,35,705);ball.y=clamp(pt.y,40,508)
   let v=1000/max(12,pt.t-prev.t)
   if(ds>.25){ball.vx=.3*ball.vx+.7*dx*v;ball.vy=.3*ball.vy+.7*dy*v}
  }
  if(mode==='stroke'&&(dist(pt,cat)>96&&dist(pt,grab)>70||grab.y>cat.y+18&&dist(pt,grab)>32)&&!drop){mode='carry';inBed=false;hint()}
  if(mode==='carry'){cat.x=clamp(pt.x,84,644);cat.y=clamp(pt.y,110,440);dragged=true}
  if((mode==='stroke'||mode==='clean')&&dist(pt,cat)<94&&!drop){
   stroke+=min(27,ds)
   if(stroke>=(mode==='clean'?245:145)){
    drop=1
    asleep=mode==='stroke'&&inBed
    award(mode==='clean'?'clean':asleep?'rest':'love')
   }
  }
  prev=pt
 }
 function end(e,cancel=false){
  if(e.pointerId!==pointer)return
  if(mode==='carry'&&dragged){
   inBed=!cancel&&dist(cat,bed)<108
   Object.assign(cat,inBed?bed:{x:340,y:254})
  }
  if(mode==='ball'){
   const speed=hypot(ball.vx,ball.vy)
   if(!cancel&&span>46&&speed>110&&performance.now()-prev.t<270){
    let scale=clamp(speed,450,1100)/speed
    ball.vx*=scale;ball.vy*=scale;flight=true;run=true;inBed=false
   }else{ball.x=580;ball.y=419}
  }
  const missed=bowls[mode]&&!drop&&!cancel
  if(bowls[mode]&&drop){
   inBed=false
   meal={start:performance.now(),k:mode,target:bowls[mode],x:cat.x,y:cat.y,dining:false}
  }
  mode='';pointer=-1;stroke=0;amount=0;hint()
  if(missed){explain('Doğru kabın üzerinde çizgi dolana kadar yaklaşık bir saniye tut.');return}
  if(asleep)explain('Uykuya daldı. Yeniden oynamak için topu fırlatabilirsin.')
  else if(inBed&&!asleep)explain('Şimdi başını ileri geri okşayarak uyut.')
 }
 canvas.onpointerup=e=>end(e)
 canvas.onpointercancel=e=>end(e,true)
 canvas.onlostpointercapture=e=>end(e,true)
 canvas.width=1480;canvas.height=1084;hint();anim=requestAnimationFrame(render)
 return ()=>{done=true;cancelAnimationFrame(anim);canvas.onpointerup=canvas.onpointerdown=canvas.onpointermove=canvas.onpointercancel=canvas.onlostpointercapture=null}
}

