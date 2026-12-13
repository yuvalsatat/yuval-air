/* Yuval Air · Seat 1A · in-flight entertainment */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const qs=(s,r)=>(r||document).querySelector(s);
const qsa=(s,r)=>Array.from((r||document).querySelectorAll(s));

/* ================= config ================= */
const ENDPOINT='https://script.google.com/macros/s/AKfycbwpac5Sm7c9q7q6Rvu8dLHtVKTLeF95hqXlO-YGqVuKa4G5XVPpPsoqflNnrwuzp1Zi/exec';
const BOOKING_URL='https://calendar.google.com/calendar/appointments/schedules/AcZssZ20guFQbLmlJgJGMYW8HTrWPeY8xY-aiEfDK_lkz-h9KOC6eDyecSu-KCoEtEzMygfsmQG64kRm';
const DEPART=Date.UTC(2026,11,4,9,30);   // 4.12.2026 11:30 Israel (UA85 TLV)
const ARRIVE=Date.UTC(2027,0,20,15,20);  // 20.1.2027 17:20 Israel (UA140 into TLV)
const KM=10864;
const CAPTAIN_RECORD=153;      // set after Yuval plays once
const FINAL_NOTE='';          // Yuval's own words for the golden card

/* ================= storage ================= */
const LS={get(k,d){try{const v=localStorage.getItem('ya_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('ya_'+k,JSON.stringify(v))}catch(e){}}};
const url=new URL(location.href);
if(url.searchParams.get('test')==='1'){LS.set('test',true)}
if(url.searchParams.get('test')==='0'){LS.set('test',false)}
if(url.searchParams.get('captain')==='1'){LS.set('nolog',true)}
if(url.searchParams.get('captain')==='0'){LS.set('nolog',false)}
const TEST=LS.get('test',false), NOLOG=LS.get('nolog',false);
const SID=(()=>{let s=sessionStorage.getItem('ya_sid');if(!s){s=(TEST?'TEST-':'')+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);sessionStorage.setItem('ya_sid',s)}return s})();
const DEVICE=(()=>{const u=navigator.userAgent;const m=/iPhone|iPad|Android|Mac|Windows/.exec(u);return (m?m[0]:'other')+' '+screen.width+'x'+screen.height})();

/* ================= saving (queue + retry) ================= */
function israelTime(d){return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(d||new Date()).replace(',','')}
let queue=LS.get('queue',[]);let flushing=false;
function track(ev,scr,value,details){
  if(NOLOG)return;
  const item={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),t:israelTime(),ts:Date.now(),ev,screen:scr||current||'',value:value==null?'':String(value).slice(0,1500),details:Object.assign({},details||{},TEST?{test:true}:{}),sid:SID,device:DEVICE,test:TEST};
  queue.push(item);if(queue.length>400)queue=queue.slice(-400);LS.set('queue',queue);flush();
}
async function flush(){
  if(flushing||!ENDPOINT||!queue.length)return;flushing=true;
  try{while(queue.length){const it=queue[0];
    await fetch(ENDPOINT,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(it),keepalive:true});
    queue.shift();LS.set('queue',queue)}}
  catch(e){}finally{flushing=false}
}
setInterval(flush,8000);window.addEventListener('online',flush);
window.YA_track=track;

/* time spent */
let activeSec=0,lastTick=Date.now();
setInterval(()=>{if(document.visibilityState==='visible'){const n=Date.now();activeSec+=Math.min(5,(n-lastTick)/1000);lastTick=n}else lastTick=Date.now()},1000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){track('time',current,Math.round(activeSec),{seconds:Math.round(activeSec)});flush()}else{lastTick=Date.now()}});

/* ================= sound (Web Audio, off until first tap) ================= */
const SND={ctx:null,muted:LS.get('muted',false),
 init(){if(this.ctx)return;try{this.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}},
 tone(f,d,type,vol,when,slide){if(this.muted||!this.ctx)return;const c=this.ctx,t=c.currentTime+(when||0);const o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.15,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.05)},
 noise(d,vol,when){if(this.muted||!this.ctx)return;const c=this.ctx,t=c.currentTime+(when||0);const b=c.createBuffer(1,c.sampleRate*d,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);const s=c.createBufferSource();s.buffer=b;const g=c.createGain();g.gain.value=vol||.2;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900;s.connect(f).connect(g).connect(c.destination);s.start(t)},
 chime(){this.tone(1046,.9,'sine',.16);this.tone(784,1.2,'sine',.14,.42)},
 tap(){this.tone(1400,.05,'triangle',.05)},
 ok(){this.tone(880,.12,'triangle',.1);this.tone(1320,.18,'triangle',.08,.08)},
 power(){this.tone(110,.9,'sine',.12,0,330);this.tone(660,.5,'sine',.05,.5)}
};
window.YA_SND=SND;
function setMute(m){SND.muted=m;LS.set('muted',m);$('mute').classList.toggle('off',m)}
setMute(SND.muted);
$('mute').addEventListener('click',()=>{SND.init();setMute(!SND.muted);if(!SND.muted)SND.ok()});
document.addEventListener('pointerdown',()=>{SND.init();if(SND.ctx&&SND.ctx.state==='suspended')SND.ctx.resume()},{passive:true});

/* ================= flight math ================= */
function prog(now){return Math.max(0,Math.min(1,((now||Date.now())-DEPART)/(ARRIVE-DEPART)))}
function left(now){const ms=Math.max(0,ARRIVE-(now||Date.now()));const d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60,s=Math.floor(ms/1e3)%60;return{d,h,m,s,ms}}
const p2=n=>String(n).padStart(2,'0');
const fmtLeft=l=>`${l.d} ימים · ${p2(l.h)}:${p2(l.m)}:${p2(l.s)}`;
const htmlLeft=l=>`<span class="tleft"><bdi>${l.d}</bdi><span class="u">ימים</span><bdi class="en">${p2(l.h)}:${p2(l.m)}:${p2(l.s)}</bdi></span>`;
const fmtKm=n=>Math.round(n).toLocaleString('en-US')+' km';
const clock=tz=>new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());
const ilHour=()=>+new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',hour:'2-digit',hour12:false}).format(new Date());
const ilHM=()=>clock('Asia/Jerusalem');
window.YA_left=left;window.YA_fmtLeft=fmtLeft;

