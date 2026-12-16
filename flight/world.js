// The sky, the plane and the camera. Everything is drawn live, no video and no downloaded pictures.
import * as T from './three.js';
const lin = h => new T.Color(h);
const V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- looks: one per stretch of the route ---------- */
const L = {
  sunset: { zen: '#101a4a', hor: '#ff7a3a', lit: '#ffb489', shade: '#3a2658', sun: '#ffdcb0', dir: [-.2, .075, -1], disc: 1.0, stars: .25, cov: .45, y: [-5.4, -2.2], key: 2.6, amb: .62 },
  moon: { zen: '#03061a', hor: '#24306a', lit: '#9aaef0', shade: '#0a1030', sun: '#dfe8ff', dir: [1, .17, -.12], disc: 1, stars: 1, cov: .47, y: [-5.6, -2.6], key: 1.5, amb: .42, mount: .55 },
  aurora: { zen: '#02040f', hor: '#0b2438', lit: '#3f9c92', shade: '#061322', sun: '#8dffd8', dir: [.1, .6, -1], disc: 0, stars: 1, cov: .49, y: [-5.6, -2.8], key: 1.1, amb: .45, aurora: 1 },
  storm: { zen: '#04060d', hor: '#1b2538', lit: '#6f80a3', shade: '#070a14', sun: '#9fb4dd', dir: [-.4, .5, -1], disc: 0, stars: 0, cov: .36, y: [-4.6, -1.2], key: .7, amb: .5, storm: 1, rain: 1 },
  ice: { zen: '#02040f', hor: '#2a4c80', lit: '#d6e8ff', shade: '#16294f', sun: '#eaf4ff', dir: [.44, .2, .85], disc: .7, stars: 1.2, cov: .5, y: [-6, -3.2], key: 1.8, amb: .5, mount: 1, meteors: 1 },
  deep: { zen: '#05021a', hor: '#3d1a5c', lit: '#b47ae8', shade: '#120828', sun: '#ffb3f0', dir: [-.3, .3, -1], disc: 0, stars: 1.6, cov: .47, y: [-5.4, -2.5], key: 1.2, amb: .45, milky: .9 },
  dawn: { zen: '#24408f', hor: '#ff9f7c', lit: '#ffd0bc', shade: '#5c4684', sun: '#fff0d8', dir: [.36, .075, -.93], disc: 1.0, stars: .35, cov: .43, y: [-5, -2], key: 2.8, amb: .7, mount: .4 },
  seattle: { zen: '#0b1530', hor: '#4d5f86', lit: '#7f90b8', shade: '#1a2340', sun: '#c9d6ff', dir: [.2, .35, -1], disc: 0, stars: 0, cov: .42, y: [4.5, 8.5], key: 1.0, amb: .9, rain: .7, city: 1, skyline: 1, mount: 1.6 },
  telaviv: { zen: '#060b28', hor: '#7a3550', lit: '#c87866', shade: '#1c1638', sun: '#ffb28a', dir: [-.5, .03, -1], disc: 0, stars: .7, cov: .74, y: [-4, -2.4], key: 1.6, amb: .6, city: 1 }
};
const KEYS = ['stars', 'cov', 'disc', 'key', 'amb', 'mount', 'aurora', 'storm', 'rain', 'meteors', 'milky', 'city', 'skyline'];
function look(n) { const s = L[n], o = {}; for (const k of ['zen', 'hor', 'lit', 'shade', 'sun']) o[k] = lin(s[k]); o.dir = V(...s.dir).normalize(); o.y = new T.Vector2(...s.y); KEYS.forEach(k => o[k] = s[k] || 0); return o }

