/* Yuval Air · "Donuts, no apologies" · original catch game */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const cv=$('dcv'),over=$('dOver');const ctx=cv.getContext('2d');
const W=180;let H=320;
const buf=document.createElement('canvas');const b=buf.getContext('2d');
let bg=null;let scale=1,dpr=1,ox=0,oy=0;
const LS=window.YA.LS;const SND=window.YA_SND;
const RECORD=window.YA.CAPTAIN_RECORD;

function resize(){const r=cv.getBoundingClientRect();if(!r.width)return;dpr=Math.min(3,window.devicePixelRatio||1);cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);H=Math.max(260,Math.round(W*r.height/r.width));buf.width=W;buf.height=H;scale=cv.width/W;bg=makeBg();if(P)P.y=H-8}

function makeBg(){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0b1430');gr.addColorStop(1,'#060a18');g.fillStyle=gr;g.fillRect(0,0,W,H);
 // ceiling light strip
 g.fillStyle='#1a2a52';g.fillRect(0,0,W,16);for(let x=4;x<W;x+=14){g.fillStyle='rgba(255,210,140,.55)';g.fillRect(x,12,8,2)}
 // aisle perspective
 const vx=W/2,vy=30;
 g.fillStyle='#132048';g.beginPath();g.moveTo(vx-8,vy);g.lineTo(vx+8,vy);g.lineTo(W*0.86,H);g.lineTo(W*0.14,H);g.fill();
 g.fillStyle='#7a1621';g.beginPath();g.moveTo(vx-2,vy);g.lineTo(vx+2,vy);g.lineTo(W*0.56,H);g.lineTo(W*0.44,H);g.fill();
 for(let i=0;i<14;i++){const t=i/14,y=vy+(H-vy)*t*t;g.fillStyle='rgba(255,255,255,.03)';g.fillRect(0,y,W,1)}
 // seat rows both sides
 for(let i=0;i<8;i++){const t=(i+1)/8,y=vy+(H-vy)*t*t*0.98,s=3+t*30;const lx=vx-12-t*W*0.38,rx=vx+12+t*W*0.38;
  for(const [x,dir] of [[lx,-1],[rx,1]]){g.fillStyle='#1f3f86';g.fillRect(Math.round(x-(dir<0?s:0)),Math.round(y-s*1.2),Math.round(s),Math.round(s*1.25));g.fillStyle='#e8ecf6';g.fillRect(Math.round(x-(dir<0?s:0)+s*.15),Math.round(y-s*1.2),Math.round(s*.7),Math.max(1,Math.round(s*.22)));g.fillStyle='#0d1d42';g.fillRect(Math.round(x-(dir<0?s:0)),Math.round(y+s*.05),Math.round(s),Math.max(1,Math.round(s*.12)))}}
 // windows strip
 for(let i=0;i<6;i++){const t=(i+1)/7,y=vy+(H-vy)*t*t*0.7;g.fillStyle='rgba(120,170,255,.25)';g.fillRect(1,Math.round(y-6-t*10),2,Math.round(4+t*8));g.fillRect(W-3,Math.round(y-6-t*10),2,Math.round(4+t*8))}
 g.fillStyle='#050912';g.fillRect(0,H-6,W,6);
 return c}

/* ---------- state ---------- */
let state='title',T=0,left=60,score=0,caught=0,pinkN=0,missN=0,hitN=0,combo=0,maxCombo=0,sufgDone=false,sufgCaught=false,sufgAt=30,spawnT=0,stun=0,shake=0,catchFlash=0;
let items=[],parts=[],texts=[];
const P={x:W/2,y:312,tx:W/2,pose:'idle',run:0};
const trolley={x:W/2,v:28,t:0};
let last=0,acc=0,raf=0,running=false;
const STEP=1/120;

function reset(){T=0;left=60;score=0;caught=0;pinkN=0;missN=0;hitN=0;combo=0;maxCombo=0;sufgDone=false;sufgCaught=false;sufgAt=18+Math.random()*26;spawnT=.6;stun=0;shake=0;items=[];parts=[];texts=[];P.x=P.tx=W/2;P.y=H-8;trolley.x=W/2}
function diff(){return Math.min(1,T/55)}
function spawn(){const d=diff();const r=Math.random();let kind='donut';
 if(!sufgDone&&T>=sufgAt){kind='sufg';sufgDone=true}
 else if(r<0.1+d*0.16)kind='bell';else if(r<0.36+d*0.06)kind='pink';
 const x=trolley.x+(Math.random()*16-8);
 const it={kind,x,y:48,vx:(Math.random()*2-1)*(14+d*18),vy:-(18+Math.random()*16),g:70+d*80,r:kind==='sufg'?7:5,rot:0,vr:(Math.random()*2-1)*4};
 if(kind==='sufg'){it.g=38;it.vy=-30;it.vx*=.5}
 if(kind==='bell'){it.g+=20}
 items.push(it);SND.tone(kind==='bell'?260:560+Math.random()*80,.05,'triangle',.03)}

