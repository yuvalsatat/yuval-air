/* Yuval Air · live flight globe (orthographic, canvas) */
(function(){
const D=Math.PI/180;
const TLV=[34.89,32.01], SEA=[-122.31,47.45], VN=[105.85,21.03], JP=[139.69,35.68];
function toV(lon,lat){const a=lon*D,b=lat*D;return[Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)]}
function toLL(v){return[Math.atan2(v[1],v[0])/D,Math.asin(Math.max(-1,Math.min(1,v[2])))/D]}
function slerp(a,b,t){const A=toV(a[0],a[1]),B=toV(b[0],b[1]);const d=Math.acos(Math.max(-1,Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])));const s=Math.sin(d);const k1=Math.sin((1-t)*d)/s,k2=Math.sin(t*d)/s;return toLL([A[0]*k1+B[0]*k2,A[1]*k1+B[1]*k2,A[2]*k1+B[2]*k2])}
const ROUTE=[];for(let i=0;i<=160;i++)ROUTE.push(slerp(TLV,SEA,i/160));
const MID=slerp(TLV,SEA,.5);

function Globe(cv,opt){opt=opt||{};this.cv=cv;this.c=cv.getContext('2d');this.view={lon:MID[0],lat:MID[1]-6};this.target=null;this.f=0;this.t=0;this.hits={};this.small=!!opt.small;this.onTap=opt.onTap||null;this.extra=opt.extra||null;this.zoom=1;
 this.resize();if(!this.small)this.bind();}