/* ================= easter eggs ================= */
const EGGS={
 deleted:'ההודעה שנמחקה',wing:'עמידת ידיים על הכנף',suitcase:'הסופגניה במזוודה',vietnam:'וייטנאם',breakin:'ניסיון פריצה',film:'פיתוח פילם',git:'גם זה בגיט',ya1312:'טיסה YA 1312',safety:'כרטיס בטיחות',suitcaseSeat:'מזוודה במקום מושב',night:'משמרת לילה',golden:'הכרטיס המוזהב'};
const EGG_TOTAL=12;
let found=LS.get('eggs',{});
function eggCount(){return Object.keys(found).length}
function paintEggs(){$('eggN').textContent=eggCount()+'/'+EGG_TOTAL}
paintEggs();
function egg(id,show){
  const isNew=!found[id];
  if(isNew){found[id]=Date.now();LS.set('eggs',found);paintEggs();$('eggs').classList.remove('pop');void $('eggs').offsetWidth;$('eggs').classList.add('pop');track('egg',current,EGGS[id],{id,count:eggCount()});SND.tone(1568,.12,'triangle',.08);SND.tone(2093,.25,'triangle',.07,.1)}
  if(show)show(isNew);
  if(isNew&&id!=='golden'&&eggCount()>=EGG_TOTAL-1&&!found.golden){setTimeout(()=>egg('golden',goldenCard),2600)}
  return isNew;
}
$('eggs').addEventListener('click',()=>{
  const n=eggCount();const list=Object.keys(EGGS).map(k=>found[k]?`<div style="text-align:right;padding:4px 0">✓ ${EGGS[k]}</div>`:`<div style="text-align:right;padding:4px 0;color:#56688f">???</div>`).join('');
  modal(`<div class="mk">הפתעות</div><h3>נמצאו ${n} מתוך ${EGG_TOTAL}</h3><p>מסתתרות בכל המסך. נגיעות, לחיצות ארוכות, שעות מוזרות.</p><div style="font-size:14.5px;max-height:38vh;overflow:auto;margin-bottom:12px">${list}</div><button class="btn ghost" data-close>סגירה</button>`);
});
function goldenCard(){
  const note=FINAL_NOTE||'מצאת את כולן. עכשיו נשאר רק דבר אחד במסלול: לנחות. אני אאסוף אותך מהשדה.';
  confetti(90,['#ffd970','#fff4c9','#d99a1e']);
  modal(`<div class="mk en">GOLDEN TICKET</div><div class="mav">${SPR.portraitYuval(true)}</div><h3>כל ההפתעות נמצאו</h3><p style="font-size:17px;color:#fff3cf">${esc(note)}</p><div class="mk" style="margin:-4px 0 12px">הקברניט</div><button class="btn gold" data-close>סגירה</button>`,'gold');
}
window.YA_egg=egg;

/* long press helper */
function longPress(el,fn,ms){let t=null,sx=0,sy=0;el.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;t=setTimeout(()=>{t=null;fn(e)},ms||650)});const cancel=()=>{if(t){clearTimeout(t);t=null}};el.addEventListener('pointerup',cancel);el.addEventListener('pointerleave',cancel);el.addEventListener('pointercancel',cancel);el.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-sx,e.clientY-sy)>10)cancel()});el.addEventListener('contextmenu',e=>e.preventDefault())}
function multiTap(el,n,fn){let c=0,t=null;el.addEventListener('click',()=>{c++;clearTimeout(t);t=setTimeout(()=>c=0,900);if(c>=n){c=0;fn()}})}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}

/* ================= modal / announce / fx ================= */
function modal(html,cls){const m=$('modal'),c=$('mcard');c.className='mcard'+(cls?' '+cls:'');c.innerHTML=html;m.classList.add('on');m.setAttribute('aria-hidden','false');return c}
function closeModal(){$('modal').classList.remove('on');$('modal').setAttribute('aria-hidden','true')}
$('modal').addEventListener('click',e=>{if(e.target.classList.contains('mback')||e.target.closest('[data-close]'))closeModal()});
window.YA_modal=modal;window.YA_close=closeModal;
let annT=null;
function announce(txt,ms){$('annTxt').textContent=txt;$('announce').classList.add('on');clearTimeout(annT);annT=setTimeout(()=>$('announce').classList.remove('on'),ms||5200);SND.tone(988,.35,'sine',.06)}
window.YA_announce=announce;
function confetti(n,cols){const fx=$('fx');cols=cols||['#ff3b47','#ffd970','#6f9bff','#ff7eb6','#ffffff'];for(let i=0;i<n;i++){const d=document.createElement('div');d.className='confetti';d.style.left=Math.random()*100+'%';d.style.background=cols[i%cols.length];d.style.animationDuration=(1.8+Math.random()*1.8)+'s';d.style.animationDelay=(Math.random()*.6)+'s';d.style.transform=`rotate(${Math.random()*360}deg)`;fx.appendChild(d);setTimeout(()=>d.remove(),4500)}}
window.YA_confetti=confetti;

/* film develop on long press of any picture */
function bindFilm(el){longPress(el,()=>{const r=el.getBoundingClientRect();const cl=el.cloneNode(true);cl.classList.add('develop');cl.removeAttribute('id');Object.assign(cl.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:0});const tag=document.createElement('div');tag.className='devtag';tag.textContent='מפתחים פילם...';cl.appendChild(tag);document.body.appendChild(cl);setTimeout(()=>cl.remove(),2700);SND.noise(.6,.05);egg('film')},700)}

