// 橋・海・ゲート・カメラ。Game の状態を受け取って描くだけで、進行には関わらない。
import * as T from 'three';
import { Chicken, type Pose } from './chicken.ts';
import { FORMULAS } from './formulas.ts';
import { BAY, LANE_X, type Game } from './game.ts';

const RED = '#e8432a';
const BLUE = '#1f57d8';
const HORIZON = '#a9dcd6';
const ROAD_W = 11;
const BAYS = 16;
const PANEL_W = 4.7;
const PANEL_H = 3.9;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
/** 毎回同じ値になる乱数（瓦れきや紙吹雪の配置用） */
const hash = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5;
  return x - Math.floor(x);
};
const std = (color: string, extra: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

const SEA_VERTEX = `varying vec3 w;
#include <fog_pars_vertex>
void main(){
  w=(modelMatrix*vec4(position,1.)).xyz;
  vec4 mvPosition=viewMatrix*vec4(w,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
const SEA_FRAGMENT = `varying vec3 w;uniform float t,s;
#include <fog_pars_fragment>
vec2 h(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
// セルの境目までの距離 = 水面の網目模様
float v(vec2 x){
  vec2 n=floor(x),f=fract(x);float a=9.,b=9.;
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
    vec2 g=vec2(i,j),o=.5+.42*sin(t*.9+6.28*h(n+g)),r=g+o-f;float d=dot(r,r);
    if(d<a){b=a;a=d;}else if(d<b)b=d;
  }
  return sqrt(b)-sqrt(a);
}
void main(){
  vec2 p=vec2(w.x,w.z-s);
  float c=1.-smoothstep(.02,.11,v(p*.22+.25*sin(p.yx*.5+t*.5)));
  float d=1.-smoothstep(.0,.16,v(p*.09+4.));
  vec3 k=mix(vec3(.012,.20,.235),vec3(.02,.33,.34),.5+.5*sin(p.x*.06+sin(p.y*.05)*2.));
  k+=vec3(.10,.30,.28)*c*.42+vec3(.02,.09,.09)*d;
  gl_FragColor=vec4(k,1.);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

interface Door {
  canvas: HTMLCanvasElement;
  texture: T.CanvasTexture;
  mesh: T.Mesh;
  material: T.MeshBasicMaterial;
  color: string;
}

export class World {
  private readonly renderer: T.WebGLRenderer;
  private readonly scene = new T.Scene();
  private readonly camera = new T.PerspectiveCamera(43, 1, 0.1, 400);
  private readonly sun = new T.DirectionalLight('#fff0cf', 2.5);
  private readonly sea: T.ShaderMaterial;
  private readonly bays: { group: T.Group; slabs: T.Mesh[] }[] = [];
  private readonly deco: T.Group[] = [];
  private readonly gate = new T.Group();
  private readonly doors: Door[];
  private readonly chicken = new Chicken();
  private readonly rubble = new T.Group();
  private readonly confetti: T.InstancedMesh;
  private readonly feathers: T.InstancedMesh;
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly dummy = new T.Object3D();
  private readonly eye = new T.Vector3();
  private readonly look = new T.Vector3();
  private readonly road = std('#8f979b');
  private readonly box: HTMLElement;
  private readonly calm: boolean;
  private stride = 0;
  private lastDistance = 0;
  private lastX = 0;
  private lean = 0;
  private maxRatio = 2;

  constructor(canvas: HTMLCanvasElement, box: HTMLElement, calm: boolean) {
    this.box = box;
    this.calm = calm;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.renderer.toneMapping = T.NoToneMapping;

    const { scene, sun } = this;
    scene.background = new T.Color(HORIZON);
    scene.fog = new T.Fog(HORIZON, 46, 135);
    scene.add(new T.HemisphereLight('#e9fbff', '#4f8d86', 1.75));
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 34, bottom: -34, near: 1, far: 90 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    sun.target.position.set(0, 0, -10);
    scene.add(sun, sun.target);

    this.sea = new T.ShaderMaterial({
      fog: true,
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { t: { value: 0 }, s: { value: 0 } }]),
      vertexShader: SEA_VERTEX,
      fragmentShader: SEA_FRAGMENT,
    });
    const sea = new T.Mesh(new T.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), this.sea);
    sea.position.y = -7;
    scene.add(sea);

    this.buildBridge();
    this.buildDeco();
    this.doors = this.buildGate();
    this.buildRubble();
    scene.add(this.chicken.root);

    this.confetti = new T.InstancedMesh(new T.PlaneGeometry(0.26, 0.42), new T.MeshBasicMaterial({ side: T.DoubleSide }), 130);
    const colors = ['#ffc21f', '#ffffff', RED, BLUE, '#37b36b'];
    for (let i = 0; i < this.confetti.count; i++) this.confetti.setColorAt(i, new T.Color(colors[i % colors.length]));
    this.feathers = new T.InstancedMesh(new T.SphereGeometry(0.17, 8, 6).scale(0.45, 1.5, 0.16), Chicken.white, 40);
    this.confetti.frustumCulled = this.feathers.frustumCulled = false;
    scene.add(this.confetti, this.feathers);
  }

  /** ゲートに描く数式を、始まる前にすべて読み込む */
  async load(): Promise<void> {
    await Promise.all(
      Object.entries(FORMULAS).map(async ([tex, svg]) => {
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replaceAll('currentColor', '#fff'));
        await img.decode();
        this.images.set(tex, img);
      }),
    );
  }

  setQuestion(left: string, right: string): void {
    this.paint(this.doors[0]!, left);
    this.paint(this.doors[1]!, right);
  }

  /** 遅い端末では解像度を下げる。下げられたら true */
  lowerQuality(): boolean {
    const now = this.renderer.getPixelRatio();
    if (now <= 0.75) return false;
    this.maxRatio = Math.max(0.75, now * 0.75);
    return true;
  }

  draw(game: Game, t: number, dt: number): void {
    const w = this.box.clientWidth;
    const h = this.box.clientHeight;
    const ratio = Math.min(devicePixelRatio, this.maxRatio);
    const size = this.renderer.getSize(new T.Vector2());
    if (size.x !== w || size.y !== h || this.renderer.getPixelRatio() !== ratio) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
    }

    const { phase, distance } = game;
    const front = phase === 'title' || phase === 'clear';
    const falling = game.fall >= 0;
    const go = front ? 0 : distance;

    // 足の動きは進んだ距離に合わせる
    if (distance < this.lastDistance) this.lastDistance = distance;
    this.stride += Math.min(distance - this.lastDistance, 1.2) * 1.25;
    this.lastDistance = distance;
    if (dt > 0) this.lean += (T.MathUtils.clamp((game.x - this.lastX) / dt / 11, -2.7, 2.7) - this.lean) * Math.min(1, dt * 14);
    this.lastX = game.x;

    const pose: Pose = falling ? 'fall' : phase === 'title' ? 'idle' : phase === 'clear' ? 'joy' : 'run';
    const px = front ? 0 : game.x;
    this.chicken.animate(pose, t, this.stride, this.lean);
    this.chicken.root.position.x = px;
    this.chicken.root.position.z = 0;
    if (falling) this.chicken.root.position.y = -1.1 * smooth((game.fall - 0.2) / 0.5) + Math.sin(t * 2) * 0.2;

    this.sea.uniforms.t!.value = this.calm ? 1 : t;
    this.sea.uniforms.s!.value = go;
    this.drawBridge(go, falling, game.chosen);
    this.deco.forEach((d, i) => (d.position.z = 30 - (((i * 16 - go) % 192) + 192) % 192));
    // 一時停止中に数式を読めないよう、ゲートも隠す
    this.drawGate(game, front || falling || game.paused);
    this.drawRubble(game, falling, px);
    this.drawParticles(phase, falling, t, px);
    this.aim(game, t, px, front, falling, w / h);
    this.sun.position.set(-15, 26, front ? -24 : 14);
    this.renderer.render(this.scene, this.camera);
  }

  private aim(game: Game, t: number, px: number, front: boolean, falling: boolean, aspect: number): void {
    const { camera, eye, look } = this;
    const narrow = Math.max(1, 1.25 / aspect);
    const sway = this.calm ? 0 : Math.sin(t * 0.4) * 0.15;
    if (front) {
      camera.fov = 42 * Math.min(1.5, narrow);
      if (game.phase === 'title') {
        eye.set(2.6 + sway, 2.3, -7.4);
        look.set(2.5, 1.25, 0.2);
      } else {
        eye.set(-2.7 + sway, 2.3, -6.4);
        look.set(-1.75, 1.55, 0.2);
      }
    } else {
      camera.fov = 43 * Math.min(1.55, narrow);
      eye.set(0, 12.6, 11.6);
      look.set(0, 0, -9.6);
      if (falling) {
        const k = smooth(game.fall / 0.7);
        eye.lerp(new T.Vector3(px - 1.5 + sway, 8.6, 8.6), k);
        // 横長の画面では右に結果が出るので、鶏を左に寄せる
        look.lerp(new T.Vector3(px + (aspect > 1 ? 2.3 : 0), aspect > 1 ? -1.6 : -4.6, -2.2), k);
        if (!this.calm) eye.y += Math.sin(t * 60) * 0.12 * Math.exp(-game.fall * 5);
      }
    }
    camera.aspect = aspect;
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }

  private mesh(g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, parent: T.Object3D): T.Mesh {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  private buildBridge(): void {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,50,55' : '255,255,255'},${Math.random() * 0.16})`;
      x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const grain = new T.CanvasTexture(c);
    grain.wrapS = grain.wrapT = T.RepeatWrapping;
    grain.repeat.set(3, 3);
    grain.colorSpace = T.SRGBColorSpace;
    this.road.map = grain;

    const edge = std('#c9cbc4');
    const steel = std('#51626b');
    const concrete = std('#d8d6ca');
    const line = std('#f4f1e2');
    const slab = new T.BoxGeometry(ROAD_W / 2 - 0.02, 0.6, BAY - 0.06);
    const curb = new T.BoxGeometry(0.7, 0.5, BAY);
    const post = new T.BoxGeometry(0.16, 1.3, 0.16);
    const rail = new T.BoxGeometry(0.2, 0.16, BAY);
    const bar = new T.BoxGeometry(0.12, 0.1, BAY);
    const pier = new T.BoxGeometry(1.9, 11, 1.9);
    const cap = new T.BoxGeometry(2.3, 0.45, 2.3);
    const dash = new T.BoxGeometry(0.2, 0.02, 3);
    const rx = ROAD_W / 2 + 0.3;
    for (let i = 0; i < BAYS; i++) {
      const group = new T.Group();
      const slabs: T.Mesh[] = [];
      for (const s of [-1, 1]) {
        const half = this.mesh(slab, this.road, (s * ROAD_W) / 4, -0.3, 0, group);
        slabs.push(half);
        this.mesh(curb, edge, s * rx, 0.1, 0, group);
        for (let k = 0; k < 4; k++) this.mesh(post, steel, s * rx, 0.95, -4.5 + k * 3, group);
        this.mesh(rail, steel, s * rx, 1.55, 0, group);
        this.mesh(bar, steel, s * rx, 1, 0, group);
        if (i % 2 === 0) {
          this.mesh(pier, concrete, s * (rx + 1.05), -4.6, 0, group);
          this.mesh(cap, concrete, s * (rx + 1.05), 1.1, 0, group);
        }
      }
      for (let k = 0; k < 2; k++) {
        const l = this.mesh(dash, line, 0, 0.012, -3 + k * 6, group);
        l.castShadow = false;
        slabs.push(l);
      }
      this.scene.add(group);
      this.bays.push({ group, slabs });
    }
  }

  private drawBridge(go: number, falling: boolean, side: number): void {
    this.bays.forEach(({ group, slabs }, i) => {
      const z = 24 - i * BAY + (go % (BAY * 2));
      group.position.z = z;
      const hole = falling && Math.abs(z) < BAY / 2;
      slabs[0]!.visible = !(hole && side <= 0);
      slabs[1]!.visible = !(hole && side >= 0);
      slabs[2]!.visible = slabs[3]!.visible = !(hole && side === 0);
    });
  }

  private buildDeco(): void {
    const sand = std('#cdbb8a', { flatShading: true });
    const green = std('#4e9a55', { flatShading: true });
    const white = std('#fff');
    for (let i = 0; i < 12; i++) {
      const g = new T.Group();
      if (i % 3 === 0) {
        const r = 2.4 + (i % 4);
        this.mesh(new T.IcosahedronGeometry(r, 1), sand, 0, -0.6 * r, 0, g).scale.y = 0.55;
        this.mesh(new T.IcosahedronGeometry(r * 0.7, 1), green, 0, 0, 0, g).scale.y = 0.75;
      } else {
        this.mesh(new T.CylinderGeometry(0.7, 0.9, 0.8, 16), std(i % 2 ? RED : '#ffc21f'), 0, 0.2, 0, g);
        this.mesh(new T.ConeGeometry(0.55, 1.6, 16), white, 0, 1.3, 0, g);
      }
      g.position.set((i % 2 ? 1 : -1) * (17 + ((i * 37) % 19)), -6.9, 0);
      this.scene.add(g);
      this.deco.push(g);
    }
  }

  private buildGate(): Door[] {
    const doors = [RED, BLUE].map((color, j) => {
      const half = new T.Group();
      half.position.x = (j ? 1 : -1) * (LANE_X + 0.02);
      this.gate.add(half);
      const frame = std(color);
      for (const q of [-1, 1]) this.mesh(new T.BoxGeometry(0.34, PANEL_H + 0.7, 0.5), frame, q * (PANEL_W / 2 + 0.02), (PANEL_H + 0.7) / 2, 0, half);
      this.mesh(new T.BoxGeometry(PANEL_W + 0.7, 0.42, 0.62), std('#fff'), 0, PANEL_H + 0.75, 0, half);
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = Math.round((1024 * PANEL_H) / PANEL_W);
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 8;
      const material = new T.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.96, side: T.DoubleSide });
      const mesh = this.mesh(new T.PlaneGeometry(PANEL_W, PANEL_H), material, 0, PANEL_H / 2 + 0.4, 0.1, half);
      mesh.castShadow = mesh.receiveShadow = false;
      return { canvas, texture, mesh, material, color };
    });
    this.scene.add(this.gate);
    return doors;
  }

  private paint({ canvas, texture, color }: Door, tex: string): void {
    const x = canvas.getContext('2d')!;
    const { width: w, height: h } = canvas;
    x.shadowColor = 'transparent';
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,.26)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,.2)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(255,255,255,.85)';
    x.lineWidth = 16;
    x.strokeRect(26, 26, w - 52, h - 52);
    const img = this.images.get(tex);
    if (img) {
      const k = Math.min((w * 0.86) / img.width, (h * 0.62) / img.height, 4.6);
      x.shadowColor = 'rgba(0,0,0,.35)';
      x.shadowBlur = 18;
      x.shadowOffsetY = 8;
      x.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
      x.shadowOffsetY = 0;
    }
    texture.needsUpdate = true;
  }

  private drawGate(game: Game, hidden: boolean): void {
    const z = game.distance - game.gateAt;
    this.gate.visible = !hidden && z < 13;
    this.gate.position.z = z;
    // どちらを選んでも、選んだ側の扉は開く
    const open = game.phase === 'run' ? smooth((0.45 - game.remaining) / 0.35) : 1;
    this.doors.forEach((d, j) => {
      const mine = game.chosen === (j ? 1 : -1);
      d.mesh.position.y = PANEL_H / 2 + 0.4 + (mine ? open * (PANEL_H - 0.3) : 0);
      d.material.opacity = 0.96 * (mine ? 1 - open : 1);
      d.mesh.visible = d.material.opacity > 0.01;
    });
  }

  private buildRubble(): void {
    for (let i = 0; i < 15; i++) {
      const r = this.mesh(new T.BoxGeometry(0.7 + hash(i, 1) * 1.5, 0.55, 0.7 + hash(i, 2) * 1.6), this.road, 0, 0, -5 + hash(i, 4) * 9.6, this.rubble);
      r.rotation.set(hash(i, 6) * 2, hash(i, 7) * 3, hash(i, 8) * 1.4 - 0.7);
    }
    this.scene.add(this.rubble);
  }

  private drawRubble(game: Game, falling: boolean, px: number): void {
    this.rubble.visible = falling;
    if (!falling) return;
    this.rubble.children.forEach((r, i) => {
      const k = smooth((game.fall - hash(i, 9) * 0.25) / 0.7);
      const x = 0.9 + hash(i, 3) * 4.4;
      r.position.x = game.chosen === 0 ? (x - 3.1) * 2 : Math.sign(px) * x;
      r.position.y = -0.3 - k * (1 + hash(i, 5) * 3.8);
      r.rotation.x = hash(i, 6) * 2 * k + (this.calm ? 0 : Math.sin(game.fall + i) * 0.1 * k);
    });
  }

  private drawParticles(phase: Game['phase'], falling: boolean, t: number, px: number): void {
    const { dummy } = this;
    const clear = phase === 'clear';
    const party = clear || phase === 'passed';
    this.confetti.visible = party;
    if (party) {
      for (let i = 0; i < this.confetti.count; i++) {
        const life = (hash(i, 1) + t * 0.25) % 1;
        dummy.position.set((hash(i, 2) - 0.5) * (clear ? 11 : 13) - (clear ? 1 : 0), (clear ? 6.5 : 7.5) * (1 - life) + 0.1, (hash(i, 3) - 0.5) * (clear ? 7 : 13) - (clear ? -2 : 2));
        dummy.rotation.set(t * 3 + i, t * 2 + i * 2, i);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        this.confetti.setMatrixAt(i, dummy.matrix);
      }
      this.confetti.instanceMatrix.needsUpdate = true;
    }
    this.feathers.visible = falling || phase === 'passed';
    if (this.feathers.visible) {
      const y = this.chicken.root.position.y;
      for (let i = 0; i < this.feathers.count; i++) {
        const a = hash(i, 5) * 6.28;
        const life = (hash(i, 6) + t * 0.28) % 1;
        const r = 0.7 + life * 2.8;
        dummy.position.set(px + Math.cos(a) * r, y + 1.2 + (hash(i, 7) - 0.1) * 2.6 - life * 0.6, Math.sin(a) * r);
        dummy.rotation.set(a + t * 2, i, t + i);
        dummy.scale.setScalar(0.75 + 0.5 * hash(i, 8));
        dummy.updateMatrix();
        this.feathers.setMatrixAt(i, dummy.matrix);
      }
      this.feathers.instanceMatrix.needsUpdate = true;
    }
  }
}
