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
 for(let j=0;j<20;j++){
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
export function studio(canvas,onPick){
 let home,draft,scene,angle=.64,pitch=.545,zoom=1,lastKey,cam,down,moved=false,stop=false,dirty=true,active=0,action=''
 let draw=renderer(canvas),hitCat,petAt
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function camera(){
  const w=canvas.width,h=canvas.height,u=sin(angle),v=cos(angle),i=sin(pitch),j=cos(pitch)
  const scale=zoom*.93*min(w/(10.3*abs(v)+8.3*abs(u)),h/((10.3*abs(u)+8.3*abs(v))*i+3.76*j))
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
  let key=JSON.stringify([home.id,home.rev,draft,cos(angle)>-.045,sin(angle)>-.045])
  if(key!==lastKey){
   scene=new Float32Array(build(home,draft,angle));lastKey=key
   let free=[]
   for(let x=0;x<10;x++)for(let z=0;z<8;z++)if(valid({x,z,r:0,kind:'basket'},home.layout))free.push([x+.5,z+.5])
   const cost=([x,z])=>(x-5.5)**2+(z-6.5)**2
   petAt=free.sort((a,b)=>cost(a)-cost(b))[0]||[5.5,6.5]
  }
  cam=camera()
  const now=performance.now(),t=now*.001,playing=active>now&&!reduced
  let anim=reduced?0:playing?t*3:t
  const cat={x:petAt[0],z:petAt[1],action:playing?action:'',bob:playing&&action==='joy'?.21*abs(sin(anim*3)):0,turn:angle+.13*sin(anim*1.6),blink:playing&&action==='rest'||!reduced&&t%4<.19}
  hitCat=new Float32Array(build(null,null,null,cat,anim))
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
  onPick(id===-1?'cat':id===99?draft?.id:home.layout[id-1]?.id,cam.floor(x,y))
 }
 canvas.onpointerdown=e=>{if(!e.isPrimary)return;down=[e.clientX,e.clientY,angle,pitch];moved=false;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!down||!e.isPrimary)return
  const dx=e.clientX-down[0],dy=e.clientY-down[1]
  if(hypot(dx,dy)>5)moved=true
  if(moved){angle=down[2]-dx*.009;pitch=clamp(down[3]+dy*.006,.24,1.41);dirty=true}
 }
 canvas.onpointercancel=()=>down=null
 canvas.onpointerup=e=>{
  if(!down||!e.isPrimary)return
  down=null;if(!cam||moved)return
  let b=canvas.getBoundingClientRect()
  pick((e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height)
 }
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0013),.65,2.25);dirty=true}
 let last=0,job
 function loop(t){
  if(stop)return
  if(!document.hidden&&(dirty||!reduced&&t-last>1000/(active>t?22:9))){redraw();last=t;dirty=false}
  job=requestAnimationFrame(loop)
 }
 job=requestAnimationFrame(loop)
 return {
  set(h,o){home=h;draft=o;dirty=true},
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

