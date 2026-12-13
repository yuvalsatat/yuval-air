/* Yuval Air · Yuval's gym · rhythm workout */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const cv=$('gcv'),over=$('gOver');const ctx=cv.getContext('2d');
const W=180;let H=320;const buf=document.createElement('canvas');const b=buf.getContext('2d');
let bg=null,scale=1;const LS=window.YA.LS;const SND=window.YA_SND;

const WORKOUTS=[
 {id:'squat',name:'סקוואטים',bpm:84,down:'squatDown',up:'squatUp',tip:'ירידה על כל דונאט. גב ישר, עקבים על הרצפה.'},
 {id:'jacks',name:'ג׳אמפינג ג׳קס',bpm:108,down:'jackOut',up:'jackIn',tip:'פתיחה על כל דונאט. קליל, על קצות האצבעות.'},
 {id:'press',name:'לחיצת כתפיים',bpm:76,down:'pressUp',up:'pressDown',tip:'משקולות למעלה על כל דונאט. בטן אסופה.'}
];
const SETS=3,SET_SEC=12,REST_SEC=4,LEAD=1.5;
const SHOUT_SET=['יפה! ככה עושים את זה בסיאטל','נשימה, מים, ממשיכים','את בקצב יותר טוב ממני ואני לא אוהב את זה','הסט הבא על חשבון הדונאט הוורוד','מושלם. אני מתחיל לדאוג לשיא שלי','עוד סט אחד ואני מזמין לך דונאט'];
const SHOUT_GO=['יאללה, איתי!','קצב! אני סופר בשבילך','שלוש, שתיים, אחת, עכשיו!'];
const SHOUT_PERF=['פרפקט!','בול בקצב!','מכונה!','יפה!'];

function resize(){const r=cv.getBoundingClientRect();if(!r.width)return;const dpr=Math.min(3,window.devicePixelRatio||1);cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);H=Math.max(280,Math.round(W*r.height/r.width));buf.width=W;buf.height=H;scale=cv.width/W;bg=makeBg()}
function makeBg(){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 g.fillStyle='#16242f';g.fillRect(0,0,W,H);
 // big window with Seattle skyline + rain
 const wy=14,wh=Math.round(H*0.32);g.fillStyle='#4d6a86';g.fillRect(10,wy,W-20,wh);const sk=g.createLinearGradient(0,wy,0,wy+wh);sk.addColorStop(0,'#8aa6c2');sk.addColorStop(1,'#c9d6e2');g.fillStyle=sk;g.fillRect(12,wy+2,W-24,wh-4);
 g.fillStyle='#5b7088';const base=wy+wh-2;[[16,14],[28,22],[40,16],[52,30],[66,18],[78,26],[120,20],[132,34],[146,16],[156,24]].forEach(([x,h])=>g.fillRect(x,base-h,10,h));
 // tower with a saucer top (city landmark silhouette)
 g.fillRect(98,base-46,3,46);g.fillRect(92,base-50,15,3);g.fillRect(95,base-53,9,3);g.fillRect(99,base-60,1,7);g.fillRect(94,base-30,11,1);
 g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<40;i++){const x=12+Math.random()*(W-24),y=wy+2+Math.random()*(wh-8);g.fillRect(x,y,1,3)}
 g.fillStyle='#2c3e4f';g.fillRect(W/2-1,wy,2,wh);g.fillRect(10,wy+wh/2,W-20,1);
 // wall sign
 g.fillStyle='#d71e2b';g.fillRect(W/2-26,wy+wh+6,52,10);g.fillStyle='#fff';g.font='bold 7px Roboto';g.textAlign='center';g.fillText('YUVAL GYM',W/2,wy+wh+14);
 // rack
 g.fillStyle='#0d161e';g.fillRect(6,H*0.52,6,H*0.3);g.fillRect(W-12,H*0.52,6,H*0.3);
 for(let i=0;i<3;i++){g.fillStyle='#2b3440';g.fillRect(W-22,H*0.56+i*14,14,4);g.fillStyle='#111';g.fillRect(W-24,H*0.55+i*14,3,6);g.fillRect(W-9,H*0.55+i*14,3,6)}
 // pull up bar (he trains calisthenics)
 g.fillStyle='#55606d';g.fillRect(14,H*0.47,40,2);g.fillRect(14,H*0.47,2,10);g.fillRect(52,H*0.47,2,10);
 // floor mats
 const fy=Math.round(H*0.78);g.fillStyle='#0b1218';g.fillRect(0,fy,W,H-fy);for(let x=0;x<W;x+=30){g.fillStyle='#111b24';g.fillRect(x,fy,29,H-fy)}
 g.fillStyle='#d71e2b';g.fillRect(0,fy,W,1);
 return c}

