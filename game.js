'use strict';
(()=>{
const $=id=>document.getElementById(id),canvas=$('world'),c=canvas.getContext('2d');
const keyName='tikoSumi.v1';
function readSetting(key){try{return localStorage.getItem(key)}catch{return null}}
function storeSetting(key,value){try{localStorage.setItem(key,value)}catch{}}
function languageChanged(){
 document.documentElement.lang=ru?'ru':'en';
 document.title='Tiko & Sumi · '+T('Мосты теней','Shadow Bridges')
}
let ru=(readSetting(keyName+'.lang')||navigator.language||'en').toLowerCase().startsWith('ru'),ready=false,blocked=false,enabled=true,audio,gain,raf=0,prev=0;
const T=(r,e)=>ru?r:e,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),PI=Math.PI;
const names=['Tiko','Sumi'],art={},progress={v:1,open:0,best:[],finished:false};
const who=i=>ru?['Тико','Суми'][i]:names[i];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const report=()=>{};
let music=true,effects=true,musicBus,echoBus,nextBeat=0,beat=0;
function unlock(){
 if(!enabled||blocked)return;
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)();
   gain=audio.createGain();gain.connect(audio.destination);
   musicBus=audio.createGain();musicBus.connect(gain);
   echoBus=audio.createDelay();echoBus.delayTime.value=.26;
   const wet=audio.createGain();wet.gain.value=.13;
   echoBus.connect(wet);wet.connect(gain)
  }
  if(audio.state==='suspended')audio.resume().catch(report);
 }catch{}
}
function voice(f,t,level,attack,tail,bus){
 const o=audio.createOscillator(),g=audio.createGain();
 o.frequency.value=f;g.gain.setValueAtTime(0,t);
 g.gain.linearRampToValueAtTime(level,t+attack);
 g.gain.exponentialRampToValueAtTime(.00001,t+attack+tail);
 o.connect(g);g.connect(bus);if(bus===gain)g.connect(echoBus);
 o.start(t);o.stop(t+attack+tail+.01)
}
function sound(notes,length=.16,type='sine'){
 if(!audio||!enabled||blocked||!effects)return;
 notes.forEach((hz,i)=>{
  const t=audio.currentTime+.005+i*.105,wood=type==='triangle';
  const f=hz*(hz>900?.5:1),v=wood?.042:.063;
  voice(f,t,v,.009,length*(wood?1.6:3)+.16,gain);
  voice(f*(wood?2.74:2.003),t,v*.17,.005,length+.1,gain);
  voice(f*.5,t,v*.4,.023,length*1.6,gain)
 })
}
// Eight bars of quiet plucked strings and sustained fifths. No wall-clock timers.
const changes=[[50,57,62,66,69,76],[47,54,59,62,66,74],[43,50,59,62,69,71],[45,52,57,62,64,71],
 [50,57,62,66,73,76],[42,49,57,61,64,69],[43,50,59,62,66,74],[45,52,57,61,64,69]];
