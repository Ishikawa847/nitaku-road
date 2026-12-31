import * as T from 'three';import {F} from './formulas.js';
const $=i=>document.getElementById(i),A='#e8432a',B='#1f57d8',box=$('game');
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,preserveDrawingBuffer:true});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;
const S=new T.Scene(),HZ=new T.Color('#a9dcd6');S.background=HZ;S.fog=new T.Fog(HZ,46,135);
const cam=new T.PerspectiveCamera(44,1,.1,400);
S.add(new T.HemisphereLight('#e9fbff','#4f8d86',1.75));const sun=new T.DirectionalLight('#fff0cf',2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-24,right:24,top:34,bottom:-34,near:1,far:90});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;S.add(sun,sun.target);
const mt=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.85,...o}),mesh=(g,m,x=0,y=0,z=0,p=S)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
// sea
const sea=new T.Mesh(new T.PlaneGeometry(500,500).rotateX(-Math.PI/2),new T.ShaderMaterial({fog:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{t:{value:0},s:{value:0}}]),vertexShader:`varying vec3 w;
#include <fog_pars_vertex>
void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,fragmentShader:`varying vec3 w;uniform float t,s;
#include <fog_pars_fragment>
vec2 h(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
float v(vec2 x){vec2 n=floor(x),f=fract(x);float a=9.,b=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j),o=.5+.42*sin(t*.9+6.28*h(n+g)),r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
void main(){vec2 p=vec2(w.x,w.z-s);float c=1.-smoothstep(.02,.11,v(p*.22+.25*sin(p.yx*.5+t*.5)));float d=1.-smoothstep(.0,.16,v(p*.09+4.));vec3 k=mix(vec3(.012,.20,.235),vec3(.02,.33,.34),.5+.5*sin(p.x*.06+sin(p.y*.05)*2.));k+=vec3(.10,.30,.28)*c*.42+vec3(.02,.09,.09)*d;gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
#include <fog_fragment>
}`}));sea.position.y=-7;S.add(sea);
// bridge: repeating 12-unit bays that slide towards the camera
const W=11,BAY=12,NB=16,road=mt('#8f979b'),edge=mt('#c9cbc4'),steel=mt('#51626b'),conc=mt('#d8d6ca'),line=mt('#f4f1e2'),bays=[];
const noise=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,256,256);for(let i=0;i<5200;i++){x.fillStyle=`rgba(${Math.random()<.5?'40,50,55':'255,255,255'},${Math.random()*.16})`;x.fillRect(Math.random()*256,Math.random()*256,2,2)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);t.colorSpace=T.SRGBColorSpace;return t})();road.map=noise;
for(let i=0;i<NB;i++){const g=new T.Group();g.userData.parts=[];
 for(const s of[-1,1]){g.userData.parts.push(mesh(new T.BoxGeometry(W/2-.02,.6,BAY-.06),road,s*W/4,-.3,0,g));
  mesh(new T.BoxGeometry(.7,.5,BAY),edge,s*(W/2+.3),.1,0,g);for(let k=0;k<4;k++)mesh(new T.BoxGeometry(.16,1.3,.16),steel,s*(W/2+.3),.95,-4.5+k*3,g);mesh(new T.BoxGeometry(.2,.16,BAY),steel,s*(W/2+.3),1.55,0,g);mesh(new T.BoxGeometry(.12,.1,BAY),steel,s*(W/2+.3),1,0,g);
  if(i%2===0){mesh(new T.BoxGeometry(1.9,11,1.9),conc,s*(W/2+1.35),-4.6,0,g);mesh(new T.BoxGeometry(2.3,.45,2.3),conc,s*(W/2+1.35),1.1,0,g)}}
 for(let k=0;k<2;k++){const l=mesh(new T.BoxGeometry(.2,.02,3),line,0,.012,-3+k*6,g);l.castShadow=false}
 S.add(g);bays.push(g)}
// buoys and islets
const deco=[];for(let i=0;i<12;i++){const g=new T.Group(),s=i%2?1:-1,x=s*(17+((i*37)%19));if(i%3===0){const r=2.4+i%4;mesh(new T.IcosahedronGeometry(r,1),mt('#cdbb8a',{flatShading:true}),0,-.6*r,0,g).scale.y=.55;mesh(new T.IcosahedronGeometry(r*.7,1),mt('#4e9a55',{flatShading:true}),0,.0,0,g).scale.y=.75}else{mesh(new T.CylinderGeometry(.7,.9,.8,16),mt(i%2?'#e8432a':'#ffc21f'),0,.2,0,g);mesh(new T.ConeGeometry(.55,1.6,16),mt('#fff'),0,1.3,0,g)}g.position.set(x,-6.9,0);g.userData.z=-i*16;S.add(g);deco.push(g)}
// chicken
const chick=new T.Group();S.add(chick);const wh=mt('#fffdf6'),cream=mt('#f1e7d2'),red=mt('#dd2a22'),or=mt('#f6931d'),blk=mt('#17252b',{roughness:.3}),C={};{
 const b=C.b=new T.Group();b.position.y=1.12;chick.add(b);const sp=(r,m,x,y,z,sx,sy,sz,p=b)=>{const o=mesh(new T.SphereGeometry(r,28,20),m,x,y,z,p);o.scale.set(sx,sy,sz);return o};
 sp(.72,wh,0,0,.05,.95,.92,1.16);sp(.5,wh,0,.28,-.42,.92,1.1,.9);
 const h=C.h=new T.Group();h.position.set(0,.62,-.58);b.add(h);sp(.4,wh,0,.22,0,1,1.08,1,h);const bk=mesh(new T.ConeGeometry(.15,.36,16),or,0,.18,-.5,h);bk.rotation.x=-Math.PI/2;bk.scale.x=1.2;sp(.12,red,0,-.03,-.4,.8,1.5,.7,h);
 for(const[y,z,r]of[[.62,-.2,.14],[.72,.0,.18],[.62,.2,.14]])sp(r,red,0,y,z,.55,1.2,1,h);for(const s of[-1,1])sp(.065,blk,s*.33,.27,-.2,.7,1.15,1,h);
 C.w=[-1,1].map(s=>{const w=new T.Group();w.position.set(s*.62,.14,-.08);b.add(w);for(let k=0;k<3;k++){const o=sp(.36-.05*k,k?cream:wh,s*.05,-.18-.05*k,.12+.2*k,.32,.78,1.15,w);o.rotation.x=-.35}return w});
 C.t=new T.Group();C.t.position.set(0,.3,.72);b.add(C.t);for(let k=-2;k<=2;k++){const o=sp(.24,k%2?cream:wh,k*.13,.32-.05*Math.abs(k),.14,.42,1.9,.75,C.t);o.rotation.set(.45,0,-k*.24)}
 C.l=[-1,1].map(s=>{const l=new T.Group();l.position.set(s*.27,.62,.05);chick.add(l);mesh(new T.CylinderGeometry(.065,.065,.55,10),or,0,-.3,0,l);for(const a of[-.45,0,.45]){const f=mesh(new T.BoxGeometry(.09,.07,.4),or,Math.sin(a)*-.14,-.58,-.15,l);f.rotation.y=a}return l});chick.scale.setScalar(1.12)}
// gates
const img=(svg,col)=>new Promise(r=>{const i=new Image;i.onload=()=>r(i);i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replaceAll('currentColor',col))});
const PW=4.7,PH=3.9,panel=async(col,key)=>{const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*PH/PW);const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,c.height);x.fillStyle=col;x.fillRect(0,0,c.width,c.height);g.addColorStop(0,'rgba(255,255,255,.26)');g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.2)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=16;x.strokeRect(26,26,c.width-52,c.height-52);
 if(key){const i=await img(F[key],'#fff'),k=Math.min(c.width*.76/i.width,c.height*.62/i.height,4.6),w=i.width*k,h=i.height*k;x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=18;x.shadowOffsetY=8;x.drawImage(i,(c.width-w)/2,(c.height-h)/2,w,h)}else{x.fillStyle='#fff';x.font='900 420px "Zen Kaku Gothic New","Hiragino Sans",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('？',c.width/2,c.height/2)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const gates=[];for(let k=0;k<5;k++){const g=new T.Group();g.userData.p=[A,B].map((col,j)=>{const s=j?1:-1,h=new T.Group();h.position.x=s*2.72;g.add(h);const fr=mt(col);for(const q of[-1,1])mesh(new T.BoxGeometry(.34,PH+.7,.5),fr,q*(PW/2+.02),(PH+.7)/2,0,h);mesh(new T.BoxGeometry(PW+.7,.42,.62),mt('#fff'),0,PH+.75,0,h);const m=mesh(new T.PlaneGeometry(PW,PH),new T.MeshBasicMaterial({transparent:true,opacity:.95,side:T.DoubleSide}),0,PH/2+.4,.1,h);m.receiveShadow=false;return m});S.add(g);gates.push(g)}
const blank=await Promise.all([panel(A),panel(B)]);const cache={};const tex=async(c,k)=>cache[k]??=await panel(c,k);
// particles
const NP=130,cf=new T.InstancedMesh(new T.PlaneGeometry(.26,.42),new T.MeshBasicMaterial({side:T.DoubleSide}),NP),fe=new T.InstancedMesh(new T.SphereGeometry(.17,8,6).scale(.45,1.5,.16),wh,60),dm=new T.Object3D(),rs=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5;return x-Math.floor(x)};for(let i=0;i<NP;i++)cf.setColorAt(i,new T.Color(['#ffc21f','#fff','#e8432a','#1f57d8','#37b36b'][i%5]));cf.frustumCulled=fe.frustumCulled=false;S.add(cf,fe);
// screens
const ST={
 title:{n:'タイトル',cam:[2.6,2.3,-7.4,2.5,1.25,.2],q:null},
 early:{n:'序盤（3問目）',q:['q3a','q3b'],no:3,sec:5,x:-1.2,gz:-11.5},
 late:{n:'終盤（9問目）',q:['q9a','q9b'],no:9,sec:11,x:1.2,gz:-11.5},
 good:{n:'正解',q:['q10a','q10b'],no:10,x:-2.7,gz:1.4,conf:1},
 over:{n:'ゲームオーバー',q:['q9a','q9b'],no:9,x:2.7,gz:4.5,fall:1,cam:[1.2,8.6,8.6,5.0,-1.6,-2.2]},
 clear:{n:'クリア',cam:[-2.7,2.3,-6.4,-1.75,1.55,.2],conf:2}};
let st='early',px=0,tx=0,t0=0;const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const flip=(k,c)=>`<div style="background:${c}">${F[k]}`;
async function show(k){st=k;const s=ST[k];for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',b.dataset.k===k);
 const play=k==='early'||k==='late'||k==='good';$('hud').hidden=!play;$('card').hidden=$('note').hidden=k==='good';$('keys').hidden=!(k==='early'||k==='late');$('title').hidden=k!=='title';$('good').hidden=k!=='good';$('res').hidden=!(k==='over'||k==='clear');
 if(play){$('eggs').innerHTML=Array.from({length:10},(_,i)=>`<i class="${i<s.no-(k==='good'?0:1)?'d':i===s.no-1?'n':''}"></i>`).join('');$('fa').innerHTML=F[s.q[0]];$('fb').innerHTML=F[s.q[1]];$('sec').textContent=s.sec?`${s.sec}秒`:'';$('note').textContent=`${s.no} / 10問目`}
 if(k==='good')$('goodf').innerHTML=F.e10+'<small>主値で比べています</small>';
 if(k==='over')$('box').innerHTML=`<h2 class="dela">9問目で転落</h2><p>正解は、赤いゲートのガウス積分でした。</p><div class="cmp">${flip('e9a',A)}<span>大きい</span></div>${flip('e9b',B)}<span>選んだ方</span></div></div><p>ガウス積分の値は√π。右の無限和はバーゼル問題とよばれ、π²/6になります。</p><span class="go dela" style="justify-self:start">もう一度</span>`;
 if(k==='clear')$('box').innerHTML=`<h2 class="dela">10問クリア！</h2><p>虚数の虚数乗まで、すべて正解しました。</p><p style="font-size:20px">タイム 1分28秒<br>自己ベスト 1分21秒</p><span class="go dela" style="justify-self:start">もう一度走る</span>`;
 px=tx=s.x||0;t0=performance.now();for(let i=0;i<5;i++){const own=i===0&&s.q;for(let j=0;j<2;j++){const m=gates[i].userData.p[j].material;m.map=own?await tex(j?B:A,s.q[j]):blank[j];m.needsUpdate=true}}}
for(const k in ST){const b=document.createElement('button');b.textContent=ST[k].n;b.dataset.k=k;b.onclick=()=>show(k);document.querySelector('nav').append(b)}
addEventListener('keydown',e=>{if(st!=='early'&&st!=='late')return;const d={ArrowLeft:-1,a:-1,ArrowRight:1,d:1}[e.key];if(d){tx=d*2.7;e.preventDefault()}});
function draw(now){const s=ST[st],t=still?1.13:now/1000,e=(now-t0)/1000,run=!s.fall&&st!=='clear'&&st!=='title',w=box.clientWidth,h=box.clientHeight,sz=R.getSize(new T.Vector2());if(sz.x!==w||sz.y!==h){R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(w,h,false)}
 const go=run?t*11:0,gc=((e*3.2)%8);cam.aspect=w/h;const nar=Math.max(1,1.25/cam.aspect);
 if(s.cam){const c=s.cam;cam.fov=42*Math.min(1.5,nar);cam.position.set(c[0]+Math.sin(t*.4)*.15,c[1],c[2]);cam.lookAt(c[3],c[4],c[5])}else{cam.fov=43*Math.min(1.55,nar);cam.position.set(0,12.6,11.6);cam.lookAt(0,0,-9.6)}cam.updateProjectionMatrix();
 sun.position.set(-15,26,st==='title'||st==='clear'?-24:14);sun.target.position.set(0,0,-10);sea.material.uniforms.t.value=t;sea.material.uniforms.s.value=go;
 bays.forEach((b,i)=>{b.position.z=24-i*BAY+(go%(BAY*2));for(const p of b.userData.parts){p.visible=true;p.rotation.set(0,0,0);p.position.y=-.3}if(s.fall&&i===2){b.userData.parts[1].visible=false}});
 deco.forEach(d=>{d.position.z=30-((-d.userData.z-go)%192+192)%192});
 gates.forEach((g,i)=>{g.visible=st!=='title'&&st!=='clear';const base=s.gz??-15.5;g.position.z=(i?base-i*21:base)+(run&&st!=='good'&&!still?Math.sin(t*.5)*.9:0);for(const m of g.userData.p)m.material.opacity=i?.8:.96;if(i===0&&(st==='good'||s.fall))g.visible=false});
 px+=(tx-px)*.14;const ph=t*13,f=s.fall,y=f?-1.1+Math.sin(t*2)*.25:0;chick.position.set(px,y+(run?Math.abs(Math.sin(ph))*.17:st==='clear'?Math.abs(Math.sin(t*5))*.75:0),f?-.4:0);chick.rotation.set(f?.5:0,f?.7:st==='title'?-.35:st==='clear'?.25:-(tx-px)*.18,f?-.55+Math.sin(t*3)*.12:-(tx-px)*.12);
 C.b.rotation.x=run?-.10+Math.sin(ph*2)*.04:0;C.h.rotation.x=run?Math.sin(ph*2)*.12:Math.sin(t*2)*.06;C.l.forEach((l,i)=>l.rotation.x=run?Math.sin(ph+i*Math.PI)*.95:f?Math.sin(t*16+i*3)*.6:0);const fl=f?1.25+Math.sin(t*26)*.75:st==='clear'?.9+Math.sin(t*18)*.6:run?.18+Math.abs(Math.sin(ph))*.22:.08;C.w.forEach((o,i)=>o.rotation.z=(i?1:-1)*fl);
 rub.visible=!!f;if(f)rub.children.forEach((r,i)=>{r.position.y=r.userData.y+Math.sin(t*1.6+i)*.15;r.rotation.x=r.userData.r+Math.sin(t+i)*.1});
 for(let i=0;i<NP;i++){const q=s.conf?1:0,L=(rs(i,1)*3+t*.75)%3/3;dm.position.set((rs(i,2)-.5)*(s.conf===2?11:13)+(s.conf===2?-1:0),(s.conf===2?6.5:7.5)*(1-L)+.1,(rs(i,3)-.5)*(s.conf===2?7:13)-(s.conf===2?-2:2));dm.rotation.set(t*3+i,t*2+i*2,i);dm.scale.setScalar(q);dm.updateMatrix();cf.setMatrixAt(i,dm.matrix)}cf.instanceMatrix.needsUpdate=true;
 for(let i=0;i<60;i++){const on=(f&&i<34)||(st==='good'&&i<26),a=rs(i,5)*6.28,L=(rs(i,6)+t*.28)%1,r=.7+L*2.8;dm.position.set(chick.position.x+Math.cos(a)*r,chick.position.y+1.2+(rs(i,7)-.1)*2.6-L*.6,chick.position.z+Math.sin(a)*r);dm.rotation.set(a+t*2,i,t+i);dm.scale.setScalar(on?.75+.5*rs(i,8):0);dm.updateMatrix();fe.setMatrixAt(i,dm.matrix)}fe.instanceMatrix.needsUpdate=true;
 R.render(S,cam)}
const rub=new T.Group();S.add(rub);for(let i=0;i<15;i++){const r=mesh(new T.BoxGeometry(.7+rs(i,1)*1.5,.55,.7+rs(i,2)*1.6),road,.9+rs(i,3)*4.4,0,-5+rs(i,4)*9.6,rub);r.userData={y:-1.3-rs(i,5)*3.8,r:rs(i,6)*2};r.rotation.set(rs(i,6)*2,rs(i,7)*3,rs(i,8)*1.4-.7)}
await document.fonts.load('900 40px "Zen Kaku Gothic New"','？').catch(()=>{});
await show(ST[location.hash.slice(1)]?location.hash.slice(1):'early');window.mock={show,draw,states:Object.keys(ST)};R.setAnimationLoop(draw);