let state='menu',wk=null,t0=0,now=0,notes=[],idx=0,judg=[],shout='',shoutT=0,jPose='idle',jPoseT=0,raf=0,running=false,stats=null,lastBeatSched=-1,flash=0,flashTxt='',flashCol='#fff',pausedAt=0,doneAll=LS.get('gymDone',{});
function clock(){return performance.now()/1000}
function beatsFor(w){const sp=60/w.bpm;const out=[];let tt=LEAD+3*sp;for(let s=0;s<SETS;s++){const start=tt;const n=Math.floor(SET_SEC/sp);for(let i=0;i<n;i++)out.push({t:start+i*sp,set:s,hit:null});tt=start+n*sp+REST_SEC}return{notes:out,end:tt-REST_SEC+1.2}}

function start(w){wk=w;const bb=beatsFor(w);notes=bb.notes;stats={perfect:0,ok:0,early:0,late:0,miss:0,end:bb.end};idx=0;t0=clock();state='play';over.classList.remove('on');shoutSay(SHOUT_GO[Math.random()*SHOUT_GO.length|0],2.2);lastBeatSched=-1;startLoop();window.YA_track('gym_start','gym',w.name)}
function shoutSay(s,d){shout=s;shoutT=d||2.6}
function curT(){return (state==='paused'?pausedAt:clock())-t0}

function onTap(){if(state!=='play')return;now=curT();let best=null,bd=9;for(const n of notes){if(n.hit)continue;const d=now-n.t;if(Math.abs(d)<Math.abs(bd)){bd=d;best=n}if(n.t>now+0.5)break}
 if(!best||Math.abs(bd)>0.3){return}
 const a=Math.abs(bd);if(a<=0.09){best.hit='perfect';stats.perfect++;flashSet('מושלם','#7fe0a8');SND.tone(1318,.07,'triangle',.07);if(Math.random()<.22)shoutSay(SHOUT_PERF[Math.random()*SHOUT_PERF.length|0],1.1)}
 else{best.hit=bd<0?'early':'late';stats.ok++;stats[best.hit]++;flashSet(bd<0?'מוקדם':'מאוחר','#ffd970');SND.tone(880,.06,'triangle',.05)}
 jPose=wk.down;jPoseT=60/wk.bpm*0.5}
function flashSet(t,c){flash=.45;flashTxt=t;flashCol=c}

function step(){now=curT();
 for(const n of notes){if(!n.hit&&now-n.t>0.3){n.hit='miss';stats.miss++;flashSet('פספוס','#ff6b74')}}
 // schedule metronome clicks (audio clock) a little ahead
 if(SND.ctx&&!SND.muted){for(let i=0;i<notes.length;i++){const n=notes[i];if(i<=lastBeatSched)continue;const ahead=n.t-now;if(ahead<0.15&&ahead>-0.02){SND.tone(i%4===0?150:120,.09,'sine',.18,Math.max(0,ahead),60);SND.tone(2400,.02,'square',.015,Math.max(0,ahead)+.0);lastBeatSched=i}else if(ahead>=0.15)break}}
 // rests: shout between sets
 const curSet=(notes.find(n=>n.t>now)||{set:-1}).set;
 if(curSet!==step.lastSet){if(step.lastSet!=null&&curSet>step.lastSet&&curSet>=0){shoutSay(SHOUT_SET[(curSet+Math.random()*3|0)%SHOUT_SET.length],3.2);SND.tone(660,.2,'sine',.05)}step.lastSet=curSet}
 if(now>stats.end&&state==='play')finish();
}
function yuPose(){if(!wk)return'idle';const sp=60/wk.bpm;const nn=notes.find(n=>n.t>now-sp*0.5);if(!nn)return'idle';const d=now-nn.t;const inSet=notes.some(n=>Math.abs(n.t-now)<sp*1.1);if(!inSet)return'idle';return (d>-0.06&&d<sp*0.45)?wk.down:wk.up}

