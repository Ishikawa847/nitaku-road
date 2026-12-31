// 主人公の鶏。球と円すいの組み合わせで作る（前は -z 方向）
import * as T from 'three';

export type Pose = 'run' | 'fall' | 'joy' | 'idle';

const material = (color: string, roughness = 0.85) => new T.MeshStandardMaterial({ color, roughness });

export class Chicken {
  readonly root = new T.Group();
  private readonly body = new T.Group();
  private readonly head = new T.Group();
  private readonly wings: T.Group[];
  private readonly legs: T.Group[];
  static readonly white = material('#fffdf6');

  constructor() {
    const white = Chicken.white;
    const cream = material('#f1e7d2');
    const red = material('#dd2a22');
    const orange = material('#f6931d');
    const black = material('#17252b', 0.3);

    const add = (parent: T.Object3D, g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => {
      const o = new T.Mesh(g, m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      parent.add(o);
      return o;
    };
    const ball = (parent: T.Object3D, r: number, m: T.Material, p: [number, number, number], s: [number, number, number]) => {
      const o = add(parent, new T.SphereGeometry(r, 28, 20), m, ...p);
      o.scale.set(...s);
      return o;
    };

    const { body, head } = this;
    body.position.y = 1.12;
    this.root.add(body);
    ball(body, 0.72, white, [0, 0, 0.05], [0.95, 0.92, 1.16]);
    ball(body, 0.5, white, [0, 0.28, -0.42], [0.92, 1.1, 0.9]);

    head.position.set(0, 0.62, -0.58);
    body.add(head);
    ball(head, 0.4, white, [0, 0.22, 0], [1, 1.08, 1]);
    const beak = add(head, new T.ConeGeometry(0.15, 0.36, 16), orange, 0, 0.18, -0.5);
    beak.rotation.x = -Math.PI / 2;
    beak.scale.x = 1.2;
    ball(head, 0.12, red, [0, -0.03, -0.4], [0.8, 1.5, 0.7]);
    for (const [y, z, r] of [[0.62, -0.2, 0.14], [0.72, 0, 0.18], [0.62, 0.2, 0.14]] as const) ball(head, r, red, [0, y, z], [0.55, 1.2, 1]);
    for (const s of [-1, 1]) ball(head, 0.065, black, [s * 0.33, 0.27, -0.2], [0.7, 1.15, 1]);

    this.wings = [-1, 1].map((s) => {
      const w = new T.Group();
      w.position.set(s * 0.62, 0.14, -0.08);
      body.add(w);
      for (let k = 0; k < 3; k++) ball(w, 0.36 - 0.05 * k, k ? cream : white, [s * 0.05, -0.18 - 0.05 * k, 0.12 + 0.2 * k], [0.32, 0.78, 1.15]).rotation.x = -0.35;
      return w;
    });

    const tail = new T.Group();
    tail.position.set(0, 0.3, 0.72);
    body.add(tail);
    for (let k = -2; k <= 2; k++) ball(tail, 0.24, k % 2 ? cream : white, [k * 0.13, 0.32 - 0.05 * Math.abs(k), 0.14], [0.42, 1.9, 0.75]).rotation.set(0.45, 0, -k * 0.24);

    this.legs = [-1, 1].map((s) => {
      const l = new T.Group();
      l.position.set(s * 0.27, 0.62, 0.05);
      this.root.add(l);
      add(l, new T.CylinderGeometry(0.065, 0.065, 0.55, 10), orange, 0, -0.3, 0);
      for (const a of [-0.45, 0, 0.45]) add(l, new T.BoxGeometry(0.09, 0.07, 0.4), orange, Math.sin(a) * -0.14, -0.58, -0.15).rotation.y = a;
      return l;
    });
    this.root.scale.setScalar(1.12);
  }

  /** stride: 走った距離に応じた足の位相、lean: 左右に寄る勢い */
  animate(pose: Pose, t: number, stride: number, lean: number): void {
    const { root, body, head, wings, legs } = this;
    const run = pose === 'run';
    root.position.y = run ? Math.abs(Math.sin(stride)) * 0.17 : pose === 'joy' ? Math.abs(Math.sin(t * 5)) * 0.75 : 0;
    if (pose === 'fall') root.rotation.set(0.5, 0.7, -0.55 + Math.sin(t * 3) * 0.12);
    else if (run) root.rotation.set(0, -lean * 0.18, -lean * 0.12);
    else root.rotation.set(0, pose === 'joy' ? 0.25 : -0.35, 0);
    body.rotation.x = run ? -0.1 + Math.sin(stride * 2) * 0.04 : 0;
    head.rotation.x = run ? Math.sin(stride * 2) * 0.12 : Math.sin(t * 2) * 0.06;
    legs.forEach((l, i) => (l.rotation.x = run ? Math.sin(stride + i * Math.PI) * 0.95 : pose === 'fall' ? Math.sin(t * 16 + i * 3) * 0.6 : 0));
    const flap = pose === 'fall' ? 1.25 + Math.sin(t * 26) * 0.75 : pose === 'joy' ? 0.9 + Math.sin(t * 18) * 0.6 : run ? 0.18 + Math.abs(Math.sin(stride)) * 0.22 : 0.08;
    wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * flap));
  }
}