/* ================= router ================= */
let current='home';const views={};qsa('.view').forEach(v=>views[v.dataset.v]=v);
const hooks={};window.YA_hooks=hooks;
function route(){
  const r=(location.hash.replace(/^#\/?/,'')||'home').split('?')[0];const name=views[r]?r:'home';
  if(hooks[current]&&hooks[current].leave&&current!==name)hooks[current].leave();
  qsa('.view').forEach(v=>v.classList.toggle('on',v===views[name]));
  document.body.classList.toggle('ingame',name==='donuts'||name==='gym');
  const prev=current;current=name;views[name].scrollTop=0;
  if(hooks[name]&&hooks[name].enter)hooks[name].enter();
  if(prev!==name||!routed)track('screen',name,name);routed=true;
}
let routed=false;window.addEventListener('hashchange',route);

/* ================= boot ================= */
const loadLines=['מחמם את המסך...','טוען דונאטס... 3 נאכלו בדרך על ידי הצוות.','מיישר את המושב...','מכייל את המפה מעל האוקיינוס...'];
let li=0;const lt=setInterval(()=>{li=(li+1)%loadLines.length;$('bootLoad').textContent=loadLines[li]},900);
function bootDone(){clearInterval(lt);$('boot').classList.add('off');setTimeout(()=>$('boot').style.display='none',700);afterBoot()}
$('bootGo').addEventListener('click',()=>{SND.init();if(SND.ctx&&SND.ctx.state==='suspended')SND.ctx.resume();SND.power();setTimeout(()=>SND.chime(),300);bootDone()});
if(sessionStorage.getItem('ya_booted')){$('boot').style.display='none';clearInterval(lt);setTimeout(afterBoot,50)}
let afterBooted=false;
function afterBoot(){if(afterBooted)return;afterBooted=true;sessionStorage.setItem('ya_booted','1');
  setTimeout(()=>announce('מדבר הקברניט: ברוכה הבאה לטיסה YA 1312. נא להדק חגורות, צפויה טורבולנציה קלה של געגועים.',6500),1400);
  startAnnouncements();
}

/* first open + session */
const firstEver=!LS.get('seen',false);LS.set('seen',true);
track('open','home',firstEver?'first':'again',{first:firstEver,ref:document.referrer.slice(0,120),tz:Intl.DateTimeFormat().resolvedOptions().timeZone,lang:navigator.language,w:innerWidth,h:innerHeight,ilTime:ilHM()});

/* ================= captain announcements ================= */
const ANN=['מדבר הקברניט: אנחנו בגובה שיוט. מותר לשחרר חגורות, לא מותר לשחרר את הדונאטס.','מדבר הקברניט: בצד ימין של המטוס אפשר לראות את הים. בצד שמאל, את הסיבה שהטיסה הזאת לוקחת חודשיים.','מדבר הקברניט: עגלת הדונאטס תעבור במעבר בקרוב. לא צריך להתנצל.','מדבר הקברניט: תזכורת, הדייל זמין בכל רגע. הכפתור למטה, בפינה.','מדבר הקברניט: צוות הקבינה מבקש להודות לך שבחרת לטוס איתנו. לא שהייתה ברירה.','מדבר הקברניט: מזג האוויר בסיאטל, כרגיל, אפור. אבל יש פה דונאטס.'];
let ai=0;function startAnnouncements(){setInterval(()=>{if(document.visibilityState!=='visible'||current==='donuts'||current==='gym'||$('modal').classList.contains('on'))return;announce(ANN[ai%ANN.length]);ai++},52000)}

/* ================= home ================= */
function greet(){const h=ilHour();const g=h<5?'לילה טוב':h<12?'בוקר טוב':h<17?'צהריים טובים':h<21?'ערב טוב':'לילה טוב';$('greet').textContent=g+', ג׳סיקה'}
greet();
$('homeAv').innerHTML=SPR.portraitJess;bindFilm($('homeAv'));
const ICON={
 menu:`<svg viewBox="0 0 80 70"><circle cx="40" cy="38" r="26" fill="none" stroke="#f0c95a" stroke-width="2.5"/><circle cx="40" cy="38" r="18" fill="rgba(240,201,90,.1)" stroke="rgba(240,201,90,.5)"/><path d="M10 14v18a5 5 0 0 0 5 5v24M15 14v16M20 14v18a5 5 0 0 1-5 5" fill="none" stroke="#dfe7fb" stroke-width="2.4" stroke-linecap="round"/><path d="M66 14c-6 4-7 14-6 22h6v25" fill="none" stroke="#dfe7fb" stroke-width="2.4" stroke-linecap="round"/><circle cx="40" cy="38" r="9" fill="#e2a55c"/><circle cx="40" cy="38" r="3" fill="#0a1733"/><path d="M34 33l2 1M44 32l1 2M43 43l2-1" stroke="#ff7eb6" stroke-width="2" stroke-linecap="round"/></svg>`,
 movies:`<svg viewBox="0 0 80 70"><rect x="6" y="10" width="68" height="44" rx="6" fill="rgba(111,155,255,.12)" stroke="#8fb0ff" stroke-width="2.5"/><path d="M34 24v16l14-8z" fill="#fff"/><rect x="26" y="58" width="28" height="4" rx="2" fill="#8fb0ff"/><rect x="58" y="16" width="12" height="9" rx="2" fill="#d71e2b"/><path d="M61 16v-2a3 3 0 0 1 6 0v2" fill="none" stroke="#d71e2b" stroke-width="2"/></svg>`,
 seat:`<svg viewBox="0 0 80 70"><path d="M22 10c-4 0-6 3-6 7l4 30h22l6-6V17c0-4-2-7-6-7z" fill="#1f3f86" stroke="#8fb0ff" stroke-width="2"/><path d="M18 47h34l14 4v6H18z" fill="#2b56b0" stroke="#8fb0ff" stroke-width="2"/><path d="M58 30h12M64 24v12" stroke="#f0c95a" stroke-width="2.6" stroke-linecap="round"/><rect x="24" y="14" width="18" height="6" rx="3" fill="#dfe7fb" opacity=".7"/></svg>`,
 call:`<svg viewBox="0 0 80 70"><circle cx="40" cy="30" r="22" fill="rgba(255,196,90,.14)" stroke="#ffcf5a" stroke-width="2.5"/><circle cx="40" cy="24" r="6" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M29 42v-3a8 8 0 0 1 8-8h6a8 8 0 0 1 8 8v3" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M14 10l5 5M66 10l-5 5M40 2v5" stroke="#ffcf5a" stroke-width="2.4" stroke-linecap="round"/></svg>`,
 msg:`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5" stroke-linecap="round"/></svg>`
};
$('artMenu').innerHTML=ICON.menu;$('artMovies').innerHTML=ICON.movies;$('artSeat').innerHTML=ICON.seat;$('artCall').innerHTML=ICON.call;$('artMsg').innerHTML=ICON.msg;$('msgIcon').innerHTML=ICON.msg;
// tile art: pixel people
function tileArt(){
  const d=$('artDonut'),g=$('artGym');
  for(const [cv,draw] of [[d,(c,w,h)=>{c.fillStyle='#e2a55c';[[w*.18,14],[w*.75,10],[w*.6,34]].forEach(([x,y],i)=>{c.fillStyle='#c9843f';c.fillRect(x-5,y-3,10,7);c.fillStyle=i===1?'#ff7eb6':'#7a4a2a';c.fillRect(x-5,y-4,10,5);c.fillStyle='#1a0b1c';c.fillRect(x-1,y-2,2,2)});SPR.jess(c,w/2-12,h-42,{pose:'catch'})}],[g,(c,w,h)=>{c.fillStyle='#0d2a36';c.fillRect(0,h-6,w,6);SPR.yuval(c,w/2-30,h-44,{pose:'pressUp',outfit:'gym'});SPR.jess(c,w/2+6,h-44,{pose:'squatDown',outfit:'gym'})}]]){
    const r=cv.getBoundingClientRect();const sc=2;cv.width=Math.round(r.width/sc);cv.height=Math.round(r.height/sc);const c=cv.getContext('2d');c.imageSmoothingEnabled=false;draw(c,cv.width,cv.height)}
}
let mini=null;
function homeTick(){const l=left();$('hmLeft').innerHTML=htmlLeft(l);$('hmKm').textContent=fmtKm(KM*(1-prog()))}
hooks.home={enter(){greet();tileArt();if(!mini){mini=new Globe($('miniGlobe'),{small:true})}else mini.resize();mini.f=prog();mini.draw(0);homeTick()}};
multiTap($('build'),1,()=>egg('git',()=>modal(`<div class="mk en">BUILD 1312</div><h3>כן, גם זה בגיט.</h3><p>נבנה במיוחד, נוסעת אחת, מושב אחד.</p><button class="btn" data-close>יפה</button>`)));
longPress($('logo'),()=>egg('safety',()=>modal(`<div class="mk" style="color:#0b1f45">כרטיס בטיחות · YA 1312</div><h3>במקרה של ירידה בלחץ הסוכר</h3><div class="safety-art"><div><svg viewBox="0 0 60 60"><path d="M30 4v14" stroke="#0b1f45" stroke-width="2" stroke-dasharray="3 3"/><circle cx="30" cy="34" r="16" fill="#e2a55c"/><circle cx="30" cy="32" r="14" fill="#ff7eb6"/><circle cx="30" cy="33" r="5" fill="#fff"/></svg>מסכת דונאט תשתחרר מעלייך</div><div><svg viewBox="0 0 60 60"><circle cx="30" cy="20" r="8" fill="#eab48c"/><path d="M18 52c0-12 5-20 12-20s12 8 12 20z" fill="#b8285a"/><circle cx="46" cy="30" r="7" fill="#e2a55c"/><circle cx="46" cy="30" r="2.4" fill="#fff"/></svg>יש לחבוש את המסכה שלך לפני שעוזרים לקברניט</div></div><p>הדונאט נשאר אצלך גם אחרי הנחיתה.</p><button class="btn" data-close style="background:#0b1f45">הבנתי</button>`,'safety')),800);

/* ================= map ================= */
let globe=null,mapRAF=0,mapLast=0,planeTaps=0,planeT=null;
function mapTick(){const l=left(),f=prog();$('mLeft').innerHTML=htmlLeft(l);$('mKm').textContent=fmtKm(KM*(1-f));$('mKmDone').textContent=fmtKm(KM*f);$('mTlv').textContent=clock('Asia/Jerusalem');$('mSea').textContent=clock('America/Los_Angeles');$('mSpd').textContent=(KM/((ARRIVE-DEPART)/36e5)).toFixed(1)+' km/h';$('mAlt').textContent=(37950+Math.round(Math.sin(Date.now()/9000)*60)).toLocaleString('en-US')+' ft'}
function mapLoop(t){const dt=mapLast?Math.min(.05,(t-mapLast)/1000):0;mapLast=t;globe.f=prog();globe.draw(dt);mapRAF=requestAnimationFrame(mapLoop)}
let mapTimer=0;
hooks.map={enter(){if(!globe){globe=new Globe($('globe'),{onTap:onGlobeTap})}globe.resize();mapLast=0;cancelAnimationFrame(mapRAF);mapRAF=requestAnimationFrame(mapLoop);mapTick();clearInterval(mapTimer);mapTimer=setInterval(mapTick,1000);weather()},leave(){cancelAnimationFrame(mapRAF);clearInterval(mapTimer)}};
$('gRoute').addEventListener('click',()=>{globe.home();$('gRoute').classList.add('on');$('gPrev').classList.remove('on')});
$('gPrev').addEventListener('click',()=>{globe.goTo(118,28);$('gPrev').classList.add('on');$('gRoute').classList.remove('on');track('prev_flights','map','')});
function onGlobeTap(what){
  if(what==='plane'){SND.tap();planeTaps++;clearTimeout(planeT);planeT=setTimeout(()=>planeTaps=0,2200);
    if(planeTaps>=5){planeTaps=0;closeModal();egg('wing',wingShow);return}
    modal(`<div class="mk en">YA 1312 · B787</div><div style="display:flex;gap:14px;justify-content:center;margin:8px 0 10px"><div><div class="mav" style="width:64px;height:64px">${SPR.portraitYuval(true)}</div><b style="font-size:14px">הקברניט: יובל</b></div><div><div class="mav" style="width:64px;height:64px">${SPR.portraitJess}</div><b style="font-size:14px">נוסעת במושב 1A: ג׳סיקה</b></div></div><p>גובה <span class="en">38,000</span> רגל. כל המערכות תקינות. הקברניט מרוצה מהנוסעת.</p><button class="btn" data-close>סגירה</button>`)}
  else if(what==='vietnam'){egg('vietnam',()=>modal(`<div class="mk">טיסה קודמת · וייטנאם</div><h3>טסה לבד. התגברה על פחד. כבוד.</h3><p>הקברניט רשם את זה ביומן הטיסה בעט, לא בעיפרון.</p><button class="btn gold" data-close>סגירה</button>`,'gold'))}
  else if(what==='japan'){modal(`<div class="mk">טיסה קודמת · יפן</div><h3>הקברניט היה ביפן</h3><p>חזר עם הרבה סרטונים, ועכשיו מתאמן על הטיסה הכי ארוכה שלו: חזרה הביתה.</p><button class="btn" data-close>סגירה</button>`)}
  else if(what==='sea'){modal(`<div class="mk en">SEA · SEATTLE</div><h3>סיאטל</h3><p>חנות דונאטס, חדר כושר, ויובל אחד שמחכה. איסוף מהשדה: יובל.</p><div style="display:flex;gap:8px"><a class="btn" href="#/donuts" data-close>לדונאטס</a><a class="btn ghost" href="#/gym" data-close>לחדר הכושר</a></div>`)}
}
function wingShow(){
  const cv=document.createElement('canvas');const W=120,H=80;cv.width=W*3;cv.height=H*3;cv.style.width=W*2.6+'px';const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.scale(3,3);
  let t=0;const draw=()=>{c.clearRect(0,0,W,H);c.fillStyle='#bcd0f2';c.beginPath();c.moveTo(4,56);c.lineTo(116,48);c.lineTo(116,54);c.lineTo(10,62);c.fill();c.fillStyle='#d71e2b';c.fillRect(108,46,8,4);const bob=Math.round(Math.sin(t*4));SPR.yuvalHand(c,48,10+bob,{outfit:'captain'});t+=.05};
  const m=modal(`<div class="mk">הודעה מהכנף</div><div id="wingBox"></div><h3>הקברניט עושה עמידת ידיים על הכנף</h3><p>המטוס על טייס אוטומטי. אל דאגה, הוא מתאמן על זה כל יום.</p><button class="btn" data-close>להחזיר אותו לתא</button>`);
  m.querySelector('#wingBox').appendChild(cv);const iv=setInterval(()=>{if(!document.body.contains(cv))return clearInterval(iv);draw()},50);draw();
}
let wxDone=0;
async function weather(){if(Date.now()-wxDone<15*60e3)return;wxDone=Date.now();try{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=47.61&longitude=-122.33&current=temperature_2m,weather_code&timezone=America%2FLos_Angeles');const j=await r.json();const t=Math.round(j.current.temperature_2m),w=j.current.weather_code;const word=w===0?'בהיר':w<=3?'מעונן חלקית':w<=48?'ערפל':w<=67?'גשם':w<=77?'שלג':w<=82?'ממטרים':'סערה';$('mWx').innerHTML=`<span class="en">${t}°C</span> · ${word}`}catch(e){$('mWx').textContent='אפור, כרגיל'}}

/* ================= menu ================= */
const MENU=[
 ['מנה ראשונה',[['מקלות מוצרלה','בציפוי פריך, רוטב מרינרה בצד ומפית אחת שלא תספיק'],['נאצ׳וס צ׳דר','צ׳דר נוזלי, חלפיניו, מוגש בקערה עמוקה מדי'],['כנפי באפלו','חריפות בינונית. סכו״ם לא כלול, זה בסדר']]],
 ['מנה עיקרית',[['סמאש בורגר כפול','שתי קציצות, צ׳דר אמריקאי ורוטב סודי שלא סודי בכלל'],['מק אנד צ׳יז','מוגש בטמפרטורה של לבה, עם קראנץ׳ מלמעלה'],['פיצה בסגנון ניו יורק','משולש ענק שמקפלים לשניים, כמו שצריך']]],
 ['קינוח',[['דונאט ורוד','זיגוג תות וסוכריות צבעוניות, ישר מהעגלה'],['מילקשייק עוגיות','סמיך מספיק כדי שהקש יעמוד לבד'],['עוגת גבינה ניו יורקית','פרוסה אחת שנראית כמו שלוש']]],
 ['שתייה',[['שייק תות','בכוס ענקית עם שני קשים. אחד מיותר, בינתיים'],['רוט ביר','עם הרבה קרח, כמו שהאמריקאים אוהבים'],['קפה פילטר','מילוי חוזר בלי הגבלה, ובלי שאלות']]]
];
const pick={};
$('courses').innerHTML=MENU.map((c,ci)=>`<div class="course"><h3>${c[0]}</h3>${c[1].map((o,oi)=>`<button class="opt" type="button" data-c="${ci}" data-o="${oi}"><span class="rd"></span><span><b>${o[0]}</b><span>${o[1]}</span></span></button>`).join('')}</div>`).join('');
qsa('.opt').forEach(b=>b.addEventListener('click',()=>{const ci=+b.dataset.c;qsa(`.opt[data-c="${ci}"]`).forEach(x=>x.classList.toggle('on',x===b));pick[ci]=+b.dataset.o;SND.tap();$('order').disabled=Object.keys(pick).length<MENU.length}));
$('order').addEventListener('click',()=>{const items=MENU.map((c,ci)=>c[1][pick[ci]][0]);track('menu_order','menu',items.join(' | '),{starter:items[0],main:items[1],dessert:items[2],drink:items[3]});LS.set('order',items);SND.chime();
  modal(`<div class="mk">הזמנה התקבלה</div><h3>ההזמנה התקבלה. הדייל יגיש לך את זה כשתנחתי.</h3><div style="text-align:right;background:rgba(0,0,0,.25);border-radius:12px;padding:10px 14px;margin-bottom:14px;font-size:15px;line-height:1.7">${MENU.map((c,ci)=>`<div><span style="color:#f0c95a;font-size:12px">${c[0]}</span> · ${items[ci]}</div>`).join('')}<div><span style="color:#f0c95a;font-size:12px">מחמאת השף</span> · סופגניה מוברחת</div></div><button class="btn" data-close>תודה</button>`)});
let sufTaps=0;multiTap($('sufg'),3,()=>egg('suitcase',()=>modal(`<div class="mk">התראת ביטחון</div><svg viewBox="0 0 160 120" style="width:170px;display:block;margin:0 auto 6px"><rect x="30" y="30" width="100" height="80" rx="10" fill="#e8634f"/><rect x="30" y="30" width="100" height="80" rx="10" fill="none" stroke="#b5402f" stroke-width="3"/><path d="M60 30V18h40v12" fill="none" stroke="#5a2a20" stroke-width="5"/><path d="M50 40v60M110 40v60" stroke="#c4503e" stroke-width="3"/><ellipse cx="80" cy="54" rx="24" ry="13" fill="#e2a55c"/><ellipse cx="80" cy="51" rx="18" ry="8" fill="#f6e9d8"/><circle cx="80" cy="44" r="5" fill="#c41a35"/><path d="M68 82c4 10 20 10 24 0" fill="none" stroke="#fff" stroke-width="3"/><circle cx="80" cy="76" r="0"/></svg><h3>נכנסתי! ויש עוד מקום לבגדים</h3><p>הסופגניה ניסתה להסתתר במזוודה. הצוות החליט להעמיד פנים שלא ראה.</p><button class="btn" data-close>סגירה</button>`)));

/* ================= movies ================= */
const POSTERS1=[
 {t:'10,864 ק״מ בטרולי',k:'דוקומנטרי',bg:'linear-gradient(170deg,#f5efe2,#d9cfb8)',c:'#1a1f2b',big:'10,864',d:'סיפור אמיתי על נוסעת אחת, מזוודה אדומה אחת ומרחק שנשמע הרבה יותר גדול ממה שהוא.',e:'הסרט נמצא כרגע במזוודה. יש בה עוד מקום לבגדים, אבל לא למקרן.'},
 {t:'נכנסתי!',k:'קומדיה',bg:'linear-gradient(170deg,#e8634f,#7a1f1a)',c:'#fff',big:'1A',d:'נוסעת מגלה שהמזוודה גדולה ממה שחשבה. הקברניט מגלה שהיא קטנה ממה שהוא חשב.',e:'הסרט הזה עדיין בעריכה. העורך שקוע בסיאטל.'},
 {t:'דונאטס בלי להתנצל',k:'מחזמר',bg:'linear-gradient(170deg,#ff9cc6,#8a2858)',c:'#fff',big:'🍩',d:'מחזמר עטור פרסים על אכילה בלי רגשות אשם. יש גם משחק.',e:'במקום לצפות, אפשר לשחק בזה עכשיו.',go:'#/donuts'},
 {t:'חודשיים',k:'דרמה',bg:'linear-gradient(170deg,#3b4a6b,#0d1426)',c:'#dfe7fb',big:'60',d:'מישהו בסיאטל סופר אחורה. מישהי בישראל שאלה אם זה הזמן עד החזרה. כן.',e:'הסרט נגמר ב־20.1. צפייה מוקדמת לא אפשרית.'}
];
const POSTERS2=[
 {t:'דייט טלפוני שלישי',k:'סדרה · עונה 3',bg:'linear-gradient(170deg,#d71e2b,#4a0a10)',c:'#fff',big:'S3',d:'שתי עונות מעולות מאחורינו. מועד שידור הפרק הבא: את בוחרת.',e:null,call:true},
 {t:'פיתוח פילם',k:'קצר',bg:'linear-gradient(170deg,#3a2a1a,#120c06)',c:'#ffd9a0',big:'35mm',d:'כל מה שצולם בטיסה הזאת, מתפתח לאט. נסי ללחוץ ארוך על תמונה.',e:'הסרט עדיין בחדר החושך.'},
 {t:'אאסוף אותך מהשדה',k:'רומנטי · בקרוב',bg:'linear-gradient(170deg,#0b1f45,#1d3a7a)',c:'#fff',big:'TLV',d:'בכורה עולמית בטרמינל 3. אורך: לא ידוע. מומלץ להגיע בזמן.',e:'הבכורה ב־20.1 ב־17:20. הכרטיסים כבר אצלך.'}
];
function poster(p,i,row){return `<button class="poster film" type="button" data-row="${row}" data-i="${i}" style="background:${p.bg};color:${p.c}"><span class="pbadge en">YA</span><span class="pbig ${p.big==='🍩'?'':'en'} ${p.big.length>4?'long':''}">${p.big==='🍩'?'<svg viewBox="0 0 40 40" style="width:56px"><circle cx="20" cy="20" r="16" fill="#e2a55c"/><circle cx="20" cy="18.5" r="14" fill="#ff7eb6"/><circle cx="20" cy="20" r="5" fill="#8a2858"/><path d="M11 13l2 1M27 11l1 2M28 25l-2 1M12 26l2-1M19 8l1 2" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>':p.big}</span><span class="pk">${p.k}</span><span class="pt">${p.t}</span></button>`}
$('shelf1').innerHTML=POSTERS1.map((p,i)=>poster(p,i,1)).join('');$('shelf2').innerHTML=POSTERS2.map((p,i)=>poster(p,i,2)).join('');
qsa('.poster').forEach(b=>{bindFilm(b);b.addEventListener('click',()=>{const p=(b.dataset.row==='1'?POSTERS1:POSTERS2)[+b.dataset.i];track('poster','movies',p.t);
  modal(`<div class="mk">${p.k}</div><h3>${p.t}</h3><p>${p.d}</p>${p.call?`<button class="btn" data-callnow>לקביעת מועד השידור</button>`:p.go?`<a class="btn" href="${p.go}" data-close>לשחק עכשיו</a>`:`<button class="btn" data-play="${esc(p.e)}"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 5v14l12-7z"/></svg>ניגון</button>`}<button class="btn ghost" data-close>חזרה</button>`)})});
$('mcard').addEventListener('click',e=>{const pl=e.target.closest('[data-play]');if(pl){const m=pl.dataset.play;pl.outerHTML=`<p style="color:#ffcf5a;font-weight:700">${m}</p>`;SND.tone(220,.25,'square',.05)}if(e.target.closest('[data-callnow]')){closeModal();callAttendant('poster')}});
$('bbHero').querySelector('.hero-bg');bindFilm($('bbHero'));
$('bbPlay').addEventListener('click',()=>{track('bb_play','movies','');SND.tone(220,.3,'square',.05);SND.tone(180,.4,'square',.05,.15);modal(`<div class="mk en">ERROR 1312</div><h3>התוכן הזה דורש שני צופים.</h3><p>הצופה השני נמצא כרגע בסיאטל. הפרק ייפתח אוטומטית בנחיתה, בעוד ${htmlLeft(left())}.</p><button class="btn" data-close>אחכה</button>`)});
let lockTaps=0;$('bbLock').addEventListener('click',()=>{$('bbLock').classList.remove('shake');void $('bbLock').offsetWidth;$('bbLock').classList.add('shake');SND.tone(300,.06,'square',.04)});
multiTap($('bbLock'),5,()=>egg('breakin',()=>{SND.tone(880,.2,'square',.06);SND.tone(660,.2,'square',.06,.22);SND.tone(880,.2,'square',.06,.44);modal(`<div class="mk" style="color:#ff6b74">אזעקה</div><h3>ניסיון פריצה נרשם.</h3><p>הצופה השני דווח. הוא אומר שזה דווקא חמוד, ושעדיין מחכים לו.</p><button class="btn" data-close>אופס</button>`)}));
let bbTimer=0;
hooks.movies={enter(){const f=()=>$('bbLeft').innerHTML=htmlLeft(left());f();clearInterval(bbTimer);bbTimer=setInterval(f,1000)},leave(){clearInterval(bbTimer)}};
$('nextSend').addEventListener('click',()=>{const v=$('nextShow').value.trim();if(!v){$('nextShow').focus();return}track('next_show','movies',v);LS.set('nextShow',v);SND.ok();$('nextOk').textContent=`«${v}» נוסף לרשימה המשותפת. אחרי ברייקינג בד.`;$('nextShow').value=''});
$('nextShow').addEventListener('keydown',e=>{if(e.key==='Enter')$('nextSend').click()});

/* ================= seat ================= */
const seatState=Object.assign({rec:20,leg:10,lum:40,lit:60,h:LS.get('height',null)},{});
function drawSeat(){const s=seatState;const rec=s.rec/100,leg=s.leg/100,lum=s.lum/100,lit=s.lit/100;const hcm=s.h||165;const head=Math.max(-14,Math.min(14,(hcm-165)*.45));
  const bx=220,by=176; // hinge
  const ang=-(8+rec*52);// degrees back
  const legA=10+leg*70;
  $('seatSvg').innerHTML=`
  <defs><radialGradient id="lamp" cx="50%" cy="0%" r="80%"><stop offset="0" stop-color="rgba(255,214,140,${.55*lit})"/><stop offset="1" stop-color="rgba(255,214,140,0)"/></radialGradient>
  <linearGradient id="lea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b4f9a"/><stop offset="1" stop-color="#14295a"/></linearGradient></defs>
  <rect x="0" y="0" width="360" height="260" fill="url(#lamp)"/>
  <rect x="150" y="6" width="60" height="8" rx="4" fill="#33466f"/><circle cx="180" cy="16" r="${4+lit*3}" fill="rgba(255,220,150,${.3+lit*.7})"/>
  <rect x="20" y="214" width="320" height="10" rx="5" fill="#0a1530"/>
  <rect x="150" y="${by+4}" width="90" height="30" rx="6" fill="#0d1d42"/>
  <g transform="rotate(${-legA+10} 130 ${by+10})"><rect x="70" y="${by}" width="62" height="20" rx="8" fill="url(#lea)" stroke="#6f9bff" stroke-opacity=".35"/></g>
  <rect x="124" y="${by-10}" width="104" height="24" rx="10" fill="url(#lea)" stroke="#6f9bff" stroke-opacity=".35"/>
  <g transform="rotate(${ang} ${bx} ${by})">
    <rect x="${bx-12}" y="${by-118}" width="28" height="122" rx="12" fill="url(#lea)" stroke="#6f9bff" stroke-opacity=".35"/>
    <rect x="${bx-6}" y="${by-38}" width="16" height="22" rx="7" fill="rgba(240,201,90,${.15+lum*.6})"/>
    <rect x="${bx-14}" y="${by-146+(-head)}" width="32" height="30" rx="12" fill="#3561b8" stroke="#9fc0ff" stroke-opacity=".5"/>
    <g transform="translate(${bx+2} ${by-74})"><circle r="9" fill="#0b1f45" stroke="#f0c95a" stroke-width="1.2" stroke-dasharray="2 1.6"/><path d="M0 3.6c-3.4-2.4-5-4-5-5.6a2.4 2.4 0 0 1 5-.8a2.4 2.4 0 0 1 5 .8c0 1.6-1.6 3.2-5 5.6z" fill="#d71e2b"/></g>
  </g>
  <rect x="236" y="${by-22}" width="56" height="12" rx="6" fill="#20386e"/>
  <text x="264" y="${by-2}" text-anchor="middle" font-family="Roboto" font-size="7" fill="#f0c95a" letter-spacing="1">HEART'S ON MY SLEEVE</text>
  <text x="180" y="248" text-anchor="middle" font-family="Roboto" font-size="11" fill="#8d9cc0" letter-spacing="2">SEAT 1A${s.h?' · '+s.h+' CM':''}</text>`;
}
['sRec','sLeg','sLum','sLit'].forEach((id,i)=>{const k=['rec','leg','lum','lit'][i];$(id).addEventListener('input',e=>{seatState[k]=+e.target.value;drawSeat()});$(id).addEventListener('change',()=>{seatDirty=true;SND.tap()})});
let seatDirty=false;
hooks.seat={enter(){if(seatState.h)$('hIn').value=seatState.h;drawSeat()},leave(){if(seatDirty){track('seat_settings','seat',`שכיבה ${seatState.rec} · רגליים ${seatState.leg} · גב ${seatState.lum} · אור ${seatState.lit}`,{rec:seatState.rec,leg:seatState.leg,lum:seatState.lum,lit:seatState.lit});seatDirty=false}}};
$('hGo').addEventListener('click',()=>{const v=Math.round(+$('hIn').value);if(!v){$('hIn').focus();return}
  seatState.h=v;LS.set('height',v);track('height','seat',v,{cm:v});drawSeat();SND.ok();
  if(v<120||v>200){$('hOk').textContent='';egg('suitcaseSeat',()=>modal(`<div class="mk">המלצת המערכת</div><h3>המערכת ממליצה על מזוודה במקום מושב.</h3><p>יש מזוודה אדומה פנויה. נאמר לנו שיש בה עוד מקום לבגדים.</p><button class="btn" data-close>אחשוב על זה</button>`))}
  else{$('hOk').textContent=`המושב הותאם ל־${v} ס״מ. הנתון נשמר הפעם. באמת. בדקנו פעמיים.`}});
$('hIn').addEventListener('keydown',e=>{if(e.key==='Enter')$('hGo').click()});

/* ================= call attendant ================= */
function callAttendant(from){SND.init();SND.chime();$('cabinLight').classList.add('on');$('callBtn').classList.add('lit');track('call_press',current,from||current,{from:from||current,ilTime:ilHM()});
  const c=modal(`<div class="mav">${SPR.portraitYuval(false)}</div><div class="mk">הדייל בדרך</div><h3>הדייל יובל בדרך.</h3><p>הוא מציע לחזור אלייך בשיחה. בחרי שעה:</p><a class="btn" id="bookBtn" href="${BOOKING_URL||'#'}" target="_blank" rel="noopener">בחירת שעה לדייט טלפוני שלישי</a><button class="btn ghost" data-close>אולי אחר כך</button>`);
  c.querySelector('#bookBtn').addEventListener('click',e=>{if(!BOOKING_URL){e.preventDefault()}track('booking_open',current,'third date',{});});
}
document.addEventListener('click',e=>{if(e.target.closest('[data-call]')){e.preventDefault();callAttendant(e.target.closest('#callBtn')?'button':'tile')}});
new MutationObserver(()=>{if(!$('modal').classList.contains('on')){setTimeout(()=>{$('cabinLight').classList.remove('on');$('callBtn').classList.remove('lit')},1500)}}).observe($('modal'),{attributes:true,attributeFilter:['class']});
window.YA_call=callAttendant;

/* ================= message to captain ================= */
function bub(cls,html){const d=document.createElement('div');d.className='bub '+cls;d.innerHTML=html;$('thread').appendChild(d);d.scrollIntoView({behavior:'smooth',block:'end'});return d}
$('msgSend').addEventListener('click',()=>{const v=$('msgIn').value.trim();if(!v){$('msgIn').focus();return}
  bub('me',esc(v));$('msgIn').value='';track('captain_msg','msg',v,{len:v.length});SND.ok();
  setTimeout(()=>bub('sys','ההודעה הועברה לתא הטייס.'),700)});
const delShow=()=>{if(current!=='msg')location.hash='#/msg';setTimeout(()=>{if(!qs('.bub.del'))bub('del','<div class="who">הודעה אחת נמחקה... ושוחזרה</div>הקברניט שמח שחזרת לכתוב.');},250)};
longPress($('msgIcon'),()=>egg('deleted',delShow),700);
longPress($('artMsg'),()=>egg('deleted',delShow),700);
hooks.msg={enter(){}};

/* ================= time eggs ================= */
function timeEggs(){const h=ilHour(),hm=ilHM();if(h>=1&&h<5)egg('night',()=>setTimeout(()=>announce('מדבר הקברניט: הצוות ממליץ לישון. הקברניט ער בכל מקרה, זה שעון סיאטל.',7000),2500));if(hm==='13:12')egg('ya1312',ya1312Show)}
function ya1312Show(){const fx=$('fx');const d=document.createElement('div');d.style.cssText='position:absolute;top:30%;left:-60%;white-space:nowrap;font:800 22px Roboto;color:#fff;display:flex;align-items:center;gap:10px;transition:left 3.6s linear;z-index:50;text-shadow:0 2px 10px #000';d.innerHTML='<svg viewBox="0 0 24 24" style="width:44px;height:44px;transform:scaleX(-1)"><path fill="#fff" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" transform="rotate(90 12 12)"/></svg><span style="background:#d71e2b;padding:4px 12px;border-radius:6px">YA 1312 · TLV → SEA · 13.12</span>';fx.appendChild(d);requestAnimationFrame(()=>requestAnimationFrame(()=>d.style.left='110%'));setTimeout(()=>d.remove(),4000);SND.tone(220,2.5,'sawtooth',.03,0,440)}
window.YA_ya1312=ya1312Show;
setTimeout(timeEggs,3500);

/* ================= start ================= */
route();
window.addEventListener('resize',()=>{if(current==='map'&&globe)globe.resize();if(current==='home'){tileArt();if(mini)mini.resize()}});
setInterval(()=>{if(current==='home'&&mini){homeTick();mini.f=prog();mini.draw(1)}},1000);
window.YA={track,flush,egg,prog,left,CAPTAIN_RECORD,LS,current:()=>current,queue:()=>queue,hits:()=>globe?globe.hits:null};
})();