function score(){
 if(!audio||!enabled||blocked||!music||audio.state!=='running')return;
 const now=audio.currentTime;
 if(nextBeat<now)nextBeat=now+.02;
 if(nextBeat>now+.1)return;
 const phase=beat%8,bar=Math.floor(beat/8)%8,ch=changes[bar],t=nextBeat;
 const pitch=n=>440*2**((n-69)/12);
 if(!phase)for(const n of [ch[0],ch[1],ch[2]])voice(pitch(n),t,.013,.6,4.7,musicBus);
 const note=(bar%2?[2,-1,4,3,-1,5,-1,-1]:[1,3,-1,4,5,-1,3,-1])[phase];
 if(note>=0){
  let f=pitch(ch[note]);voice(f,t,.025,.019,1.85,musicBus);voice(f*2.001,t,.004,.016,.85,musicBus)
 }
 beat++;nextBeat+=.414
}
function mute(value){
 enabled=value;
 if(gain)gain.gain.value=enabled&&!blocked?1:0;
 $('prologue').muted=!enabled||blocked||!music
}
async function restore(){
 try{
  const saved=JSON.parse(readSetting(keyName));
  if(saved?.v!==1||!Array.isArray(saved.best))return;
  progress.open=clamp(saved.open|0,0,levels.length-1);
  progress.best=progress.best.map((_,i)=>clamp(saved.best[i]|0,0,3));
  progress.finished=saved.finished===true&&saved.best.length===levels.length
 }catch{}
}
function save(){storeSetting(keyName,JSON.stringify(progress))}
// Each ledge is [left, right, top]. Links are [caster, plate x, gap index]
// or [caster, plate x, beam x, true]. A crossing locks its link.
const levels=[
 {land:[[[0,355,240],[647,822,240],[929,1200,211]],
        [[0,207,233],[307,444,252],[730,908,252],[1005,1200,218]]],
  links:[[0,269,1],[1,817,0]],stars:[[0,871,143],[1,255,167],[0,508,191]]},
 {pair:[1170,1308],land:[[[0,208,253],[319,489,213],[796,988,213],[1091,1420,245]],
        [[0,367,239],[674,848,239],[975,1100,200],[1211,1550,239]]],
  links:[[1,280,1],[0,899,0]],stars:[[0,268,163],[0,1041,152],[1,914,136]]},
 {land:[[[0,243,238],[352,573,209],[676,872,246],[1173,1450,246]],
        [[0,262,255],[368,710,223],[826,996,256],[1106,1440,210]]],
  links:[[0,471,471,true],[1,899,2]],stars:[[1,320,161],[0,1020,114,1],[1,1050,156]]},
 {land:[[[0,279,245],[568,776,245],[899,1059,206],[1166,1431,248],[1730,1960,248]],
        [[0,211,251],[315,535,217],[821,1050,217],[1146,1305,254],[1426,1634,210],[1743,1960,238]]],
  links:[[1,410,0],[0,685,1],[0,951,951,true],[1,1518,3]],stars:[[0,836,148],[1,1100,133],[0,1567,117,1]]},
 {pair:[2320,2260],land:[[[0,200,240],[313,510,202],[622,802,251],[1094,1275,251],[1391,1630,216],[1750,1925,244],[2229,2530,244]],
        [[0,250,237],[364,595,215],[880,1050,215],[1169,1358,254],[1472,1692,221],[1814,2051,250],[2162,2450,207]]],
  links:[[0,423,423,true],[0,713,1],[1,965,2],[0,1519,1519,true],[1,1925,5]],stars:[[1,1108,126],[0,2075,112,1],[1,2105,151]]},
 // [world, gap, phase in seconds] for ferries. Mirrors use -1 for left and 1 for right.
 {land:[[[0,286,248],[806,1080,248],[1380,1710,248]],
        [[0,350,239],[650,1000,239],[1520,1760,212]]],
  rides:[[0,0,0],[1,1,3]],links:[[0,930,0],[1,812,1]],
  stars:[[0,547,203],[0,1230,116,1],[1,1260,180]]},
 {land:[[[0,595,246],[907,1110,246],[1214,1470,217]],
        [[0,300,235],[600,1090,235],[1190,1470,202]]],
  links:[[0,352,0],[1,843,0]],mirrors:[1,-1],
  stars:[[1,451,189],[0,752,115,1],[1,1142,134]]},
 {land:[[[0,630,252],[940,1190,252],[1300,1550,214]],
        [[0,1160,245],[1260,1540,222]]],
  lens:362,obstacles:[[365,'low'],[810,'wall']],links:[[1,1040,0]],
  stars:[[1,438,215],[1,841,181],[0,785,122,1]]},
 {land:[[[0,390,253],[705,938,253],[1418,2130,199]],
        [[0,243,207],[753,1160,254],[1470,1650,254],[1758,2110,219]]],
  rides:[[1,0,1],[0,1,4]],links:[[1,928,0],[0,1594,1]],mirrors:[1,-1],
  pair:[1880,1862],stars:[[1,498,184],[0,1178,182],[1,1706,152]]},
 {land:[[[0,291,244],[790,1210,244],[1520,2040,244],[2142,2520,204]],
        [[0,492,249],[594,1600,232],[1920,2500,232]]],
  rides:[[0,0,2]],lens:970,obstacles:[[349,'wall'],[832,'low']],
  links:[[1,1320,1],[0,1775,1]],mirrors:[-1,1],
  pair:[2262,2220],stars:[[0,538,202],[1,904,207],[1,1760,101,1]]},
 // Eclipse garden. In each room the two worlds share one horizontal coordinate system.
 {room:11,spawn:[515,440],exits:[600,1080],first:1,links:[],
  land:[[[0,260,219],[355,845,254],[940,1200,219]],[[0,1200,244]]],
  stars:[[0,150,173],[0,1050,173],[1,435,115,1]]},
 {room:12,spawn:[112,840],exits:[1080,1100],links:[],
  land:[[[0,1200,238]],[[0,1200,249]]],
  stars:[[0,775,111,1],[1,760,201],[1,181,200]]},
 {room:13,spawn:[460,350],exits:[1100,99],links:[],
  land:[[[0,1200,248]],[[0,1200,246]]],
  stars:[[0,325,119,1],[1,477,119,1],[0,871,201]]},
 {room:14,spawn:[430,899],exits:[1080,109],links:[],
  land:[[[0,1200,242]],[[0,387,216],[490,715,250],[820,1200,216]]],
  stars:[[1,439,154],[1,769,150],[0,108,190]]},
 {room:15,spawn:[140,1060],exits:[1080,112],first:1,links:[],
  land:[[[0,1200,246]],[[0,1200,241]]],
  stars:[[0,490,202],[1,712,198],[1,801,115,1]]}
];
progress.best=levels.map(()=>0);
const totalStars=levels.reduce((n,l)=>n+l.stars.length,0);
const localDemo=false;
let ferries=[],mirrors=[],blocks=[],lens=null,age=0;
let duo=false,paired=false,selected=0,fromMenu=false;
const footer=document.querySelector('footer');
const touchScreen=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
const held=(a,b)=>a.on&&Math.abs(a.y-b.y)<2&&Math.abs(a.x-b.x)<38;
const onSeal=i=>L.pair&&held(actors[i],{x:L.pair[i],y:last(i)[2]});
const canExit=i=>L.room?room.solved:!blocks.some(b=>!b.clear)&&!links.some(b=>b.i===i&&!b.locked)&&(!L.pair||paired);
let level,L,actors,links,stars,active,mode='play',clock=0,dust=[],hint='',timer=0;
let W=0,H=0,scale=1,half=0,base=0,view=1200,ratio=1;
const inputs=new Map();
function stopPath(a){
 a.pointer=null;a.target=null;a.aim=null;a.turn=null;a.use=null
}
function resetInput(){
 inputs.clear();
 for(const el of footer.children)el.classList.remove('down');
 if(actors)for(const a of actors){stopPath(a);a.buffer=0}
}
const groundAt=(i,x)=>L.land[i].find(s=>x>=s[0]&&x<=s[1]);
const last=i=>L.land[i][L.land[i].length-1],exit=i=>L.exits?.[i]??last(i)[1]-93;
function start(n){
 resetInput();level=n;L=levels[n];mode='play';active=L.room?(L.first||0):L.lens?0:L.links[0][0];dust=[];hint='';timer=0;
 selected=n;paired=false;fromMenu=false;
 $('home').hidden=true;$('overlay').hidden=true;$('ui').hidden=false;
 footer.classList.toggle('pair',duo);
 footer.classList.toggle('split',duo);
 footer.classList.toggle('garden',!!L.room);
 for(const el of footer.children){el.disabled=false;el.hidden=el.id.endsWith('2')&&!duo}
 actors=L.land.map((p,i)=>({i,x:100,y:p[0][2],vy:0,dir:1,on:true,ledge:p[0],safe:p[0],grace:.08,buffer:0,step:0,moving:false,done:false,land:0,cam:0,target:null}));
 links=L.links.map(([i,x,k,beam])=>{
  let ground=L.land[1-i];
  return {i,x,y:groundAt(i,x)[2],beam,from:beam?k:ground[k][1],to:beam?k:ground[k+1][0],floor:beam?groundAt(1-i,k)[2]:ground[k][2],locked:false,on:false,power:0}
 });
 stars=L.stars.map(([i,x,y,high])=>({i,x,y,high,got:false}));
 $('level').querySelector('span').textContent=T('Уровень ','Level ')+(n+1);
 preparePalace();prepareGarden();hud();layout()
}
// The garden rooms share motion and controls, but each has its own win condition.
let room;
const plots=[
 ['Двойник','Afterimage','Оставь копию на метке Суми клавишей ↓ или касанием. Удерживайте вдвоём оба знака на воротах, пока Тико проходит. Зажги цветы по краям.','Tap a Sumi pad or press ↓ to leave a copy. Hold both gate symbols while Tiko crosses. Light the flowers on both sides.'],
 ['Звёздная почта','Starlight post','Доставь семя в цветок слева внизу. Герои проходят сквозь световые завесы, а семя — нет. На парных знаках отправь его в другой мир касанием, S или ↓.','Take the seed to the flower at bottom left. Only heroes can cross the curtains of light. Tap a matching sign or use S or ↓ to send the seed across worlds.'],
 ['Солнечные часы','Sundial','Поставь героев на метки. Луч идёт от Тико через Суми и дальше на такое же расстояние. Совмести его конец со светящимся кольцом трижды.','Stand on the marked spots. The ray goes from Tiko through Sumi and the same distance again. Land its tip on three glowing rings.'],
 ['Ночной перезвон','Night bells','Зажги все пять огней. Колокольчики Тико меняют соседнюю пару, а Суми меняет огни через один. Точки показывают, какие огни изменятся. Коснись инструмента или нажми S или ↓.','Light all five lamps. Each bell flips a pair. Sumi flips alternate lamps. Dots show which lamps will change. Tap an instrument or use S or ↓.'],
 ['Встречное затмение','Eclipse maze','Соберите печати по номерам. Тико и Суми могут обменяться местами по горизонтали. Встаньте на круглые метки и нажмите ⇄ в центре поля, S или ↓. Стены в каждом мире свои.','Collect the seals in order. Stand on the round marks, then tap ⇄ in the middle or press S or ↓ to trade horizontal positions. Each world has different walls.']
];
const mazeX=[140,370,600,830,1060],seals=[[0,1],[1,0],[0,2],[1,4]];
const sockets=[[[0,260],[1,940]],[[0,920],[1,545]],[[0,600],[1,268]]];
const perches=[[180,460,740,1020],[350,600,850]],targets=[960,240,740];
const notesX=[232,441,650,859],chords=[3,6,12,24,21],echoX=[235,600,890];
const standing=(i,x)=>actors[i].on&&Math.abs(actors[i].x-x)<45;
const foot=(i,x)=>groundAt(i,x)?.[2]??245;
function prepareGarden(){
 room=null;
 $('hint').classList.toggle('explain',!!L.room);
 $('hint').tabIndex=L.room?0:-1;
 $('hint').setAttribute('role',L.room?'button':'status');
 if(!L.room)return;
 room={solved:false,echo:-1,open:[false,false],lights:[false,false],seed:[0,112],carrier:0,stage:0,mask:29,lastSwap:-1};
 for(const a of actors){
  a.x=L.spawn[a.i];a.safe=a.ledge=groundAt(a.i,a.x);a.y=a.safe[2];a.dir=a.x>700?-1:1
 }
}
function task(i,action){
 return (!duo&&i!==active?'⇄  ':'')+who(i)+', '+action
}
function gardenHint(){
 if(room.solved)return T('Оба портала открыты','Both portals are open');
 switch(L.room){
  case 11:{
   if(room.echo<0)return task(1,T('оставь копию','leave a copy'));
   for(let j=0;j<2;j++)if(!room.lights[j]&&(room.open[j]||echoReady(j)))
    return task(0,j?T('зажги цветок справа','light the right flower'):T('зажги цветок слева','light the left flower'));
   return task(1,T('открой ворота','open the gate'))
  }
  case 12:{
   if(room.carrier===null)return task(room.seed[0],T('подбери семя','pick up the seed'));
   if(room.carrier===1&&actors[1].x<408)return task(1,T('неси семя к цветку','take it to the flower'));
   return task(room.carrier,T('передай семя','pass the seed'))
  }
  case 13:{
   const ready=perches.map((row,i)=>row.some(x=>standing(i,x)));
   if(ready[0]!==ready[1])return task(+ready[0],T('встань на метку','stand on a mark'));
   if(ready[0]){
    const r=ray(),end=targets[room.stage];
    if(r.end!==end){
     if(perches[1].includes((end+r.t)/2))return task(1,T('смени метку','try another mark'));
     if(perches[0].includes(2*r.s-end))return task(0,T('смени метку','try another mark'))
    }
   }
   return T('Направь тень в кольцо','Aim the shadow at the ring')
  }
  case 14:{
   // Only Sumi can change the parity of the number of unlit lamps.
   const need=31^room.mask;
   if(need===chords[4])return task(1,T('ударь в колокол','ring the bell'));
   let odd=0;
   for(let bits=need;bits;bits&=bits-1)odd^=1;
   if(!odd)return task(0,T('измени пару огней','change a pair of lights'));
   return T('Зажги пять огней','Light all five lamps')
  }
  case 15:{
   const [i,k]=seals[room.stage],walls=i?[485,945]:[255,715];
   const reachable=x=>!walls.some(w=>(x-w)*(mazeX[k]-w)<0);
   if(reachable(actors[i].x))return task(i,T('к печати № ','reach seal ')+(room.stage+1));
   if(!reachable(actors[1-i].x)){
    const otherWalls=i?[255,715]:[485,945];
    const canHelp=mazeX.some(x=>reachable(x)&&!otherWalls.some(w=>(x-w)*(actors[1-i].x-w)<0));
    if(canHelp)return task(1-i,T('найди круг для обмена','find a swap point'))
   }
   const off=actors.find(a=>!mazeX.some(x=>standing(a.i,x)));
   return off?task(off.i,T('встань на круг','stand on a circle')):T('Обмен в центре поля','Trade places in the middle')
  }
 }
}
function gardenHelp(){
 const p=plots[L.room-11];
 modal('help',T(p[0],p[1]),T(p[2],p[3]),[[T('Понятно','Got it'),resume]])
}
function reward(i,x,notes=[523,659,784]){
 burst(i,x,foot(i,x)-40,i?'#a7f9ff':'#ffe293',14);sound(notes,.37);timer=0
}
function solve(){
 if(room.solved)return;
 room.solved=true;
 for(let i=0;i<2;i++)burst(i,exit(i),foot(i,exit(i))-55,'#ffe58d',23);
 sound([392,493.88,587.33,783.99],.64);timer=0;hud()
}
function pressedEcho(k){return standing(1,echoX[k])||room.echo===k}
function gardenWalls(a,oldX){
 const walls=[];
 if(L.room===11&&a.i===0){
  for(let j=0;j<2;j++)if(!room.open[j]&&!echoReady(j))walls.push(j?795:405)
 }
 if(L.room===12&&room.carrier===a.i)walls.push(a.i?408:425);
 if(L.room===15)walls.push(...(a.i?[485,945]:[255,715]));
 for(const x of walls){
  const sign=oldX<x?-1:1;
  if((a.x-x)*sign<38){
   a.x=x+sign*38;a.moving=false;a.target=null;a.use=null;a.aim=null
  }
 }
}
function devices(i){
 switch(L.room){
  case 11:return i?echoX:[];
  case 12:return sockets.map(p=>p[i][1]);
  case 13:return perches[i];
  case 14:return i?[600]:notesX;
  case 15:return mazeX;
 }
}
function gardenUse(i){
 if(room.solved||!actors[i].on)return;
 const k=devices(i).findIndex(x=>standing(i,x));
 if(L.room===15){
  if(age-room.lastSwap<.28)return;
  const [u,v]=actors.map(a=>mazeX.find(x=>standing(a.i,x)));
  if(!u||!v){hint=T('Встаньте на метки','Stand on the marks');timer=1.5;hud();return}
  room.lastSwap=age;
  for(const a of actors){
   burst(a.i,a.x,a.y-44,'#ffe8a6',12);
   a.x=a.i?u:v;a.target=null;a.use=null;a.aim=null;
   burst(a.i,a.x,a.y-44,'#9effed',15)
  }
  sound([293.66,440,587.33],.45);return
 }
 if(k<0)return;
 if(L.room===11&&i){
  room.echo=k;reward(i,echoX[k],[294,440])
 }else if(L.room===12&&room.carrier===i){
  const other=sockets[k][1-i];room.seed=[...other];room.carrier=null;
  reward(i,sockets[k][i][1],[330,493.88,659]);burst(other[0],other[1],foot(...other)-50,'#ffcd67',16)
 }else if(L.room===14){
  const j=i?4:k;
  room.mask^=chords[j];reward(i,devices(i)[k],[[293.66,369.99],[329.63,392],[392,493.88],[440,587.33],[246.94,369.99,493.88]][j]);
  if(room.mask===31)solve()
 }
 hud()
}
function gardenTap(a,x,y){
 const i=a.i;
 const spot=devices(i).find(p=>Math.abs(p-x)<63&&y>=foot(i,p)-166&&y<=foot(i,p)+32);
 if(spot===undefined)return false;
 if(standing(i,spot)&&L.room!==13&&L.room!==15){gardenUse(i);return true}
 a.target=spot;
 if(L.room===11&&room.echo>=0&&!standing(i,spot))return true;
 if(L.room!==13&&L.room!==15){
  // Reaching a seed from the other side must not instantly send it back.
  if(L.room!==12||room.carrier===i)a.use=spot
 }
 return true
}
function ray(){
 const [t,s]=actors.map(a=>perches[a.i].find(x=>standing(a.i,x)));
 return {t:t||actors[0].x,s:s||actors[1].x,aligned:!!(s&&t),end:2*(s||actors[1].x)-(t||actors[0].x)}
}
function echoReady(j){return pressedEcho(1)&&pressedEcho(j?2:0)}
function gardenTick(dt){
 for(const a of actors)if(a.use!=null&&a.target===null&&a.on){
  if(standing(a.i,a.use))gardenUse(a.i);
  a.use=null
 }
 if(L.room===11){
  for(let j=0;j<2;j++){
   if(!room.open[j]&&echoReady(j)&&(j?actors[0].x>798:actors[0].x<402)){
    room.open[j]=true;reward(0,j?795:405)
   }
   if(!room.lights[j]&&standing(0,j?1050:150)){
    room.lights[j]=true;reward(0,j?1050:150)
   }
  }
  if(room.lights.every(Boolean))solve()
 }else if(L.room===12){
  if(room.carrier===null&&standing(...room.seed)){
   room.carrier=room.seed[0];reward(...room.seed,[493.88,659])
  }
  if(room.carrier===1&&standing(1,103))solve()
 }else if(L.room===13){
  const r=ray();
  room.hold=r.aligned&&r.end===targets[room.stage]?(room.hold||0)+dt:0;
  if(room.hold>=.35){
   reward(1,r.end);room.hold=0;
   if(++room.stage===targets.length)solve()
  }
 }else if(L.room===15){
  const [i,k]=seals[room.stage];
  if(standing(i,mazeX[k])){
   reward(i,mazeX[k]);
   if(++room.stage===seals.length)solve()
  }
 }
}

