import {clothes,position} from './world.mjs'
import {walls,floors,size,valid} from './objects.mjs'
const {PI,sin,cos,max,min,sqrt,abs,hypot}=Math,TAU=PI*2
const clamp=(n,l,h)=>min(h,max(l,n))
const dye=(c,f=1)=>typeof c==='string'?[0,2,4].map(k=>parseInt(c.slice(k,k+2),16)*f):c.map(x=>x*f)
const wood='975d3c',oak='c38a59',dark='433138',metal='513b2f',gold='e7ad51',cream='fff0d4'
function build(home,draft,a,cat,frame=0){
 let buf=[],id=0,tx=0,tz=0,th=0,base=0,sa=0,ca=1,ink=null
 function origin(x,z,angle=0,y=0){
  tx=x;tz=z;th=angle;ca=cos(angle);sa=sin(angle);base=y
 }
 function emit(p,c){
  buf.push(tx+ca*p[0]+sa*p[2],base+p[1],tz-sa*p[0]+ca*p[2],...c,id)
 }
 function triangle(p,q,r,color,bias=1){
  const u=q[0]-p[0],v=q[1]-p[1],w=q[2]-p[2],l=r[0]-p[0],m=r[1]-p[1],n=r[2]-p[2]
  const i=v*n-w*m,j=w*l-u*n,k=u*m-v*l,L=hypot(i,j,k)
  if(L<1e-7)return
  let light=.76+.26*j/L+.16*((ca*k-sa*i)-.65*(ca*i+sa*k))/L
  if(ink)color=ink
  const c=dye(color,light*bias)
  emit(p,c);emit(q,c);emit(r,c)
 }
 function face(p,q,r,s,c,b=1){triangle(p,q,r,c,b);triangle(p,r,s,c,b)}
 // Rounded furniture panels are built from successive bevelled rings.
 function box(x,y,z,w,h,d,c,b=0){
  const X=w/2,Y=h/2,Z=d/2
  b=min(b,X*.89,Y*.89,Z*.89)
  function ring(dy,s){
   let u=X-s,v=Z-s,k=b-s*.45
   return b?[[u-k,v],[u,v-k],[u,-v+k],[u-k,-v],[-u+k,-v],[-u,-v+k],[-u,v-k],[-u+k,v]].map(([i,j])=>[x+i,y+dy,z+j]):[[x+u,y+dy,z+v],[x+u,y+dy,z-v],[x-u,y+dy,z-v],[x-u,y+dy,z+v]]
  }
  let A=ring(-Y,b*.72),B=ring(Y,b*.72)
  let rings=b?[A,ring(-Y+b,0),ring(Y-b,0),B]:[A,B]
  for(let i=0;i<A.length;i++){
   let j=(i+1)%A.length
   for(let k=1;k<rings.length;k++){
    let lo=rings[k-1],hi=rings[k]
    face(lo[i],lo[j],hi[j],hi[i],c)
   }
   if(i>0&&j!==0){triangle(B[0],B[i],B[j],c);triangle(A[0],A[j],A[i],c)}
  }
 }
 function oval(x,y,z,rx,ry,rz,c,N=12,M=7){
  let prev
  for(let j=0;j<=M;j++){
   let t=PI*(j/M-.5),v=[]
   for(let i=0;i<N;i++)v.push([x+rx*cos(t)*cos(i*TAU/N),y+ry*sin(t),z+rz*cos(t)*sin(i*TAU/N)])
   if(prev)for(let i=0;i<N;i++){let k=(i+1)%N;face(prev[i],v[i],v[k],prev[k],c)}
   prev=v
  }
 }
 function cyl(x,y,z,bot,top,h,c,N=16){
  const point=(i,r,k)=>[x+r*cos(TAU*i/N),y+k,z+r*sin(TAU*i/N)]
  for(let i=0;i<N;i++){
   const p=point(i,bot,0),q=point(i+1,bot,0),r=point(i,top,h),s=point(i+1,top,h)
   face(p,r,s,q,c);triangle([x,y+h,z],s,r,c);triangle([x,y,z],p,q,c)
  }
 }
 function feet(w,d,h,c=metal){for(const x of [-1,1])for(const z of [-1,1])box(x*w/2,h/2,z*d/2,.083,h,.083,c)}
 function plant(s,c){
  cyl(0,0,0,.23*s,.3*s,.48*s,c)
  cyl(0,.42*s,0,.31*s,.31*s,.075*s,c)
  cyl(0,.49*s,0,.27*s,.27*s,.012,metal)
  for(let i=0;i<9;i++){
   let u=2.4*i,h=(1+(i%4)*.17)*s,r=(.4-.042*(i%4))*s
   const p=[0,.46*s,0],q=[r*cos(u),h,r*sin(u)],tip=[1.32*q[0],h+.15*s,1.32*q[2]]
   let mid=[.58*q[0],h-.16*s,.58*q[2]]
   for(let dir of [1,-1]){
    let side=[mid[0]+dir*.135*s*sin(u),mid[1]-.09*s,mid[2]-dir*.135*s*cos(u)]
    face(p,side,tip,mid,['6a914c','83a561','4f784f','447663'][i%4],dir>0?1.13:.95)
   }
  }
 }
 // A tapered limb between two moving joints in local model space.
 function limb(p,q,r,R,c){
  const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],l=hypot(dx,dy,dz)
  if(l<.001)return
  const h=hypot(dx,dz),u=h>.001?[dz/h,0,-dx/h]:[1,0,0]
  const v=[dy*u[2]/l,(dz*u[0]-dx*u[2])/l,-dy*u[0]/l]
  let b,d
  for(let i=0;i<=9;i++){
   const f=u.map((a,j)=>a*cos(i*TAU/9)+v[j]*sin(i*TAU/9))
   const a=p.map((x,j)=>x+r*f[j]),e=q.map((x,j)=>x+R*f[j])
   if(b)face(b,a,e,d,c)
   b=a;d=e
  }
 }
 if(cat?.avatar){
  id=cat.tag??-2
  const a=cat.avatar,hair=clothes.hair[a.hair],skin=clothes.skin[a.skin],top=clothes.shirt[a.shirt],leg=clothes.pants[a.pants]
  const gesture=cat.gesture,w=cat.weight||0,beat=cat.beat||0,side=cat.side||1
  const moving=gesture==='dance',snug=gesture==='hug',kiss=gesture==='kiss'
  const rhythm=moving?w*sin(beat*6.2):0
  const swing=cat.walk?sin(frame*10):rhythm*.8,dance=cat.task==='fun'?sin(frame*7):rhythm,b=.255+.045*a.build
  const bob=.052*abs(swing)+.09*abs(dance),blink=((snug||kiss)&&w>.6)||cat.task==='sleep'||frame%4.1<.14
  origin(cat.x,cat.z,cat.turn,.036)
  if(!cat.preview&&!cat.fixture)cyl(0,.003,0,.41,.41,.009,'795542',16)
  for(const u of [-1,1]){
   let z=u*swing*.155,y=max(0,swing*u)*.105+(moving?max(0,-rhythm*u)*.115:0)
   oval(.136*u,.404+y*.55,z*.63,.131,.362,.141,leg,9,6)
   box(.138*u,.098+y,z+.049,.237,.167,.345,cream,.06)
   box(.138*u,.05+y,z+.061,.241,.056,.363,dark,.018)
  }
  origin(cat.x,cat.z,cat.turn,.036+bob)
  const torso=buf.length
  cyl(0,.67,0,b,b*.86,.563,top,14)
  oval(0,1.159,0,b,.13,.241,top)
  cyl(0,1.154,0,.134,.12,.287,skin)
  cyl(0,1.235,0,.153,.162,.043,dye(top,.77))
  for(let u of [-1,1]){
   const handTask=cat.task&&['hunger','thirst','fun'].includes(cat.task)
   const f=handTask?.27+.045*sin(frame*5):0
   const shoulder=[b*u,1.12,0]
   let elbow=[(b+.039)*u,.932+f*.34,-u*swing*.09+f*.32]
   let hand=[(b+.039)*u,.72+f*1.46+dance*.12*u,-u*swing*.193+f+.023]
   if(cat.task==='sit'){elbow=[u*(b+.04),.922,.108];hand=[u*.208,.791,.342]}
   if(gesture){
    let joint,palm
    if(snug||kiss){
     const y=snug?1.098+side*.094:1.007
     joint=[u*(snug?.429:.403),y-.069,.248]
     palm=[u*(snug?.297:.318),y+.033,snug?.665:.529]
    }else if(moving){
     const lift=.5+.45*sin(beat*3.1+u*side*1.6)
     joint=[u*(b+.121),1.012+.24*lift,.123]
     palm=[u*(b+.169),1.04+.482*lift,.303+.066*rhythm]
    }else if((gesture==='five'&&u===side)||(gesture==='wave'&&u===1)){
     const wave=gesture==='wave',rise=wave?1:clamp((beat-.2)*1.6,0,1)*clamp((3.4-beat)*1.5,0,1)
     const clap=wave?0:Math.pow(abs(sin(beat*3.1)),5)
     joint=[u*(b+.18),.94+rise*.293,.18*rise]
     palm=[u*(wave?.545+.135*sin(beat*10):.359),.73+rise*(wave?.858:.732),rise*(wave?.143:.296+.2*clap)]
    }
    if(joint){elbow=elbow.map((n,i)=>n+(joint[i]-n)*w);hand=hand.map((n,i)=>n+(palm[i]-n)*w)}
   }
   oval(...shoulder,.102,.111,.121,top,9,5)
   limb(shoulder,elbow,.111,.099,top)
   oval(...elbow,.095,.089,.093,top,8,5)
   limb(elbow,hand,.082,.069,skin)
   oval(...hand,.095,.103,.092,skin,9,5)
  }
  const headStart=buf.length
  let y=1.615+.018*sin(frame*2.4)
  if(a.style===2)oval(0,y-.09,-.207,.462,.624,.264,hair)
  if(cat.track)cat.skull=buf.length
  oval(0,y,0,.422,.435,.393,skin,18,12)
  if(cat.track)cat.skullEnd=buf.length
  for(let u of [-1,1]){
   oval(.407*u,y-.016,0,.072,.108,.071,skin,9,5)
   oval(.146*u,y,.366,.041,blink?.009:.059,.026,dark,9,6)
   if(!blink)oval(.146*u-.009,y+.018,.39,.012,.014,.009,'ffffff',6,4)
   oval(.241*u,y-.073,.307,.055,.022,.019,dye(skin,.86),8,4)
   oval(.154*u,y+.092,.357,.064,.014,.016,hair,8,5)
   if(a.glasses){
    for(let i=0;i<16;i++)oval(.15*u+.119*cos(i*PI/8),y+.003+.104*sin(i*PI/8),.397,.028,.017,.013,dark,6,4)
    box(0,y+.02,.392,.088,.021,.023,dark)
   }
  }
  if(kiss&&w>.55)oval(0,y-.117,.392,.054,.036,.037,'c85c52',8,4)
  else for(let i=-2;i<=2;i++)oval(.024*i,y-.129+i*i*.004,.376,.019,.011,.009,'914939',6,4)
  oval(0,y+.199,-.064,.449,a.style===4?.257:.303,.429,hair,16,9)
  if(a.style!==4){
   for(let u of [-1,1])oval(u*.369,y+.132,-.028,.096,.203,.272,hair,9,6)
   for(let i=-3;i<4;i++){
    let x=i*.104,d=a.style===1?.134+.026*sin(i*8):.129
    oval(x,y+.301+.055*sin(i*1.1),.249-i*i*.014,d,d,.123,hair,9,6)
   }
   if(a.style===3)oval(0,y+.487,-.174,.227,.196,.205,hair)
  }
  if(gesture){
   const tilt=(snug?.309:kiss?.054:0)*w+.055*rhythm
   for(let i=torso;i<buf.length;i+=7){
    const scale=clamp((buf[i+1]-.76)/.8,0,1)
    const shift=tilt*scale+(i>=headStart&&snug?.044*w:0)
    const lean=(kiss?.044:snug?.032:0)*scale*w
    buf[i]+=ca*shift+sa*lean;buf[i+2]+=ca*lean-sa*shift
   }
   if(cat.side===1&&w>.25&&(kiss||snug)){
    for(let j=0;j<3;j++){
     const phase=(beat*.52+j/3)%1,k=(1-phase)*.118*w+.016,x=.38*sin(j*7.7+phase),h=2.156+phase*.83,z=.4
     for(const n of [-1,1])oval(x+n*k*.52,h,z,k*.68,k*.68,k*.47,'f67a79',8,5)
     triangle([x-k,h,z],[x,h-1.28*k,z],[x+k,h,z],'ff6263',1.25)
    }
   }
   if(moving&&w>.4){
    const y=2.25+.115*sin(beat*5)
    cyl(.42,y,0,.021,.021,.237,gold,7)
    oval(.367,y,0,.082,.055,.044,gold,9,5)
    box(.475,y+.22,0,.131,.052,.041,gold)
   }
  }
  if(cat.task==='hygiene')for(let i=0;i<7;i++)oval(.35*sin(i),.38+(frame+i*.29)%1.8,.3*cos(i),.078,.078,.078,'c1edee',8,4)
  if(cat.task==='thirst')cyl(b,1.06,.35,.074,.091,.199,'6cc1de')
  if(cat.task==='hunger')oval(b,1.157,.38,.102,.114,.09,'c7412f')
  // Pose the mesh relative to the furniture's local axes, including rotated beds.
  if(cat.fixture){
   const lying=cat.task==='sleep',seat=cat.fixture==='toilet'||cat.task==='sit'
   const level=cat.fixture==='sofa'?.99:cat.fixture==='tub'?-.15:cat.fixture==='shower'?.18:1.035
   for(let i=0;i<buf.length;i+=7){
    const dx=buf[i]-tx,dz=buf[i+2]-tz,x=ca*dx-sa*dz,y=buf[i+1],z=sa*dx+ca*dz
    let f=z,h=y
    if(lying){f=.82-y;h=level+z}
    else if(seat){const bend=clamp((.75-y)/.34,0,1);h=y-.054+.25*bend+(cat.fixture==='bench'?-.07:cat.fixture==='stool'?-.104:0);f=z+.431*bend+.088}
    else h=y+level
    buf[i]=tx+ca*x+sa*f;buf[i+1]=h;buf[i+2]=tz-sa*x+ca*f
   }
   if(lying&&cat.fixture==='bed'){
    origin(cat.x,cat.z,cat.turn)
    box(0,1.084,.329,.865,.498,1.437,'d4ac78',.163)
    box(0,1.336,-.205,.832,.043,.131,cream,.018)
   }
  }
  if(cat.me&&!cat.preview&&!gesture){
   const h=(cat.task==='sleep'?1.55:cat.fixture==='shower'?2.64:2.389)+.055*sin(frame*3)
   cyl(0,h,0,.01,.108,.14,'ffca58',6);cyl(0,h+.14,0,.108,.006,.112,cream,6)
  }
  return buf
 }
 if(cat){
  origin(cat.x,cat.z,cat.turn,cat.bob)
  id=-1
  const fur='ec9242',stripe='ae5b34',ivory='fff2d9',black='302328'
  cyl(.03,.011,.02,.42,.42,.005,'775138',26)
  oval(0,.34,-.05,.33,.34,.42,fur)
  for(const u of [-1,1]){
   oval(.19*u,.135,.18,.124,.135,.175,ivory)
   oval(.24*u,.145,-.27,.128,.14,.17,fur)
  }
  let head=.71+.016*sin(frame*3.1)
  if(cat.action==='food'||cat.action==='water'){
   const water=cat.action==='water'
   head-=.11+.08*sin(frame*7)
   cyl(0,.01,.68,.302,.242,.16,water?'62acc9':'d86948',20)
   cyl(0,.173,.68,.207,.207,.019,water?'9eddf3':'8e5030',20)
   if(!water)for(let x=-1;x<=1;x++)oval(x*.097,.204,.68,.055,.042,.068,'bc7435',7,4)
  }
  if(cat.action==='joy'){
   const x=.48*sin(frame*3)
   oval(x,.18+.37*abs(sin(frame*4)),.78,.15,.15,.15,'cc423c')
  }
  if(cat.action==='love'){
   let y=1.47+sin(frame*4)*.063
   for(let s of [-1,1])oval(s*.079,y,0,.101,.1,.06,'fa5a67')
   triangle([-.17,y-.034,.01],[0,y-.221,.01],[.17,y-.034,.01],'fc445e',1.15)
  }
  if(cat.action==='clean'){
   for(let i=0;i<7;i++)oval(.41*cos(i*4),.76+.72*((frame*.65+i*.17)%1),.5*sin(i*4),.065,.065,.065,'ace3f3',9,5)
  }
  oval(0,head,.18,.41,.36,.37,fur,20,12)
  for(const s of [-1,1]){
   cyl(s*.262,head+.19,.16,.162,.022,.305,fur,5)
   triangle([s*.15,head+.27,.285],[s*.353,head+.27,.285],[s*.274,head+.42,.215],'fc9c89',1.3)
   oval(s*.145,head+.025,.514,.049,cat.blink?.011:.066,.035,black)
   if(!cat.blink)oval(s*.144+.01,head+.052,.544,.014,.015,.011,'ffffff',7,4)
   oval(s*.077,head-.075,.526,.106,.078,.05,ivory)
   oval(s*.275,head-.04,.44,.047,.022,.029,'d87951',8,5)
  }
  oval(0,head-.042,.579,.042,.029,.022,black,8,5)
  for(let s=-1;s<=1;s++)oval(s*.096,head+.24,.442-abs(s)*.017,.018,.067,.019,stripe,6,4)
  cyl(0,.414,.09,.314,.314,.067,'407e79')
  oval(0,.398,.413,.063,.063,.047,gold,8,5)
  for(let i=0;i<=9;i++){
   let u=i/9
   oval(.18+.39*u+.12*sin(2.9*u+frame*2)*u,.24+.57*u*u,-.29-.26*u,.092,.107,.105,i>=8?ivory:i%3===0?stripe:fur,8,5)
  }
  return buf
 }
 const wall=walls[home.wall],floor=floors[home.floor]
 box(5,-.235,4,10.25,.34,8.25,'51342a',.085)
 box(5,-.095,4,10.18,.044,8.18,'d09954')
 if(['bath','kitchen'].includes(home.zone)){
  box(5,-.042,4,10,.056,8,'735c55')
  for(let i=0;i<10;i++)for(let j=0;j<8;j++){
   const color=home.zone==='bath'?['f7e5be','a6948a','c2e0e0','92b4bb'][home.floor]:floor
   box(i+.5,-.027,j+.5,.982,.054,.982,dye(color,(i+j)%2?.92:1.08))
  }
 }else for(let j=0;j<20;j++){
  for(let i=0;i<5;i++){
   let x=max(0,i*2.55-(j%3)*.82),end=min(10,(i+1)*2.55-(j%3)*.82)
   if(end-x<.03)continue
   const v=.92+.085*sin(i*17+j*6.82)+.065*cos(j*1.5+i)
   box((x+end)/2,-.034,j*.4+.2,end-x-.008,.067,.393,dye(floor,v))
  }
 }
 if(cos(a)>-.045){
  box(5,1.57,-.074,10.2,3.22,.15,wall)
  box(5,3.2,-.084,10.22,.083,.21,oak)
  box(5,.105,.03,10,.21,.088,cream)
  for(let i=0;i<20;i++)box(.25+i*.5,.51,.014,.025,1,.025,dye(wall,.81))
  box(5,1.03,.025,10,.07,.065,cream)
  // Panoramic window, distant trees, oak frames and a linen blind.
  box(6.6,2.02,.056,3.67,1.96,.07,wood)
  box(6.6,2.02,.1,3.48,1.81,.045,'b3d7da')
  box(6.6,1.5,.14,3.46,.73,.03,'91b5a4')
  oval(7.56,2.5,.148,.235,.235,.028,'fff4b9')
  for(let i=0;i<11;i++){
   const x=5.04+i*.312
   oval(x,1.51,.165,.176,.24+.32*abs(sin(i*4)),.018,['567e6d','82a271','6d8e7b'][i%3],9,5)
  }
  for(let i=-2;i<=2;i++)box(6.6+i*.873,2.02,.21,.062,1.86,.068,cream)
  box(6.6,2.22,.21,3.52,.05,.08,cream)
  box(6.6,1.12,.19,3.83,.105,.33,cream)
  for(let i=0;i<3;i++)box(6.6,2.96-i*.088,.22,3.79,.1,.15,'e9c891',.02)
  for(let i=0;i<3;i++){
   const x=2.38+i*.72
   box(x,2.11,.067,.62,.86,.1,metal)
   box(x,2.11,.127,.53,.77,.029,'f6dfbc')
   oval(x,2.21,.154,.197,.206,.02,['ca6740','658578','dba953'][i])
   box(x,1.966,.167,.39,.09,.024,wood)
  }
 }
 if(sin(a)>-.045){
  box(-.08,1.57,4,.16,3.22,8.18,dye(wall,.93))
  box(-.08,3.2,4,.21,.08,8.2,oak)
  box(.035,.11,4,.08,.22,8,cream)
  for(let i=0;i<16;i++)box(.016,.5,.24+i*.5,.025,1,.025,dye(wall,.8))
  box(.03,1.02,4,.07,.085,8,cream)
  for(let i=0;i<3;i++){
   let z=3+i*1.45
   box(.075,2.06,z,.092,1.27,1.04,gold)
   box(.13,2.06,z,.045,1.17,.94,'fbebd0')
   oval(.166,2.24,z,.026,.313,.313,['cb7f4d','c3a36b','809485'][i])
   box(.185,1.87,z,.045,.33,.72,['415b53','b96945','4a6761'][i])
   box(.204,1.70,z,.04,.13,.72,'c9a870')
  }
 }
 const layout=home.layout
 for(const [idx,o] of layout.entries()){
  if(draft&&o.id===draft.id)continue
  model(o,idx+1)
 }
 if(draft)model(draft,99)
 function model(o,tag){
  const [w,d]=size(o),c=o.color,kind=o.kind,rug=kind==='rug'
  origin(o.x+w/2,o.z+d/2,o.r*PI/2,rug?0:.036)
  id=tag
  if(tag===99){
   let ok=valid(o,layout),v=ok?'ffd674':'e55349'
   const W=o.r%2?d:w,D=o.r%2?w:d
   box(0,.006,0,W,.018,D,v)
   if(!ok)ink='df6352'
  }
  if(!rug){
   const W=o.r%2?d:w,D=o.r%2?w:d
   box(.025,-.012,.01,W*.96,.008,D*.937,dye(floor,.63),.003)
  }
  switch(kind){
   case 'fridge':case 'wardrobe':case 'linen':case 'side':{
    const w=kind==='wardrobe'?3:1
    let h=kind==='side'?.65:kind==='linen'?1.72:2.28
    box(0,h/2,0,w-.05,h,.9,dye(c,.76),.04)
    for(let j=0;j<w;j++){
     let a=j-(w-1)/2
     box(a,h/2,.455,.926,h-.07,.063,c,.026)
     box(a+.32,h*.54,.51,.04,h*.28,.047,gold)
    }
    if(kind==='fridge'){box(0,.7,.497,.922,.042,.04,'495154');box(-.18,1.54,.498,.37,.29,.03,'fce5a0')}
    if(kind==='side'){cyl(0,h,0,.08,.07,.32,gold);cyl(0,h+.27,0,.233,.17,.26,'f9d291')}
    if(kind==='linen')for(let n=0;n<3;n++)box(0,.38+n*.45,.5,.53,.24,.1,n===1?'b2cdc1':cream,.04)
    break
   }
   case 'sink':case 'bathSink':case 'island':case 'coffeeBar':{
    const W=kind==='island'?3:2
    box(0,.48,0,W-.14,.91,.8,c,.03);box(0,.95,0,W-.025,.11,.98,cream,.03)
    for(let i=0;i<W;i++){box(i-(W-1)/2,.48,.417,.88,.8,.05,dye(c,1.12));box(i-(W-1)/2,.77,.45,.29,.04,.045,gold)}
    if(kind==='island'){cyl(.45,1,0,.175,.33,.17,wood);for(let i=0;i<5;i++)oval(.45+.19*sin(i*2),1.19,.17*cos(i*2),.115,.116,.12,i%2?'e79d32':'ba4939')}
    else if(kind==='coffeeBar'){
     box(-.35,1.36,0,.7,.73,.59,metal,.045)
     box(-.35,1.47,.27,.63,.33,.34,'38383a')
     cyl(-.35,1.02,.32,.13,.15,.245,cream);cyl(.43,1,0,.154,.154,.427,oak);cyl(.43,1.42,0,.178,.175,.053,metal)
    }else{
     box(0,1.02,.036,1.21,.061,.65,'c1d1d6');box(0,1.057,.037,1.07,.02,.55,'78949b')
     cyl(0,1,-.36,.036,.036,.419,gold);box(0,1.4,-.22,.07,.068,.34,gold)
     if(kind==='bathSink'){box(0,1.97,-.39,1.69,1.3,.09,gold);box(0,1.97,-.328,1.57,1.18,.044,'c5e0e3')}
    }
    break
   }
   case 'cooler':case 'washer':case 'oven':case 'arcade':case 'speaker':{
    const h=kind==='arcade'?1.86:kind==='speaker'?1.36:1.03
    box(0,h/2,0,.91,h,.91,c,.04)
    if(kind==='cooler'){
     cyl(0,h,0,.23,.33,.13,'86b6cd');cyl(0,h+.13,0,.33,.32,.53,'88c4db');box(0,.56,.468,.55,.44,.067,'476780')
     for(let u of [-1,1])box(.127*u,.757,.52,.13,.09,.11,u===1?'b64941':'8fc8e0')
    }else if(kind==='washer'||kind==='speaker'){
     oval(0,h*.43,.45,.37,.37,.045,metal);oval(0,h*.43,.49,.29,.29,.04,kind==='washer'?'6389a3':'272a30')
     if(kind==='speaker')oval(0,1.09,.46,.149,.149,.029,gold)
     else box(.18,.911,.459,.34,.13,.031,metal)
    }else{
     box(0,h*.59,.46,.78,.56,.05,metal);box(0,h*.59,.49,.65,.439,.03,kind==='arcade'?'6982a6':'382f32')
     if(kind==='arcade'){
      box(0,.78,.5,.91,.15,.4,c)
      oval(-.22,.907,.595,.08,.11,.08,'e26140')
      for(let u of [-1,1])box(.16*u,1.08,.522,.127,.116,.04,'ffce62')
     }else for(let i of [-1,1])for(let j of [-1,1])cyl(i*.22,h,j*.22,.166,.166,.032,'343438')
    }
    break
   }
   case 'shower':
    box(0,.098,0,1.93,.183,1.96,cream,.062)
    box(0,1.24,-.889,1.92,2.26,.121,c);box(-.893,1.24,0,.127,2.29,1.92,dye(c,.82))
    for(let j of [-1,1])for(let i of [-1,1])cyl(j*.907,.106,i*.907,.033,.033,2.29,gold)
    for(let j of [-1,1]){box(.905*j,2.37,0,.06,.06,1.857,gold);box(0,2.37,.905*j,1.857,.06,.06,gold)}
    cyl(.06,.77,-.762,.031,.031,1.419,metal)
    box(.06,2.17,-.419,.06,.055,.71,metal);cyl(.06,2.01,-.102,.232,.078,.14,metal)
    for(let j=-2;j<3;j++)box(j*.067,1.57,-.102,.015,.84,.015,'b5e5ee')
    break
   case 'tub':
    box(0,.372,0,2.96,.737,1.85,c,.19)
    box(0,.76,0,2.982,.169,1.915,cream,.079)
    box(0,.85,0,2.649,.032,1.533,'7fc4cd')
    for(let i=0;i<10;i++)oval(sin(i*4),.89,cos(i*7)*.55,.116,.066,.124,'f3fbff')
    cyl(1.37,.84,0,.035,.036,.371,gold);box(1.196,1.198,0,.41,.068,.08,gold);break
   case 'toilet':
    box(0,.59,-.33,.79,1.098,.253,c,.051);box(0,1.165,-.33,.83,.084,.29,cream)
    cyl(0,.007,.078,.26,.34,.489,c);oval(0,.516,.079,.391,.133,.421,cream);oval(0,.615,.088,.273,.047,.3,'799296')
    break
   case 'hamper':
    cyl(0,0,0,.32,.411,.81,c)
    for(let i=0;i<6;i++)cyl(0,.1+i*.112,0,.344+i*.013,.346+i*.013,.027,dye(c,.73))
    cyl(0,.814,0,.422,.406,.082,wood);break
   case 'mirror':
    box(0,.11,0,.87,.139,.59,c);box(0,1.152,0,.87,2.14,.136,c,.043)
    box(0,1.16,.079,.718,1.96,.054,'b2d1de');box(-.21,1.21,.112,.053,1.43,.01,'e4f3f6');break
   case 'bench':
    feet(1.65,.57,.37);box(0,.459,0,1.921,.287,.829,c,.127);break
   case 'guitar':
    cyl(0,0,0,.32,.264,.08,metal);oval(0,.44,0,.35,.37,.123,c);oval(0,.798,0,.258,.239,.116,c)
    oval(0,.683,.119,.118,.118,.029,'372524')
    box(0,1.264,0,.112,.84,.11,metal);box(0,1.7,0,.182,.287,.123,c)
    for(let j=-1;j<=1;j++)box(j*.032,1.05,.137,.009,1.165,.01,cream)
    break
   case 'drums':
    feet(1.3,.94,.62)
    for(let i=-1;i<=1;i++){
     let y=i===0?.15:.59
     cyl(i*.57,y,i===0?.31:-.166,.36,.36,.47,c);cyl(i*.57,y+.464,i===0?.31:-.166,.37,.37,.06,cream)
    }
    for(let i of [-1,1]){cyl(.704*i,0,-.6,.029,.029,1.416,metal);cyl(.704*i,1.416,-.6,.323,.089,.067,gold)}
    break
   case 'console':
    feet(1.6,.62,.29);box(0,.56,0,1.9,.66,.84,c,.038)
    cyl(-.37,.897,0,.344,.344,.047,'25232a',30);cyl(-.37,.95,0,.109,.109,.031,gold)
    box(.61,.942,0,.19,.097,.643,metal);break


   case 'rug':
    box(0,.01,0,3.98,.018,2.98,c)
    box(0,.022,0,3.78,.008,2.8,'efcd98')
    box(0,.028,0,3.69,.006,2.71,c)
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
     let u=i*.69,v=j*.77
     face([u,.033,v-.29],[u-.24,.033,v],[u,.033,v+.29],[u+.24,.033,v],dye(c,1.17))
    }
    break
   case 'chair':case 'sofa':{
    const n=kind==='chair'?1:3,l=n-.04
    feet(l-.29,.64,.21)
    box(0,.32,0,l,.37,.95,dye(c,.85),.083)
    for(let i=0;i<n;i++){
     const span=(l-.31)/n,x=span*(i+.5-n/2)
     box(x,.535,.094,span-.01,.21,.688,c,.079)
     box(x,.785,-.32,span-.012,.73,.275,c,.106)
    }
    for(let sign of [-1,1])box(sign*(l/2-.09),.586,0,.18,.526,.94,c,.08)
    box(.24-l/2+.18,.81,-.042,.39,.415,.195,'f0cf91',.085)
    if(n===3)box(.966,.808,-.046,.44,.372,.2,'a55b39',.085)
    break
   }
   case 'coffee':case 'table':case 'desk':{
    const dining=kind==='table',low=kind==='coffee',h=low?.46:.86,D=dining?1.64:.85
    feet(1.53,D-.21,h)
    box(0,h,0,1.81,.128,D,c,.057)
    if(kind==='desk'){
     box(0,h+.108,.075,.89,.072,.52,metal)
     box(0,h+.36,-.18,.89,.56,.051,dark)
     box(0,h+.37,-.144,.8,.446,.021,'92bcca')
    }else{
     box(.36,h+.097,.025,.46,.066,.31,'3d5a51')
     box(.34,h+.16,.019,.36,.071,.23,'fce5b8')
     cyl(-.48,h+.065,-.046,.112,.093,.22,'ffebcf')
     cyl(-.48,h+.286,-.046,.076,.076,.007,wood)
    }
    break
   }
   case 'bed':
    feet(1.57,2.56,.26)
    box(0,.34,0,1.944,.32,2.86,wood,.05)
    box(0,.65,-1.395,1.965,1.12,.147,wood,.05)
    box(0,.575,.02,1.94,.23,2.73,cream,.089)
    for(let i of [-1,1])box(.456*i,.758,-.94,.851,.19,.486,'fff1d7',.08)
    box(0,.71,.382,1.974,.224,2.06,c,.086)
    box(0,.814,-.458,1.967,.114,.37,dye(c,1.18),.052)
    box(0,.831,.928,1.97,.074,.45,'eac690',.027);break
   case 'lamp':
    cyl(0,0,0,.25,.223,.093,metal);cyl(0,0,0,.035,.033,1.9,gold)
    cyl(0,1.6,0,.407,.24,.57,c,24);cyl(0,1.6,0,.416,.414,.044,'fff2ae',24)
    cyl(0,2.17,0,.235,.23,.013,'fff4d2');break
   case 'plant':plant(1,c);break
   case 'cactus':
    cyl(0,0,0,.26,.35,.52,c);cyl(0,.52,0,.32,.32,.01,wood)
    oval(0,.893,0,.163,.46,.16,'699657')
    oval(.18,.855,.04,.14,.129,.11,'669055');oval(.279,1,.05,.084,.199,.086,'79a66a');oval(-.07,1.367,0,.1,.084,.09,'ec8966')
    break
   case 'basket':
    cyl(0,0,0,.367,.464,.25,c,24);cyl(0,.25,0,.404,.385,.04,cream,24)
    oval(.072,.301,.025,.32,.067,.327,'ebcf9a');break
   case 'stool':feet(.48,.48,.53);cyl(0,.49,0,.42,.413,.14,c);break
   case 'shelf':
    box(0,1.14,-.32,1.94,2.28,.115,dye(c,.6))
    for(let i of [-1,1])box(i*.92,1.136,0,.1,2.26,.72,c)
    for(let j=0;j<=4;j++){
     box(0,j*.54+.112,0,1.93,.091,.756,c)
     if(j<4)for(let k=0;k<11;k++){
      let h=.274+.158*abs(sin(2*k+j))
      box(-.765+k*.147,.16+j*.54+h/2,-.007,.127,h,.35,['dbbc80','915039','51736b','e6d3ae','526277'][(k*7+j)%5])
     }
    }break
   case 'chest':case 'tv':case 'kitchen':{
    const tv=kind==='tv',k=kind==='kitchen',n=kind==='chest'?2:3,h=tv?.57:.89
    box(0,h/2,0,n-.12,h,.84,dye(c,.8))
    for(let i=0;i<n;i++){
     box(i-(n-1)/2,h/2,.421,.901,h-.075,.049,c,.02)
     box(i-(n-1)/2,h-.16,.463,.245,.043,.057,gold)
    }
    box(0,h+.026,0,n-.036,.085,.94,k?cream:c,.032)
    if(tv){
     box(0,.747,0,.089,.25,.135,metal);box(0,1.516,0,2.42,1.425,.122,'25262b',.042)
     box(0,1.52,.066,2.302,1.293,.02,'354753')
     if(!home.media?.live){
      box(0,1.52,-.067,2.296,1.289,.017,'222832')
      box(0,1.52,-.078,2.236,1.231,.013,'17202a')
      triangle([.162,1.52,-.091],[-.153,1.314,-.091],[-.153,1.724,-.091],gold,1.62)
      box(.887,.932,-.094,.144,.022,.024,'faca71')
     }
     if(home.media?.live){
      for(const sign of [-1,1]){
       box(0,1.52,sign*.144,2.306,1.299,.023,'192831')
       for(let i=-7;i<=7;i++)box(i*.111,1.52,sign*.165,.063,.168+.529*abs(sin(i*1.2+1)),.026,i%3?'dca955':'ffe09a')
       oval(-.929,2.005,sign*.166,.07,.07,.033,'ea5a52')
      }
     }
     oval(.57,1.735,.09,.279,.279,.01,'f5c578')
     triangle([-1.13,.895,.118],[-.13,1.715,.118],[.99,.895,.118],'49675e')
     triangle([-.37,.891,.13],[.412,1.422,.13],[1.14,.891,.13],'829570')
    }
    if(k){
     box(.806,.973,0,.938,.03,.669,metal)
     for(let x of [.599,1.014])for(let z of [-.16,.16])cyl(x,.991,z,.131,.131,.018,'898988')
     box(-.837,.972,0,.843,.025,.57,'bac2b8');box(-.837,.985,0,.723,.022,.48,'818f92')
     cyl(-.82,.965,-.34,.026,.026,.37,metal)
     box(-.82,1.324,-.186,.055,.055,.36,metal)
    }
    break
   }
   case 'piano':
    box(0,.719,-.18,1.9,1.42,.54,c,.04)
    box(0,.826,.21,1.9,.18,.5,c)
    for(let i=0;i<21;i++){
     const x=-.82+i*.082
     box(x,.934,.23,.076,.033,.362,cream)
     if(![2,6].includes(i%7))box(x+.04,.978,.139,.045,.066,.196,'242125')
    }
    for(let j of [-1,1])box(j*.879,.46,.31,.08,.91,.096,c)
    break
   case 'fire':
    box(0,.699,0,1.91,1.38,.824,c)
    box(0,.613,.418,1.32,.97,.082,'35241d')
    box(0,1.415,0,2,.137,.949,oak)
    for(let i=-3;i<=3;i++)oval(i*.154,.468,.474,.117,.17+.164*abs(cos(i*4)),.045,i%2?'e77821':'ffc250')
    break
  }
  ink=null
 }
 return buf
}