function draw(dt){if(!bg)return;b.imageSmoothingEnabled=false;b.drawImage(bg,0,0);
 const fy=Math.round(H*0.78);
 // characters (2x)
 b.save();b.translate(14,fy-80+2);b.scale(2,2);if(state==='done'){SPR.yuvalHand(b,0,-4+Math.round(Math.sin(performance.now()/250)),{outfit:'gym'})}else SPR.yuval(b,0,0,{pose:state==='play'?yuPose():'idle',outfit:'gym',t:now});b.restore();
 if(jPoseT>0){jPoseT-=dt;if(jPoseT<=0)jPose=wk?wk.up:'idle'}
 b.save();b.translate(W-14-48,fy-80+2);b.scale(2,2);SPR.jess(b,0,0,{pose:state==='done'?'cheer':(state==='play'?jPose:'idle'),outfit:'gym',t:now});b.restore();
 // lane
 const lx=W/2,ringY=Math.round(H*0.86),topY=Math.round(H*0.36);
 if(state==='play'||state==='paused'){
  b.fillStyle='rgba(255,255,255,.06)';b.fillRect(lx-9,topY,18,ringY-topY+10);
  const ap=1.4;for(const n of notes){if(n.hit&&n.hit!=='miss')continue;const d=n.t-now;if(d>ap||d<-0.3)continue;const y=Math.round(ringY-(ringY-topY)*(d/ap));const x=lx;
   b.fillStyle=n.hit==='miss'?'rgba(120,120,140,.5)':'#c9843f';b.fillRect(x-5,y-3,10,7);b.fillStyle=n.hit==='miss'?'rgba(160,160,170,.5)':(n.set===1?'#ff7eb6':'#7a4a2a');b.fillRect(x-5,y-4,10,4);b.fillStyle='#16242f';b.fillRect(x-1,y-2,2,2)}
  const near=notes.some(n=>!n.hit&&Math.abs(n.t-now)<0.09);
  b.strokeStyle=near?'#7fe0a8':'rgba(255,255,255,.7)';b.lineWidth=1;b.beginPath();b.arc(lx,ringY,8.5,0,7);b.stroke();
 }
 // blit
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(buf,0,0,W,H,0,0,W*scale,H*scale);
 const u=scale;ctx.textBaseline='middle';ctx.direction='rtl';
 if(shoutT>0&&shout){shoutT-=dt;ctx.font=`700 ${7.2*u}px Assistant, Arial`;const tw=ctx.measureText(shout).width;const bx=8*u,by=H*0.42*u,bw=Math.min(W*u-16*u,tw+14*u),bh=14*u;
  ctx.fillStyle='rgba(255,255,255,.95)';ctx.beginPath();ctx.roundRect(bx,by,bw,bh,6*u);ctx.fill();ctx.beginPath();ctx.moveTo(bx+14*u,by+bh);ctx.lineTo(bx+20*u,by+bh+6*u);ctx.lineTo(bx+24*u,by+bh);ctx.fill();
  ctx.fillStyle='#0b1f45';ctx.textAlign='center';ctx.fillText(shout,bx+bw/2,by+bh/2+.5*u)}
 if(state==='play'||state==='paused'){
  const tot=notes.length,done=notes.filter(n=>n.hit).length;const setN=Math.min(SETS,((notes.find(n=>n.t>now)||{set:SETS-1}).set)+1);
  ctx.fillStyle='rgba(3,6,13,.55)';ctx.beginPath();ctx.roundRect(4*u,4*u,W*u-8*u,15*u,7*u);ctx.fill();
  ctx.font=`700 ${7.5*u}px Assistant, Arial`;ctx.fillStyle='#fff';ctx.textAlign='right';ctx.fillText(wk.name,(W-10)*u,11.5*u);
  ctx.textAlign='left';ctx.fillStyle='#cfe0ff';ctx.fillText(`סט ${setN}/${SETS}`,10*u,11.5*u);
  ctx.textAlign='center';ctx.fillStyle='#7fe0a8';ctx.font=`700 ${7*u}px Roboto, Arial`;ctx.direction='ltr';ctx.fillText(`${stats.perfect+stats.ok} reps`,W/2*u,11.5*u);ctx.direction='rtl';
  // progress
  ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(10*u,21*u,(W-20)*u,2*u);ctx.fillStyle='#d71e2b';ctx.fillRect(10*u,21*u,(W-20)*u*Math.min(1,done/tot),2*u);
  if(flash>0){flash-=dt;ctx.globalAlpha=Math.min(1,flash*3);ctx.font=`800 ${10*u}px Assistant, Arial`;ctx.fillStyle=flashCol;ctx.textAlign='center';ctx.fillText(flashTxt,W/2*u,H*0.76*u);ctx.globalAlpha=1}
  const first=notes[0];if(first&&now<first.t){const c=Math.ceil((first.t-now)/(60/wk.bpm));if(c<=3&&c>=1){ctx.font=`800 ${34*u}px Roboto`;ctx.fillStyle='#fff';ctx.textAlign='center';ctx.direction='ltr';ctx.fillText(String(c),W/2*u,H*0.6*u)}}
  if(first&&now<first.t){ctx.font=`600 ${6.5*u}px Assistant, Arial`;ctx.fillStyle='#cfe0ff';ctx.textAlign='center';ctx.direction='rtl';ctx.fillText(wk.tip,W/2*u,H*0.7*u)}
 }
}
let last=0;
function loop(t){if(!running)return;const dt=last?Math.min(.1,(t-last)/1000):0;last=t;if(state==='play')step();draw(dt);raf=requestAnimationFrame(loop)}
function startLoop(){if(running)return;running=true;last=0;raf=requestAnimationFrame(loop)}
function stopLoop(){running=false;cancelAnimationFrame(raf)}