function catchZone(){return{x0:P.x-13,x1:P.x+13,y0:P.y-44,y1:P.y-20}}
function burst(x,y,cols,n,sp){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=(sp||40)*(.4+Math.random());parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-20,life:.5+Math.random()*.4,c:cols[i%cols.length]})}}
function floatText(x,y,txt,col,big){texts.push({x,y,txt,col,life:.9,big})}

function step(dt){
 if(state!=='play')return;
 T+=dt;left=Math.max(0,60-T);
 // trolley
 trolley.t+=dt;trolley.x+=trolley.v*(1+diff()*1.4)*dt;if(trolley.x<26||trolley.x>W-26){trolley.v*=-1;trolley.x=Math.max(26,Math.min(W-26,trolley.x))}
 if(Math.random()<dt*0.6)trolley.v*=-1;
 // spawn
 spawnT-=dt;if(spawnT<=0){spawn();const d=diff();spawnT=Math.max(.34,.95-d*.6)*(0.75+Math.random()*.5)}
 // player
 if(stun>0){stun-=dt}
 const dx=P.tx-P.x;P.x+=dx*Math.min(1,dt*30);P.x=Math.max(12,Math.min(W-12,P.x));P.run+=Math.abs(dx)*dt;
 P.pose=stun>0?'sad':catchFlash>0?'catch':Math.abs(dx)>1.2?((P.run*0.5|0)%2?'run0':'run1'):'idle';
 catchFlash=Math.max(0,catchFlash-dt);
 // items
 const z=catchZone();
 for(const it of items){it.vy+=it.g*dt;it.x+=it.vx*dt;it.y+=it.vy*dt;it.rot+=it.vr*dt;if(it.x<6||it.x>W-6){it.vx*=-1;it.x=Math.max(6,Math.min(W-6,it.x))}
  if(!it.dead&&it.vy>0&&it.x>z.x0&&it.x<z.x1&&it.y>z.y0&&it.y<z.y1){it.dead=true;onCatch(it)}
  if(!it.dead&&it.y>H-10){it.dead=true;onFloor(it)}}
 items=items.filter(i=>!i.dead);
 for(const p of parts){p.vy+=160*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);
 for(const t of texts){t.y-=18*dt;t.life-=dt}texts=texts.filter(t=>t.life>0);
 shake=Math.max(0,shake-dt*20);
 if(left<=0)end();
}
function mult(){return Math.min(4,1+Math.floor(combo/5))}
function onCatch(it){
 if(it.kind==='bell'){combo=0;stun=.7;shake=6;score=Math.max(0,score-2);hitN++;burst(it.x,it.y,['#c9d2e6','#555c6b'],10,50);floatText(it.x,it.y-6,'-2','#ff6b74');SND.tone(140,.25,'square',.08,0,70);SND.noise(.2,.15);if(navigator.vibrate)navigator.vibrate(60);return}
 if(stun>0){/* still catches while dizzy? no */}
 combo++;maxCombo=Math.max(maxCombo,combo);const m=mult();caught++;catchFlash=.18;
 let pts=1,cols=['#e2a55c','#7a4a2a','#fff'];
 if(it.kind==='pink'){pts=3;pinkN++;cols=['#ff7eb6','#e2a55c','#fff']}
 if(it.kind==='sufg'){pts=10;sufgCaught=true;cols=['#f6e9d8','#c41a35','#e2a55c'];floatText(W/2,H*.4,'הוברחה בהצלחה!','#ffd970',true);shake=3;SND.tone(784,.15,'triangle',.1);SND.tone(1046,.15,'triangle',.1,.1);SND.tone(1568,.3,'triangle',.1,.2)}
 score+=pts*m;burst(it.x,it.y,cols,it.kind==='sufg'?24:9,it.kind==='sufg'?70:40);floatText(it.x,it.y-8,'+'+(pts*m),it.kind==='pink'?'#ff9cc6':'#ffd970');
 SND.tone(660+Math.min(12,combo)*40,.08,'triangle',.08);
 if(combo>0&&combo%5===0){floatText(P.x,P.y-56,'קומבו x'+m,'#7fe0ff',true);SND.tone(1320,.12,'sine',.06,.06)}
}
function onFloor(it){
 if(it.kind==='bell'){burst(it.x,H-10,['#555c6b'],5,25);SND.tone(90,.12,'square',.05);return}
 combo=0;missN++;shake=Math.max(shake,2.5);burst(it.x,H-10,it.kind==='pink'?['#ff7eb6','#e2a55c']:['#e2a55c','#7a4a2a'],12,35);SND.noise(.12,.08);
}