/* ---------- shaders ---------- */
const SKY_F = `precision highp float;
varying vec2 vUv;uniform mat4 uInv;uniform vec3 uCam,uZen,uHor,uLit,uShade,uSun,uDir;uniform vec2 uY;uniform float uT,uTravel,uStars,uCov,uDisc,uMount,uAurora,uMilky,uCity,uFlash,uMeteor,uSteps;uniform vec3 uFlashDir;uniform sampler2D uN;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float map(vec3 p,float l){float h=clamp((p.y-uY.x)/(uY.y-uY.x),0.,1.);vec2 q=p.xz*.021;q.y-=uTravel*.021;
 float n=textureLod(uN,q,l-1.).r*.54+textureLod(uN,q*2.7+.31,l).g*.27+textureLod(uN,q*7.1+vec2(uT*.002,.7),l+1.).b*.19;
 float prof=abs(h-.35);return clamp((n-uCov-prof*prof*.6)*5.4,0.,1.);}
vec3 stars(vec3 r){vec3 c=vec3(0.);for(int k=0;k<2;k++){float s=k==0?70.:150.;vec3 a=abs(r);vec2 u=a.y>a.x&&a.y>a.z?r.xz/a.y:(a.x>a.z?r.yz/a.x:r.xy/a.z);u*=s;vec2 i=floor(u),f=fract(u)-.5;float h=h21(i+float(k)*17.3);
 if(h>.9){vec2 o=(vec2(h21(i+3.1),h21(i+7.7))-.5)*.6;float d=length(f-o),tw=.65+.35*sin(uT*(1.+h*4.)+h*90.);float m=(h-.9)*10.;c+=mix(vec3(.75,.85,1.),vec3(1.,.86,.7),h21(i+1.9))*smoothstep(.11+.05*m,0.,d)*m*m*tw*(k==0?2.2:1.);}}return c;}
vec3 aurora(vec3 r){vec3 c=vec3(0.);for(int k=0;k<3;k++){float fk=float(k);float az=r.x/max(.25,-r.z)*1.1;float w=texture2D(uN,vec2(az*.16+fk*.37+uT*.0022,fk*.21+uT*.0011)).r;float base=.035+fk*.085+(w-.5)*.3;float y=r.y-base;float ray=textureLod(uN,vec2(az*(1.5+fk*.6)+w*.8+uT*.006,.5+fk*.3),1.).g;ray=.25+1.35*ray*ray;float b=smoothstep(-.012,.02,y)*exp(-max(y,0.)*(6.5+3.*(1.-ray)))*ray;float fold=.35+.65*smoothstep(.2,.75,texture2D(uN,vec2(az*.35-uT*.003,.9-fk*.3)).b);c+=mix(vec3(.12,1.,.5),vec3(.62,.2,.95),clamp(y*3.4,0.,1.))*b*fold*(1.15-.28*fk);}return c*1.5;}
void main(){vec4 p4=uInv*vec4(vUv*2.-1.,1.,1.);vec3 rd=normalize(p4.xyz/p4.w);float up=rd.y;
 float sd=max(dot(rd,uDir),0.);
 vec3 sky=mix(uHor,uZen,pow(clamp(up*2.1+.04,0.,1.),.5));
 sky+=mix(uSun,uHor,.65)*pow(sd,9.)*.13*(.3+uDisc)+uSun*(pow(sd,90.)*.07+pow(sd,900.)*.4)*(.15+uDisc);
 sky+=uHor*pow(1.-abs(up),22.)*.22;
 if(up<0.)sky=mix(sky,uShade*.32+uHor*.05,clamp(-up*7.,0.,1.));
 float dk=1.-clamp(dot(sky,vec3(.5)),0.,.9);
 if(up>-.05){sky+=stars(rd)*uStars*smoothstep(-.02,.18,up)*dk;
  if(uMilky>.01){float b=exp(-pow(dot(rd,normalize(vec3(.75,.55,.3))),2.)*16.);float n=texture2D(uN,rd.xy*.9+rd.z*.4).r;float n2=texture2D(uN,rd.xy*2.6+.4).g;sky+=mix(vec3(.5,.2,.85),vec3(1.,.62,.75),n2)*b*pow(n,1.6)*uMilky*.85;sky*=1.-b*smoothstep(.52,.75,n2)*.45*uMilky;}
  if(uAurora>.01)sky+=aurora(rd)*uAurora;}
 float disc=smoothstep(.99955,.9997,dot(rd,uDir));vec2 mq=(rd.xy-uDir.xy)*9.;sky+=uSun*disc*uDisc*(2.2+2.2*texture2D(uN,mq).r);
 if(uMount>.01){float az=atan(rd.x,-rd.z);float rg=texture2D(uN,vec2(az*.42,.13)).r*.12+texture2D(uN,vec2(az*1.7,.4)).g*.05+texture2D(uN,vec2(az*6.,.8)).b*.014;
  float cone=max(0.,1.-abs(az-.17)*3.6);cone=pow(cone,1.25)*.2*step(1.2,uMount);float m=(rg-.075)*min(uMount,1.)+cone-.02;float a=smoothstep(m+.0025,m,up)*step(-.06,up);
  float sn=smoothstep(.02,.09,up+texture2D(uN,vec2(az*14.,up*9.)).r*.05-.02);vec3 mc=mix(uShade*.55,uLit*.62,sn*(.45+.55*texture2D(uN,vec2(az*9.+up*3.,up*16.)).g));mc=mix(uHor*.7,mc,smoothstep(-.02,.13,up)*.6+.28);sky=mix(sky,mc,a);}
 if(uCity>.01&&up<-.004){float t=(-10.-uCam.y)/up;vec2 g=uCam.xz+rd.xz*t;g.y-=uTravel;float land=smoothstep(.44,.5,texture2D(uN,g*.0032+.21).r+.07);vec3 c=vec3(0.);
  for(int k=0;k<3;k++){float s=k==0?.55:(k==1?1.3:2.9);vec2 u=g*s;vec2 i=floor(u),f=fract(u)-.5;float h=h21(i+float(k)*9.);float rd2=k==0?step(.5,h):step(.35,h);float ar=(k==0?.16:.2);float px=clamp(t*.004*s,0.,.4);float d=length(f-(vec2(h21(i+2.),h21(i+5.))-.5)*.5);c+=mix(vec3(1.,.55,.2),mix(vec3(1.,.85,.6),vec3(.6,.8,1.),step(.86,h)),h)*smoothstep(ar+px,0.,d)*rd2*h*(k==0?2.4:1.2)*(.8+.2*sin(uT*2.+h*70.))/(1.+px*9.);}
  float road=smoothstep(.06,.0,abs(fract(g.x*.11+.04*sin(g.y*.2))-.5))+smoothstep(.05,.0,abs(fract(g.y*.07)-.5));c+=vec3(1.,.5,.16)*road*.5;
  vec3 gr=mix(uZen*.35+uHor*.05,uShade*.22,land)+c*land*uCity;gr=mix(gr,uHor*.75,1.-exp(-t*.011));sky=mix(sky,gr,uCity);}
 // clouds
 float ta=(uY.y-uCam.y)/up,tb=(uY.x-uCam.y)/up;float t0=min(ta,tb),t1=max(ta,tb);
 if(t1>0.&&abs(up)>.0015){t0=max(t0,0.);t1=min(t1,t0+34.);if(t0<260.){float n=uSteps,dt=(t1-t0)/n;float t=t0+dt*h21(gl_FragCoord.xy*.37+fract(uT)*7.);vec3 ac=vec3(0.);float al=0.;
   for(int i=0;i<16;i++){if(float(i)>=n||al>.97)break;vec3 p=uCam+rd*t;float ld=clamp(log2(t*.11),0.,6.);float d=map(p,ld);if(d>.01){float s=exp(-map(p+uDir*.75+vec3(0.,.42,0.),ld)*2.9);float h=clamp((p.y-uY.x)/(uY.y-uY.x),0.,1.);
     vec3 c=mix(uShade*.7,uLit*1.05,s*(.18+.82*h*h));c+=uSun*pow(sd,12.)*s*(1.-d)*.6;c+=vec3(.62,.72,1.)*uFlash*(pow(max(dot(rd,uFlashDir),0.),26.)*3.2+.045)*(1.-d*.45);
     c=mix(c,uHor*.95,1.-exp(-t*.0075));float a=(1.-exp(-d*dt*1.5))*smoothstep(0.,1.6,t);ac+=c*a*(1.-al);al+=a*(1.-al);}t+=dt;}
   float far=smoothstep(260.,110.,t0);sky=mix(sky,sky*(1.-al)+ac,far);}}
 sky+=vec3(.5,.6,1.)*uFlash*.03;
 gl_FragColor=vec4(sky,1.);}`;