function menu(){state='menu';over.classList.add('on');
 const caught=LS.get('lastCaught',null);
 over.innerHTML=`<div style="font:700 11px Roboto;letter-spacing:2.5px;color:#7fe0ff">YUVAL GYM · SEATTLE</div><h3>אימון של החיים</h3>
 <p>יובל משמאל, את מימין. נוגעים במסך בדיוק כשהדונאט נכנס לעיגול.</p>
 ${WORKOUTS.map((w,i)=>`<button class="wk" type="button" data-w="${i}"><span class="wn">${i+1}</span><span><b>${w.name}</b><span>3 סטים · 45 שניות</span></span><span class="md">${doneAll[w.id]?medalSvg(doneAll[w.id]):''}</span></button>`).join('')}
 <p style="font-size:12.5px">${caught!=null?`במשחק האחרון אכלת ${caught} דונאטס. הגיע הזמן לשרוף כמה.`:'עוד לא אכלת דונאטס? אפשר להתחיל גם בלי.'}</p>`;
 over.querySelectorAll('[data-w]').forEach(bn=>bn.onclick=()=>{SND.init();start(WORKOUTS[+bn.dataset.w])});
}
function medalSvg(m){const c=m==='זהב'?'#ffd970':m==='כסף'?'#d9e1ee':'#d58a4a';return `<svg viewBox="0 0 24 24" style="width:24px;height:24px"><path d="M8 2h3l1 6-3 1zM16 2h-3l-1 6 3 1z" fill="#d71e2b"/><circle cx="12" cy="15" r="7" fill="${c}"/><circle cx="12" cy="15" r="4.5" fill="none" stroke="rgba(0,0,0,.25)"/></svg>`}
function finish(){state='done';const total=notes.length,reps=stats.perfect+stats.ok;const acc=Math.round(((stats.perfect+stats.ok*0.6)/total)*100);const medal=acc>=85?'זהב':acc>=65?'כסף':'ארד';
 const prev=doneAll[wk.id];const rank={'ארד':1,'כסף':2,'זהב':3};if(!prev||rank[medal]>rank[prev]){doneAll[wk.id]=medal;LS.set('gymDone',doneAll)}
 const caught=LS.get('lastCaught',null);let burn=null;if(caught!=null&&caught>0){const prevBurn=LS.get('burned',0);burn=Math.min(caught,prevBurn+Math.max(1,Math.round(reps*acc/100/6)));LS.set('burned',burn)}
 window.YA_track('gym_workout','gym',wk.name,{workout:wk.name,reps,perfect:stats.perfect,early:stats.early,late:stats.late,missed:stats.miss,accuracy:acc,medal,burned:burn,ofDonuts:caught});
 SND.tone(523,.15,'triangle',.08);SND.tone(659,.15,'triangle',.08,.15);SND.tone(784,.35,'triangle',.08,.3);
 const line=acc>=85?'הקברניט עושה עמידת ידיים לכבודך. ככה זה אצלו.':acc>=65?'אימון טוב. הדייל מביא מים, את מביאה קצב.':'הקצב יגיע. גם יובל התחיל פעם עם סקוואט אחד.';
 over.classList.add('on');over.style.background='rgba(3,6,13,.62)';
 over.innerHTML=`<div style="font:700 11px Roboto;letter-spacing:2.5px;color:#7fe0ff">WORKOUT COMPLETE</div><div style="display:flex;align-items:center;gap:10px;justify-content:center">${medalSvg(medal).replace('width:24px;height:24px','width:54px;height:54px')}<h3>מדליית ${medal}</h3></div>
 <div class="stats"><span>חזרות <b class="en">${reps}</b></span><span>דיוק <b class="en">${acc}%</b></span><span>מושלם <b class="en">${stats.perfect}</b></span><span>מאוחר <b class="en">${stats.late}</b></span></div>
 <p style="color:#ffd970;font-weight:700">${burn!=null?`שרפת ${burn} מתוך ${caught} הדונאטס שאכלת`:'עוד לא אכלת דונאטס. מעולה, ככה יש מקום לאכול אחרי.'}</p><p>${line}</p>
 <div class="row2"><button class="btn" id="gAgain" type="button">אימון נוסף</button><a class="btn ghost" href="#/donuts">לדונאטס</a></div>`;
 $('gAgain').onclick=()=>{over.style.background='';menu()};
}
function pause(){if(state!=='play')return;pausedAt=clock();state='paused';over.classList.add('on');over.innerHTML=`<h3>הפסקת מים</h3><p>יובל מחכה. הוא לא סופר. טוב, קצת.</p><button class="btn" id="gRes" type="button">להמשיך</button><button class="btn ghost" id="gQuit" type="button" style="max-width:280px">לבחור אימון אחר</button>`;
 $('gRes').onclick=()=>{t0+=clock()-pausedAt;state='play';over.classList.remove('on');last=0};$('gQuit').onclick=()=>menu()}
cv.addEventListener('pointerdown',e=>{e.preventDefault();onTap()});
window.addEventListener('keydown',e=>{if(window.YA.current()!=='gym')return;if(e.key===' '||e.key==='Enter'){e.preventDefault();onTap()}});
$('gPause').addEventListener('click',()=>{if(state==='play')pause();else if(state==='paused')$('gRes').click()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pause()});
window.addEventListener('resize',()=>{if(window.YA.current()==='gym')resize()});
window.YA_hooks.gym={enter(){requestAnimationFrame(()=>{resize();startLoop();if(state==='play')pause();else if(state!=='paused'&&state!=='done'){over.style.background='';menu()}})},leave(){if(state==='play')pause();stopLoop()}};
window.YA_gym={get:()=>({state,now:curT(),next:(notes.find(n=>!n.hit&&n.t>curT()-0.05)||{}).t,stats}),tap:onTap};
if(window.YA.current()==='gym')window.YA_hooks.gym.enter();
})();