/* ---------- drawing ---------- */
function drawDonut(g,it){const x=Math.round(it.x),y=Math.round(it.y);
 if(it.kind==='bell'){g.save();g.translate(x,y);g.rotate(it.rot);g.fillStyle='#8892a8';g.fillRect(-5,-1,10,2);g.fillStyle='#2a2f3a';g.fillRect(-7,-4,3,8);g.fillRect(4,-4,3,8);g.fillStyle='#4a5162';g.fillRect(-7,-4,1,8);g.fillRect(4,-4,1,8);g.restore();return}
 if(it.kind==='sufg'){const pul=1+Math.sin(T*10)*.08;g.save();g.translate(x,y);g.scale(pul,pul);g.fillStyle='rgba(255,217,112,.25)';g.beginPath();g.arc(0,0,11,0,7);g.fill();g.fillStyle='#c9843f';g.fillRect(-7,-3,14,8);g.fillRect(-6,-4,12,10);g.fillStyle='#e2a55c';g.fillRect(-6,-4,12,7);g.fillStyle='#f6e9d8';g.fillRect(-5,-4,10,3);g.fillStyle='#c41a35';g.fillRect(-1,-7,3,3);g.fillStyle='#fff';if((T*8|0)%2){g.fillRect(-9,-8,1,1);g.fillRect(8,-5,1,1)}else{g.fillRect(9,-9,1,1);g.fillRect(-8,4,1,1)}g.restore();return}
 g.fillStyle='#c9843f';g.fillRect(x-5,y-3,10,7);g.fillRect(x-4,y-4,8,9);
 g.fillStyle=it.kind==='pink'?'#ff7eb6':'#7a4a2a';g.fillRect(x-5,y-4,10,4);g.fillRect(x-4,y-5,8,1);
 g.fillStyle='#060a18';g.fillRect(x-1,y-2,2,2);
 if(it.kind==='pink'){g.fillStyle='#fff';g.fillRect(x-3,y-4,1,1);g.fillStyle='#7fe0ff';g.fillRect(x+2,y-3,1,1);g.fillStyle='#ffe066';g.fillRect(x-2,y-1,1,1)}
}
function drawTrolley(g){const x=Math.round(trolley.x),y=34;
 SPR.yuval(g,x-12,y-14,{pose:'idle',outfit:'crew'});
 g.fillStyle='#c8d1e3';g.fillRect(x-14,y+6,28,22);g.fillStyle='#9aa5bd';g.fillRect(x-14,y+12,28,1);g.fillRect(x-14,y+19,28,1);g.fillStyle='#d71e2b';g.fillRect(x-14,y+6,28,3);
 g.fillStyle='#e2a55c';g.fillRect(x-10,y+3,6,3);g.fillStyle='#ff7eb6';g.fillRect(x-2,y+2,6,4);g.fillStyle='#e2a55c';g.fillRect(x+6,y+3,5,3);
 g.fillStyle='#222';g.fillRect(x-12,y+28,3,2);g.fillRect(x+9,y+28,3,2)}