function preparePalace(){
 age=0;
 for(const a of actors){a.factor=1;a.ride=null;a.turn=null}
 ferries=(L.rides||[]).map(([i,k,phase])=>{
  const [left,right]=L.land[i].slice(k,k+2);
  const f={i,left,right,phase,w:156};
  updateFerry(f);return f
 });
 blocks=(L.obstacles||[]).map(([x,type])=>({x,type,y:groundAt(1,x)[2],clear:false}));
 mirrors=links.flatMap((b,j)=>{
  const side=L.mirrors?.[j];if(!side)return [];
  b.reflect=side;b.direction=0;
  return [b]
 });
 lens=L.lens?{i:0,x:L.lens,y:groundAt(0,L.lens)[2],direction:0,lens:true}:null;
 if(lens)mirrors.push(lens)
}
// Each endpoint has a boarding interval. The same curve drives the deck and its rider.
function updateFerry(f){
 const t=(age+f.phase)%8;
 let u=t<1.6?0:t<4?(t-1.6)/2.4:t<5.6?1:1-(t-5.6)/2.4;
 u=u*u*(3-2*u);
 const prevX=f.x,prevY=f.y;
 f.x=f.left[1]+(f.right[0]-f.left[1]-f.w)*u;
 f.y=f.left[2]+(f.right[2]-f.left[2])*u;
 f.dock=u===0?-1:u===1?1:0;
 const rider=actors[f.i];
 if(rider.ride===f){
  rider.x+=f.x-prevX;rider.y+=f.y-prevY
 }
}
function ferryStep(a,dir,oldX){
 const f=ferries.find(f=>f.i===a.i);
 if(!f)return;
 const l=f.left[1],r=f.right[0];
 if(a.ride){
  if(f.dock===-1&&a.x<=l&&dir<0||f.dock===1&&a.x>=r&&dir>0)a.ride=null;
  else{
   const lo=f.dock===-1?f.x:Math.min(f.x+21,oldX);
   const hi=f.dock===1?f.x+f.w:Math.max(f.x+f.w-21,oldX);
   a.x=clamp(a.x,lo,hi)
  }
 }else if(a.on&&a.x>l&&a.x<r){
  if(a.ledge===f.left&&f.dock!==-1)a.x=l;
  else if(a.ledge===f.right&&f.dock!==1)a.x=r
 }
 if(a.on&&a.x===oldX)a.moving=false;
 if(a.x>l&&a.x<r&&a.x>=f.x&&a.x<=f.x+f.w)return f
}
function nearby(m){const a=actors[m.i];return a.on&&Math.abs(a.x-m.x)<59&&Math.abs(a.y-m.y)<2}
function turnMirror(m){
 if(!m||m.locked||!nearby(m)||actors[m.i].done)return;
 m.direction=m.direction===-1?1:-1;
 timer=0;sound(m.direction===1?[659,988]:[659,494],.13);
 burst(m.i,m.x,m.y-112,'#adfcff',9);hud()
}
function changeSize(dt){
 if(!lens)return;
 const a=actors[1],b=blocks.find(b=>!b.clear);
 let goal=b?(lens.direction===-1?.54:lens.direction===1?1.48:1):1;
 // A request to grow inside the low arch takes effect on the far side.
 if(b?.type==='low'&&a.x>b.x-30&&a.x<b.x+176)goal=.54;
 if(a.goal!==goal){
  if(a.goal!==undefined){burst(1,a.x,a.y-36,'#ebadff',14);sound(goal>1?[440,587,880]:[784,587,392])}
  a.goal=goal
 }
 a.factor+=clamp(goal-a.factor,-dt*4,dt*4);
 lens.locked=!b
}
function barrier(a,oldX){
 const b=blocks.find(b=>!b.clear);
 if(!b||a.i!==1)return;
 let edge=b.x-31;
 if(a.x<edge)return;
 if(b.type==='wall'&&a.factor>=1.36){
  b.clear=true;sound([180,110,330],.25,'triangle');
  for(const y of [38,92,148])burst(1,b.x+30,b.y-y,'#ffc381',15)
 }else if(b.type==='low'&&a.factor<=.62&&a.y>=b.y-9){
  if(a.x>=b.x+176){b.clear=true;burst(1,b.x+148,b.y-35,'#86fbff',15)}
 }else{
  a.x=Math.min(oldX,edge);a.moving=false;a.target=null;a.turn=null
 }
}
function palaceHint(link){
 if(level<5)return '';
 const b=blocks.find(b=>!b.clear);
 const required=b?.type==='low'?-1:1;
 const m=b?lens:link?.reflect?link:null;
 const i=b?(lens.direction===required?1:0):link?(link.on?1-link.i:link.i):null;
 const destination=i===m?.i?m.x:i===link?.i?link.x:Infinity;
 const f=ferries.find(f=>f.i===i&&f.left[1]<destination&&actors[i].x<f.right[0]);
 if(f&&(!link||link.i===i||actors[i].x>=link.to||f.left[1]<link.from)&&(!b||i===0)){
  const a=actors[i];
  if(a.ride)return task(i,T('сойди на том берегу','step off across the gap'));
  return task(i,T('жди платформу у края','ride the platform'))
 }
 if(b&&i===1)return task(1,b.type==='low'?T('пройди под аркой','slip under the arch'):T('разбей стену','break the wall'));
 if(m&&i===m.i){
  if(!nearby(m))return task(i,T('подойди к зеркалу','reach the mirror'));
  const arrow=(b?required:m.reflect)===1?'→':'←';
  return task(i,(touchScreen?T('коснись зеркала ','tap mirror '):T('зеркало ','mirror ')+(i?'↓':'S')+'  ')+arrow)
 }
 if(!link){
  let ride=ferries.find(f=>actors[f.i].x<f.right[0]&&(duo||f.i===active));
  if(ride)return task(ride.i,T('на платформу!','take the platform!'))
 }
 return ''
}