const Q_V = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`;
const BRIGHT_F = `precision highp float;varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2)c+=min(texture2D(t,vUv+vec2(float(x),float(y))*px).rgb,vec3(9.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.5,l),1.);}`;
const BLUR_F = `precision highp float;varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}`;
const FIN_F = `precision highp float;varying vec2 vUv;uniform sampler2D t,b,s;uniform float uT,uCA,uFade,uWhite,uWarm,uDrops;uniform vec2 uR;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=vUv;
 if(uDrops>.01){for(int k=0;k<2;k++){float s=k==0?7.:13.;vec2 g=u*vec2(s*uR.x/uR.y,s);g.y+=uT*(k==0?.10:.06);vec2 i=floor(g),f=fract(g)-.5;float r=h(i+float(k)*5.);if(r>.62){vec2 o=(vec2(h(i+1.),h(i+2.))-.5)*.5;vec2 q=f-o;q.y*=.8;float life=fract(uT*.13+r*9.);float rad=.13*r*(1.-life*.6);float d=length(q);if(d<rad)u+=q*(1.-d/rad)*-.16*uDrops;}}}
 vec2 c=u-.5;float r2=dot(c,c);vec2 o=c*r2*uCA;vec3 x=vec3(texture2D(t,u-o).r,texture2D(t,u).g,texture2D(t,u+o).b);
 x+=texture2D(b,u).rgb*.85+texture2D(s,u).rgb*vec3(.45,.62,1.)*.42;
 x*=1.-r2*1.05;x=mix(x,x*vec3(1.25,.75,.55),uWarm);x=aces(x*.86);x=pow(x,vec3(1./2.2));
 x=mix(x,x*x*(3.-2.*x),.32);
 x+=(h(gl_FragCoord.xy+fract(uT)*113.)-.5)*.052*(1.-.5*dot(x,vec3(.33)));
 x*=uFade;x=mix(x,vec3(1.),uWhite);gl_FragColor=vec4(x,1.);}`;

function noiseTex() {
  const N = 256, d = new Uint8Array(N * N * 4), mk = seed => { let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const out = new Float32Array(N * N); let amp = 1, tot = 0;
    for (let o = 0; o < 5; o++) { const g = 8 << o, a = new Float32Array(g * g); for (let i = 0; i < a.length; i++)a[i] = rnd(); for (let y = 0; y < N; y++)for (let x = 0; x < N; x++) { const fx = x / N * g, fy = y / N * g, x0 = fx | 0, y0 = fy | 0; let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const A = a[y0 % g * g + x0 % g], B = a[y0 % g * g + (x0 + 1) % g], C = a[(y0 + 1) % g * g + x0 % g], D = a[(y0 + 1) % g * g + (x0 + 1) % g]; out[y * N + x] += amp * (A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v) } tot += amp; amp *= .52 }
    let mn = 9, mx = 0; for (let i = 0; i < out.length; i++) { out[i] /= tot; mn = Math.min(mn, out[i]); mx = Math.max(mx, out[i]) } for (let i = 0; i < out.length; i++)out[i] = (out[i] - mn) / (mx - mn); return out };
  const c = [mk(11), mk(77), mk(4242)]; for (let i = 0; i < N * N; i++) { for (let k = 0; k < 3; k++)d[i * 4 + k] = c[k][i] * 255; d[i * 4 + 3] = 255 }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t };
const glow = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.55)'); r.addColorStop(.5, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) });
const puffTex = canvasTex(256, 256, g => { for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, r = Math.random() * 70, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r * .6, s = 24 + Math.random() * 42; const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256) } });

/* ---------- the plane ---------- */
function buildPlane() {
  const G = new T.Group(), RAD = .3;
  // nose points to -z
  const prof = []; const LEN = 5.2; for (let i = 0; i <= 60; i++) { const t = i / 60; let r; if (t < .17) r = Math.sqrt(1 - Math.pow(1 - t / .17, 2)) * .985 + .015 * t / .17; else if (t < .66) r = 1; else r = Math.pow(1 - Math.pow((t - .66) / .34, 1.75), 1) * .93 + .07; prof.push(new T.Vector2(Math.max(.004, r * RAD), t * LEN)) }
  const fg = new T.LatheGeometry(prof, 48); fg.rotateX(Math.PI / 2); fg.translate(0, 0, -2.3);
  { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) + 2.3) / LEN; if (t > .66) p.setY(i, p.getY(i) + Math.pow((t - .66) / .34, 1.6) * .2); if (t < .17) p.setY(i, p.getY(i) - Math.pow(1 - t / .17, 2) * .06) } fg.computeVertexNormals() }
  const paint = (g, w, h, em) => { // u around, v along the length (nose at v=0)
    g.fillStyle = em ? '#000' : '#f4f6fb'; g.fillRect(0, 0, w, h);
    const Y = v => h - v * h; const side = c => [c * w]; // u centres of the two sides
    if (!em) { g.fillStyle = '#0d1a4a'; for (const u of [.5]) { g.fillRect((u - .13) * w, 0, .26 * w, h) } g.fillStyle = '#d9a441'; g.fillRect(.355 * w, 0, .014 * w, h); g.fillRect(.631 * w, 0, .014 * w, h);
      const tail = g.createLinearGradient(0, Y(1), 0, Y(.7)); tail.addColorStop(0, '#c9152b'); tail.addColorStop(.8, '#c9152b'); tail.addColorStop(1, 'rgba(201,21,43,0)'); g.fillStyle = tail; g.fillRect(0, Y(1), w, h * .3) }
    for (const u of [.25, .75]) { for (let i = 0; i < 44; i++) { const v = .2 + i * .0118; if (i === 13 || i === 29) continue; g.fillStyle = em ? (Math.random() > .16 ? `rgb(255,${200 + Math.random() * 30 | 0},${120 + Math.random() * 50 | 0})` : '#1b1408') : '#26304f'; const x = u * w + (u < .5 ? 1 : -1) * -.012 * w; g.beginPath(); g.roundRect(x - .0075 * w, Y(v) - .0026 * h, .015 * w, .0052 * h, 4); g.fill() } }
    g.fillStyle = em ? '#8fd0ff' : '#0a1020'; for (const u of [.0]) { for (const k of [-.105, -.035, .035, .105]) { const x = ((u + k + 1) % 1) * w; g.save(); g.beginPath(); g.moveTo(x - .026 * w, Y(.058)); g.lineTo(x + .026 * w, Y(.058)); g.lineTo(x + .022 * w, Y(.083)); g.lineTo(x - .022 * w, Y(.083)); g.fill(); g.restore() } }
    if (!em) for (const [u, r] of [[.25, 1], [.75, -1]]) { g.save(); g.translate(u * w - r * .055 * w, Y(.36)); g.rotate(r * Math.PI / 2); g.scale(1, .5); g.fillStyle = '#0d1a4a'; g.font = '900 118px Arial'; g.textAlign = 'center'; g.fillText('YUVAL AIR', 0, 36); g.restore() }
  };
  const map = canvasTex(1024, 2048, (g, w, h) => paint(g, w, h, 0)); map.colorSpace = T.SRGBColorSpace; const em = canvasTex(1024, 2048, (g, w, h) => paint(g, w, h, 1)); em.colorSpace = T.SRGBColorSpace;
  const skin = new T.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: .3, metalness: .25 });
  rim(skin); G.add(new T.Mesh(fg, skin));
  const wm = new T.MeshStandardMaterial({ color: 0xcfd6e6, roughness: .34, metalness: .45 }); rim(wm); const red = new T.MeshStandardMaterial({ color: 0xc9152b, roughness: .35, metalness: .2 }); rim(red); const dark = new T.MeshStandardMaterial({ color: 0x0d1a4a, roughness: .3, metalness: .4 }); rim(dark);
  const wing = (root, tip, span, sweep, th, dih) => { // tapered swept wing with an aerofoil section
    const S = 14, C = 10, pos = [], idx = []; for (let i = 0; i <= S; i++) { const s = i / S, ch = root + (tip - root) * s, x = s * span, zc = sweep * s, y = dih * s * span + .05 * s * s; for (let j = 0; j <= C * 2; j++) { const a = j / (C * 2) * Math.PI * 2, u = (1 - Math.cos(a)) / 2, yy = Math.sin(a) * th * (1 - s * .6) * Math.pow(1 - u * .75, .7) * (a < Math.PI ? 1 : .55); pos.push(x, y + yy, zc + u * ch) } } const W = C * 2 + 1; for (let i = 0; i < S; i++)for (let j = 0; j < C * 2; j++) { const a = i * W + j, b = a + W; idx.push(a, a + 1, b, b, a + 1, b + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g };
  const mir = (g, m, x, y, z) => { for (const s of [1, -1]) { const k = new T.Mesh(g, m.clone()); rim(k.material); k.material.side = T.DoubleSide; k.scale.x = s; k.position.set(x * s, y, z); G.add(k) } };
  mir(wing(1.15, .28, 2.75, 1.35, .05, .1), wm, .18, -.14, -.62);
  mir(wing(.3, .12, .34, .24, .018, 0).rotateZ(1.2), red, 2.9, .165, .72);
  mir(wing(.55, .2, 1.0, .55, .025, .08), wm, .1, .16, 2.18);
  { const f = wing(.95, .34, 1.02, .86, .032, 0); f.rotateZ(Math.PI / 2); const m = red.clone(); rim(m); m.side = T.DoubleSide; const k = new T.Mesh(f, m); k.position.set(0, .28, 1.75); G.add(k);
    const lg = canvasTex(256, 256, g => { g.translate(128, 128); g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(0, 0, 92, 0, 7); g.arc(0, 0, 34, 0, 7, true); g.fill('evenodd'); g.fillStyle = '#ff6fa5'; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, r = 84 + 7 * Math.sin(a * 7); g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.arc(0, 0, 41, 6.283, 0, true); g.fill('evenodd'); const c = ['#fff', '#7fe0ff', '#ffe066']; for (let i = 0; i < 22; i++) { g.save(); g.rotate(i * .93); g.translate(52 + i * 7 % 24, 0); g.rotate(i); g.fillStyle = c[i % 3]; g.fillRect(-7, -2.4, 14, 5); g.restore() } }); lg.colorSpace = T.SRGBColorSpace;
    for (const s of [1, -1]) { const q = new T.Mesh(new T.PlaneGeometry(.46, .46), new T.MeshStandardMaterial({ map: lg, transparent: true, roughness: .4, emissive: 0xffffff, emissiveMap: lg, emissiveIntensity: .22 })); q.position.set(.042 * s, .72, 2.6); q.rotation.y = s * Math.PI / 2; G.add(q) } }
  const fans = []; for (const s of [1, -1]) { const e = new T.Group(); const pts = [[.13, 0], [.165, .04], [.175, .2], [.16, .5], [.115, .72]].map(p => new T.Vector2(p[0], p[1])); const n = new T.Mesh(new T.LatheGeometry(pts, 28).rotateX(Math.PI / 2), dark.clone()); n.material.side = T.DoubleSide; rim(n.material); e.add(n);
    const lip = new T.Mesh(new T.TorusGeometry(.15, .018, 10, 30), new T.MeshStandardMaterial({ color: 0xffffff, metalness: .9, roughness: .18 })); e.add(lip); const fan = new T.Mesh(new T.CircleGeometry(.14, 24), new T.MeshBasicMaterial({ map: canvasTex(128, 128, g => { g.translate(64, 64); g.fillStyle = '#05070f'; g.beginPath(); g.arc(0, 0, 64, 0, 7); g.fill(); for (let i = 0; i < 18; i++) { g.rotate(.349); g.fillStyle = '#4d5a80'; g.beginPath(); g.moveTo(0, 0); g.lineTo(60, -6); g.lineTo(60, 5); g.fill() } g.fillStyle = '#e8c877'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill() }) })); fan.rotation.y = Math.PI; fan.position.z = .05; e.add(fan); fans.push(fan);
    const hot = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color(2.2, 1.05, .45), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); hot.scale.setScalar(.42); hot.position.z = .78; e.add(hot); const py = new T.Mesh(new T.BoxGeometry(.03, .16, .4), wm); py.position.set(0, .2, .34); e.add(py); e.position.set(1.02 * s, -.27, -.42); G.add(e) }
  const lamp = (c, x, y, z, s) => { const q = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color(...c), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); q.position.set(x, y, z); q.scale.setScalar(s); G.add(q); return q };
  G.userData = { fans, red: lamp([4, .3, .25], -2.98, .2, .95, .3), grn: lamp([.3, 4, 1], 2.98, .2, .95, .3), wht: lamp([5, 5, 6], 0, .24, 2.95, .9), bel: lamp([5, .5, .4], 0, -.36, 0, .8), ldL: lamp([3, 2.9, 2.6], -.32, -.12, -.72, 1), ldR: lamp([3, 2.9, 2.6], .32, -.12, -.72, 1) };
  return G;
}
const rimU = { value: new T.Color(.4, .5, .9) };
function rim(m) { m.onBeforeCompile = s => { s.uniforms.uRim = rimU; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uRim;\nvoid main() {').replace('#include <opaque_fragment>', 'float rr=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.2);outgoingLight+=uRim*rr*(.35+.65*clamp(normal.y*.5+.5,0.,1.));\n#include <opaque_fragment>') }; m.customProgramCacheKey = () => 'rim' }

function buildSkyline() {
  const G = new T.Group(); const win = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#05070f'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 12)for (let x = 5; x < w; x += 12) if (Math.random() > .42) { const c = Math.random(); g.fillStyle = c > .8 ? '#bfe0ff' : c > .3 ? '#ffd493' : '#8a5f2c'; g.globalAlpha = .35 + Math.random() * .65; g.fillRect(x, y, 6, 7) } g.globalAlpha = 1 }); win.colorSpace = T.SRGBColorSpace; win.wrapS = win.wrapT = T.RepeatWrapping;
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; const m = new T.MeshBasicMaterial({ map: win, color: new T.Color(1.25, 1.25, 1.25), fog: true });
  for (let i = 0; i < 120; i++) { const x = (R() - .5) * 74, z = (R() - .5) * 26, c = Math.exp(-Math.pow((x - 5) / 13, 2)); const h = 1.2 + R() * 2.2 + c * (4 + R() * 9.5), w = 1 + R() * 1.6; const g = new T.BoxGeometry(w, h, w * (.8 + R() * .5)); const uv = g.attributes.uv; const ox = R(), oy = R(); for (let k = 0; k < uv.count; k++)uv.setXY(k, uv.getX(k) * w * .22 + ox, uv.getY(k) * h * .085 + oy); const b = new T.Mesh(g, m); b.position.set(x, h / 2, z - 4); G.add(b);
    if (h > 11) { const q = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color(4, .3, .25), blending: T.AdditiveBlending, depthWrite: false })); q.position.set(x, h + .3, z - 4); q.scale.setScalar(1.1); G.add(q) } }
  const nm = new T.MeshBasicMaterial({ color: new T.Color(.62, .68, .82) }), gold = new T.MeshBasicMaterial({ color: new T.Color(2.2, 1.45, .6) }); const N = new T.Group();
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; const cv = new T.CatmullRomCurve3([V(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5), V(Math.cos(a) * .55, 4.6, Math.sin(a) * .55), V(Math.cos(a) * .42, 7.6, Math.sin(a) * .42), V(Math.cos(a) * 1.05, 10.2, Math.sin(a) * 1.05)]); N.add(new T.Mesh(new T.TubeGeometry(cv, 24, .12, 6), nm)) }
  N.add(new T.Mesh(new T.CylinderGeometry(.2, .26, 10.2, 8).translate(0, 5.1, 0), nm)); const sc = new T.Mesh(new T.LatheGeometry([[0, 10], [1.2, 10.05], [2.2, 10.45], [2.25, 10.6], [1.5, 10.85], [1.35, 11.1], [1.3, 11.3], [.4, 11.75], [.12, 12.2], [.03, 14.6]].map(p => new T.Vector2(...p)), 36), nm); N.add(sc); const r1 = new T.Mesh(new T.TorusGeometry(2.22, .07, 6, 40).rotateX(Math.PI / 2).translate(0, 10.55, 0), gold); N.add(r1); const r2 = new T.Mesh(new T.CylinderGeometry(1.36, 1.42, .2, 32).translate(0, 11.05, 0), gold); N.add(r2);
  const tip = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color(5, .4, .3), blending: T.AdditiveBlending, depthWrite: false })); tip.position.y = 14.7; tip.scale.setScalar(2); N.add(tip); N.position.set(-10, 0, 10); N.scale.setScalar(1.12); G.add(N); return G;
}

/* ---------- world ---------- */
export function createWorld(canvas, opt = {}) {
  const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false }); R.autoClear = false; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace;
  const still = !!opt.calm; const N = noiseTex();
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, .05, 900); const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qs = new T.Scene(); qs.add(quad);
  const mat = (f, u) => new T.ShaderMaterial({ vertexShader: Q_V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
  const U = { uInv: { value: new T.Matrix4() }, uCam: { value: V(0, 0, 0) }, uZen: { value: lin('#000') }, uHor: { value: lin('#000') }, uLit: { value: lin('#000') }, uShade: { value: lin('#000') }, uSun: { value: lin('#000') }, uDir: { value: V(0, 0, -1) }, uY: { value: new T.Vector2() }, uT: { value: 0 }, uTravel: { value: 0 }, uStars: { value: 0 }, uCov: { value: .5 }, uDisc: { value: 0 }, uMount: { value: 0 }, uAurora: { value: 0 }, uMilky: { value: 0 }, uCity: { value: 0 }, uFlash: { value: 0 }, uMeteor: { value: 0 }, uSteps: { value: opt.low ? 9 : 14 }, uFlashDir: { value: V(0, -.2, -1).normalize() }, uN: { value: N } };
  const mSky = mat(SKY_F, U), mBright = mat(BRIGHT_F, { t: { value: null }, px: { value: new T.Vector2() } }), mBlur = mat(BLUR_F, { t: { value: null }, d: { value: new T.Vector2() } }), mFin = mat(FIN_F, { t: { value: null }, b: { value: null }, s: { value: null }, uT: { value: 0 }, uCA: { value: .035 }, uFade: { value: 1 }, uWhite: { value: 0 }, uWarm: { value: 0 }, uDrops: { value: 0 }, uR: { value: new T.Vector2(1, 1) } });
  const plane = buildPlane(); const rig = new T.Group(); rig.add(plane); sc.add(rig); const sky = buildSkyline(); sky.position.set(0, -10, -70); sky.visible = false; sc.add(sky);
  const key = new T.DirectionalLight(0xffffff, 2), hemi = new T.HemisphereLight(0xffffff, 0x222244, .8), fill = new T.DirectionalLight(0x9db4ff, .5); fill.position.set(1, 1, 3); sc.add(key, hemi, fill);
  // near puffs that rush past the camera
  const puffs = []; for (let i = 0; i < 16; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0, rotation: Math.random() * 6 })); s.userData = { x: (Math.random() - .5) * 34, y: -3.4 - Math.random() * 3.2, z: -Math.random() * 90, s: 7 + Math.random() * 9, hi: i < 4 }; if (i < 4) s.userData.y = 1.5 + Math.random() * 5; sc.add(s); puffs.push(s) }
  // rain
  const RN = 420, rp = new Float32Array(RN * 6), rs = []; for (let i = 0; i < RN; i++)rs.push([(Math.random() - .5) * 16, (Math.random() - .5) * 14, -Math.random() * 18 + 8, .5 + Math.random()]); const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3)); const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: new T.Color(.55, .66, .9), transparent: true, opacity: .3, blending: T.AdditiveBlending, depthWrite: false })); rain.frustumCulled = false; sc.add(rain);
  // contrails
  const trails = [1, -1].map(s => { const g = new T.PlaneGeometry(.16, 26, 1, 24).rotateX(-Math.PI / 2).translate(0, 0, 13.6); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color(.8, .85, 1) }, o: { value: .3 }, t: U.uT, n: { value: N } }, vertexShader: 'varying vec2 v;uniform float t;void main(){v=uv;vec3 p=position;float k=1.-uv.y;p.x*=1.+k*5.;p.y+=sin(k*9.+t*2.)*k*.12;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 c;uniform float o,t;uniform sampler2D n;void main(){float a=smoothstep(.5,.1,abs(v.x-.5))*pow(v.y,1.6)*smoothstep(1.,.97,v.y);a*=.55+.45*texture2D(n,vec2(v.x*.2,v.y*2.+t*.6)).r;gl_FragColor=vec4(c,a*o);}' }); const k = new T.Mesh(g, m); k.position.set(1.02 * s, -.27, -.4); k.frustumCulled = false; rig.add(k); return k });
  // sparks: fireworks, meteors
  const SN = 900, sp = { p: new Float32Array(SN * 3), v: new Float32Array(SN * 3), c: new Float32Array(SN * 3), l: new Float32Array(SN), m: new Float32Array(SN), i: 0 }; const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp.p, 3)); sg.setAttribute('color', new T.BufferAttribute(sp.c, 3)); const sparks = new T.Points(sg, new T.PointsMaterial({ map: glow, size: .34, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; sc.add(sparks);
  const spark = (x, y, z, vx, vy, vz, c, life) => { const i = sp.i = (sp.i + 1) % SN; sp.p.set([x, y, z], i * 3); sp.v.set([vx, vy, vz], i * 3); sp.l[i] = sp.m[i] = life; sp.c.set(c, i * 3); sp['k' + i] = c };
  // bolt
  const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(new Float32Array(120 * 18), 3)); const bolt = new T.Mesh(bg, new T.MeshBasicMaterial({ color: new T.Color(6, 7, 10), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); bolt.frustumCulled = false; bolt.visible = false; sc.add(bolt);
  const meteors = []; for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { o: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float o;void main(){float a=pow(v.x,3.)*smoothstep(.5,0.,abs(v.y-.5));gl_FragColor=vec4(vec3(2.4,2.8,3.4)*a*o,a);}' })); m.visible = false; m.userData = { t: -1 - i * 1.7 }; sc.add(m); meteors.push(m) }

  let rtM, rtA, rtB, rtS, rtS2, W = 1, H = 1, dpr = 1, q = opt.low ? .8 : 1;
  function size() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, 2) * .78 * q; R.setPixelRatio(1); const w = Math.max(2, W * dpr | 0), h = Math.max(2, H * dpr | 0); R.setSize(w, h, false); [rtM, rtA, rtB, rtS, rtS2].forEach(t => t && t.dispose()); const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; rtM = new T.WebGLRenderTarget(w, h, { ...o, samples: 4 }); const a = w / 4 | 0, b = h / 4 | 0; rtA = new T.WebGLRenderTarget(a, b, { ...o, depthBuffer: false }); rtB = rtA.clone(); rtS = new T.WebGLRenderTarget(a, b, { ...o, depthBuffer: false }); rtS2 = rtS.clone(); mFin.uniforms.uR.value.set(w, h); cam.aspect = W / H; cam.updateProjectionMatrix() }
  size(); addEventListener('resize', size);
  const pass = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(qs, ortho) };

  /* camera shots: pos relative to the plane, where to look, lens */
  const SH = {
    chase: { p: [2.5, 1.7, 8.8], l: [0, -2.5, -.6], f: 54 }, side: { p: [-9.6, .9, 3.4], l: [0, -3.3, .1], f: 46 }, front: { p: [-4.2, .5, -8.6], l: [.1, -3.1, .3], f: 48 }, under: { p: [3.4, -1.9, -7.4], l: [0, -2.9, .4], f: 54 }, high: { p: [4.2, 5.6, 7.2], l: [0, -3.0, -.4], f: 48 }, wing: { p: [-.95, .42, 1.15], l: [-4.4, -.4, -3.4], f: 62 }, tail: { p: [-3.6, 2.1, 8.4], l: [0, -2.8, -.8], f: 52 }, far: { p: [9.5, 2, 13], l: [-.7, -3.6, -1.4], f: 46 }, city: { p: [0, 3.4, 11], l: [0, -3.6, -22], f: 56 }, land: { p: [2.2, 1.5, 10.5], l: [.2, -3.0, -8], f: 54 }, nose: { p: [0, .35, -7.6], l: [0, -1.3, 2], f: 52 }, hero: { p: [-5.2, -1.1, -8.2], l: [.2, -2.5, .3], f: 46 }
  };
  const S = { cur: look('telaviv'), from: null, to: null, lt: 1, ld: 1, shot: 'city', cp: V(...SH.city.p), cl: V(...SH.city.l), cf: 56, shotK: 1.4, speed: 9, tSpeed: 9, shake: 0, roll: 0, rollV: 0, bank: 0, tBank: 0, flash: 0, nextBolt: 2, boltT: 0, fade: 0, tFade: 1, fadeK: 1.2, white: 0, hidePlane: false, py: 0, tpy: 0, lift: 0, tLift: 0, drift: 0, warm: 0, on: true, sky: -70, tSky: -70, orbit: 0, flyby: -1 };
  const ev = { onThunder() { } };
  function setLook(n, d = 2.6) { S.name = n; S.from = { ...S.cur }; for (const k of ['zen', 'hor', 'lit', 'shade', 'sun', 'dir', 'y']) S.from[k] = S.cur[k].clone(); S.to = look(n); S.lt = 0; S.ld = Math.max(.001, d); if (d < .05) step0(1) }
  function step0(k) { const a = S.from, b = S.to, c = S.cur; for (const n of ['zen', 'hor', 'lit', 'shade', 'sun', 'dir', 'y']) c[n].lerpVectors ? (n === 'dir' ? c[n].copy(a[n]).lerp(b[n], k).normalize() : n === 'y' ? c[n].lerpVectors(a[n], b[n], k) : c[n].lerpColors(a[n], b[n], k)) : c[n].lerpColors(a[n], b[n], k); KEYS.forEach(n => c[n] = a[n] + (b[n] - a[n]) * k) }
  function shot(n, cut) { S.shot = n; S.orbit = 0; if (cut) { S.cp.set(...SH[n].p); S.cl.set(...SH[n].l); S.cf = SH[n].f } }
  function strike() { const a = (Math.random() - .5) * .9; S.flash = 1; U.uFlashDir.value.set(Math.sin(a), -.06, -Math.cos(a)).normalize(); const P = bg.attributes.position.array; P.fill(0); let n = 0; const D = 46, x0 = Math.sin(a) * D, z0 = -Math.cos(a) * D; const seg = (x, y, w, len, br) => { for (let i = 0; i < len && n < 119; i++) { const nx = x + (Math.random() - .5) * 2.1, ny = y - (.8 + Math.random() * .9), w2 = w * .94; P.set([x - w, y, z0, x + w, y, z0, nx + w2, ny, z0, x - w, y, z0, nx + w2, ny, z0, nx - w2, ny, z0], n++ * 18); if (br && Math.random() < .2) seg(nx, ny, w * .5, 5 + Math.random() * 7 | 0, false); x = nx; y = ny; w = w2 } }; seg(x0, 15, .11, 22, true); bg.attributes.position.needsUpdate = true; bolt.visible = true; S.boltT = .34; ev.onThunder() }
  function burst(x, y, z, c, n = 90, v = 4.6) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = v * (.75 + Math.random() * .3); spark(x, y, z, Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s, c, 1.3 + Math.random() * .8) } }
  function heart(x, y, z, c) { for (let i = 0; i < 120; i++) { const t = i / 120 * 6.283, hx = 16 * Math.pow(Math.sin(t), 3), hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); spark(x, y, z, hx * .23, hy * .23, (Math.random() - .5) * .4, c, 2 + Math.random() * .5) } }
  const COL = [[3, 1.1, .5], [3, .5, 1.3], [.6, 1.6, 3.2], [1, 3, 1.5], [3, 2.4, .8]];
  function event(n) {
    if (n === 'match') { S.rollV = 1; for (let i = 0; i < 70; i++) spark((Math.random() - .5) * 6, (Math.random() - .5) * 2, 1 + Math.random() * 4, (Math.random() - .5) * 3, 1 + Math.random() * 2, 3 + Math.random() * 4, COL[4], 1.4) }
    if (n === 'miss') S.shake = 1;
    if (n === 'heart') heart(0, 3.2, -9, COL[1]);
    if (n === 'fire') for (let i = 0; i < 9; i++) setTimeout(() => { i % 3 === 2 ? heart((Math.random() - .5) * 8, 3 + Math.random() * 3, -13, COL[1]) : burst((Math.random() - .5) * 12, 2 + Math.random() * 5, -13 - Math.random() * 6, COL[i % 5]); ev.onPop && ev.onPop() }, i * 420);
    if (n === 'strike') strike(); if (n === 'white') S.white = 1; if (n === 'wait') S.tBank = .5; if (n === 'go') S.tBank = 0; if (n === 'flyby') S.flyby = 0;
  }
  let last = 0, t = 0, slow = 0, nf = 0, acc = 0; const tmp = V(0, 0, 0), M4 = new T.Matrix4();
  function frame(now) {
    if (!S.on) return; const dt0 = Math.min(.1, (now - last) / 1000 || .016); last = now; const dt = Math.min(.05, dt0); t += dt; U.uT.value = t;
    // keep it smooth: lower the picture size on a weak phone, never drop frames
    if (!opt.fixed) { acc += dt0; nf++; if (acc > 1.6) { const fps = nf / acc; acc = 0; nf = 0; if (fps < 44 && q > .5) { if (++slow > 1) { q *= .82; slow = 0; if (q < .75) U.uSteps.value = 9; size() } } else slow = 0 } }
    if (S.lt < 1 && S.to) { S.lt = Math.min(1, S.lt + dt / S.ld); step0(ease(S.lt)) }
    const c = S.cur, k = a => 1 - Math.exp(-dt * a);
    S.speed += (S.tSpeed - S.speed) * k(1.2); U.uTravel.value += S.speed * dt; S.orbit += dt;
    const sh = SH[S.shot], o = S.orbit, dr = still ? 0 : 1; tmp.set(sh.p[0] + Math.sin(o * .16) * .7 * dr, sh.p[1] + Math.sin(o * .21) * .22 * dr, sh.p[2] + Math.cos(o * .13) * .4 * dr); S.cp.lerp(tmp, k(S.shotK)); tmp.set(...sh.l); S.cl.lerp(tmp, k(S.shotK)); S.cf += (sh.f - S.cf) * k(S.shotK);
    S.shake *= Math.exp(-dt * 1.1); const sk = (S.shake * .16 + c.storm * .018) * dr; cam.position.copy(S.cp); cam.position.x += (Math.sin(t * 37) + Math.sin(t * 23.3)) * sk * .5; cam.position.y += (Math.sin(t * 41) + Math.sin(t * 29.7)) * sk * .5 + S.lift; tmp.copy(S.cl); tmp.y += S.lift; cam.lookAt(tmp); cam.rotateZ(Math.sin(t * .23) * .012 * dr + Math.sin(t * 31) * sk * .05); cam.fov = S.cf + (W / H > .8 ? -14 : 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // the plane breathes, banks, rolls
    S.bank += (S.tBank - S.bank) * k(.9); if (S.rollV > 0) { S.roll += dt / 1.5; if (S.roll >= 1) { S.roll = 0; S.rollV = 0 } } S.py += (S.tpy - S.py) * k(.8); S.lift += (S.tLift - S.lift) * k(.6);
    rig.position.set(Math.sin(t * .5) * .1, Math.sin(t * .8) * .09 + S.py - S.shake * Math.abs(Math.sin(t * 9)) * .35, 0); if (S.flyby >= 0) { S.flyby += dt / 1.5; rig.position.z = 40 - S.flyby * 110; if (S.flyby > 1) S.flyby = 2 }
    rig.rotation.set(Math.sin(t * .6) * .015 + (S.tpy - S.py) * .12, 0, Math.sin(t * .43) * .045 + S.bank + ease(S.roll) * Math.PI * 2 + Math.sin(t * 19) * S.shake * .07); rig.visible = !S.hidePlane;
    const ud = plane.userData; ud.fans.forEach(f => f.rotation.z += dt * 26); const bl = (t % 1.25); ud.wht.material.opacity = bl < .06 || (bl > .16 && bl < .22) ? 1 : 0; ud.bel.material.opacity = (t % 1.5) < .1 ? 1 : 0; const ld = c.city; ud.ldL.material.opacity = ud.ldR.material.opacity = ld;
    key.position.copy(c.dir).multiplyScalar(20); key.position.y += 5; key.position.x += 5; key.color.copy(c.sun); key.intensity = c.key * 1.5; hemi.color.copy(c.lit); hemi.groundColor.copy(c.shade).lerp(c.hor, .3); hemi.intensity = c.amb * 2.1 + S.flash * 2.5; fill.color.copy(c.lit); fill.intensity = c.amb * 1.1; rimU.value.copy(c.hor).lerp(c.sun, .45).multiplyScalar(.9 + S.flash * 2);
    trails.forEach(k => { k.material.uniforms.c.value.copy(c.lit).multiplyScalar(.9); k.material.uniforms.o.value = c.city > .5 || S.flyby > 0 ? 0 : .26 });
    // lightning
    if (c.storm > .5) { S.nextBolt -= dt; if (S.nextBolt < 0) { strike(); S.nextBolt = 2.6 + Math.random() * 3.8 } } S.flash *= Math.exp(-dt * 5.5); if (S.flash > .2 && Math.random() < dt * 9) S.flash = Math.min(1, S.flash + .45); if (S.boltT > 0) { S.boltT -= dt; bolt.material.opacity = Math.random() > .3 ? 1 : .2; if (S.boltT <= 0) bolt.visible = false }
    puffs.forEach(p => { const u = p.userData; u.z += S.speed * 1.5 * dt; if (u.z > 12) { u.z = -80 - Math.random() * 20; u.x = (Math.random() - .5) * 34 } p.position.set(u.x, u.y + S.lift * .4, u.z); p.scale.set(u.s, u.s * .62, 1); const cl = c.y.y < 0 ? 1 : 0; const d = p.position.distanceTo(cam.position); p.material.opacity = cl * .2 * clamp((90 + u.z) / 40, 0, 1) * clamp((d - 3.5) / 6, 0, 1) * (u.hi ? .35 : 1) * (c.cov > .6 ? 0 : 1); p.material.color.copy(c.shade).lerp(c.lit, .62).lerp(c.hor, .18) });
    rain.visible = c.rain > .02; if (rain.visible) { rain.material.opacity = .26 * c.rain; for (let i = 0; i < RN; i++) { const r = rs[i]; r[1] -= dt * 15 * r[3]; r[2] += dt * 11; if (r[1] < -7) { r[1] = 7; r[0] = (Math.random() - .5) * 16 } if (r[2] > 10) r[2] = -10; const x = cam.position.x + r[0], y = cam.position.y + r[1], z = cam.position.z - 5 + r[2] * .6; rp.set([x, y, z, x + .015, y + .34 * r[3], z - .2], i * 6) } rg.attributes.position.needsUpdate = true }
    for (let i = 0; i < SN; i++) { if (sp.l[i] <= 0) { sp.p[i * 3 + 1] = -999; continue } sp.l[i] -= dt; const a = Math.max(0, sp.l[i] / sp.m[i]), k0 = sp['k' + i], dk = Math.exp(-dt * 1.5); sp.v[i * 3] *= dk; sp.v[i * 3 + 1] = sp.v[i * 3 + 1] * dk - dt * .9; sp.v[i * 3 + 2] *= dk; for (let j = 0; j < 3; j++) { sp.p[i * 3 + j] += sp.v[i * 3 + j] * dt; sp.c[i * 3 + j] = k0[j] * a * (.75 + .25 * Math.random()) } } sg.attributes.position.needsUpdate = true; sg.attributes.color.needsUpdate = true;
    meteors.forEach((m, i) => { const u = m.userData; if (c.meteors < .5) { m.visible = false; return } u.t += dt; if (u.t > 0 && !u.go) { u.go = 1; u.x = (Math.random() - .2) * 26; u.y = 15 + Math.random() * 16 } if (u.t > 0) { const f = u.t / .95; m.visible = true; m.position.set(u.x - f * 24, u.y - f * 10, -60); m.rotation.z = Math.PI + .39; m.scale.set(9, .16, 1); m.material.uniforms.o.value = Math.sin(Math.min(1, f) * Math.PI); if (f > 1) { m.visible = false; u.go = 0; u.t = -.6 - Math.random() * 2.2 } } });
    S.sky += (S.tSky - S.sky) * k(.35); sky.visible = c.skyline > .3; sky.position.z = S.sky; sky.position.y = -10 + (1 - c.skyline) * -8;
    for (const [a, b] of [['uZen', 'zen'], ['uHor', 'hor'], ['uLit', 'lit'], ['uShade', 'shade'], ['uSun', 'sun'], ['uDir', 'dir'], ['uY', 'y']]) U[a].value.copy(c[b]); U.uStars.value = c.stars; U.uCov.value = c.cov; U.uDisc.value = c.disc; U.uMount.value = c.mount; U.uAurora.value = c.aurora; U.uMilky.value = c.milky; U.uCity.value = c.city; U.uFlash.value = S.flash; U.uCam.value.copy(cam.position); M4.copy(cam.matrixWorld).setPosition(0, 0, 0); U.uInv.value.copy(M4).multiply(cam.projectionMatrixInverse);
    R.setRenderTarget(rtM); R.clear(); quad.material = mSky; R.render(qs, ortho); R.render(sc, cam);
    mBright.uniforms.t.value = rtM.texture; mBright.uniforms.px.value.set(1 / rtM.width, 1 / rtM.height); pass(mBright, rtA); const bl2 = (s, a, b, x, y) => { mBlur.uniforms.t.value = a.texture; mBlur.uniforms.d.value.set(x / a.width, y / a.height); pass(mBlur, b) };
    bl2(0, rtA, rtS, 1.5, 0); bl2(0, rtS, rtS2, 3.2, 0); bl2(0, rtS2, rtS, 6, 0); bl2(0, rtS, rtS2, 10, 0); bl2(0, rtS2, rtS, 14, 0); bl2(0, rtA, rtB, 1.2, 0); bl2(0, rtB, rtA, 0, 1.2); bl2(0, rtA, rtB, 3, 0); bl2(0, rtB, rtA, 0, 3); bl2(0, rtA, rtB, 6, 0); bl2(0, rtB, rtA, 0, 6);
    S.fade += (S.tFade - S.fade) * k(S.fadeK * 2.2); S.white *= Math.exp(-dt * 2.4); const f = mFin.uniforms; f.t.value = rtM.texture; f.b.value = rtA.texture; f.s.value = rtS.texture; f.uT.value = t; f.uFade.value = S.fade; f.uWhite.value = Math.min(1, S.white); f.uCA.value = .03 + S.shake * .12; f.uDrops.value = c.rain * .9; f.uWarm.value = S.warm; pass(mFin, null);
  }
  let raf = 0; const loop = n => { raf = requestAnimationFrame(loop); if (document.visibilityState === 'visible') frame(n) };
  return { start() { if (!raf) raf = requestAnimationFrame(loop) }, frame, setLook, shot, event, S, ev, heart, burst, fade(v, k = 1.2) { S.tFade = v; S.fadeK = k }, cut(l, s, f) { setLook(l, .01); shot(s, true); S.hidePlane = !!f; S.flyby = -1; S.py = S.tpy; S.lift = S.tLift }, info: () => ({ q, w: rtM.width, h: rtM.height }) };
}