Globe.prototype.resize=function(){const r=this.cv.getBoundingClientRect();const dpr=Math.min(3,window.devicePixelRatio||1);this.w=r.width;this.h=r.height;this.cv.width=Math.round(r.width*dpr);this.cv.height=Math.round(r.height*dpr);this.c.setTransform(dpr,0,0,dpr,0,0);this.R=Math.min(this.w,this.h)*0.44*this.zoom;this.cx=this.w/2;this.cy=this.h/2+(this.small?this.h*0.06:0)};
Globe.prototype.proj=function(){return d3.geoOrthographic().scale(this.R).translate([this.cx,this.cy]).rotate([-this.view.lon,-this.view.lat]).clipAngle(90).precision(.4)};
Globe.prototype.P=function(lon,lat){const pr=this._pr||this.proj();const vis=d3.geoDistance([lon,lat],[this.view.lon,this.view.lat])<Math.PI/2-0.01;const p=pr([lon,lat]);return[p[0],p[1],vis]};
Globe.prototype.goTo=function(lon,lat){this.target={lon,lat}};
Globe.prototype.home=function(){this.goTo(MID[0],MID[1]-6)};
Globe.prototype.bind=function(){const cv=this.cv;let down=null,moved=0;
 cv.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,lon:this.view.lon,lat:this.view.lat};moved=0;this.target=null;cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;moved=Math.max(moved,Math.hypot(dx,dy));if(moved>6){this.view.lon=down.lon-dx/this.R/D*0.9;this.view.lat=Math.max(-70,Math.min(80,down.lat+dy/this.R/D*0.9))}});
 const up=e=>{if(!down)return;const r=cv.getBoundingClientRect();if(moved<=6&&this.onTap){this.onTap(this.hit(e.clientX-r.left,e.clientY-r.top))}down=null};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{down=null});
};
Globe.prototype.hit=function(x,y){let best=null,bd=1e9;for(const k in this.hits){const h=this.hits[k];if(!h)continue;const d=Math.hypot(h[0]-x,h[1]-y);if(d<(h[2]||26)&&d<bd){bd=d;best=k}}return best};
Globe.prototype.draw=function(dt){const c=this.c,R=this.R,cx=this.cx,cy=this.cy;this.t+=dt||0;
 if(this.target){const k=Math.min(1,(dt||.016)*3.2);let dl=((this.target.lon-this.view.lon+540)%360)-180;this.view.lon+=dl*k;this.view.lat+=(this.target.lat-this.view.lat)*k;if(Math.abs(dl)<.05&&Math.abs(this.target.lat-this.view.lat)<.05)this.target=null}
 c.clearRect(0,0,this.w,this.h);
 // atmosphere
 let g=c.createRadialGradient(cx,cy,R*.9,cx,cy,R*1.22);g.addColorStop(0,'rgba(80,140,255,.35)');g.addColorStop(.35,'rgba(60,110,230,.12)');g.addColorStop(1,'rgba(40,80,200,0)');c.fillStyle=g;c.beginPath();c.arc(cx,cy,R*1.22,0,7);c.fill();
 // ocean
 g=c.createRadialGradient(cx-R*.35,cy-R*.4,R*.1,cx,cy,R);g.addColorStop(0,'#123069');g.addColorStop(.6,'#0a1d45');g.addColorStop(1,'#050f27');c.fillStyle=g;c.beginPath();c.arc(cx,cy,R,0,7);c.fill();
 const pr=this._pr=this.proj();const path=d3.geoPath(pr,c);
 c.save();c.beginPath();c.arc(cx,cy,R,0,7);c.clip();
 c.strokeStyle='rgba(130,170,255,.10)';c.lineWidth=.7;c.beginPath();path(d3.geoGraticule10());c.stroke();
 c.fillStyle='#1d4180';c.strokeStyle='rgba(140,185,255,.6)';c.lineWidth=.8;c.beginPath();path(window.LAND);c.fill();c.stroke();
 // night side (real time)
 const now=new Date();const doy=(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-Date.UTC(now.getUTCFullYear(),0,0))/864e5;const decl=-23.44*Math.cos(2*Math.PI*(doy+10)/365);const sunLon=-((now.getUTCHours()+now.getUTCMinutes()/60)-12)*15;
 const anti=[sunLon+180,-decl];
 for(const [r,a] of [[90,.22],[84,.16],[76,.14]]){c.fillStyle=`rgba(2,5,16,${a})`;c.beginPath();path(d3.geoCircle().center(anti).radius(r)());c.fill()}
 c.restore();
 // rim light
 g=c.createRadialGradient(cx-R*.45,cy-R*.5,0,cx,cy,R*1.05);g.addColorStop(0,'rgba(255,255,255,.07)');g.addColorStop(.5,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(cx,cy,R,0,7);c.fill();
 c.strokeStyle='rgba(140,190,255,.35)';c.lineWidth=1;c.beginPath();c.arc(cx,cy,R,0,7);c.stroke();
 // route
 const n=ROUTE.length-1,fi=Math.max(0,Math.min(n,Math.round(this.f*n)));
 c.save();c.lineCap='round';
 const flown={type:'LineString',coordinates:ROUTE.slice(0,fi+1)},rest={type:'LineString',coordinates:ROUTE.slice(fi)};
 c.setLineDash([5,6]);c.strokeStyle='rgba(235,242,255,.55)';c.lineWidth=this.small?1.4:1.8;c.beginPath();path(rest);c.stroke();c.setLineDash([]);
 if(fi>0){c.shadowColor='rgba(255,60,70,.9)';c.shadowBlur=10;c.strokeStyle='#ff3b47';c.lineWidth=this.small?2.4:3;c.beginPath();path(flown);c.stroke()}c.restore();
 // places
 this.hits={};
 const dot=(ll,col,r)=>{const p=this.P(ll[0],ll[1]);if(!p[2])return null;c.fillStyle=col;c.beginPath();c.arc(p[0],p[1],r,0,7);c.fill();c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1.2;c.stroke();return p};
 const label=(p,txt,sub,dy)=>{if(!p)return;const fs=this.small?11:13,fs2=this.small?9.5:11;c.direction='rtl';c.textAlign='center';c.textBaseline='middle';c.font=`700 ${fs}px Assistant, Arial`;const w=c.measureText(txt).width;let sw=0;if(sub){c.font=`600 ${fs2}px Assistant, Arial`;sw=c.measureText(sub).width}
  const bw=Math.max(w,sw)+14,bh=sub?fs+fs2+12:fs+8,x=Math.max(bw/2+4,Math.min(this.w-bw/2-4,p[0])),y=p[1]+dy;c.fillStyle='rgba(3,8,20,.78)';c.beginPath();c.roundRect(x-bw/2,y-bh/2,bw,bh,6);c.fill();
  c.fillStyle='#fff';c.font=`700 ${fs}px Assistant, Arial`;c.fillText(txt,x,sub?y-bh/2+fs/2+5:y+1);if(sub){c.font=`600 ${fs2}px Assistant, Arial`;c.fillStyle='#ffcf5a';c.fillText(sub,x,y+bh/2-fs2/2-5)}c.textBaseline='alphabetic'};
 const pt=dot(TLV,'#ffffff',3.5);label(pt,'תל אביב',null,this.small?16:22);
 const ps=dot(SEA,'#ff3b47',4.5);
 if(ps){this.hits.sea=[ps[0],ps[1],30];if(!this.small){this.icon('donut',ps[0]+16,ps[1]+16);this.icon('dumbbell',ps[0]+38,ps[1]+12)}label(ps,'סיאטל',this.small?null:'איסוף מהשדה: יובל',this.small?-16:-30)}
 const pv=dot(VN,'#ffcf5a',4);if(pv){this.hits.vietnam=[pv[0],pv[1],34];if(!this.small)label(pv,'וייטנאם','טיסה קודמת · ג׳סיקה',28)}
 const pj=dot(JP,'#7fb0ff',4);if(pj){this.hits.japan=[pj[0],pj[1],30];if(!this.small)label(pj,'יפן','טיסה קודמת · הקברניט',-28)}
 // plane
 const a=ROUTE[fi],b=ROUTE[Math.min(n,fi+1)],a0=ROUTE[Math.max(0,fi-1)];
 const pa=this.P(a[0],a[1]),pb=this.P(b[0],b[1]),p0=this.P(a0[0],a0[1]);
 if(pa[2]){const ang=Math.atan2(pb[1]-p0[1],pb[0]-p0[0]);const pul=(this.t*1.2)%1;
  c.strokeStyle=`rgba(255,80,90,${.6*(1-pul)})`;c.lineWidth=2;c.beginPath();c.arc(pa[0],pa[1],8+pul*22,0,7);c.stroke();
  c.save();c.translate(pa[0],pa[1]);c.rotate(ang);const s=this.small?.9:1.25;c.scale(s,s);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=6;c.fillStyle='#ffffff';
  c.beginPath();c.moveTo(12,0);c.quadraticCurveTo(10,-2,4,-2);c.lineTo(-2,-11);c.lineTo(-5,-11);c.lineTo(-1,-2);c.lineTo(-8,-2);c.lineTo(-11,-6);c.lineTo(-13,-6);c.lineTo(-11,0);c.lineTo(-13,6);c.lineTo(-11,6);c.lineTo(-8,2);c.lineTo(-1,2);c.lineTo(-5,11);c.lineTo(-2,11);c.lineTo(4,2);c.quadraticCurveTo(10,2,12,0);c.fill();
  c.shadowBlur=0;c.fillStyle='#d71e2b';c.fillRect(-12,-1,4,2);c.restore();this.hits.plane=[pa[0],pa[1],34]}
 if(this.extra)this.extra(c,this);
};
Globe.prototype.icon=function(kind,x,y){const c=this.c;c.save();c.translate(x,y);
 c.fillStyle='rgba(3,8,20,.7)';c.beginPath();c.arc(0,0,10,0,7);c.fill();
 if(kind==='donut'){c.fillStyle='#e8b07a';c.beginPath();c.arc(0,0,6.5,0,7);c.fill();c.fillStyle='#ff7eb6';c.beginPath();c.arc(0,-.5,5.6,0,7);c.fill();c.fillStyle='rgba(3,8,20,1)';c.beginPath();c.arc(0,0,2,0,7);c.fill();c.fillStyle='#fff';c.fillRect(-3,-3,1.5,1);c.fillRect(2,-2,1,1.5);c.fillRect(-1,3,1.5,1)}
 else{c.fillStyle='#cfd8ea';c.fillRect(-5,-1,10,2);c.fillRect(-7,-4,2.5,8);c.fillRect(4.5,-4,2.5,8)}
 c.restore()};
window.Globe=Globe;window.GEO={TLV,SEA,VN,JP,ROUTE,slerp};
})();