function burst(i,x,y,color,num=10){
 if(reduced)return;
 for(let k=0;k<num;k++)dust.push({i,x,y,color,dx:Math.random()*165-82,dy:-40-Math.random()*145,t:.4+Math.random()*.4})
}
function swap(to=1-active,playSound=true){
 if(duo||mode!=='play'||blocked||actors[to].done||to===active)return;
 resetInput();active=to;const a=actors[to];timer=0;burst(to,a.x,a.y-30,to?'#f1b7ff':'#ffe565');
 if(playSound)sound(to?[523,392]:[523,784]);
 hud()
}
function plateHandoff(a,oldX){
 if(duo||L.room)return;
 const i=a.i;
 const pad=links.find(b=>b.i===i&&!b.locked&&!b.reflect&&held(a,b));
 const mark=pad?pad.x:!paired&&onSeal(i)?L.pair[i]:null;
 // Re-arm only after stepping off. Switching back by hand must always stick.
 if(mark===null){a.lastPlate=null;return}
 if(a.lastPlate===mark)return;
 if(active!==i||actors[1-i].done){a.lastPlate=mark;return}
 // Finish approaching the centre, or hand over immediately if already stopped.
 if(a.moving&&(mark-a.x)*a.dir>0)return;
 if((oldX-mark)*(a.x-mark)<=0)a.x=mark;
 a.moving=false;a.lastPlate=mark;
 swap(1-i,!pad&&!onSeal(1-i))
}
function goalHint(){
 if(L.room)return gardenHint();
 let b=links.find(b=>!b.locked);
 const newHint=palaceHint(b);
 if(newHint)return newHint;
 if(!b&&L.pair&&!paired){
  if(onSeal(0)!==onSeal(1))return task(+onSeal(0),T('встань на ромб','stand on the diamond'));
  return T('Встаньте на оба ромба','Stand on both diamonds')
 }
 if(!b)return actors.some(a=>a.done)?T('К порталу!','Reach the portal!'):T('Приведи обоих к порталам','Reach both portals');
 if(b.on)return task(1-b.i,b.beam?T('пройди под тенью','slip through the shade'):T('перейди мост','cross the bridge'));
 if(b.beam)return task(b.i,T('заслони луч','block the light'));
 if(level===0){
  const arrow=actors[b.i].x<b.x?'→':'←';
  return task(b.i,T('держи ','hold ')+arrow+(b.i?T(' до луны',' to the moon'):T(' до солнца',' to the sun')))
 }
 return task(b.i,b.i?T('встань на луну','stand on the moon'):T('встань на солнце','stand on the sun'))
}
function sharedControls(suggest){
 const btn=$('swap'),tip=$('hint'),other=1-active;
 const enabled=suggest&&!actors[other].done;
 btn.classList.toggle('suggest',enabled);
 tip.classList.toggle('switch',enabled);
 tip.style.setProperty('--helper',other?'#f1c9ff':'#ffe99d');
 if(!L.room){
  tip.tabIndex=enabled?0:-1;
  tip.setAttribute('role',enabled?'button':'status')
 }
 footer.classList.toggle('sumi',active===1);
 btn.querySelector('span').textContent=who(active);
 btn.title=btn.disabled?who(active):T('Переключиться на героя ','Switch to ')+who(other);
 btn.setAttribute('aria-label',btn.title);
 if(btn.dataset.hero!==names[active]){
  btn.dataset.hero=names[active];
  btn.querySelectorAll('canvas').forEach((el,k)=>{
   const ctx=el.getContext('2d'),i=k?other:active;
   ctx.clearRect(0,0,112,112);
   ctx.drawImage(art[names[i]],24,24,240,240,0,0,112,112)
  })
 }
}
function hud(){
 let msg=timer>0?hint:goalHint();
 if($('hint').textContent!==msg)$('hint').textContent=msg;
 $('count').querySelector('span').textContent=stars.filter(s=>s.got).length+' / 3';
 $('swap').disabled=actors[1-active].done;
 if(duo){
  $('hint').classList.remove('switch');
  footer.dataset.top=who(0);
  footer.dataset.bottom=who(1);
  for(const btn of footer.children)if(btn.id!=='swap')btn.disabled=actors[+btn.id.endsWith('2')].done
 }else sharedControls(msg.startsWith('⇄'))
}
function fall(a){
 a.ride=null;stopPath(a);
 const s=a.safe;a.x=Math.max(s[0]+48,Math.min(s[1]-54,a.x));a.y=s[2];a.vy=0;a.on=true;a.ledge=s;a.target=null;a.glide=0;a.grace=.08;
 a.aim=null;a.buffer=0;
 for(const [k,id] of inputs)if((duo?+id.endsWith('2'):active)===a.i)release(k);
 burst(a.i,a.x,a.y-12,'#fff');sound([330,220]);hint=T('Ещё раз!','Try again!');timer=.9;hud()
}
function move(a,dt){
 if(a.done)return;
 const i=a.i,g=L.land[i],isActive=duo||i===active;
 let dir=0,auto=false;
 if(isActive){
  for(const [k,id] of inputs){
   if(duo&&i!==+id.endsWith('2'))continue;
   const v=id.replace('2','');
   if(v==='left'||v==='right'){dir=v==='left'?-1:1;auto=typeof k==='number'}
  }
  if(a.target!==null){
   if(Math.abs(a.target-a.x)<3){a.target=null;if(a.aim)a.buffer=.14;a.aim=null;if(a.turn)turnMirror(a.turn);a.turn=null}
   else {dir=Math.sign(a.target-a.x);auto=true}
  }
 }
 if(a.glide&&!a.on){
  if(dir===-a.glide) a.glide=0;
  else dir=a.glide;
 }
 a.moving=!!dir;
 if(dir){a.dir=dir;a.step+=dt*15}
 a.land=Math.max(0,a.land-dt);
 a.grace=a.on?.085:a.grace-dt;
 // Pointer movement assists short jumps. Long chasms still require the other hero.
 if(auto&&dir&&a.on&&a.ledge){
  let s=a.ledge,edge=dir>0?s[1]:s[0],near=g[g.indexOf(s)+dir];
  if(near&&Math.abs(a.x-edge)<22&&(!a.target||dir*(a.target-edge)>0)){
   let width=Math.abs(near[dir>0?0:1]-edge);
   if(width<190){
    // A tap over the gap means "cross it", not "return to midair".
    if(a.target!==null&&dir*(a.target-edge)<=width+12)a.target=null;
    a.buffer=.1;a.glide=dir
   }
   else if(!ferries.some(f=>f.i===i&&(f.left[1]===edge||f.right[0]===edge))&&!links.some(b=>b.i!==i&&b.on&&!b.beam&&(b.from===edge||b.to===edge))){dir=0;a.target=null;a.aim=null;a.turn=null}
  }
 }
 const inTunnel=i===1&&blocks.some(b=>!b.clear&&b.type==='low'&&a.x>b.x-31&&a.x<b.x+176);
 if(a.buffer>0&&a.grace>0&&!inTunnel){
  a.vy=-520;a.grace=0;a.buffer=0;a.on=false;
  burst(i,a.x,a.y,'#fff9c6',5);sound([i?330:440],.15,'triangle')
 }
 a.buffer-=dt;
 let old=a.y,oldX=a.x;
 a.x=clamp(a.x+dir*285*dt,32,last(i)[1]-42);
 if(L.room&&!room.solved)gardenWalls(a,oldX);
 const deck=ferryStep(a,dir,oldX);
 a.vy+=1570*dt;a.y+=a.vy*dt;
 barrier(a,oldX);
 let support=null;
 for(const s of g)if(a.x>=s[0]-5&&a.x<=s[1]+5&&a.vy>=0&&old<=s[2]+.01&&a.y>=s[2]){support=s;break}
 if(deck&&old<=deck.y+2&&a.y>=deck.y&&a.vy>=0){
  support=[deck.x,deck.x+deck.w,deck.y];a.ride=deck
 }else if(support)a.ride=null;
 for(const b of links){
  if(b.i===i)continue;
  if(b.beam){
   if(!b.on&&a.x>b.from-35&&a.x<b.from+35){
    a.x=b.from-35;a.target=null;a.moving=false
   }
  }else if(b.on&&a.x>=b.from&&a.x<=b.to&&old<=b.floor+.01&&a.y>=b.floor&&a.vy>=0)support=[b.from,b.to,b.floor];
  if(b.on&&!b.locked&&a.x>=b.to+(b.beam?35:0)&&(support||b.beam)){
   b.locked=true;burst(i,a.x,a.y-24,'#aaffea');sound([494,659]);hud()
  }
 }
 if(support){
  if(!a.on&&a.vy>140){a.land=.14;burst(i,a.x,a.y,i?'#b1faf8':'#ffeec5',4);sound([i?196:146.83],.09,'triangle')}
  a.y=support[2];a.vy=0;a.glide=0;
  if(g.includes(support))a.safe=support
 }
 a.ledge=g.includes(support)?support:null;a.on=!!support;
 plateHandoff(a,oldX);
 if(a.y>395)fall(a);
 for(const s of stars)if(!s.got&&i===s.i&&Math.hypot(a.x-s.x,a.y-41*a.factor-s.y)<21+30*a.factor){
  s.got=true;burst(i,s.x,s.y,'#ffdf36',16);sound([880,1175,1568]);hud()
 }
 if(!L.room&&a.on&&a.x>=exit(i)-42&&a.ledge===last(i)&&!canExit(i)){
  a.x=exit(i)-42;a.target=null;a.moving=false;return
 }
 if(a.on&&canExit(i)&&(L.room?Math.abs(a.x-exit(i))<29&&a.ledge===groundAt(i,exit(i)):a.x>=exit(i)-23&&a.ledge===last(i))){
  a.done=true;a.moving=false;stopPath(a);a.x=exit(i);burst(i,a.x,a.y-30,'#fff6b3',22);sound([523,659,784]);
  if(actors[1-i].done)finish();else if(!duo&&isActive)swap();else hud()
 }
}
function step(dt){
 clock+=dt;age+=dt;
 for(const f of ferries)updateFerry(f);
 changeSize(dt);
 if(timer>0){timer-=dt;if(timer<=0)hud()}
 for(const b of links){
  let a=actors[b.i],on=b.locked||(b.reflect?b.direction===b.reflect:held(a,b));
  if(on!==b.on){
   b.on=on;hud();
   if(on){burst(b.i,b.x,b.y-12,b.i?'#cf74ff':'#ffde46');sound(b.i?[392,523,784]:[523,784,1047])}
  }
  b.power=clamp(b.power+(on?1:-1)*dt*4,0,1)
 }
 for(const a of actors){
  move(a,dt);
  let goal=clamp(a.x-view*.36,0,Math.max(0,last(a.i)[1]-view));
  a.cam+=(goal-a.cam)*(1-Math.exp(-dt*10))
 }
 if(L.room&&!room.solved)gardenTick(dt);
 if(L.pair&&!paired){
  // In solo let the second hero settle and hand control back before latching the seals.
  if(onSeal(0)&&onSeal(1)&&links.every(b=>b.locked)&&(duo||actors.every(a=>a.lastPlate===L.pair[a.i]))){
   paired=true;timer=0;sound([523,784,1047,1568],.25);
   for(let i=0;i<2;i++)burst(i,exit(i),last(i)[2]-42,'#66ffea',24)
  }
 }
 if(timer<=0&&goalHint()!==$('hint').textContent)hud();
 dust=dust.filter(d=>{d.t-=dt;d.x+=d.dx*dt;d.y+=d.dy*dt;d.dy+=255*dt;return d.t>0})
}