function draw(){
 if(!bg)return;b.imageSmoothingEnabled=false;b.drawImage(bg,0,0);
 drawTrolley(b);
 for(const it of items)drawDonut(b,it);
 // shadow
 b.fillStyle='rgba(0,0,0,.35)';b.fillRect(Math.round(P.x-9),Math.round(P.y),18,2);
 SPR.jess(b,Math.round(P.x-12),Math.round(P.y-38),{pose:P.pose,t:T});
 if(stun>0){b.fillStyle='#ffd970';const a=T*10;for(let i=0;i<3;i++){b.fillRect(Math.round(P.x+Math.cos(a+i*2.1)*8),Math.round(P.y-42+Math.sin(a+i*2.1)*2),2,2)}}
 for(const p of parts){b.fillStyle=p.c;b.fillRect(Math.round(p.x),Math.round(p.y),2,2)}
 // blit
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.fillStyle='#05070d';ctx.fillRect(0,0,cv.width,cv.height);
 const sx=shake?(Math.random()*2-1)*shake*scale*.5:0,sy=shake?(Math.random()*2-1)*shake*scale*.5:0;
 ctx.drawImage(buf,0,0,W,H,sx,sy,W*scale,H*scale);
 // HUD (crisp)
 const u=scale;ctx.textBaseline='middle';
 for(const t of texts){ctx.globalAlpha=Math.min(1,t.life*2);ctx.font=`800 ${t.big?9*u:7*u}px Assistant, Roboto, Arial`;ctx.textAlign='center';ctx.direction=/[\u0590-\u05FF]/.test(t.txt)?'rtl':'ltr';ctx.lineWidth=2.2*u/2;ctx.strokeStyle='rgba(0,0,0,.7)';ctx.strokeText(t.txt,t.x*u,t.y*u);ctx.fillStyle=t.col;ctx.fillText(t.txt,t.x*u,t.y*u)}ctx.globalAlpha=1;
 if(state==='play'||state==='paused'){
  ctx.fillStyle='rgba(3,6,13,.55)';ctx.beginPath();ctx.roundRect(3*u,3*u,W*u-6*u,17*u,8*u);ctx.fill();
  ctx.font=`700 ${8*u}px Roboto, Arial`;ctx.fillStyle='#fff';ctx.direction='ltr';ctx.textAlign='right';ctx.fillText(String(score),(W-10)*u,11.5*u);
  ctx.textAlign='left';ctx.fillStyle=left<10?'#ff6b74':'#cfe0ff';ctx.fillText('0:'+String(Math.ceil(left)).padStart(2,'0'),10*u,11.5*u);
  ctx.textAlign='center';ctx.direction='rtl';ctx.fillStyle=mult()>1?'#7fe0ff':'#8d9cc0';ctx.font=`700 ${7*u}px Assistant, Arial`;ctx.fillText(caught+' דונאטס'+(mult()>1?' · קומבו x'+mult():''),W/2*u,11.5*u);
 }
}
function loop(t){if(!running)return;const dt=last?Math.min(.1,(t-last)/1000):0;last=t;acc+=dt;while(acc>=STEP){step(STEP);acc-=STEP}draw();raf=requestAnimationFrame(loop)}
function startLoop(){if(running)return;running=true;last=0;acc=0;raf=requestAnimationFrame(loop)}
function stopLoop(){running=false;cancelAnimationFrame(raf)}

/* ---------- screens ---------- */
function best(){return LS.get('best',0)}
function title(){state='title';over.classList.add('on');
 over.innerHTML=`<div style="font:700 11px Roboto;letter-spacing:2.5px;color:#ff9cc6">YUVAL AIR ARCADE</div><h3>דונאטס בלי להתנצל</h3>
 <p>עגלת הדונאטס עוברת במעבר. גוררים עם האגודל ותופסים.</p>
 <div class="stats"><span>דונאט <b class="en">1</b></span><span style="color:#ff9cc6">ורוד <b class="en">3</b></span><span style="color:#ffd970">סופגניה מוברחת <b class="en">10</b></span><span>משקולת: להתחמק</span></div>
 <p style="font-size:13.5px">שיא הקברניט: <b class="en">${RECORD}</b>${best()?` · השיא שלך: <b class="en">${best()}</b>`:''}</p>
 <button class="btn" id="dStart" type="button">להתחיל</button>`;
 $('dStart').onclick=()=>{SND.init();go()};draw()}
