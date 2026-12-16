const g=$('c').getContext('2d'),ink='#161123',cream='#fff5d8',colors=['#fa604e','#f5ba40','#47d3bb','#a088ff','#fa80b3'],pick=a=>a[Math.floor(Math.random()*a.length)];
let band,beat=0;
function shuffle(){band=Array.from({length:4},()=>[pick(colors),pick(['#b7714e','#ffba82','#fdd1ac','#854a38']),pick([ink,'#6f3022','#f6af4c','#ee4d62']),Math.floor(Math.random()*5)]);band[pick([0,1,3])][3]=4}shuffle()
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function oval(x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()}
function path(p,c,w=0){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);if(w){g.lineJoin=g.lineCap='round';g.lineWidth=w;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}}
function word(x,y,s,z,c){g.textAlign='center';g.fillStyle=c;g.font='900 '+z+'px sans-serif';g.fillText(s,x,y)}
let lastHit,average,previous,intervals,hit,moves,fast,phase,stamp;
function resetTempo(){
 lastHit=-Infinity;average=previous=hit=phase=stamp=beat=0;
 intervals=[];moves=[];fast=false;
}
resetTempo();
function pulse(t){
 let gap=t-lastHit;
 if(gap<.24)return;
 if(gap>.95)intervals=[];
 else intervals.push(gap);
 if(intervals.length>7)intervals.shift();
 lastHit=t;
 const period=intervals.slice().sort((a,b)=>a-b)[Math.floor(intervals.length/2)];
 fast=intervals.length>=4&&period<=(fast?.49:.45)&&intervals.filter(x=>Math.abs(x-period)<.085).length>=3;
 if(fast){
   const order=[0,3,1,3,0,1],id=order[hit%6],flip=hit%4===0;
   if(!moves[id]||moves[id].end<t){
     moves[id]={start:t,end:t+(flip?.69:.41),flip};
   }
   hit++;
 }
}
function dance(t,live){
 if(!live)return;
 const dt=Math.max(0,Math.min(.08,t-stamp));stamp=t;
 if(react){
   const volume=Native.energy()/128,low=Native.low(),power=low+volume*6;
   beat=Math.max(beat*Math.exp(-dt*5),volume);
   if(power>2&&power>average*1.32&&power>previous*1.13)pulse(t);
   previous=power;average+=(power-average)*(1-Math.exp(-dt*4));
 }else{
   const speed=current&&/metal|punk|hard rock|techno|dance|drum.?n.?bass/i.test(current.t)?2.6:1.85;
   if(t-lastHit>=1/speed)pulse(t);
   beat=.24+.72*Math.exp(-8*(t-lastHit));
 }
 if(t-lastHit>.96)fast=false;
 phase+=dt*(fast?3.5:1.85)*Math.min(1,beat*4);
}
function musician(x,y,i,role,t,e){
let [shirt,skin,hair,h]=band[i],s=Math.sin(t*12+i)*e;g.save();const active=statusNow==='playing'&&$('mode').selectedIndex===0;
const kicking=active&&i===1&&fan;
const drum=role==='drum',move=active&&!kicking&&(!trick||trick.id!==i)&&moves[i];
const u=move?Math.min(1,Math.max(0,(t-move.start)/(move.end-move.start))):0;
const arc=4*u*(1-u),jump=arc*(move&&move.flip?96:62);
const stride=active?Math.sin(phase+i*.65):0;
const dx=kicking?fan.x-x:stride*(drum?12:i===1?38:46);
g.translate(x+dx,y);
oval(0,104,75-arc*25,12-arc*4,'#100d20');
g.translate(0,-jump);
const wild=active?stunt(i,t):0;
if(move&&move.flip&&u<1)g.rotate((i===3?-1:1)*Math.PI*2*u*u*(3-2*u));
for(let j of [-1,1]){
 if(kicking&&j===1){
   const k=kickPose(t);
   path([18,53,24+30*k,75-37*k,27+54*k,96-57*k,42+52*k,96-63*k],ink,22);
   path([42+52*k,92-63*k,42+52*k,101-63*k],cream,4);
   continue;
 }
 const foot=96-arc*24-(active&&!drum?Math.max(0,j*Math.cos(phase*2))*10:0);
 path([j*18,53,j*(22+arc*21),72,j*27,foot,j*42,foot],ink,22);
}
g.translate(0,-e*9);oval(0,31,44,55,ink);oval(0,30,39,48,shirt);path([-19,4,0,40,19,4],ink);
g.save();g.translate(0,-43);g.rotate(s*.17+wild*.72);
oval(0,0,60,57,ink);oval(0,0,55,52,skin);
if(h===4)locks(hair,Math.sin(t*7+i)*e*22+wild*43);
if(h===0)path([-58,13,-68,-37,-41,-34,-43,-72,-19,-54,5,-81,19,-49,55,-60,57,8,27,-26,-39,-18],hair);
if(h===1){oval(0,-36,58,28,hair);box(-57,-38,114,20,shirt);box(-58,-24,133,9,ink)}
if(h===2)for(let k=0;k<8;k++)oval(54*Math.cos(k*.55-.38),-49*Math.sin(k*.55-.38),21,22,hair);
if(h===3){path([-16,-42,-23,-89,0,-66,18,-92,19,-43],hair);oval(0,33,45,24,hair)}
for(let j of [-1,1]){oval(j*18,2,17,20,cream);oval(j*16,3,5,8,ink)}
if(i===0){box(-47,-9,94,8,ink);for(let j of [-1,1])oval(j*22,2,22,14,ink)}
oval(0,32,12,role==='mic'?4+e*10:4,ink);g.restore();
for(let j of [-1,1]){let end=role==='drum'?25+s*23*j:42+s*9;path([j*32,19,j*51,37,j*35,end],shirt,19);oval(j*35,end,11,11,skin);if(role==='drum')path([j*35,end,j*70,end-39],cream,5)}
if(role==='drum'){g.translate(-dx,e*9);oval(0,78,54,51,cream);oval(0,78,48,45,ink);word(0,89,'oli',33,shirt);for(let j of [-1,1]){box(j*68,31,4,70,cream);oval(j*68,30,29,6,'#ffd659')}}
if(role==='guitar'){g.rotate(s*.08);oval(-22,58,38,31,ink);oval(-22,58,34,27,cream);path([-20,58,81,8],ink,15);path([-20,58,81,8],'#cc8048',6);oval(80,8,14,8,cream);oval(-19,56+s*13,12,11,skin);oval(42,27,11,11,skin)}
if(role==='mic'){path([25,107,25,0,4,-9],'#a79ab8',5);oval(5,-9,12,10,ink);oval(25,15,12,12,skin)}
g.restore()}
function frame(ms){
let t=ms/1000,m=$('mode').selectedIndex,live=statusNow==='playing',dj=current&&/house|techno|dance|trance|electro/i.test(current.t)&&!current.r;
dance(t,live);
let e=beat,bg=g.createLinearGradient(0,0,0,410);bg.addColorStop(0,'#1c1738');bg.addColorStop(1,m?'#814234':dj?'#0c7379':'#863765');box(0,0,900,430,bg);
for(let i=0;i<5;i++){let x=i*188+75,b=x+155*Math.sin(t*.85+i);g.globalAlpha=.14+e*.18;path([x-9,15,x+9,15,b+142,375,b-142,375],colors[i]);g.globalAlpha=1;oval(x,14,18,8,cream)}
box(0,347,900,83,'#2c2039');box(0,371,900,5,'#c68675');
if(!m&&live){surprise(t);fanCue(t)}
if(!m){musician(570,216,2,'drum',t,e);musician(164,255,0,'guitar',t,e);musician(733,252,3,'guitar',t,e);musician(363,263,1,'mic',t,e)}
else{musician(335,231,1,m===2?'rest':'mic',t,m===2?0:e);musician(565,231,3,m===2?'rest':'desk',t,m===2?0:e);box(145,285,610,105,ink);for(let i=0;i<33;i++){let h=7+e*52*Math.abs(Math.sin(t*3+i));box(185+i*16,372-h,10,h,colors[i%5])}if(m===2)for(let x of [271,633]){oval(x+21,265,14,12,cream);oval(x+21,265,8,6,ink);box(x-20,244,40,41,cream)}}
if(!m&&live){crossing(t);crowdSurf(t)}
if(!m)for(let i=0;i<32;i++){let x=i*30,y=419+13*Math.sin(i*17+t*4)-e*10;if(i%4===0)path([x,y,x-13,y-44-e*19],ink,12);oval(x,y,22,26,ink);box(x-20,y,40,46,ink)}
marquee(t);
requestAnimationFrame(frame)}requestAnimationFrame(frame)
