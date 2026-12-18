export const items={
 sofa:['Kanepe',3,1,'8fa891'],chair:['Berjer',1,1,'d69959'],coffee:['Sehpa',2,1,'ad7247'],
 rug:['Halı',4,3,'b9533b'],plant:['Salon bitkisi',1,1,'edb97c'],lamp:['Lambader',1,1,'efbf71'],
 shelf:['Kitaplık',2,1,'79513c'],tv:['Televizyon',3,1,'945d3c'],bed:['Yatak',2,3,'889eb6'],
 kitchen:['Mutfak',3,1,'6e9884'],table:['Yemek masası',2,2,'c8925a'],stool:['Tabure',1,1,'c38c4c'],
 piano:['Piyano',2,1,'383539'],basket:['Kedi yatağı',1,1,'c67f53'],cactus:['Kaktüs',1,1,'708b89'],
 chest:['Şifonyer',2,1,'a97846'],fire:['Şömine',2,1,'756358'],desk:['Çalışma masası',2,1,'925e44']
}
export const palette=['c57550','e6c187','889f88','58838a','9aaacf','ac8499','f1e1bf','53464d','86563c']
export const walls=['c8b498','879e8f','687b90','ac796c','5b5258','e3d0b3']
export const floors=['c58a52','946140','d7b184','816052']
export const needs={food:['Mama',8],water:['Su',6],joy:['Oyun',12],love:['Sevgi',10],clean:['Temizlik',24],rest:['Uyku',16]}
export function size(o){let [,w,h]=items[o.kind];return o.r%2?[h,w]:[w,h]}
export function valid(o,layout){
 const [w,h]=size(o)
 if(o.x<0||o.z<0||o.x+w>10||o.z+h>8)return false
 return !layout.some(b=>{
  if(b.id===o.id||(b.kind==='rug')!==(o.kind==='rug'))return false
  let [W,H]=size(b)
  return o.x<b.x+W&&o.x+w>b.x&&o.z<b.z+H&&o.z+h>b.z
 })
}
export function starter(){
 return [['rug',3,3],['sofa',3,2],['coffee',4,4],['chair',7,4,3],['lamp',2,2],['shelf',0,0],['plant',6,2],['kitchen',6,0],['bed',0,4,1],['tv',9,2,3],['basket',8,6],['cactus',9,7],['piano',3,0]].map(([kind,x,z,r=0],i)=>({id:'p'+i,kind,x,z,r,color:items[kind][3]}))
}
Object.assign(items,{
 fridge:['Buzdolabı',1,1,'92acac'],oven:['Fırın',1,1,'575a64'],sink:['Evye',2,1,'84a29c'],coffeeBar:['Kahve köşesi',2,1,'b6794d'],
 cooler:['Su sebili',1,1,'aecacc'],island:['Ada tezgâh',3,1,'657d70'],shower:['Duşakabin',2,2,'95bdc9'],bathSink:['Lavabo',2,1,'c5a881'],
 washer:['Çamaşır makinesi',1,1,'e5e5dc'],linen:['Havluluk',1,1,'a47358'],toilet:['Klozet',1,1,'f8eee1'],tub:['Küvet',3,2,'c6d8d5'],
 hamper:['Çamaşır sepeti',1,1,'b68b59'],wardrobe:['Gardırop',3,1,'9c6e4c'],side:['Komodin',1,1,'ad8152'],mirror:['Boy aynası',1,1,'cb9859'],
 bench:['Puf',2,1,'b88972'],guitar:['Gitar',1,1,'be7840'],drums:['Davul seti',2,2,'a74839'],speaker:['Hoparlör',1,1,'393539'],
 arcade:['Atari',1,1,'495a81'],console:['Pikap',2,1,'905b3e']
})