function go(){reset();resize();state='play';over.classList.remove('on');startLoop();window.YA_track('donut_start','donuts','')}
function pause(){if(state!=='play')return;state='paused';over.classList.add('on');over.innerHTML=`<h3>הפסקה</h3><p>העגלה מחכה. הדונאטס לא.</p><button class="btn" id="dRes" type="button">להמשיך</button><button class="btn ghost" id="dQuit" type="button" style="max-width:280px">לצאת לתפריט</button>`;$('dRes').onclick=()=>{state='play';over.classList.remove('on');last=0};$('dQuit').onclick=()=>{title()}}
function end(){state='over';const prevBest=best();const nb=score>prevBest;if(nb)LS.set('best',score);LS.set('lastCaught',caught);
 const beat=score>RECORD;const firstBeat=beat&&!LS.get('beatRecord',false);if(beat)LS.set('beatRecord',true);
 window.YA_track('donut_round','donuts',score,{score,caught,pink:pinkN,sufganiya:sufgCaught,missed:missN,dumbbells:hitN,maxCombo,best:Math.max(score,prevBest),beatCaptain:beat});
 if(firstBeat)window.YA_track('record_beat','donuts',score,{score,captain:RECORD});
 SND.tone(523,.15,'triangle',.08);SND.tone(659,.15,'triangle',.08,.15);SND.tone(784,.3,'triangle',.08,.3);
 over.classList.add('on');
 const line=score===0?'הדונאטס ניצחו הפעם. הם לא יתנצלו.':score<RECORD*0.5?'התחלה טובה. העגלה עוד תחזור.':score<=RECORD?'קרוב לשיא של הקברניט. הוא כבר מזיע.':'הקברניט הודח מהטבלה.';
 over.innerHTML=`<div style="font:700 11px Roboto;letter-spacing:2.5px;color:#8d9cc0">GAME OVER</div><div class="big">${score}</div><p>${line}</p>
 <div class="stats"><span>נתפסו <b class="en">${caught}</b></span><span>קומבו <b class="en">${maxCombo}</b></span><span>שיא אישי <b class="en">${Math.max(score,prevBest)}</b></span><span>שיא הקברניט <b class="en">${RECORD}</b></span></div>
 <button class="btn" id="dAgain" type="button">עוד סיבוב</button>${LS.get('beatRecord',false)?`<a class="btn ghost" href="#/gym" style="max-width:280px">לחדר הכושר</a>`:''}`;
 $('dAgain').onclick=()=>go();
 if(score===13||score===12)setTimeout(()=>window.YA_egg('ya1312',window.YA_ya1312),600);
 if(firstBeat)setTimeout(celebrate,500);
}
function celebrate(){window.YA_confetti(120);SND.tone(523,.2,'square',.06);SND.tone(659,.2,'square',.06,.18);SND.tone(784,.2,'square',.06,.36);SND.tone(1046,.5,'square',.06,.54);
 const cvs=SPR.canvas(SPR.jess,24,40,4,{pose:'cheer'});
 const m=window.YA_modal(`<div class="mk en">NEW RECORD</div><div id="celJ"></div><h3>שברת את השיא של הקברניט!</h3><p>${score} מול ${RECORD}. הקברניט מבקש להודיע שזה לא נחשב כי הוא היה עסוק בלהטיס.</p><h3 style="color:#ffd970">עכשיו את חייבת לו אימון</h3><a class="btn gold" href="#/gym" data-close>לחדר הכושר</a><button class="btn ghost" data-close>אחר כך</button>`,'gold');m.querySelector('#celJ').appendChild(cvs)}

/* ---------- input ---------- */
let drag=null;
cv.addEventListener('pointerdown',e=>{if(state!=='play')return;const r=cv.getBoundingClientRect();drag={fx:e.clientX,px:P.tx,w:r.width};cv.setPointerCapture(e.pointerId);e.preventDefault()});
cv.addEventListener('pointermove',e=>{if(!drag)return;P.tx=Math.max(12,Math.min(W-12,drag.px+(e.clientX-drag.fx)*W/drag.w*1.25))});
const endDrag=()=>{drag=null};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
window.addEventListener('keydown',e=>{if(state!=='play')return;if(e.key==='ArrowLeft')P.tx=Math.max(12,P.tx-18);if(e.key==='ArrowRight')P.tx=Math.min(W-12,P.tx+18);if(e.key===' '||e.key==='p')pause()});
$('dPause').addEventListener('click',()=>{if(state==='play')pause();else if(state==='paused'){state='play';over.classList.remove('on');last=0}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pause()});
window.addEventListener('resize',()=>{if(window.YA.current()==='donuts'){resize();draw()}});

window.YA_hooks.donuts={enter(){requestAnimationFrame(()=>{resize();startLoop();if(state==='play')pause();else if(state!=='over'&&state!=='paused')title();})},leave(){if(state==='play')pause();stopLoop()}};
// test hook (used only by the automated check)
window.YA_donut={get:()=>({state,score,caught,left,T,items:items.length,P:{x:P.x,tx:P.tx},H}),setTx:x=>{P.tx=x},nearest:()=>{const z=items.filter(i=>i.kind!=='bell'&&i.vy>-5).sort((a,b)=>b.y-a.y)[0];const bell=items.filter(i=>i.kind==='bell'&&i.y>H*0.55)[0];return{t:z?z.x:null,bell:bell?bell.x:null}}};
if(window.YA.current()==='donuts')window.YA_hooks.donuts.enter();
})();
