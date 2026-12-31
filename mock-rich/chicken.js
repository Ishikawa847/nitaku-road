// 鶏: なめらかにつないだ胴体の表面に、羽を1枚ずつ並べる（前は -z）
import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=(x,a,b)=>Math.min(b,Math.max(a,x));
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz,k=Math.hypot(a,b,c),g=Math.hypot(a/rx,b/ry,c/rz);return g<1e-6?-Math.min(rx,ry,rz):k*(k-1)/g};
const cap=(x,y,z,a,b,ra,rb)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],t=cl(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t,z-a[2]-dz*t)-ra-(rb-ra)*t};
function sdf(x,y,z){const ax=Math.abs(x);let d=ell(x,y,z,0,0,.1,.64,.6,.84);d=smin(d,ell(x,y,z,0,.08,-.4,.47,.52,.46),.25);d=smin(d,cap(x,y,z,[0,.3,-.48],[0,.9,-.66],.34,.235),.3);d=smin(d,ell(x,y,z,0,1.02,-.7,.255,.26,.29),.14);d=smin(d,cap(x,y,z,[0,.22,.6],[0,.55,.98],.34,.13),.3);return smin(d,ell(ax,y,z,.28,-.44,.04,.23,.3,.26),.2)}
const grad=(p,e=.004)=>V(sdf(p.x+e,p.y,p.z)-sdf(p.x-e,p.y,p.z),sdf(p.x,p.y+e,p.z)-sdf(p.x,p.y-e,p.z),sdf(p.x,p.y,p.z+e)-sdf(p.x,p.y,p.z-e)).normalize();
// surface nets
function skin(){const h=.052,o=[-.85,-.95,-1.2],n=[33,46,48],N=n[0]*n[1]*n[2],f=new Float32Array(N),id=new Int32Array(N).fill(-1),at=(i,j,k)=>i+n[0]*(j+n[1]*k),P=[],I=[];
 for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++)f[at(i,j,k)]=sdf(o[0]+i*h,o[1]+j*h,o[2]+k*h);
 for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){let s=0;for(let c=0;c<8;c++)if(f[at(i+(c&1),j+(c>>1&1),k+(c>>2))]<0)s++;if(s===0||s===8)continue;const p=V(o[0]+(i+.5)*h,o[1]+(j+.5)*h,o[2]+(k+.5)*h);for(let q=0;q<3;q++)p.addScaledVector(grad(p),-sdf(p.x,p.y,p.z));id[at(i,j,k)]=P.length;P.push(p)}
 const S=[1,n[0],n[0]*n[1]];for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){const c=at(i,j,k);for(let a=0;a<3;a++){const x=f[c]<0,y=f[c+S[a]]<0;if(x===y)continue;const u=S[(a+1)%3],v=S[(a+2)%3],q=[id[c],id[c-u],id[c-u-v],id[c-v]];if(!x)q.reverse();I.push(q[0],q[1],q[2],q[0],q[2],q[3])}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P.flatMap(p=>[p.x,p.y,p.z]),3));g.setAttribute('normal',new T.Float32BufferAttribute(P.flatMap(p=>grad(p).toArray()),3));g.setIndex(I);return{g,P}}