function layout(){
 if(blocked)return;
 W=innerWidth;H=innerHeight;half=H/2;
 ratio=Math.min(devicePixelRatio||1,2,2900/Math.max(W,H));
 canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
 scale=Math.min(half/316,Math.max(W/1200,Math.min(W/590,half/360)));
 view=W/scale;
 base=(half-340*scale)*.51;
 if((duo||touchScreen)&&H<=440)base-=Math.min(10,half*.05);
 if(actors)for(const a of actors)a.cam=clamp(a.x-view*.36,0,Math.max(0,last(a.i)[1]-view))
}
function ellipse(x,y,rx,ry,fill){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,PI*2);c.fillStyle=fill;c.fill()
}
function path(pts,fill,line,width=2){
 c.beginPath();pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
}
function glow(x,y,r,col){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');ellipse(x,y,r,r,g)
}
function grad(y,h,...colors){
 let g=c.createLinearGradient(0,y,0,y+h);
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
}
function star(x,y,r){
 let pts=[];
 for(let i=0;i<10;i++){
  let a=i*PI/5,rad=i%2?.53*r:r;pts.push([x+Math.sin(a)*rad,y-Math.cos(a)*rad])
 }
 glow(x,y,r*2.35,'#ffdc4e99');path(pts,'#ffa511','#a14c11',5);
 path(pts,grad(y-r,r*2,'#fffccc','#ffe445','#ff9c00'),'#fff5b0',2.7);
 path([[x,y-r+4],[x+1,y],[x-r*.45,y-r*.17]],'#fffacd');
 path([[x,y],[x+r*.51,y+r*.66],[x,y+r*.42],[x-r*.51,y+r*.66]],'#f4920b');
 ellipse(x-4,y-4,2.5,3,'#fff')
}
function ground(i,s){
 let [l,r,y]=s;if(l===0)l-=1000;if(s===last(i))r+=1000;
 let x=l,w=r-l,sy=i?525:142,sh=260,dy=y-36;
 const slice=(sx,sw,x,w)=>c.drawImage(art.ground,sx,sy,sw,sh,x,dy,w,119);
 slice(42,109,x,49);x+=48;
 let center=w-96,n=Math.ceil(center/580),tile=center/n;
 const sw=Math.min(1350,tile*2.16),sx=155+((i*373+s[1])%(1351-sw));
 for(let j=0;j<n;j++){
  c.save();
  if(j%2){c.translate(2*x+tile,0);c.scale(-1,1)}
  slice(sx,sw,x-.55,tile+1.1);c.restore();x+=tile
 }
 slice(1511,121,r-49,54)
}
function rune(i,x,y,r,ink){
 if(!i){
  ellipse(x,y,r*.61,r*.61,ink);
  for(let k=0;k<8;k++){
   let a=k*PI/4;ellipse(x+Math.sin(a)*r,y+Math.cos(a)*r,r*.16,r*.16,ink)
  }
 }else{
  c.beginPath();c.arc(x,y,r,.67,4.86);c.bezierCurveTo(x-.61*r,y-.39*r,x-.11*r,y+.76*r,x+.79*r,y+.62*r);c.fillStyle=ink;c.fill()
 }
}
function plate(b){
 let {i,x,y}=b,col=i?'#de80ff':'#ffbf16',light=i?'#fff0ff':'#ffffbd',dark=i?'#43127b':'#a34107';
 if(b.seal){col='#25dbc2';light='#baffee';dark='#095665'}
 if(b.beam&&!b.locked){
  let glow=grad(y-240,240,'#fff6ad22','#fff8b5c9');
  path([[x-12,y-260],[x+12,y-260],[x+32,y],[x-32,y]],glow)
 }
 y+=b.on?4:0;
 glow(x,y-10,60,col+'88');
 ellipse(x,y,44,10,'#311a36');ellipse(x,y-4,43,10,dark);ellipse(x,y-8,40,10,col);ellipse(x,y-10,35,7,light);ellipse(x,y-10,30,5,col);
 if(b.on)return;
 let pos=y-39+Math.sin(clock*3)*3;
 ellipse(x,pos,19,19,dark);ellipse(x,pos-1,17,17,col);ellipse(x,pos-1,14,14,dark);
 if(b.seal)path([[x,pos-12],[x+9,pos-1],[x,pos+10],[x-9,pos-1]],col,light);
 else rune(i,x,pos-1,10,light)
}
function bridge(b){
 const {from:x,to,floor:y,i,power:p}=b,w=to-x;
 if(b.beam){
  if(p>0){
   c.save();c.globalAlpha=p*.8;
   ellipse(x,y,58,10,'#300a56');
   ellipse(x,y-2,47,6,'#642196');
   c.restore()
  }
  if(p>=1)return;
  c.save();c.globalAlpha=1-p;
  let ray=grad(0,y,'#fff29328','#ffcf38bf','#fffbd2');
  path([[x-12,0],[x+12,0],[x+34,y],[x-34,y]],ray);
  ellipse(x,y,40,8,'#fff7ab');glow(x,y-65,64,'#ffcd53aa');rune(0,x,y-65,19,'#fffbea');c.restore();return
 }
 const col=i?'#8523c5':'#ff9d08',hot=i?'#ffb5ff':'#fff582',dark=i?'#340367':'#b55a05';
 if(p<1){
  c.save();c.setLineDash([8,10]);c.lineWidth=4;c.strokeStyle=i?'#883caa99':'#ffdb71b3';c.beginPath();c.moveTo(x,y);c.lineTo(to,y);c.stroke();c.restore();
  ellipse(x+w/2,y,16,16,dark);rune(i,x+w/2,y,9,hot)
 }
 if(!p)return;
 c.save();c.beginPath();c.rect(x-3,y-25,(w+6)*p,80);c.clip();
 c.shadowBlur=14;c.shadowColor=hot;
 c.beginPath();c.moveTo(x-3,y-2);c.lineTo(to+3,y-2);c.quadraticCurveTo(to-32,y+23,x+w*.5,y+17);c.quadraticCurveTo(x+29,y+17,x-3,y-2);
 c.fillStyle=grad(y,19,hot,col,dark);c.fill();c.shadowBlur=0;
 for(let j=0;j<10;j++){
  const u=(clock*.4+j*.1)%1;ellipse(x+u*w,y-5+Math.sin(clock*4+j)*3,2,2,hot)
 }
 c.restore()
}
function line(x,y,X,Y,col,width){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
function crystal(x,y,r,light,dark){
 const pts=[[x,y-r],[x+r*.76,y-.16*r],[x+.5*r,y+.53*r],[x,y+r],[x-.52*r,y+.55*r],[x-r*.76,y-.16*r]];
 path(pts,grad(y-r,r*2,light,dark),'#351945',4);
 path([pts[0],pts[1],[x,y+.2*r],pts[5]],light,'#fffeed',1.5);
 path([pts[5],[x,y+.2*r],pts[3]],'#ffffff77')
}
function ferryArt(f){
 const {x,y,w,left,right}=f;
 const mint=f.i?'#ce99ff':'#55ffed',deep=f.i?'#6928ab':'#087e90';
 c.save();c.setLineDash([4,11]);
 line(left[1],left[2],right[0],right[2],'#2e25577d',6);
 line(left[1],left[2],right[0],right[2],'#fffcce',2);c.restore();
 for(const [px,py] of [[left[1],left[2]],[right[0],right[2]]]){
  glow(px,py,30,mint+'cc');ellipse(px,py+6,8,8,'#4f2846');ellipse(px,py+5,5,5,mint)
 }
 c.save();c.translate(x+w/2,y);
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  for(let j=0;j<3;j++){
   const dx=71-j*4,dy=4+j*7;
   path([[dx-11,dy],[dx+20-j*5,dy-11],[dx+8-j*4,dy+6],[dx-10,dy+9]],grad(dy-6,15,'#fffada','#f89b25'),'#773442',2)
  }
  for(let j=0;j<4;j++){
   let u=(clock*1.3+j*.25)%1;
   ellipse(38+j*5,24+u*32,2*(1-u),6*(1-u),mint)
  }
  c.restore()
 }
 path([[-76,1],[76,1],[61,23],[0,34],[-61,23]],grad(0,30,'#77539e','#1a184b'),'#341735',4);
 line(-73,4,73,4,'#a65b19',15);line(-73,2,73,2,'#ffce53',11);line(-69,0,69,0,'#fff9bd',4);
 line(-55,15,55,15,mint,3);
 glow(0,22,38,mint+'bb');crystal(0,21,17,mint,deep);c.restore()
}
function mirrorArt(m){
 const {x,i,direction:d}=m,y=m.y-128;
 const light=i?'#f4baff':'#ffeb61';
 const beam=(x1,y1,x2,y2,col)=>{
  line(x1,y1,x2,y2,col+'55',18);line(x1,y1,x2,y2,col,7);line(x1,y1,x2,y2,'#fffde8',3)
 };
 for(const side of [-1,1]){
  const end=x+side*115,lit=d===side;
  const col=m.lens?(side===1?'#ffad45':'#53ffec'):light;
  if(lit)beam(x,y,end,y,col);
  if(!m.lens&&side!==m.reflect)continue;
  if(lit)glow(end,y,50,col+'dd');
  ellipse(end,y,25,26,'#35184b');ellipse(end,y,22,23,lit?'#fffcba':'#ad6e40');
  ellipse(end,y,19,20,m.lens?col:'#2b1b54');
  if(m.lens){
   const h=side===1?30:18;
   c.drawImage(art.Sumi,0,0,288,288,end-h/2,y-h/2,h,h);
   const dy=side===1?-1:1;
   path([[end-12,y+dy*29],[end+12,y+dy*29],[end,y+dy*43]],col,'#381345',3)
  }else crystal(end,y,15,col,lit?'#ee942a':'#695492')
 }
 beam(x,-80,x,y,light);
 line(x,y+10,x,m.y-4,'#562448',14);line(x,y+10,x,m.y-4,'#efac36',8);
 ellipse(x,m.y-3,43,9,'#41174d');ellipse(x,m.y-7,40,8,'#ffbf44');ellipse(x,m.y-9,33,5,'#753568');
 glow(x,y,53,'#fff8a9c5');
 c.save();c.translate(x,y);c.rotate(d*PI/4);
 ellipse(0,0,43,13,'#412145');ellipse(0,0,40,11,grad(-11,22,'#fff2a6','#e18b29','#824117'));
 ellipse(0,-2,34,6,grad(-8,12,'white','#80eaff','#1d8dc4'));line(-23,-5,14,-5,'#ffffff',2);
 for(const k of [-38,38])ellipse(k,0,5,5,'#fff6a8');
 c.restore();
 if(!m.locked){
  let p=x+44,q=y+38;
  ellipse(p,q,18,18,'#261941');ellipse(p,q,15,15,nearby(m)?'#ff9223':'#724eb1');
  c.beginPath();c.arc(p,q,8,.55,5.56);c.strokeStyle='white';c.lineWidth=3;c.stroke();
  path([[p+1,q-5],[p+9,q-10],[p+9,q-2]],'white')
 }
}
function obstruction(b){
 if(b.clear)return;
 const {x,y}=b,low=b.type==='low',w=low?146:62,h=low?64:0;
 const col=low?'#57ffed':'#ffae42';
 const top=y-(low?149:172);
 c.save();c.translate(x,top);
 const height=y-top-h;
 for(let j=0;j<height;j+=29){
  const tileH=Math.min(29,height-j);
  let offset=0;
  while(offset<w){
   let width=Math.min(w-offset,low?(offset===0&&j%58===0?32:57):62);
   path([[offset+3,j],[offset+width-3,j],[offset+width,j+4],[offset+width-2,j+tileH],[offset+3,j+tileH],[offset,j+5]],
    grad(j,tileH,...(low?['#9286dc','#4e4388','#261f57']:['#bc7192','#813d64','#391c4c'])),'#27183d',2);
   line(offset+5,j+3,offset+width-5,j+3,'#ffdfbd77',2);offset+=width
  }
 }
 if(low){
  line(3,height,w-3,height,'#34264a',11);line(3,height,w-3,height,col,4);
  for(const u of [8,25,119,138])crystal(u,-3,9,col,'#2579a3');
 }else{
  for(let j=0;j<4;j++){
   const k=j*42;
   path([[30,k],[18,k+16],[31,k+22],[23,k+42],[41,k+19],[27,k+13]],'#ffbc71')
  }
 }
 const px=w/2,py=height*.48,dir=low?1:-1;
 ellipse(px,py,23,23,'#321444');ellipse(px,py,20,20,col);ellipse(px,py,16,16,'#291348');
 for(const dy of [-5,4]){
  line(px-8,py+dy-3*dir,px,py+dy+3*dir,col,4);line(px,py+dy+3*dir,px+8,py+dy-3*dir,col,4)
 }
 c.restore()
}

