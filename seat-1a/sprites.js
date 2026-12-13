/* Yuval Air · pixel people. Drawn in code, one logical pixel = one fillRect. */
(function(){
const J={hair:'#b47a46',hairD:'#7f4f2b',hairL:'#dcaa6e',skin:'#eab48c',skinD:'#c98c66',eye:'#2b1a12',mouth:'#8f2436',teeth:'#ffffff',blush:'#ef9a8e',top:'#b8285a',topD:'#861a40',gold:'#f0c95a',pant:'#1c1e23',pantL:'#34373f',shoe:'#ececec',shoeD:'#b9b9b9',band:'#f0c95a'};
const Y={hair:'#1c1410',hairL:'#3a2a20',beard:'#22180f',skin:'#d9a27a',skinD:'#b47d58',eye:'#1a120c',mouth:'#5a1c22',teeth:'#ffffff',shirt:'#f4f6fb',shirtD:'#c9cfdc',navy:'#0b1f45',navyL:'#1d3a7a',gold:'#f0c95a',red:'#d71e2b',tank:'#25272e',tankD:'#141519',short:'#3b4252',shoe:'#e9e9e9',shoeD:'#b0b0b0'};

function R(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x|0,y|0,w|0,h|0)}
function line(c,x0,y0,x1,y1,col,t){t=t||2;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;for(let i=0;i<=n;i++){const x=Math.round(x0+(x1-x0)*i/n),y=Math.round(y0+(y1-y0)*i/n);R(c,x-(t>>1),y,t,t,col)}}

/* pose table: torso offset, arms [shoulder->elbow->hand] relative to torso, legs [hip->knee->foot] absolute-ish */
const POSES={
 idle:{dy:0,armL:[[7,18],[6,23],[6,27]],armR:[[16,18],[17,23],[17,27]],legs:'stand'},
 run0:{dy:0,armL:[[7,18],[5,22],[7,25]],armR:[[16,18],[18,21],[19,18]],legs:'run0',lean:0},
 run1:{dy:-1,armL:[[7,18],[5,21],[4,18]],armR:[[16,18],[18,22],[16,25]],legs:'run1'},
 catch:{dy:0,armL:[[7,18],[5,13],[6,9]],armR:[[16,18],[18,13],[17,9]],legs:'stand',mouth:'open'},
 cheer:{dy:-3,armL:[[7,18],[3,13],[2,8]],armR:[[16,18],[20,13],[21,8]],legs:'jump',mouth:'open'},
 sad:{dy:1,armL:[[7,18],[7,23],[8,27]],armR:[[16,18],[16,23],[15,27]],legs:'stand',mouth:'o'},
 squatUp:{dy:0,armL:[[7,18],[5,20],[8,21]],armR:[[16,18],[18,20],[15,21]],legs:'stand'},
 squatDown:{dy:6,armL:[[7,18],[4,19],[3,19]],armR:[[16,18],[19,19],[20,19]],legs:'squat'},
 jackIn:{dy:0,armL:[[7,18],[6,23],[6,27]],armR:[[16,18],[17,23],[17,27]],legs:'stand'},
 jackOut:{dy:-2,armL:[[7,18],[3,13],[4,8]],armR:[[16,18],[20,13],[19,8]],legs:'wide',mouth:'open'},
 pressDown:{dy:0,armL:[[7,18],[3,18],[4,14]],armR:[[16,18],[20,18],[19,14]],legs:'stand',db:1},
 hand:{dy:0,armL:[[7,18],[6,8],[6,-2]],armR:[[16,18],[17,8],[17,-2]],legs:'stand'},
 pressUp:{dy:0,armL:[[7,18],[5,12],[6,7]],armR:[[16,18],[18,12],[17,7]],legs:'stand',db:1,mouth:'open'}
};
function legs(c,kind,dy,col,colD,shoe,shoeD,t){
 const hy=28+dy;
 const L={stand:[[9,hy],[9,hy+5],[9,37]],run0:[[9,hy],[7,hy+4],[6,36]],run1:[[9,hy],[10,hy+5],[11,37]],jump:[[9,hy],[8,hy+5],[9,35]],squat:[[9,hy],[5,hy+1],[7,37]],wide:[[9,hy],[7,hy+5],[5,37]]}[kind];
 const Rr={stand:[[14,hy],[14,hy+5],[14,37]],run0:[[14,hy],[15,hy+5],[15,37]],run1:[[14,hy],[16,hy+4],[17,36]],jump:[[14,hy],[15,hy+5],[14,35]],squat:[[14,hy],[18,hy+1],[16,37]],wide:[[14,hy],[16,hy+5],[18,37]]}[kind];
 for(const g of [L,Rr]){line(c,g[0][0],g[0][1],g[1][0],g[1][1],col,4);line(c,g[1][0],g[1][1],g[2][0],g[2][1]-1,col,4);R(c,g[2][0]-2,g[2][1],5,2,shoe);R(c,g[2][0]-2,g[2][1]+1,5,1,shoeD)}
}
function arms(c,p,dy,skin,skinD,top,dbcol){
 for(const a of [p.armL,p.armR]){const s=a[0],e=a[1],h=a[2];
  line(c,s[0],s[1]+dy,e[0],e[1]+dy,skin,2);line(c,e[0],e[1]+dy,h[0],h[1]+dy,skin,2);R(c,h[0]-1,h[1]+dy-1,3,3,skin);
  if(p.db&&dbcol){R(c,h[0]-3,h[1]+dy-1,7,2,'#2a2d34');R(c,h[0]-4,h[1]+dy-2,2,4,'#111');R(c,h[0]+3,h[1]+dy-2,2,4,'#111')}
 }
}

/* ---------- Jessica ---------- */
function jess(c,x,y,o){o=o||{};const p=POSES[o.pose||'idle']||POSES.idle;const t=o.t||0;const gym=o.outfit==='gym';
 c.save();c.translate(x,y);if(o.flip){c.translate(24,0);c.scale(-1,1)}
 const dy=p.dy;const sway=Math.round(Math.sin(t*6))*(o.pose&&o.pose.startsWith('run')?1:0);
 // back hair (long, wavy, past shoulders) unless ponytail
 if(!gym){R(c,5+sway,4+dy,14,15,J.hairD);for(let i=0;i<8;i++){const w=(i%2)?1:0;R(c,4+sway-w,6+dy+i*2,2,2,J.hair);R(c,18+sway+w,6+dy+i*2,2,2,J.hair)}
  R(c,5+sway,18+dy,4,6,J.hair);R(c,15+sway,18+dy,4,6,J.hair);R(c,4+sway,21+dy,2,4,J.hairD);R(c,18+sway,21+dy,2,4,J.hairD);R(c,6+sway,23+dy,2,2,J.hairL);R(c,16+sway,23+dy,2,2,J.hairL)}
 else{ // high ponytail
  R(c,14,0+dy,5,3,J.hair);R(c,17,2+dy,3,6,J.hair);R(c,18,7+dy,2,4,J.hairD);R(c,13,2+dy,2,2,J.band)}
 legs(c,p.legs,dy,gym?J.pant:J.pant,J.pantL,J.shoe,J.shoeD,t);
 // pants detail
 if(!gym){R(c,7,27+dy,10,2,J.pant);R(c,7,30+dy,2,3,J.pantL);R(c,15,30+dy,2,3,J.pantL)}else{R(c,7,27+dy,10,2,J.pant)}
 // torso: shoulders skin + tank
 R(c,7,17+dy,10,3,J.skin);R(c,8,18+dy,8,10,gym?J.top:J.top);R(c,8,26+dy,8,2,gym?J.skin:J.topD);
 if(!gym){R(c,9,16+dy,1,3,J.top);R(c,14,16+dy,1,3,J.top);R(c,8,19+dy,8,1,J.top);R(c,10,19+dy,4,1,J.skin)}
 else{R(c,9,16+dy,1,3,J.top);R(c,14,16+dy,1,3,J.top);R(c,8,23+dy,8,3,J.skin);R(c,8,22+dy,8,1,J.topD)}
 // necklace
 R(c,10,18+dy,1,1,J.gold);R(c,13,18+dy,1,1,J.gold);R(c,11,19+dy,2,1,J.gold);R(c,11,20+dy,2,1,J.gold);
 arms(c,p,dy,J.skin,J.skinD,J.top,gym);
 // neck + head
 R(c,10,14+dy,4,3,J.skinD);R(c,7,5+dy,10,10,J.skin);R(c,8,15+dy,8,1,J.skin);R(c,6,8+dy,1,3,J.skin);R(c,17,8+dy,1,3,J.skin);
 // earrings
 R(c,6,11+dy,1,1,J.gold);R(c,17,11+dy,1,1,J.gold);
 // middle part, no bangs: hair frames the face and falls in front of the shoulders
 R(c,6,2+dy,12,3,J.hair);R(c,11,2+dy,2,2,J.hairD);R(c,8,2+dy,2,1,J.hairL);R(c,14,2+dy,2,1,J.hairL);
 R(c,6,4+dy,3,5,J.hair);R(c,15,4+dy,3,5,J.hair);R(c,9,4+dy,2,1,J.hair);R(c,13,4+dy,2,1,J.hair);R(c,6,9+dy,1,5,J.hair);R(c,17,9+dy,1,5,J.hair);
 if(!gym){R(c,7,14+dy,2,7,J.hair);R(c,15,14+dy,2,7,J.hair);R(c,6+((t*4|0)%2),20+dy,2,2,J.hairL);R(c,16-((t*4|0)%2),20+dy,2,2,J.hairL);R(c,7,16+dy,1,3,J.hairD);R(c,16,16+dy,1,3,J.hairD)}
 // eyes (happy squint)
 const m=o.mouth||p.mouth||'smile';
 if(m==='o'){R(c,9,9+dy,2,1,J.eye);R(c,13,9+dy,2,1,J.eye)}else{R(c,9,9+dy,2,1,J.eye);R(c,13,9+dy,2,1,J.eye);R(c,8,8+dy,1,1,J.skinD);R(c,15,8+dy,1,1,J.skinD)}
 R(c,8,11+dy,2,1,J.blush);R(c,14,11+dy,2,1,J.blush);
 if(m==='open'){R(c,10,11+dy,4,3,J.mouth);R(c,10,11+dy,4,1,J.teeth)}
 else if(m==='o'){R(c,11,12+dy,2,2,J.mouth)}
 else{R(c,9,11+dy,6,1,J.mouth);R(c,10,11+dy,4,1,J.teeth);R(c,10,12+dy,4,1,J.mouth)}
 c.restore();
}

/* ---------- Yuval ---------- */
function yuval(c,x,y,o){o=o||{};const p=POSES[o.pose||'idle']||POSES.idle;const t=o.t||0;const out=o.outfit||'gym';const dy=p.dy;
 c.save();c.translate(x,y);if(o.flip){c.translate(24,0);c.scale(-1,1)}
 const shirt=out==='gym'?Y.tank:(out==='crew'?Y.shirt:Y.shirt), pants=out==='gym'?Y.short:Y.navy;
 legs(c,p.legs,dy,pants,Y.navyL,Y.shoe,Y.shoeD,t);
 if(out==='gym'){ // shorts to knee, skin calves
  const hy=28+dy;R(c,7,hy-1,10,3,Y.short)}
 // broad torso
 R(c,6,17+dy,12,3,out==='gym'?Y.skin:shirt);R(c,7,18+dy,10,10,shirt);
 if(out==='gym'){R(c,8,17+dy,2,2,Y.tank);R(c,14,17+dy,2,2,Y.tank);R(c,10,17+dy,4,2,Y.skin)}
 if(out==='captain'){R(c,6,17+dy,3,1,Y.gold);R(c,15,17+dy,3,1,Y.gold);R(c,11,18+dy,2,8,Y.navy);R(c,14,20+dy,2,1,Y.gold)}
 if(out==='crew'){R(c,7,18+dy,10,10,Y.navy);R(c,10,18+dy,4,4,Y.shirt);R(c,11,19+dy,2,6,Y.red);R(c,14,21+dy,2,1,Y.gold)}
 R(c,7,27+dy,10,1,out==='gym'?Y.tankD:'#0a1633');
 arms(c,p,dy,Y.skin,Y.skinD,shirt,true);
 // head
 R(c,10,14+dy,4,3,Y.skinD);R(c,7,5+dy,10,10,Y.skin);R(c,6,8+dy,1,3,Y.skin);R(c,17,8+dy,1,3,Y.skin);
 // full beard
 R(c,7,10+dy,10,6,Y.beard);R(c,8,15+dy,8,2,Y.beard);R(c,6,8+dy,1,4,Y.beard);R(c,17,8+dy,1,4,Y.beard);
 // mouth (big smile through beard)
 const m=o.mouth||p.mouth||'smile';
 if(m==='open'){R(c,9,11+dy,6,3,Y.mouth);R(c,9,11+dy,6,1,Y.teeth)}else{R(c,9,12+dy,6,1,Y.teeth);R(c,10,13+dy,4,1,Y.mouth)}
 // eyes + brows
 R(c,8,7+dy,3,1,Y.hair);R(c,13,7+dy,3,1,Y.hair);R(c,9,9+dy,2,1,Y.eye);R(c,13,9+dy,2,1,Y.eye);
 // hair: short curly top
 if(out==='captain'){R(c,6,2+dy,12,3,Y.navy);R(c,5,5+dy,14,1,'#05112b');R(c,11,2+dy,2,2,Y.gold);R(c,7,5+dy,1,2,Y.hair);R(c,16,5+dy,1,2,Y.hair)}
 else{R(c,7,2+dy,10,3,Y.hair);for(let i=0;i<5;i++){R(c,7+i*2,1+dy+(i%2),2,1,Y.hair)}R(c,6,4+dy,2,3,Y.hair);R(c,16,4+dy,2,3,Y.hair);R(c,8,2+dy,1,1,Y.hairL);R(c,12,1+dy,1,1,Y.hairL);R(c,15,2+dy,1,1,Y.hairL)}
 c.restore();
}

/* handstand Yuval (for the wing egg and the gym) */
function yuvalHand(c,x,y,o){c.save();c.translate(x,y+38);c.scale(1,-1);yuval(c,0,4,Object.assign({},o,{pose:'hand'}));c.restore()}

function canvas(fn,w,h,scale,opts){const cv=document.createElement('canvas');cv.width=w*scale;cv.height=h*scale;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.scale(scale,scale);fn(c,0,0,opts||{});return cv}

/* ---------- vector portraits (cards) ---------- */
const portraitJess=`<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><linearGradient id="pjbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3a7a"/><stop offset="1" stop-color="#0b1f45"/></linearGradient>
<linearGradient id="pjh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a33"/><stop offset=".45" stop-color="#b47a46"/><stop offset="1" stop-color="#d9a66b"/></linearGradient>
<clipPath id="pjc"><rect width="200" height="200" rx="100"/></clipPath></defs>
<g clip-path="url(#pjc)">
<rect width="200" height="200" fill="url(#pjbg)"/>
<path d="M60 70c-14 26-12 60-8 92-2 14-6 26-2 38h100c4-12 0-24-2-38 4-32 6-66-8-92-8-16-24-26-40-26s-32 10-40 26z" fill="url(#pjh)"/>
<path d="M40 200c4-24 24-36 60-36s56 12 60 36z" fill="#eab48c"/>
<path d="M60 200c2-14 8-22 18-26 8 6 36 6 44 0 10 4 16 12 18 26z" fill="#b8285a"/>
<path d="M78 174l-6-12M122 174l6-12" stroke="#b8285a" stroke-width="5" stroke-linecap="round"/>
<path d="M84 152q16 18 32 0" fill="none" stroke="#f0c95a" stroke-width="2.4"/><circle cx="100" cy="161" r="2.6" fill="#f0c95a"/>
<rect x="88" y="128" width="24" height="26" rx="10" fill="#c98c66"/>
<ellipse cx="100" cy="102" rx="31" ry="38" fill="#eab48c"/>
<path d="M100 52c-22 0-38 14-40 40 6-14 16-24 30-28 4-2 8-6 10-12 2 6 6 10 10 12 14 4 24 14 30 28-2-26-18-40-40-40z" fill="url(#pjh)"/>
<path d="M68 82c-10 22-10 50-4 72 4 12 2 26-6 40 20-10 22-30 20-48-2-18-8-34-10-64zM132 82c10 22 10 50 4 72-4 12-2 26 6 40-20-10-22-30-20-48 2-18 8-34 10-64z" fill="#a46c3c"/>
<path d="M70 120q-6 20 2 40q-8 14-2 30M130 120q6 20-2 40q8 14 2 30M76 92q-6 24 0 50M124 92q6 24 0 50" fill="none" stroke="#e0b07a" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
<path d="M99 54q-1 8 1 14" stroke="#6e4524" stroke-width="2" fill="none"/>
<path d="M82 100q6-6 12 0M106 100q6-6 12 0" fill="none" stroke="#2b1a12" stroke-width="3.2" stroke-linecap="round"/>
<path d="M82 90q6-3 12-1M106 89q6-2 12 1" fill="none" stroke="#8a5a33" stroke-width="2.2" stroke-linecap="round"/>
<ellipse cx="80" cy="116" rx="7" ry="4" fill="#ef9a8e" opacity=".55"/><ellipse cx="120" cy="116" rx="7" ry="4" fill="#ef9a8e" opacity=".55"/>
<path d="M98 104q-3 8 1 10" stroke="#c98c66" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M82 118q18 26 36 0z" fill="#8f2436"/><path d="M84 119q16 8 32 0v3q-16 7-32 0z" fill="#fff"/>
<circle cx="69" cy="114" r="2.6" fill="#f0c95a"/><circle cx="131" cy="114" r="2.6" fill="#f0c95a"/>
</g></svg>`;
const portraitYuval=(hat)=>`<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><linearGradient id="pybg${hat?1:0}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3a7a"/><stop offset="1" stop-color="#0b1f45"/></linearGradient></defs>
<rect width="200" height="200" rx="100" fill="url(#pybg${hat?1:0})"/>
<path d="M38 200c4-28 26-42 62-42s58 14 62 42z" fill="${hat?'#f4f6fb':'#0b1f45'}"/>
${hat?'<path d="M92 160l8 40 8-40z" fill="#0b1f45"/><path d="M40 182h28M132 182h28" stroke="#f0c95a" stroke-width="5"/>':'<path d="M86 158h28l-6 14h-16z" fill="#f4f6fb"/><path d="M96 166l4 34 4-34z" fill="#d71e2b"/>'}
<rect x="86" y="126" width="28" height="30" rx="10" fill="#b47d58"/>
<ellipse cx="100" cy="100" rx="35" ry="40" fill="#d9a27a"/>
<path d="M65 100c0 30 14 52 35 52s35-22 35-52c-6 14-16 20-35 20s-29-6-35-20z" fill="#22180f"/>
<path d="M78 118q22 16 44 0q-4 18-22 18t-22-18z" fill="#5a1c22"/><path d="M80 119q20 8 40 0v4q-20 7-40 0z" fill="#fff"/>
<path d="M78 90h16M106 90h16" stroke="#1c1410" stroke-width="5" stroke-linecap="round"/>
<path d="M82 100q5-5 10 0M108 100q5-5 10 0" fill="none" stroke="#1a120c" stroke-width="3.2" stroke-linecap="round"/>
${hat?'<path d="M58 70q42-34 84 0l-4 12H62z" fill="#0b1f45"/><path d="M56 80h88l-6 8H62z" fill="#05112b"/><circle cx="100" cy="66" r="7" fill="#f0c95a"/><path d="M93 66h14" stroke="#0b1f45" stroke-width="2"/>'
:'<path d="M64 86c-4-28 12-46 36-46s40 18 36 46c-4-10-8-16-14-18-6 6-38 6-44 0-6 2-10 8-14 18z" fill="#1c1410"/><g fill="#1c1410"><circle cx="72" cy="62" r="7"/><circle cx="82" cy="52" r="7"/><circle cx="93" cy="47" r="7"/><circle cx="105" cy="46" r="7"/><circle cx="117" cy="50" r="7"/><circle cx="127" cy="60" r="7"/><circle cx="88" cy="56" r="6"/><circle cx="112" cy="56" r="6"/></g><g fill="#3a2a20"><circle cx="95" cy="46" r="2"/><circle cx="116" cy="50" r="2"/><circle cx="80" cy="54" r="2"/></g>'}
</svg>`;

window.SPR={J,Y,POSES,jess,yuval,yuvalHand,canvas,portraitJess,portraitYuval};
})();