// 羽1枚: 長さ方向 +z、表 +y。根元を暗くして重なりの影を出す
function feather(w,bend,seg=4){const p=[],c=[],I=[],n=[];for(let i=0;i<=seg;i++){const t=i/seg,hw=w*Math.sqrt(Math.max(0,Math.sin(Math.PI*Math.min(1,.13+t*.87))))*(t===1?.12:1),y=bend*t*t,b=.5+.5*Math.min(1,t*1.5);for(const s of[-1,0,1]){p.push(s*hw,y-(s?.10*w:0),t);n.push(s*.38,1,-2*bend*t);const q=b*(s?1:.95);c.push(q,q*.985,q*.955)}if(i<seg){const a=i*3;for(const k of[0,1])I.push(a+k,a+k+3,a+k+1,a+k+1,a+k+3,a+k+4)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(I);return g}
const plume=(list,geo,mat,par)=>{const m=new T.InstancedMesh(geo,mat,list.length),M=new T.Matrix4(),X=V(),Z=V(),Y=V();list.forEach((f,i)=>{Z.copy(f.d).normalize();X.crossVectors(f.n,Z).normalize();Y.crossVectors(Z,X);M.makeBasis(X.clone().multiplyScalar(f.s*(f.w||1)),Y.clone().multiplyScalar(f.s),Z.clone().multiplyScalar(f.s)).setPosition(f.p);m.setMatrixAt(i,M);m.setColorAt(i,f.c)});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;par.add(m);return m};
export function makeChicken(){
 const root=new T.Group(),b=new T.Group();b.position.y=1.16;root.add(b);
 const fm=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72,emissive:'#fff3e0',emissiveIntensity:.07}),un=new T.MeshStandardMaterial({color:'#eee6d8',roughness:1}),red=new T.MeshPhysicalMaterial({color:'#c4150f',roughness:.42,sheen:.6,sheenColor:new T.Color('#ff7a5a'),sheenRoughness:.5}),or=new T.MeshStandardMaterial({color:'#ef9a1c',roughness:.42}),leg=new T.MeshStandardMaterial({color:'#e9a22b',roughness:.5}),blk=new T.MeshPhysicalMaterial({color:'#0b0d10',roughness:.06,clearcoat:1}),iris=new T.MeshStandardMaterial({color:'#e2701a',roughness:.25});
 const add=(g,m,x,y,z,p=b)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o},tint=(w)=>{const v=.9+rnd()*.12;return new T.Color(v,v*(1-.035*w),v*(1-.13*w))};
 const {g,P}=skin();add(g,un,0,0,0);
 const L=[];for(const p0 of P)for(let r=0;r<2;r++){const p=p0.clone();p.x+=(rnd()-.5)*.05;p.y+=(rnd()-.5)*.05;p.z+=(rnd()-.5)*.05;const n=grad(p);p.addScaledVector(n,-sdf(p.x,p.y,p.z)-.004);
  const head=p.y>.82,neck=cl((p.y-.3)/.4,0,1)*(p.z<0?1:0);if(rnd()<(head?.1:p.z>.35?.12:.42))continue;if(p.y<-.62)continue;if(head&&p.z<-.9&&Math.abs(p.x)<.09)continue;if(head&&Math.hypot(Math.abs(p.x)-.235,p.y-1.07,p.z+.76)<.085)continue;
  const fl=V((rnd()-.5)*.35,-.28-neck*.95,1-neck*.72);if(head)fl.set((rnd()-.5)*.2,-.35,1);const d=fl.addScaledVector(n,-fl.dot(n)).normalize().addScaledVector(n,head?.12:.17+rnd()*.12);
  L.push({p,n,d,s:head?.1:.17+.09*(1-neck)+rnd()*.04,w:neck&&!head?.72:1,c:tint(neck*.9+rnd()*.5)})}
 plume(L,feather(.32,-.10),fm,b);
 // 翼
 const wings=[-1,1].map(s=>{const w=new T.Group();w.position.set(s*.55,.2,-.3);b.add(w);const e=add(new T.SphereGeometry(.3,18,14),un,s*.06,-.12,.3,w);e.scale.set(.3,.85,1.35);const F=[],N=V(s,.12,0);
  for(let r=0;r<4;r++){const n=[7,8,8,6][r];for(let j=0;j<n;j++){const u=j/(n-1);F.push({p:V(s*(.17-.012*r),.1-.12*r-.05*u+.02*Math.sin(u*3),-.06+u*(.44+.07*r)),n:N,d:V(s*.05,-.5+.32*u-.05*r,.85),s:[.27,.34,.46,.62][r]*(1-.16*Math.abs(u-.5)),w:[1,.95,.72,.55][r],c:tint(r*.35)})}}
  F.reverse();plume(F,feather(.3,-.06,5),fm,w);return w});
 // 尾
 const tail=new T.Group();tail.position.set(0,.36,.72);b.add(tail);const K=[];for(let r=0;r<3;r++)for(let k=-4;k<=4;k++){const a=k*.17*(1-.12*r);K.push({p:V(k*.035,.05*r-.02*Math.abs(k),.05-.05*r),n:V(Math.sin(a)*.75,.45,-.9),d:V(Math.sin(a)*1.05,1.0-.1*Math.abs(k),.62-.12*r),s:(.98-.055*Math.abs(k))*(1-.2*r),w:.62,c:tint(.3+.4*(r%2))})}plume(K,feather(.27,-.42,8),fm,tail).receiveShadow=false;
 // 顔
 const sh=new T.Shape();sh.moveTo(-.30,0);for(const[x,y,q]of[[-.27,.2,-.19],[-.12,.31,-.06],[.03,.34,.09],[.17,.27,.21],[.29,.16,.31]]){sh.quadraticCurveTo(x-.06,y*.8,x,y);sh.quadraticCurveTo(x+.05,y*.75,q,.1)}sh.lineTo(.27,-.03);sh.lineTo(-.26,-.06);
 const cg=new T.ExtrudeGeometry(sh,{depth:.035,bevelEnabled:true,bevelThickness:.03,bevelSize:.025,bevelSegments:4,curveSegments:8});cg.translate(0,0,-.017);cg.rotateY(-Math.PI/2);const comb=add(cg,red,0,1.24,-.72);
 const bk=(r,l,y,rx,m=or)=>{const c=add(new T.ConeGeometry(r,l,20,6),m,0,y,-1.08);c.geometry.rotateX(-Math.PI/2);const q=c.geometry.attributes.position;for(let i=0;i<q.count;i++){const t=(l/2-q.getZ(i))/l;q.setY(i,q.getY(i)-t*t*.055)}c.geometry.computeVertexNormals();c.rotation.x=rx;return c};bk(.105,.34,1.02,0);bk(.075,.22,.965,.12);
 for(const s of[-1,1]){const w=add(new T.SphereGeometry(.085,18,14),red,s*.075,.8,-.95);w.scale.set(.62,1.5,.8);const f=add(new T.SphereGeometry(.105,18,14),red,s*.185,1.05,-.79);f.scale.set(.6,.95,1.05);add(new T.SphereGeometry(.066,20,16),iris,s*.222,1.085,-.8);const p=add(new T.SphereGeometry(.05,18,14),blk,s*.25,1.088,-.81);p.scale.set(.8,1,1);const br=add(new T.SphereGeometry(.08,14,10),new T.MeshStandardMaterial({color:'#e9e3d6',roughness:.9}),s*.225,1.165,-.8);br.scale.set(.6,.3,1.15);br.rotation.x=-.38}
 // 脚
 const legs=[-1,1].map(s=>{const l=new T.Group();l.position.set(s*.27,.66,.05);root.add(l);const dr=add(new T.SphereGeometry(.17,16,12),un,0,.0,0,l);dr.scale.set(1,1.3,1);const D=[];for(let i=0;i<46;i++){const a=i*2.4,y=.12-.3*(i/46),R=.17*Math.sqrt(Math.max(.1,1-(y/.24)**2)),n=V(Math.cos(a),.1,Math.sin(a));D.push({p:V(n.x*R,y,n.z*R),n,d:V(n.x*.12,-1,n.z*.12+.15),s:.17,w:.9,c:tint(.5)})}plume(D,feather(.32,-.06),fm,l);
  add(new T.CylinderGeometry(.05,.062,.5,12,5),leg,0,-.38,0,l);for(let i=0;i<5;i++){const q=add(new T.TorusGeometry(.055,.011,6,14),leg,0,-.24-i*.075,0,l);q.rotation.x=Math.PI/2}
  const ft=new T.Group();ft.position.y=-.62;l.add(ft);for(const[a,n]of[[-.5,.3],[0,.36],[.5,.3],[Math.PI,.19]]){const t=new T.Group();t.rotation.y=a;ft.add(t);const c=add(new T.CapsuleGeometry(.04,n,4,10),leg,0,0,-n/2-.02,t);c.rotation.x=Math.PI/2;const k=add(new T.ConeGeometry(.028,.12,8),blk,0,-.008,-n-.09,t);k.rotation.x=-Math.PI/2-.25}l.userData.foot=ft;return l});
 root.scale.setScalar(1.14);return{root,b,wings,tail,legs,comb,feathers:L.length+58+54+92}}