const enamel=['#78ffdb','#ffc26a','#e29cff'];
function inscription(x,y,value,size=19,ink='#fff5dc'){
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='1000 '+size+'px Nunito,sans-serif';
 c.lineWidth=size*.23;c.strokeStyle='#231334';c.strokeText(value,x,y);c.fillStyle=ink;c.fillText(value,x,y);c.restore()
}
function token(x,y,r,col,text,lit){
 if(lit)glow(x,y,r*2.2,col+'a0');
 ellipse(x,y+2,r+3,r+3,'#281935');
 ellipse(x,y,r+1,r+1,grad(y-r,2*r,'#fff7c1','#d88a39','#80382c'));
 ellipse(x,y,r-2,r-2,lit?col:'#282144');
 if(text)inscription(x,y+1,text,r*1.21,lit?'#fff9d9':col)
}
function dais(x,y,col,on){
 if(on)glow(x,y-6,54,col+'90');
 ellipse(x,y+3,40,8,'#2c163a');ellipse(x,y,39,8,'#c28845');
 ellipse(x,y-4,39,8,on?'#fffedb':col);ellipse(x,y-5,33,6,on?col:'#483553')
}
function blossom(x,y,r,lit,col){
 if(lit)glow(x,y,r*2.25,col+'bd');
 for(let j=0;j<8;j++){
  c.save();c.translate(x,y);c.rotate(j*PI/4);
  ellipse(0,-r*.53,r*.27,r*.52,lit?grad(-r,r,col,'#e86a45'):'#50446d');
  ellipse(0,-r*.72,r*.13,r*.27,lit?'#fff6b1':'#796297');c.restore()
 }
 ellipse(x,y,r*.39,r*.39,'#532451');ellipse(x,y,r*.31,r*.31,lit?'#fff9bc':'#271731')
}
function wall(x,y,light=false){
 if(light){
  const g=grad(0,y,'#ffffd700','#fff396cc','#ffcd4fa1');
  path([[x-7,0],[x+7,0],[x+20,y],[x-20,y]],g);
  for(let k=-1;k<=1;k++)line(x+7*k,0,x+11*k,y,'#fff5c077',2);
  ellipse(x,y,28,6,'#fffeb0');token(x,y-98,18,'#ffcb62','×',true);return
 }
 const g=grad(y-193,193,'#54345f','#322849','#795487');
 path([[x-22,y],[x-15,y-172],[x,y-201],[x+15,y-172],[x+22,y]],g,'#281635',3);
 for(let k=0;k<4;k++){
  const h=y-8-k*53,w=23-k;
  line(x-w,h,x+w,h,'#6c362a',9);line(x-w,h-3,x+w,h-3,'#f6c67a',4)
 }
 crystal(x,y-177,16,'#ffecb0','#e77e4e');
 for(let j=0;j<4;j++)ellipse(x+6*Math.sin(j),y-150+j*32,3,3,'#d89254')
}
function bell(x,y,j){
 const col=['#ffd789','#ffa99e','#a9efcf','#97e5fa','#dfbaff'][j];
 const p=standing(j===4?1:0,x);
 dais(x,y,col,p);
 c.save();c.translate(x,y-139);
 if(p&&!reduced)c.rotate(.12*Math.sin(clock*4));
 line(0,-180,0,-16,'#905132',3);
 ellipse(0,-16,7,9,'#f7c771');ellipse(0,17,6,7,'#7b4222');
 c.beginPath();c.moveTo(-23,13);c.bezierCurveTo(-12,4,-21,-16,0,-17);c.bezierCurveTo(21,-16,12,4,23,13);c.closePath();
 c.fillStyle=grad(-16,31,'#fffbce',col,'#b0552b');c.fill();c.lineWidth=3;c.strokeStyle='#633840';c.stroke();
 line(-22,13,22,13,'#ffd680',5);ellipse(-6,-4,3,6,'#fff4c9');
 c.restore();
 for(let k=0;k<5;k++){
  ellipse(x+(k-2)*12,y-103,5.7,5.7,'#271535');
  ellipse(x+(k-2)*12,y-103,4,4,chords[j]&(1<<k)?'#ffed94':'#544563')
 }
}
function gardenArt(i){
 if(room.solved)return;
 const y=foot(i,600);
 switch(L.room){
 case 11:
  if(i){
   echoX.forEach((x,k)=>{
    dais(x,y,enamel[k],pressedEcho(k));token(x,y-127,21,enamel[k],['◆','☀','☾'][k],pressedEcho(k));
    if(room.echo===k&&Math.abs(actors[1].x-x)>40){
     c.save();c.globalAlpha=.65;glow(x,y-39,58,'#a5e5ffcc');c.drawImage(art.Sumi,0,0,288,288,x-55,y-100,110,110);c.restore()
    }
   })
  }else for(let j=0;j<2;j++){
   let x=j?795:405;
   if(!room.open[j]&&!echoReady(j)){
    wall(x,y);
    [1,j?2:0].forEach((k,n)=>token(x,y-122+50*n,20,enamel[k],['◆','☀','☾'][k],pressedEcho(k)))
   }
   const u=j?1050:150;blossom(u,foot(i,u)-109,26,room.lights[j],'#ffd869')
  }
  break;
 case 12:
  wall(i?408:425,y,true);
  sockets.forEach((p,k)=>{
   const x=p[i][1];dais(x,y,enamel[k],standing(i,x));
   token(x,y-126,22,enamel[k],['◆','☀','☾'][k],standing(i,x))
  });
  if(i){line(103,y,103,y-62,'#287268',7);blossom(103,y-74,34,true,'#ffb4d8')}
  break;
 case 13:{
  const r=ray();
  for(const x of perches[i]){dais(x,y,i?'#b4baff':'#ffc165',standing(i,x));ellipse(x,y+13,4,4,'#fff4a4')}
  if(!i){
   line(r.t,y-27,r.t,360,'#ffcc6588',11);line(r.t,y-27,r.t,360,'#fff599',3)
  }else{
   line(r.t,-80,r.s,y-81,'#ffe2aa80',7);
   line(r.s,y-81,r.end,y-134,'#421041ac',14);line(r.s,y-81,r.end,y-134,'#f6adff',3);
   token(r.end,y-134,15,'#f3aeff','☾',true);
   const x=targets[room.stage];glow(x,y-134,52,'#ffda6f99');
   c.beginPath();c.arc(x,y-134,28,0,PI*2);c.strokeStyle='#693e30';c.lineWidth=8;c.stroke();c.strokeStyle='#fff18b';c.lineWidth=4;c.stroke();
   if(room.hold){c.beginPath();c.arc(x,y-134,34,-PI/2,room.hold/.35*2*PI-PI/2);c.strokeStyle='#86ffcf';c.stroke()}
  }
  break}
 case 14:
  devices(i).forEach((x,k)=>bell(x,foot(i,x),i?4:k));break;
 case 15:
  for(const x of i?[485,945]:[255,715])wall(x,y);
  mazeX.forEach((x,k)=>{
   dais(x,y,i?'#bcafff':'#ffc74e',standing(i,x));
   const n=seals.findIndex(([a,b])=>a===i&&b===k);
   if(n>=room.stage)token(x,y-132,22,n===room.stage?'#ffdb64':'#af9bcd',String(n+1),n===room.stage)
  });
  break
 }
}
function gardenTop(i){
 if(room.solved||L.room!==12)return;
 const k=room.carrier;
 if(i!==(k??room.seed[0]))return;
 const x=k===null?room.seed[1]:actors[i].x-actors[i].dir*37;
 const y=(k===null?foot(i,x)-53:actors[i].y-75)+Math.sin(clock*3)*3;
 glow(x,y,38,'#fff066dd');ellipse(x,y,12,15,'#91482c');ellipse(x,y,10,13,'#ffe572');
 ellipse(x-2,y-4,5,6,'#ffffce');ellipse(x+7,y-15,8,4,'#99ff9a')
}
function gardenBar(){
 const h=clamp(half*.13,32,52),w=Math.min(W*.86,h*7.6);
 c.save();c.translate(W/2,half);c.scale(w/320,h/44);
 c.lineJoin='round';c.lineCap='round';
 line(-138,2,138,2,'#160f31',46);line(-138,0,138,0,'#d6ac76',44);line(-138,0,138,0,'#261b40',40);
 if(L.room===14){
  for(let k=0;k<5;k++)blossom((k-2)*51,0,16,room.mask&(1<<k),'#ffdf60')
 }else if(L.room===13){
  const r=ray(),u=x=>clamp((x-600)/4.65,-135,135);
  line(-130,0,130,0,'#766d9a',3);
  ellipse(u(targets[room.stage]),0,13,13,'#ffdd79');ellipse(u(targets[room.stage]),0,9,9,'#291747');
  ellipse(u(r.end),0,6,6,'#ffaaff');ellipse(u(r.t),-11,5,5,'#ffbb37');ellipse(u(r.s),11,5,5,'#a9beff')
 }else if(L.room===15)inscription(0,0,T('⇄   Обмен местами','⇄   Trade places'),19);
 else if(L.room===11)inscription(0,0,T('Суми  ·  ↓  или касание','Sumi  ·  ↓  or tap'),18);
 else{
  let i=room.carrier??room.seed[0];
  inscription(0,0,who(i)+(room.carrier===null?T('  ·  забери семя','  ·  pick up seed'):(i?'  ·  ↓':'  ·  S')+T('  или касание','  or tap')),17)
 }
 c.restore()
}