// Orthographic camera. The same triangle meshes support GPU and software rendering.
function renderer(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false})
 if(gl){
  const pg=gl.createProgram(),make=(kind,src)=>{
   const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(pg,s)
  }
  make(gl.VERTEX_SHADER,`attribute vec3 pt,col;varying vec3 tone;
   uniform vec3 cx,cy,cz;
   void main(){vec3 d=pt-vec3(5.,1.16,4.);gl_Position=vec4(dot(cx,d),dot(cy,d),dot(cz,d),1.);tone=col/255.;}`)
  make(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 tone;void main(){gl_FragColor=vec4(tone,1.);}')
  gl.linkProgram(pg);gl.useProgram(pg);gl.enable(gl.DEPTH_TEST)
  const B=[gl.createBuffer(),gl.createBuffer()]
  let last
  return {gpu:true,draw(scene,pet,C){
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   for(const [key,v] of Object.entries(C.axes))gl.uniform3fv(gl.getUniformLocation(pg,key),v)
   ;[scene,pet].forEach((d,i)=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,B[i])
    if(i||scene!==last)gl.bufferData(gl.ARRAY_BUFFER,d,i?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)
    for(const [slot,offset] of [['pt',0],['col',12]]){
     const k=gl.getAttribLocation(pg,slot);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,28,offset)
    }
    gl.drawArrays(gl.TRIANGLES,0,d.length/7)
   })
   last=scene
  },stop(){for(let b of B)gl.deleteBuffer(b);gl.deleteProgram(pg);gl.getExtension('WEBGL_lose_context')?.loseContext()}}
 }
 const ctx=canvas.getContext('2d')
 let image,z,last,old,cached,depth
 return {gpu:false,stop(){},draw(scene,pet,C){
  const w=canvas.width,h=canvas.height
  if(!image||image.width!==w||image.height!==h){
   image=ctx.createImageData(w,h);z=new Float32Array(w*h);last=null
  }
  const pixels=image.data
  function render(arr){
   for(let i=0;i<arr.length;i+=21){
    const [x,y,t]=C.project(arr,i),[u,v,b]=C.project(arr,i+7),[r,s,d]=C.project(arr,i+14)
    const dx=u-x,dy=v-y,ex=r-x,ey=s-y,m=dx*ey-ex*dy
    if(abs(m)<.0001)continue
    const x1=max(0,Math.ceil(min(x,u,r))),x2=min(w-1,max(x,u,r)),y2=min(h-1,max(y,v,s))
    for(let j=max(0,Math.ceil(min(y,v,s)));j<=y2;j++)for(let k=x1;k<=x2;k++){
     let a=((k-x)*ey-(j-y)*ex)/m,c=((j-y)*dx-(k-x)*dy)/m
     if(a<0||c<0||a+c>1)continue
     let l=j*w+k,p=t+(b-t)*a+(d-t)*c
     if(p>=z[l])continue
     z[l]=p;l*=4;pixels[l]=arr[i+3];pixels[l+1]=arr[i+4];pixels[l+2]=arr[i+5];pixels[l+3]=255
    }
   }
  }
  if(last!==scene||C.key!==old){
   z.fill(2);pixels.fill(0);render(scene)
   cached=pixels.slice();depth=z.slice();last=scene;old=C.key
  }else{pixels.set(cached);z.set(depth)}
  render(pet);ctx.putImageData(image,0,0)
 }}
}
export function studio(canvas,onPick,portrait=false){
 let offset=0,lastStamp,walking=false,focusId,anchor
 let home,draft,scene,angle=portrait?.24:.64,pitch=portrait?.08:.545,zoom=1,lastKey,cam,down,moved=false,stop=false,dirty=true,active=0,action=''
 let draw=renderer(canvas),hitCat,petAt,sites=[]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function camera(){
  const w=canvas.width,h=canvas.height,u=sin(angle),v=cos(angle),i=sin(pitch),j=cos(pitch)
  const scale=portrait?zoom*min(w/1.9,h/2.61):zoom*.93*min(w/(10.3*abs(v)+8.3*abs(u)),h/((10.3*abs(u)+8.3*abs(v))*i+3.76*j))
  return {key:[angle,pitch,zoom,w,h].join(),axes:{cx:[v*scale*2/w,0,-u*scale*2/w],cy:[-i*u*scale*2/h,j*scale*2/h,-i*v*scale*2/h],cz:[-u*j/14,-i/14,-v*j/14]},
   project(arr,o){
    let x=arr[o]-5,y=arr[o+1]-1.16,z=arr[o+2]-4,k=x*u+z*v
    return [w/2+(x*v-z*u)*scale,h/2+(k*i-y*j)*scale,-(k*j+y*i)/14]
   },
   floor(x,y){
    const d=(x-w/2)/scale,k=((y-h/2)/scale-1.16*j)/i
    return [5+v*d+u*k,4-u*d+v*k]
   }}
 }
 function redraw(){
  if(!home||stop||!canvas.clientWidth)return
  const ratio=min(devicePixelRatio,draw.gpu?2:1.4,(draw.gpu?2100:1120)/canvas.clientWidth)
  let w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  if(!w||!h)return
  let key=JSON.stringify([home.id,home.zone,home.rev,home.media?.live,draft,cos(angle)>-.045,sin(angle)>-.045])
  if(key!==lastKey){
   scene=new Float32Array(portrait?0:build(home,draft,angle));lastKey=key
   let free=[]
   for(let x=0;x<10;x++)for(let z=0;z<8;z++)if(valid({x,z,r:0,kind:'basket'},home.layout))free.push([x+.5,z+.5])
   const cost=([x,z])=>(x-5.5)**2+(z-6.5)**2
   sites=free.sort((a,b)=>cost(a)-cost(b));petAt=sites[0]||[5.5,6.5]
  }
  cam=camera()
  const now=performance.now(),t=now*.001,playing=active>now&&!reduced
  let anim=reduced?0:playing?t*3:t
  const clock=Date.now()+offset
  const residents=(home.actors||[]).filter(c=>c.zone===home.zone)
  if(home.zone==='lounge'){
   const clear=([x,z])=>residents.every(c=>{
    const [u,v]=position(c,clock)
    return hypot(x-.5-u,z-.5-v)>.81
   })
   if(!clear(petAt))petAt=sites.find(clear)||petAt
  }
  const cat={x:petAt[0],z:petAt[1],action:playing?action:'',bob:playing&&action==='joy'?.21*abs(sin(anim*3)):0,turn:angle+.13*sin(anim*1.6),blink:playing&&action==='rest'||!reduced&&t%4<.19}
  let moving=home.zone==='lounge'?build(null,null,null,cat,anim):[]
  walking=false
  if(portrait)moving=build(null,null,null,{avatar:home.avatar,x:5,z:4,turn:0,preview:true},anim)
  else for(const c of residents){
   const [x,z,turn,walk]=position(c,clock)
   walking||=walk||!!c.task
   const task=clock>=c.arrive&&c.seat?'sit':clock>=c.arrive&&clock<c.finish?c.task:null
   const obj=task&&home.layout.find(o=>o.id===c.item)
   const pose={tag:-2-home.actors.indexOf(c),avatar:c.avatar,x:x+.5,z:z+.5,turn,walk,task,me:c.id===home.me&&focusId!==c.id}
   if(obj&&['sleep','hygiene','toilet','sit'].includes(task)){
    const [w,d]=size(obj)
    pose.fixture=obj.kind
    pose.turn=obj.r*PI/2
    pose.x=obj.x+w/2;pose.z=obj.z+d/2
    const apart=task==='sit'&&['sofa','bench'].includes(obj.kind)?(c.seat===1?-1:1)*(obj.kind==='sofa'?.54:.422):obj.kind==='bed'?(home.actors.indexOf(c)?1:-1)*.44:0
    pose.x+=cos(pose.turn)*apart;pose.z-=sin(pose.turn)*apart
    if(obj.kind==='sofa'&&task==='sleep')pose.turn+=PI/2
   }
   const e=home.social
   if(e?.phase==='play'&&clock>=e.at&&clock<e.until&&(!e.solo||c.id===e.from)){
    const side=c.id===e.from?1:-1,k=e.kind,beat=(clock-e.at)/1000
    const r=clamp(min(beat*1.83,(e.until-clock)/580),0,1),weight=r*r*(3-2*r)
    Object.assign(pose,{gesture:k,side,beat,weight})
    const step=k==='kiss'?.064:k==='hug'?.187:k==='dance'?.054*sin(beat*3.1):k==='five'?.015:0
    pose.x+=sin(turn)*step*weight;pose.z+=cos(turn)*step*weight
    if(k==='dance'){
     const phase=beat%5.8,spin=clamp((phase-3.85)/1.38,0,1)
     pose.turn+=spin*spin*(3-2*spin)*TAU*side+.18*weight*sin(beat*3.1)
     pose.x+=cos(turn)*sin(beat*3.1)*weight*.141;pose.z-=sin(turn)*sin(beat*3.1)*weight*.141
    }
    walking=true
   }
   pose.track=c.id===focusId&&!!anchor
   const mesh=build(null,null,null,pose,anim)
   if(pose.track){
    // The head vertices already include the seated, reclining and walking transforms.
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
    for(let i=pose.skull;i<pose.skullEnd;i+=21){
     const [x,y]=cam.project(mesh,i)
     left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y)
    }
    const sx=canvas.clientWidth/w,sy=canvas.clientHeight/h
    anchor({x:(left+right)*sx/2+canvas.offsetLeft,y:(top+bottom)*sy/2+canvas.offsetTop,r:max(11,(bottom-top)*sy*.63)},focusId)
   }
   moving=moving.concat(mesh)
  }
  hitCat=new Float32Array(moving)
  draw.draw(scene,hitCat,cam)
 }
 const obs=new ResizeObserver(()=>{dirty=true});obs.observe(canvas)
 function pick(x,y){
  let depth=2,id=0
  for(const arr of [scene,hitCat])for(let k=0;k<arr.length;k+=21){
   const [a,b,c]=cam.project(arr,k),[d,e,f]=cam.project(arr,k+7),[l,m,n]=cam.project(arr,k+14)
   const cross=(d-a)*(m-b)-(l-a)*(e-b)
   if(!cross)continue
   let s=((x-a)*(m-b)-(y-b)*(l-a))/cross,t=((d-a)*(y-b)-(e-b)*(x-a))/cross
   if(s<0||t<0||s+t>1)continue
   const z=c+s*(f-c)+t*(n-c)
   if(z<depth){depth=z;id=arr[k+6]}
  }
  if(id<=-2)return onPick('actor:'+home.actors[-id-2]?.id,cam.floor(x,y))
  onPick(id===-1?'cat':id===99?draft?.id:home.layout[id-1]?.id,cam.floor(x,y))
 }
 canvas.onpointerdown=e=>{if(!e.isPrimary)return;down=[e.clientX,e.clientY,angle,pitch];moved=false;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!down||!e.isPrimary)return
  const dx=e.clientX-down[0],dy=e.clientY-down[1]
  if(hypot(dx,dy)>5)moved=true
  if(moved){angle=down[2]-dx*.009;pitch=clamp(down[3]+dy*.006,portrait?-.15:.24,1.41);dirty=true}
 }
 canvas.onpointercancel=()=>down=null
 canvas.onpointerup=e=>{
  if(!down||!e.isPrimary)return
  down=null;if(!cam||moved)return
  let b=canvas.getBoundingClientRect()
  if(!portrait)pick((e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height)
 }
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0013),.65,2.25);dirty=true}
 let last=0,job
 function loop(t){
  if(stop)return
  if(!document.hidden&&(dirty||(!reduced||walking)&&t-last>1000/(walking||active>t?22:8))){redraw();last=t;dirty=false}
  job=requestAnimationFrame(loop)
 }
 job=requestAnimationFrame(loop)
 return {
  track(id,cb){focusId=id;anchor=cb;dirty=true},
  set(h,o){if(h.now&&h.now!==lastStamp){lastStamp=h.now;offset=h.now-Date.now()}home=h;draft=o;dirty=true},
  move(k){
   if(k==='plus'||k==='minus')zoom=clamp(zoom*(k==='plus'?1.15:1/1.15),.65,2.25)
   if(k==='reset'){angle=.64;pitch=.545;zoom=1}
   if(k==='top'){angle=0;pitch=1.41;zoom=1}
   if(k==='right'||k==='left')angle+=(k==='right'?1:-1)*PI/8
   dirty=true
  },
  react(what){action=what;active=performance.now()+2700;dirty=true},
  dispose(){stop=true;cancelAnimationFrame(job);obs.disconnect();draw.stop()}
 }
}