function gate(i){
  let x=exit(i),y=groundAt(i,x)[2];
 glow(x,y-55,98,i?'#d580ffbb':'#ffdd51b0');
 c.save();c.beginPath();c.moveTo(x-61,y+3);c.lineTo(x-61,y-81);
 c.quadraticCurveTo(x,y-210,x+61,y-81);c.lineTo(x+61,y+3);c.closePath();c.clip();
 c.drawImage(art.doors,384*i,0,384,510,x-61,y-156,122,162);c.restore();
 for(let j=0;j<9;j++){
  let a=clock*1.5+j*PI*2/9;
  ellipse(x+Math.sin(a)*30,y-55+Math.cos(a)*46,1.8,1.8,'#fffeea')
 }
 if(!canExit(i)){
  ellipse(x,y-54,25,25,'#24123e');ellipse(x,y-55,22,22,'#514676');
  let ink=L.pair?'#99fff2':'#ffedb2';
  c.beginPath();c.arc(x,y-60,7,PI,2*PI);c.lineWidth=4;c.strokeStyle=ink;c.stroke();
  c.fillStyle=ink;c.fillRect(x-11,y-60,22,16);ellipse(x,y-53,3,3,'#251742')
 }
}
// Bake ambient sky, rim and reflected grass light once per sprite sheet.
function stageLight(img,night){
 const sheet=document.createElement('canvas'),g=sheet.getContext('2d');
 sheet.width=img.width;sheet.height=img.height;
 g.drawImage(img,0,0);g.globalCompositeOperation='source-atop';
 for(let j=0;j<12;j++){
  const x=j%4*288,y=Math.floor(j/4)*288;
  const sky=g.createRadialGradient(x+78,y+22,5,x+95,y+53,207);
  sky.addColorStop(0,night?'#999aff94':'#fffcd37d');
  sky.addColorStop(.7,night?'#7c59d311':'#f8952a09');sky.addColorStop(1,night?'#1d1e601e':'#94342029');
  g.fillStyle=sky;g.fillRect(x,y,288,288);
  const bounce=g.createLinearGradient(x,y+195,x,y+266);
  bounce.addColorStop(0,'#172d3c00');bounce.addColorStop(.63,night?'#565baf39':'#93822619');
  bounce.addColorStop(1,night?'#64e5ff89':'#b4c3573b');
  g.fillStyle=bounce;g.fillRect(x,y+195,288,93)
 }
 return sheet
}
function hero(a){
 let {x,y,i}=a;
 if(a.done){
  ellipse(x,y-57,23,23,'#21443f');ellipse(x,y-58,20,20,'#42da9c');
  path([[x-12,y-59],[x-5,y-52],[x+11,y-68],[x+15,y-64],[x-5,y-44],[x-16,y-55]],'#fff');return
 }
 let idle=!a.moving&&a.on;
 let frame=!a.on?(a.vy<0?9:10):a.moving?1+(Math.floor(a.step)%8):(clock+i*1.9)%4.3>4.14?11:0;
 let bob=reduced?0:idle?(i?Math.sin(clock*3)*4:Math.sin(clock*3)*1.3):0;
 const floor=a.on?y:groundAt(i,x)?.[2];
 if(floor!=null&&floor>=y){
  const separation=clamp((floor-y)/110,0,1);
  c.save();c.translate(x+5,floor+1);c.scale(a.factor*(1-.45*separation),.22);
  glow(0,0,58,i?'#140d49ca':'#3c210abe');c.restore();
  if(a.on)ellipse(x,y+1,(i?24:32)*a.factor,4,i?'#20124aa6':'#3915098c')
 }
 if(a.moving&&a.on&&!reduced){
  for(let j=0;j<4;j++){
   const u=(age*2.7+j*.25)%1;
   c.globalAlpha=(1-u)*.68;
   ellipse(x-a.dir*(22+u*48),y-3-u*(i?20:10)-j*2,4-2*u,i?2.7:1.7,i?'#b69bff':'#ffd97b')
  }
  c.globalAlpha=1
 }
 let size=i?114*a.factor:121,h=size-(reduced?0:a.land*58);
 c.save();c.translate(x,y+bob);c.scale(a.dir,1);
 c.shadowColor=i?'#8edaff48':'#542c1350';c.shadowOffsetY=3*scale*ratio;c.shadowBlur=7*scale*ratio;
 c.drawImage(art[names[i]],frame%4*288,Math.floor(frame/4)*288,288,288,-size*.5,-h*(i?.905:.85),size,h);
 c.restore();
 if(!duo&&active===i){
  let yy=y-103*a.factor+(reduced?0:Math.sin(clock*3)*2);
  if(mirrors.some(m=>m.i===i&&nearby(m)))return;
  if(!L.room||room.solved||!devices(i).some(u=>Math.abs(u-x)<46)){
   line(x-8,yy-7,x,yy-1,'#41233e',7);line(x,yy-1,x+8,yy-7,'#41233e',7);
   line(x-8,yy-7,x,yy-1,i?'#dfbcff':'#fff2a3',4);line(x,yy-1,x+8,yy-7,i?'#dfbcff':'#fff2a3',4)
  }
 }
}
function scene(i){
 c.save();c.translate(0,i*half);c.beginPath();c.rect(0,0,W,half);c.clip();
 let sw=1672,sh=468,z=Math.max(W/sw,half/sh);
 c.drawImage(L.room?art.garden:level>=5?art.palace:art.bg,0,i?472:0,sw,sh,(W-sw*z)/2,(half-sh*z)/2,sw*z,sh*z);
 if(i){c.fillStyle=grad(half*.68,half*.32,'#160f3900','#140c40b8');c.fillRect(0,half*.68,W,half*.32)}
 c.translate(0,base);c.scale(scale,scale);
 const a=actors[i],offset=(view>last(i)[1]?(view-last(i)[1])*.5:0)-a.cam;
 c.translate(offset,0);c.lineJoin='round';c.lineCap='round';
 for(let k=0;k<39;k++){
  let x=(k*231.49+Math.sin(clock+k)*9)%view-offset,y=(k*141.6+clock*7)%338;
  ellipse(x,y,1+k%3*.47,1+k%3*.47,i?'#b3faffb3':'#fffddcb3')
 }
 for(const b of links)if(b.i!==i)bridge(b);
 for(const s of L.land[i])ground(i,s);
 for(const f of ferries)if(f.i===i)ferryArt(f);
 if(L.room===15&&!room.solved){
  // The corner seals occupy the same places as the exits until the maze opens.
  glow(exit(i),foot(i,exit(i))-55,80,i?'#ad8aff70':'#ffe48c94')
 }else gate(i);
 if(L.room)gardenArt(i);
 for(const b of links)if(b.i===i&&!b.reflect)plate(b);
 for(const m of mirrors)if(m.i===i)mirrorArt(m);
 if(i===1)for(const b of blocks)obstruction(b);
 if(L.pair)plate({i,x:L.pair[i],y:last(i)[2],seal:true,on:paired||onSeal(i)});
 for(const s of stars)if(i===s.i&&!s.got)star(s.x,s.y+(reduced?0:Math.sin(clock*3+s.x)*4),19);
 hero(a);
 if(L.room)gardenTop(i);
 if(!reduced)for(let j=0;j<9;j++){
  const p=(age*.052+j*.241)%1,x=(view*((j*.379+age*.015)%1))-offset+9*Math.sin(age+j),y=320*p;
  c.save();c.translate(x,y);c.rotate(j+age*.7);c.globalAlpha=.48*Math.sin(p*PI);
  ellipse(0,0,4.4,1.9,i?'#8ef4f9':L.room?'#ffe6b2':'#e0ff94');c.restore()
 }
 c.fillStyle=grad(0,333,...(i?['#120e442b','#494bad06','#529eff0c']:['#ffe59b2d','#ffdb8206','#70401712']));
 c.fillRect(-offset,0,view,333);
 for(const d of dust)if(d.i===i){
  c.globalAlpha=clamp(d.t*3,0,1);ellipse(d.x,d.y,3,3,d.color)
 }
 c.globalAlpha=1;
 // Mark a missed pressure plate when its owner walks past it.
 let next=links.find(b=>!b.locked);
 let target=next?(next.i===i&&!next.on?next.x:null):L.pair&&!paired&&!onSeal(i)?L.pair[i]:null;
 if(lens&&!lens.locked)target=i?null:lens.x;
 if(target!==null&&target+offset<0){
  const x=32-offset,y=162;
  ellipse(x,y,23,23,'#241342');
  let col=next?(i?'#eeaaff':'#ffd751'):'#81ffea';
  path([[x-15,y],[x-3,y-11],[x-3,y-5],[x+11,y-5],[x+11,y+5],[x-3,y+5],[x-3,y+11]],col)
 }
 c.restore()
}
function draw(){
 c.setTransform(ratio,0,0,ratio,0,0);scene(0);scene(1);
 c.fillStyle='#231638';c.fillRect(0,half-2,W,4);
 c.fillStyle='#ffc76c';c.fillRect(0,half-2,W,1);
 c.fillStyle='#ca89ff';c.fillRect(0,half+1,W,1)
 if(L.room&&!room.solved)gardenBar();
}
function loop(ts){
 if(blocked||!ready||mode==='story'||mode==='menu'||fromMenu)return;
 if(mode==='play')score();
 let delta=prev?clamp((ts-prev)*.001,0,.066):0;prev=ts;
 while(delta>0&&mode==='play'){let dt=Math.min(delta,1/120);step(dt);delta-=dt}
 draw();
 if(mode==='play')raf=requestAnimationFrame(loop)
}
function requestLoop(){
 if(ready&&!blocked){cancelAnimationFrame(raf);prev=0;raf=requestAnimationFrame(loop)}
}
function modal(kind,title,body,actions){
 resetInput();mode=kind;
 $('ui').hidden=true;$('overlay').hidden=false;$('heading').textContent=title;
 $('body').innerHTML=body;$('actions').replaceChildren();
 for(const [label,action] of actions){
  const btn=document.createElement('button');
  if(!$('actions').children.length)btn.className='primary';
  btn.textContent=label;btn.onclick=()=>{if(!blocked){unlock();action()}};$('actions').append(btn)
 }
}

function play(n){start(n);requestLoop()}
function homeText(){
 languageChanged();
 $('subtitle').textContent=T('Мосты теней','Shadow Bridges');
 $('solo').lastElementChild.textContent=T('Один игрок','One player');
 $('duo').lastElementChild.textContent=T('Два игрока','Two players');
 $('language').textContent=ru?'EN':'RU';
 $('story').querySelector('span').textContent=T('История','Story');
 $('prologue').setAttribute('aria-label',T('Как разлучили Тико и Суми','How Tiko and Sumi were separated'));
 $('language').setAttribute('aria-label',T('Switch to English','Переключить на русский'));
 $('map').textContent=T('Уровень ','Level ')+(selected+1)+' / '+levels.length+'　★ '+progress.best.reduce((a,b)=>a+b,0)+' / '+totalStars+'　⌄'
}
function menu(){
 resetInput();mode='menu';fromMenu=false;cancelAnimationFrame(raf);
 $('ui').hidden=true;$('overlay').hidden=true;
 $('home').hidden=false;$('loading').hidden=true;
 for(const id of ['language','map','modes','story'])$(id).hidden=false;
 homeText()
}
let seenStory=false,storyStartsGame=false;
function closeStory(){
 if(mode!=='story'||blocked)return;
 const film=$('prologue');
 film.pause();$('cinema').hidden=true;
 if(storyStartsGame){play(selected);labels()}else menu()
}
function runStory(){
 const film=$('prologue');
 if(film.ended||film.error){closeStory();return}
 film.play().catch(err=>{
  if(mode==='story'&&!blocked&&err.name!=='AbortError')closeStory()
 })
}
function showStory(beforeGame){
 if(mode!=='menu'||blocked)return;
 seenStory=true;storyStartsGame=beforeGame;mode='story';resetInput();
 $('home').hidden=true;$('cinema').hidden=false;
 $('skip').textContent=beforeGame?T('Пропустить  ›','Skip  ›'):T('В меню  ›','Menu  ›');
 if(!art.bg.parentNode){art.bg.alt='';$('cinema').prepend(art.bg)}
 const film=$('prologue');
 if(!film.src||film.error)film.src='story.mp4';
 else film.currentTime=0;
 mute(enabled);runStory()
}
function choose(two){
 if(blocked||mode!=='menu')return;
 duo=two;unlock();
 if(!seenStory&&!selected&&!progress.open&&!reduced){showStory(true);return}
 sound(duo?[392,523,784]:[523,784]);play(selected);labels()
}
function resume(){
 if(fromMenu){menu();return}
 $('overlay').hidden=true;$('ui').hidden=false;mode='play';requestLoop()
}
function select(){
 fromMenu=mode==='menu';
 if(fromMenu)for(const id of ['language','map','modes'])$(id).hidden=true;
 modal('select',T('Выбери уровень','Choose a level'),'<div class="choices"></div>',[[T('Назад','Back'),resume]]);
 levels.forEach((_,i)=>{
  const btn=document.createElement('button'),count=progress.best[i];
  btn.innerHTML=(i+1)+'<small>'+('★'.repeat(count)+'☆'.repeat(3-count))+'</small>';
  if(i>=10)btn.title=plots[i-10][ru?0:1];
  if(i===selected)btn.className='primary';
  btn.disabled=!localDemo&&i>progress.open;btn.onclick=()=>{
   if(blocked)return;
   if(fromMenu){selected=i;menu()}else play(i)
  };
  $('body').firstChild.append(btn)
 })
}
function pause(){
 modal('pause',T('Пауза','Paused'),
 (L.room?plots[L.room-11][ru?2:3]:mirrors.length?T('У зеркала нажми S за Тико или ↓ за Суми. Можно коснуться зеркала.','At a mirror use S for Tiko or ↓ for Sumi, or tap the mirror.')+
 (lens?T(' Бирюзовый свет уменьшает Суми, оранжевый увеличивает.',' Teal shrinks Sumi. Orange makes her grow.'):''):
 T('Стой на плите, пока друг переходит. Две бирюзовые плиты нужно нажать вместе.','Hold the plate while your friend crosses. Press both turquoise plates together.'))+
 '<br><br>'+(touchScreen?
 T('Тико сверху, Суми снизу. Держи ← или →, отпусти для остановки. ↑ прыжок.','Tiko above, Sumi below. Hold ← or → to move, release to stop. ↑ jumps.')+
 (duo?T(' Играйте одновременно.',' Play at the same time.'):T(' На плите герой сменится сам. Вручную — ⇄.',' Plates switch heroes automatically. Tap ⇄ to switch manually.')):
 (duo?T('Тико · A D W　 Суми · ← → ↑','Tiko · A D W　 Sumi · ← → ↑'):T('← →  Ходьба　 ↑  Прыжок　 ⇄  Смена героя','← →  Move　 ↑  Jump　 ⇄  Switch'))+
 '<br>'+(!duo&&!L.room?T('На плите герой сменится сам. Пробел — смена вручную.','Plates switch heroes automatically. Space switches manually.'):T('Нажми на путь или на звезду.','Click a path or a star.'))),
 [[T('Продолжить','Resume'),resume],[T('Заново','Restart'),()=>play(level)],[T('Уровни','Levels'),select],[T('Главное меню','Main menu'),menu],
 [T('Музыка ','Music ')+(music?'✓':'–'),()=>{music=!music;if(musicBus)musicBus.gain.setTargetAtTime(+music,audio.currentTime,.03);pause()}],
 [T('Звуки ','Effects ')+(effects?'✓':'–'),()=>{effects=!effects;pause()}],
 ['RU / EN',()=>{ru=!ru;storeSetting(keyName+'.lang',ru?'ru':'en');labels();pause()}]])
}
function finish(){
 let count=stars.filter(s=>s.got).length,final=level===levels.length-1;
 selected=final?0:level+1;
 progress.open=Math.max(progress.open,Math.min(level+1,levels.length-1));
 progress.best[level]=Math.max(progress.best[level],count);
 if(final)progress.finished=true;
 save();sound([523,659,784,1047,1318],.45);
 modal('won',final?T('Все уровни пройдены!','All levels complete!'):T('Уровень пройден!','Level complete!'),
 '<div class="result">'+'★'.repeat(count)+'☆'.repeat(3-count)+'</div>'+
 (final?T('Всего звёзд ','Total stars ')+progress.best.reduce((s,x)=>s+x,0)+' / '+totalStars:T('Тико и Суми снова вместе!','Tiko and Sumi reunited!')),
 [[final?T('С начала','Play again'):T('Дальше','Next'),()=>play(selected)],[T('Повторить','Retry'),()=>play(level)],[T('Главное меню','Main menu'),menu]])
}
function labels(){
 languageChanged();
 const ruLabels=['Уровни','Пауза','Влево','Вправо','Сменить героя','Прыжок'];
 ['level','pause','left','right','swap','jump'].forEach((id,j)=>{
  let msg=T(ruLabels[j],['Levels','Pause','Left','Right','Switch','Jump'][j]);
  for(let i=0;i<2;i++){
   let el=$(id+(i?'2':''));
   if(!el)continue;
   el.title=(duo&&j>1&&id!=='swap'?who(i)+' · ':'')+msg;el.setAttribute('aria-label',el.title)
  }
 });
 $('level').querySelector('span').textContent=T('Уровень ','Level ')+(level+1);hud()
}
function press(key,id){
 if(blocked||mode!=='play'||inputs.has(key)||$(id).disabled)return;
 unlock();
 if(id==='swap'){swap();return}
 const a=actors[duo?+id.endsWith('2'):active];
 inputs.set(key,id);$(id).classList.add('down');
 if(id.startsWith('jump'))a.buffer=.15;
 else stopPath(a)
}
function release(key){
 if(typeof key==='number'&&actors)for(const a of actors)if(a.pointer===key)stopPath(a);
 const id=inputs.get(key);
 if(id){inputs.delete(key);if(!Array.from(inputs.values()).includes(id))$(id).classList.remove('down')}
}
function capture(e){
 release(e.pointerId);
 if(e.currentTarget.hasPointerCapture(e.pointerId)||!e.isTrusted)return;
 e.currentTarget.setPointerCapture(e.pointerId)
}
function controls(){
 $('story').onclick=()=>showStory(false);
 $('skip').onclick=closeStory;
 $('prologue').onended=$('prologue').onerror=closeStory;
 $('hint').onclick=()=>{
  if(blocked||mode!=='play')return;
  if(L.room)gardenHelp();
  else if($('hint').classList.contains('switch'))swap()
 };
 $('level').onclick=()=>{if(!blocked)select()};$('pause').onclick=()=>{if(!blocked)pause()};
 $('language').onclick=()=>{if(!blocked){ru=!ru;storeSetting(keyName+'.lang',ru?'ru':'en');homeText()}};
 $('solo').onclick=()=>choose(false);$('duo').onclick=()=>choose(true);
 $('map').onclick=()=>{if(!blocked)select()};
 for(const [id,key] of [['left','←'],['right','→'],['jump','↑']]){
  let clone=$(id).cloneNode(true);clone.id=id+'2';
  clone.querySelector('kbd').textContent=key;footer.append(clone)
 }
 for(const btn of footer.children){
  const id=btn.id;
  btn.onpointerdown=e=>{
   if(blocked||e.button!==0)return;
   e.preventDefault();capture(e);press(e.pointerId,id)
  };
  btn.onclick=e=>{if(!e.detail&&!e.pointerType){press('click',id);release('click')}}
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])
  window.addEventListener(event,e=>release(e.pointerId),true);
 window.addEventListener('pointermove',e=>{if(!e.buttons)release(e.pointerId)},true);
 window.addEventListener('blur',resetInput);
 window.addEventListener('pagehide',resetInput);
 canvas.onpointerdown=e=>{
  if(blocked||mode!=='play'||e.button!==0)return;
  unlock();
  let i=+(e.clientY>half),a=actors[i];if(a.done)return;
  let x=e.clientX/scale+a.cam-Math.max(0,(view-last(i)[1])/2);
  let y=(e.clientY-i*half-base)/scale;
  if(L.room===15&&!room.solved&&Math.abs(e.clientY-half)<clamp(half*.13,32,52)*.58&&Math.abs(e.clientX-W/2)<Math.min(W*.43,198)){gardenUse(active);return}
  if(!duo&&active!==i)swap(i);
  stopPath(a);
  if(e.pointerType!=='mouse'){
   capture(e);
   a.pointer=e.pointerId
  }
  if(L.room&&!room.solved&&gardenTap(a,x,y))return;
  const m=mirrors.find(m=>m.i===i&&!m.locked&&Math.abs(m.x-x)<70&&Math.abs(y-m.y+89)<105);
  if(m){
   if(nearby(m)){a.target=null;turnMirror(m)}
   else{a.target=m.x;a.turn=m}
   return
  }
  const f=ferries.find(f=>f.i===i&&x>f.left[1]&&x<f.right[0]);
  if(f){a.target=a.x>=f.right[0]?f.left[1]-48:f.right[0]+48;return}
  let aim=stars.find(s=>s.high&&!s.got&&s.i===i&&Math.hypot(x-s.x,y-s.y)<Math.max(32,21/scale));
  a.aim=aim||null;
  if(aim){a.target=aim.x;return}
  const pad=[...links.filter(b=>b.i===i&&!b.locked).map(b=>b.x),...(L.pair&&!paired?[L.pair[i]]:[])].find(v=>Math.abs(x-v)<40);
  if(pad!==undefined){a.target=pad;return}
  if(Math.abs(x-a.x)<32){a.buffer=.14;return}
  a.target=clamp(x,34,last(i)[1]-44)
 };
 const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'jump',ArrowUp:'jump',Space:'swap',KeyE:'swap'};
 window.addEventListener('keydown',e=>{
  if(blocked||e.altKey||e.metaKey||e.ctrlKey)return;
  if(mode==='story'){
   if(!e.repeat&&['Escape','Space','Enter'].includes(e.code))closeStory();
   return
  }
  if(e.code==='Enter'&&e.target===$('hint')){$('hint').click();return}
  if(mode==='menu'){
   if(e.repeat)return;
   if(e.code==='Digit1'||(e.code==='Enter'&&e.target.tagName!=='BUTTON'))choose(false);
   if(e.code==='Digit2')choose(true);
   return
  }
  if(e.code==='Escape'||e.code==='KeyP'){
   if(!e.repeat){if(mode==='play')pause();else if(mode==='won')menu();else resume()}
   return
  }
  if(mode!=='play'){
   if(e.code==='Enter'&&!e.repeat&&e.target.tagName!=='BUTTON')$('actions').firstChild.click();
   return
  }
  if(e.code==='KeyR'&&!e.repeat)play(level);
  if(e.code==='KeyS'||e.code==='ArrowDown'){
   e.preventDefault();
   const i=duo?+(e.code==='ArrowDown'):active;
   if(!e.repeat){unlock();if(L.room)gardenUse(i);else turnMirror(mirrors.find(m=>m.i===i&&nearby(m)))}
   return
  }
  let id=keys[e.code];
  if(duo&&id==='swap')return;
  if(id){
   if(duo&&e.code.startsWith('Arrow'))id+='2';
   e.preventDefault();if(!e.repeat)press(e.code,id)
  }
 });
 window.addEventListener('keyup',e=>release(e.code));
 window.addEventListener('resize',()=>{if(!blocked&&actors){layout();requestLoop()}});
}
function suspend(){
 blocked=true;cancelAnimationFrame(raf);resetInput();mute(enabled);
 if(mode==='story')$('prologue').pause();
 document.body.inert=true
}
function wake(){
 blocked=false;document.body.inert=false;mute(enabled);
 if(mode==='story'){runStory();return}
 if(!ready){showProgress();if(loaded)launch()}else if(actors){layout();requestLoop()}
}
let loaded=false,completed=0,total=0;
function showProgress(){
 if(blocked)return;
 const percent=Math.round(completed/total*100);
 $('fill').style.width=percent+'%';$('track').setAttribute('aria-valuenow',percent);
 $('loadingText').textContent=T('Загрузка…','Loading…');
 $('subtitle').textContent=T('Мосты теней','Shadow Bridges')
}
function launch(){
 if(ready||blocked)return;
 selected=progress.finished?0:progress.open;
 controls();ready=true;menu()
}
async function init(){
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else wake()});
 window.addEventListener('pageshow',()=>{if(blocked&&!document.hidden)wake()});
 const files=['bg','palace','garden','ground','doors',...names];
 total=files.length+3;showProgress();
 const preview=new Promise(resolve=>setTimeout(resolve,720));
 const tasks=[restore(),document.fonts.load('900 18px Nunito').catch(report),$('cover').decode().catch(()=> $('cover').decode()),...files.map(async name=>{
  let img=art[name]=new Image();img.src=name+'.webp';await img.decode();
  if(names.includes(name))art[name]=stageLight(img,name==='Sumi')
 })];
 await Promise.all(tasks.map(t=>t.then(()=>{completed++;showProgress()})));
 await preview;loaded=true;if(!blocked)launch()
}
init().catch(()=>{$('loadingText').textContent=T('Не удалось загрузить игру','Unable to load game')})
})();

