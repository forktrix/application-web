/**
 * The machine on the front page. Everything is a function of one number, t,
 * which follows the scroll:
 *
 *     0  the closed server        3  visitors move to the new version
 *     1  the machine, apart       4  the app, live on a domain
 *     2  a new version is built
 *
 * The case is modelled here. The circuit board is "Circuit Board" by
 * Benny Weimer, from Poly Haven (CC0).
 */
import { nightAt, sky, STACKED } from "./layout.ts";
import {
  NeutralToneMapping, AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  ExtrudeGeometry, Group, InstancedMesh, Line, LineBasicMaterial, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path,
  PerspectiveCamera, PCFShadowMap, PlaneGeometry, PMREMGenerator, Quaternion, RepeatWrapping, Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry,
  Vector3, WebGLRenderer, type Material, type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const W = 4.7, H = 1.34, D = 6.7;
const ORANGE = "#ff4f00", PAPER = "#eceeef", NIGHT = "#0e1111";
const { clamp, lerp } = MathUtils;
/** 0 before a, 1 after b, smooth between. */
const ease = (t: number, a: number, b: number) => MathUtils.smootherstep(t, a, b);
/** Up between a and b, down again between c and d. */
const during = (t: number, a: number, b: number, c: number, d: number) => ease(t, a, b) * (1 - ease(t, c, d));

export interface Machine {
  /** Go to a place in the story: smoothly, or at once. */
  set(t: number, now?: boolean): void;
  point(x: number, y: number): void;
  resize(): void;
  play(on: boolean): void;
}

export async function createMachine(canvas: HTMLCanvasElement, labels: HTMLElement[], still: boolean, model: ArrayBuffer): Promise<Machine> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.5, 80), night = new Color(NIGHT), paper = new Color(PAPER), back = new Color();
  scene.environment = studio(renderer);

  const key = new DirectionalLight("#ffffff", 2.6);
  key.position.set(-5, 11, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -6, near: 1, far: 26 });
  scene.add(key);
  const floor = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: 0.32 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  // The one big piece of orange: the server stands on it until the story begins.
  const spot = new Mesh(new CircleGeometry(3.95, 128), new MeshBasicMaterial({ color: ORANGE, toneMapped: false }));
  spot.rotation.x = -Math.PI / 2;
  spot.position.set(0.3, -0.012, 0);
  scene.add(spot);

  // ---- Materials ----
  const steel = new MeshStandardMaterial({ color: "#33383a", metalness: 0.85, roughness: 0.42 });
  const dark = new MeshStandardMaterial({ color: "#17191a", metalness: 0.5, roughness: 0.55 });
  const plastic = new MeshStandardMaterial({ color: "#1d2021", metalness: 0.1, roughness: 0.62 });
  const bright = new MeshStandardMaterial({ color: "#b9bec1", metalness: 0.95, roughness: 0.32 });
  const accent = new MeshStandardMaterial({ color: "#ff4a00", metalness: 0, roughness: 0.6, envMapIntensity: 0.35, emissive: ORANGE, emissiveIntensity: 0.12 });
  const led = new MeshBasicMaterial({ color: "#5dff9b", toneMapped: false }), ledHot = new MeshBasicMaterial({ color: "#ff8a4c", toneMapped: false });
  const mesh = steel.clone();
  mesh.map = holes();
  mesh.map.repeat.set(9, 5);

  const machine = new Group();
  scene.add(machine);
  const box = (parent: Object3D, m: Material, w: number, h: number, d: number, x = 0, y = 0, z = 0, r = 0) => {
    const o = new Mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };

  // ---- The case ----
  const T = 0.05;
  box(machine, steel, W, T, D, 0, 0.12, 0);
  for (const s of [-1, 1]) {
    box(machine, steel, T, H, D, s * (W / 2 - T / 2), H / 2 + 0.1, 0);
    box(machine, dark, 0.32, H + 0.02, 0.16, s * (W / 2 + 0.1), H / 2 + 0.1, D / 2 + 0.06, 0.03);
    for (const z of [-2.6, 2.4]) box(machine, plastic, 0.5, 0.12, 0.5, s * 1.9, 0.05, z, 0.04);
  }
  box(machine, mesh, W, H, T, 0, H / 2 + 0.1, -D / 2);
  box(machine, accent, 0.05, 0.62, 0.02, -W / 2 - 0.1, 0.85, D / 2 + 0.15);
  const power = new Mesh(new CylinderGeometry(0.06, 0.06, 0.03, 24), led);
  power.rotation.x = Math.PI / 2;
  power.position.set(W / 2 + 0.1, 1.2, D / 2 + 0.15);
  machine.add(power);

  const lid = new Group();
  machine.add(lid);
  box(lid, steel, W, T, D - 0.02, 0, 0, 0);
  const badge = new Mesh(new PlaneGeometry(3.7, 0.78), new MeshStandardMaterial({ map: wordmark(), transparent: true, metalness: 0.2, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  badge.rotation.set(-Math.PI / 2, 0, 0);
  badge.position.set(0, T / 2 + 0.004, 1.7);
  badge.receiveShadow = true;
  lid.add(badge);
  const vents = new InstancedMesh(new BoxGeometry(0.07, 0.01, 1.1), dark, 34), m4 = new Matrix4();
  for (let i = 0; i < 34; i++) vents.setMatrixAt(i, m4.makeTranslation(-1.98 + i * 0.12, T / 2 + 0.002, -1.6));
  lid.add(vents);

  // ---- Disks ----
  const disks: { g: Group; light: Mesh; n: number }[] = [];
  const face = plastic.clone();
  face.map = holes();
  face.map.repeat.set(5, 2);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
    const g = new Group(), n = row * 4 + col;
    g.position.set(-1.66 + col * 1.107, 0.46 + row * 0.62, 0);
    box(g, bright, 0.98, 0.46, 1.4, 0, 0, D / 2 - 0.85, 0.02);
    box(g, face, 1.06, 0.57, 0.1, 0, 0, D / 2 + 0.05, 0.02);
    box(g, n === 2 ? accent : dark, 0.12, 0.44, 0.07, -0.42, 0, D / 2 + 0.12, 0.02);
    const light = new Mesh(new SphereGeometry(0.026, 10, 8), led);
    light.position.set(0.44, -0.18, D / 2 + 0.11);
    g.add(light);
    machine.add(g);
    disks.push({ g, light, n });
  }

  // ---- Fans ----
  const fans = new Group(), rotors: Group[] = [];
  machine.add(fans);
  const ring = new Shape().moveTo(-0.52, -0.52).lineTo(0.52, -0.52).lineTo(0.52, 0.52).lineTo(-0.52, 0.52).closePath();
  ring.holes.push(new Path().absarc(0, 0, 0.46, 0, Math.PI * 2, true));
  const frame = new ExtrudeGeometry(ring, { depth: 0.34, bevelEnabled: false, curveSegments: 40 });
  const blade = new Shape().moveTo(0.1, -0.05).quadraticCurveTo(0.3, -0.22, 0.44, -0.08).lineTo(0.42, 0.14).quadraticCurveTo(0.26, 0.06, 0.1, 0.08).closePath();
  const bladeShape = new ExtrudeGeometry(blade, { depth: 0.02, bevelEnabled: false });
  for (let i = 0; i < 4; i++) {
    const f = new Mesh(frame, plastic), rotor = new Group();
    f.position.set(-1.66 + i * 1.107, 0.72, 1.32);
    f.castShadow = f.receiveShadow = true;
    const hub = new Mesh(new CylinderGeometry(0.14, 0.14, 0.2, 28), i === 1 ? accent : dark);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    for (let b = 0; b < 7; b++) {
      const o = new Mesh(bladeShape, steel);
      o.rotation.set(0, 0, (b / 7) * Math.PI * 2);
      o.rotateX(0.5);
      rotor.add(o);
    }
    rotor.position.z = 0.17;
    rotor.rotation.z = i;
    f.add(rotor);
    fans.add(f);
    rotors.push(rotor);
  }

  // ---- Board ----
  const board = new Group();
  machine.add(board);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(model, "");
  gltf.scene.scale.setScalar(10);
  gltf.scene.position.set(0, 0.26, -1.18);
  gltf.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.castShadow = o.receiveShadow = true;
    const m = o.material as MeshStandardMaterial;
    m.envMapIntensity = 0.9;
    if (m.map) m.map.anisotropy = 8;
  });
  board.add(gltf.scene);

  // ---- The two versions of an app ----
  const N = 4, CUBE = 0.27, STEP = 0.315, cube = new RoundedBoxGeometry(CUBE, CUBE, CUBE, 2, 0.035);
  const oldMat = new MeshStandardMaterial({ color: "#d3d8da", metalness: 0, roughness: 0.5, envMapIntensity: 0.7 }), newMat = new MeshStandardMaterial({ color: "#ff4a00", metalness: 0, roughness: 0.6, envMapIntensity: 0.38 });
  const versions = [oldMat, newMat].map((m, side) => {
    const cubes = new InstancedMesh(cube, m, N ** 3), at = new Vector3(side ? 1.12 : -1.12, 2.35, -1.25);
    cubes.castShadow = cubes.receiveShadow = true;
    cubes.frustumCulled = false;
    scene.add(cubes);
    const plate = box(scene as unknown as Object3D, dark, 1.62, 0.07, 1.62, at.x, 0, at.z, 0.03);
    const parts = Array.from({ length: N ** 3 }, (_, i) => {
      const x = i % N, z = Math.floor(i / N) % N, y = Math.floor(i / N / N), r = (k: number) => fract(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
      return { home: new Vector3((x - 1.5) * STEP, y * STEP + 0.2, (z - 1.5) * STEP), from: new Vector3(5 + r(1) * 5, 3 + r(2) * 5, 5 + r(3) * 6), spin: new Vector3(r(4) * 6, r(5) * 6, r(6) * 6), wait: (y * 0.55 + r(7) * 0.45) / 2.1 };
    });
    return { cubes, at, plate, parts };
  });
  const scan = new Mesh(new TorusGeometry(1.06, 0.016, 8, 90), new MeshBasicMaterial({ color: "#12a05c", transparent: true, toneMapped: false }));
  scan.rotation.x = Math.PI / 2;
  scene.add(scan);

  // ---- Visitors ----
  const DOTS = 90, dots = new InstancedMesh(new SphereGeometry(0.045, 10, 8), new MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), DOTS);
  dots.frustumCulled = false;
  scene.add(dots);
  // They come down from above, clear of the text.
  const road = (x: number) => new CatmullRomCurve3([new Vector3(0.6, 10.5, -5), new Vector3(x * 0.35 + 0.2, 7.4, -3), new Vector3(x * 0.92, 5.1, -1.5), new Vector3(x, 3.5, -1.25)]);
  const roads = [road(-1.12), road(1.12)];

  // ---- Out on the internet ----
  const out = new Group();
  scene.add(out);
  const edge = new Vector3(0, 6.1, -1.2), windows: { g: Group; curve: CatmullRomCurve3 }[] = [];
  const halo = new Mesh(new TorusGeometry(1.15, 0.045, 12, 120), new MeshBasicMaterial({ color: ORANGE, toneMapped: false }));
  halo.position.copy(edge);
  halo.rotation.x = Math.PI / 2.35;
  out.add(halo);
  const disc = new Mesh(new CylinderGeometry(0.95, 0.95, 0.1, 60), new MeshStandardMaterial({ color: "#24292b", metalness: 0.6, roughness: 0.4 }));
  disc.position.copy(edge);
  disc.rotation.x = Math.PI / 2.35 - Math.PI / 2;
  out.add(disc);
  const tunnel = new CatmullRomCurve3([new Vector3(0, 1.2, -1.2), new Vector3(0.1, 3, -1.3), edge.clone()]);
  const wire = (c: CatmullRomCurve3, color: string, opacity: number) => {
    const g = new BufferGeometry().setFromPoints(c.getPoints(60));
    out.add(new Line(g, new LineBasicMaterial({ color, transparent: true, opacity })));
  };
  const beam = new Mesh(new CylinderGeometry(0.05, 0.05, 4.9, 16, 1, true), new MeshBasicMaterial({ color: ORANGE, toneMapped: false }));
  beam.position.set(0, 3.65, -1.2);
  out.add(beam);
  const glow = new Mesh(new CylinderGeometry(0.17, 0.34, 4.9, 24, 1, true), new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.16, blending: AdditiveBlending, side: DoubleSide, depthWrite: false }));
  glow.position.copy(beam.position);
  out.add(glow);
  const spots: [number, number, number, number][] = [[-3.9, 7.7, -1, 0], [-2.5, 9.7, -4, 1], [2.9, 9.7, -4, 2], [4.7, 7.9, -1, 3], [5.3, 5.1, 0, 1], [0.2, 10.6, -6, 3]];
  for (const [x, y, z, look] of spots) {
    const g = new Group(), o = new Mesh(new PlaneGeometry(2.1, 1.35), new MeshBasicMaterial({ map: page(look), transparent: true, toneMapped: false }));
    g.add(o);
    g.position.set(x, y, z);
    out.add(g);
    const curve = new CatmullRomCurve3([new Vector3(x, y - 0.1, z), new Vector3(x * 0.55, lerp(y, edge.y, 0.35) + 0.5, z * 0.6 - 0.6), edge.clone()]);
    wire(curve, "#7c868b", 0.5);
    windows.push({ g, curve });
  }

  // ---- Moving ----
  const views: { from: Vector3; to: Vector3; zoom: number }[] = [
    { from: new Vector3(-7.4, 5.6, 13), to: new Vector3(0, 0.35, 0), zoom: 0.92 },
    { from: new Vector3(-9.4, 8.6, 11.6), to: new Vector3(0, 1.75, 0.7), zoom: 0.84 },
    { from: new Vector3(-5.2, 7.2, 11.4), to: new Vector3(0.1, 2.0, -0.2), zoom: 0.88 },
    { from: new Vector3(-1.2, 6.2, 13), to: new Vector3(0, 2.0, -0.2), zoom: 0.92 },
    { from: new Vector3(-3.2, 4.4, 22), to: new Vector3(0, 5.2, -1.4), zoom: 0.86 },
  ];
  const eyes = new CatmullRomCurve3(views.map((v) => v.from), false, "centripetal"), aims = new CatmullRomCurve3(views.map((v) => v.to), false, "centripetal");
  const q = new Quaternion(), p = new Vector3(), size = new Vector3(), up = new Vector3(0, 1, 0), v = new Vector3();
  let t = 0, goal = 0, px = 0, py = 0, gx = 0, gy = 0, wide = 1, cw = 1, ch = 1, running = false, last = 0, clock = 0, frames = 0, slow = 0, ratio = 1;

  function resize() {
    cw = canvas.clientWidth || 1;
    ch = canvas.clientHeight || 1;
    ratio = Math.min(devicePixelRatio, cw < 860 ? 1.5 : 1.75, slow ? 1 : 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch;
    wide = matchMedia(STACKED).matches ? 0 : 1;
    draw(0);
  }

  function pose(now: number) {
    // Each picture rests for a moment, so that its text can be read.
    const n = clamp(Math.floor(t), 0, 3), local = n + ease(t - n, 0.12, 0.88), u = clamp(local / 4, 0, 1);
    const apart = during(t, 0.25, 0.95, 1.2, 1.75), lifted = during(t, 0.2, 0.9, 3.25, 3.8), away = during(t, 1.15, 1.75, 2.95, 3.4);
    lid.position.set(0, H + 0.12 + lifted * 2.5 + away * 7, away * -4);
    lid.rotation.x = lifted * -0.1 - away * 0.3;
    lid.visible = away < 0.97;
    for (const { g, light, n } of disks) {
      g.position.z = clamp(apart * 1.7 - (n % 4) * 0.14 - (n > 3 ? 0.18 : 0), 0, 1) * 1.55;
      light.material = (now * (1.1 + n * 0.37) + n) % 1 > 0.62 ? ledHot : led;
    }
    fans.position.y = apart * 1.55;
    board.position.y = apart * 0.55;
    rotors.forEach((r, i) => (r.rotation.z = i + now * 7));

    // Versions A (white) and B (orange)
    const build = [ease(t, 1.3, 1.75), clamp((t - 1.55) / 0.85, 0, 1)], gone = [ease(t, 3.02, 3.35), 0], sink = ease(t, 3.3, 3.75), shown = t > 1.25 && t < 3.8;
    versions.forEach(({ cubes, at, plate, parts }, side) => {
      cubes.visible = plate.visible = shown;
      if (!shown) return;
      const grow = ease(t, 1.25, 1.6) * (1 - ease(t, 3.5, 3.78)) * (side ? 1 : 1 - gone[0]!), y = lerp(at.y, 0.5, sink) + Math.sin(now * 1.1 + side) * 0.035;
      plate.position.set(lerp(at.x, 0, side ? sink : 0), y, at.z);
      plate.scale.setScalar(Math.max(0.001, grow));
      parts.forEach((c, i) => {
        const k = side ? ease(build[1]!, c.wait * 0.62, c.wait * 0.62 + 0.38) : build[0]!, s = Math.max(0.001, (side ? Math.min(1, k * 1.6) : k) * grow);
        p.copy(c.home).multiplyScalar(grow);
        if (side && k < 1) {
          const far = 1 - k;
          p.x += c.from.x * far * far;
          p.y += c.from.y * far * far * 0.55;
          p.z += c.from.z * far * far;
        }
        if (!side) p.y += gone[0]! * (c.wait * 3 + 0.5) * 1.3;
        p.add(plate.position);
        q.setFromAxisAngle(size.copy(c.spin).normalize(), (1 - k) * c.spin.length() * (side ? 1 : 0) + (side ? 0 : gone[0]! * 2.4));
        cubes.setMatrixAt(i, m4.compose(p, q, size.setScalar(s)));
      });
      cubes.instanceMatrix.needsUpdate = true;
    });
    const check = clamp((t - 2.42) / 0.36, 0, 1);
    scan.visible = check > 0 && check < 1;
    scan.position.set(1.12, 2.4 + check * 1.5, -1.25);
    (scan.material as MeshBasicMaterial).opacity = Math.sin(check * Math.PI);

    // Dots follow the live version, then the tunnel
    const online = ease(t, 3.5, 3.95), traffic = during(t, 1.6, 1.9, 3.25, 3.5), moved = clamp((t - 2.78) / 0.24, 0, 1);
    dots.visible = traffic > 0.01 || online > 0.01;
    (dots.material as MeshBasicMaterial).color.set(online > 0 ? "#ffb48a" : "#12171a");
    for (let i = 0; i < DOTS; i++) {
      const k = fract(i / DOTS + now * (online ? 0.13 : 0.16)), r = fract(Math.sin(i * 91.7) * 47453.1);
      if (online > 0) {
        const w = windows[i % windows.length]!;
        if (k < 0.55) w.curve.getPointAt(clamp(k / 0.55, 0, 1), p);
        else tunnel.getPointAt(clamp(1 - (k - 0.55) / 0.45, 0, 1), p);
      } else {
        roads[r < moved ? 1 : 0]!.getPointAt(k, p);
        p.y += (r - 0.5) * 0.34;
        p.x += (fract(r * 7.3) - 0.5) * 0.3;
      }
      const s = (online || traffic) * Math.min(1, k * 9, (1 - k) * 9) * (0.7 + r * 0.6);
      dots.setMatrixAt(i, m4.compose(p, q.identity(), size.setScalar(Math.max(0.001, s))));
    }
    dots.instanceMatrix.needsUpdate = true;

    out.visible = online > 0.01;
    if (out.visible) {
      beam.scale.set(1, online, 1);
      glow.scale.set(1, online, 1);
      beam.position.y = glow.position.y = 1.2 + (4.9 * online) / 2;
      const pop = ease(t, 3.62, 3.98);
      halo.scale.setScalar(Math.max(0.001, pop));
      disc.scale.setScalar(Math.max(0.001, pop));
      windows.forEach(({ g }, i) => {
        g.scale.setScalar(Math.max(0.001, ease(t, 3.62 + i * 0.03, 3.86 + i * 0.03)));
        g.position.y = spots[i]![1] + Math.sin(now * 0.7 + i * 1.7) * 0.09;
        g.quaternion.copy(camera.quaternion);
      });
    }

    // Colour and light
    const nightness = nightAt(t);
    sky(t);
    back.copy(paper).lerp(night, nightness);
    const stand = 1 - ease(t, 0.08, 0.62);
    spot.visible = stand > 0.001;
    spot.scale.setScalar(Math.max(0.001, stand));
    scene.background = back;
    scene.environmentIntensity = lerp(1.05, 0.62, nightness);
    key.intensity = lerp(2.6, 1.5, nightness);
    (floor.material as ShadowMaterial).opacity = lerp(0.34, 0.55, nightness) * lerp(1, 0.7, ease(t, 0.1, 0.6));

    // Camera
    eyes.getPoint(u, camera.position);
    aims.getPoint(u, v);
    const first = 1 - ease(t, 0.1, 0.7), swing = px * 0.12 + Math.sin(now * 0.25) * 0.025;
    camera.position.sub(v).applyAxisAngle(up, swing);
    camera.position.y += py * -0.55;
    const i = clamp(Math.floor(local), 0, 3), zoom = lerp(views[i]!.zoom, views[i + 1]!.zoom, clamp(local - i, 0, 1));
    const tight = clamp((camera.aspect - 0.46) / 0.54, 0, 1), room = clamp((camera.aspect - 1) / 0.5, 0, 1);
    camera.position.multiplyScalar(wide ? lerp(1.42, 1, room) : lerp(lerp(1.96, 1.5, first), lerp(1.34, 1.12, first), tight) * (1 + 0.16 * during(t, 1.3, 1.8, 2.3, 2.9))).add(v); // further back while the case is at its longest
    camera.lookAt(v);
    camera.zoom = zoom * lerp(1, 1.12, clamp((camera.aspect - 1.6) / 0.6, 0, 1));
    // Leave room for the words: beside them on a wide screen, above them on a phone.
    const side = lerp(0, lerp(0.205, 0.25, first), wide), lift = lerp(lerp(0.2 + tight * 0.01, 0.2, first), first * -0.13, wide);
    camera.setViewOffset(cw, ch, -cw * side, ch * lift, cw, ch);
  }

  function place() {
    for (const el of labels) {
      const [a, b] = el.dataset.when!.split(",").map(Number) as [number, number], show = ease(t, a, a + 0.12) * (1 - ease(t, b - 0.12, b));
      el.style.opacity = String(show);
      el.style.visibility = show > 0.01 ? "visible" : "hidden";
      if (show <= 0.01) continue;
      const [x, y, z] = el.dataset.at!.split(",").map(Number) as [number, number, number];
      p.set(x, y, z).project(camera);
      const fromRight = el.classList.contains("left");
      // On a narrow screen a label may not hang over the edge.
      const w = el.offsetWidth, x0 = ((p.x + 1) / 2) * cw - (fromRight ? w : 0), gap = cw < 860 ? 26 : 42;
      el.style.transform = `translate(${fromRight ? Math.max(gap + 8, x0) : Math.min(cw - w - gap, x0)}px, ${((1 - p.y) / 2) * ch}px)`;
    }
  }

  function draw(dt: number) {
    clock += still ? 0 : dt;
    t = still ? Math.round(goal) : MathUtils.damp(t, goal, 7, dt);
    if (Math.abs(t - goal) < 0.0004) t = goal;
    px = MathUtils.damp(px, gx, 4, dt);
    py = MathUtils.damp(py, gy, 4, dt);
    pose(clock);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    place();
    canvas.dataset.t = t.toFixed(3);
  }

  function loop(now: number) {
    if (!running) return;
    requestAnimationFrame(loop); // first, so that one bad frame cannot stop the rest
    // A frame's time is when it began, which can be before play() was called. Time must never run backwards here.
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    draw(dt);
    // A computer that cannot keep up gets fewer pixels, once.
    if (!slow && dt > 0.03 && ++frames > 45) {
      slow = 1;
      renderer.shadowMap.autoUpdate = false;
      resize();
    } else if (dt < 0.02) frames = Math.max(0, frames - 1);
  }

  resize();
  return {
    set(n, now) { goal = n; if (now) t = n; if (still || now) draw(0); },
    point(x, y) { gx = still ? 0 : x; gy = still ? 0 : y; },
    resize,
    play(on) {
      if (still || on === running) return;
      running = on;
      last = performance.now();
      if (on) requestAnimationFrame(loop);
    },
  };
}

const fract = (n: number) => n - Math.floor(n);

/** Soft boxes around the machine: what its metal reflects. */
function studio(renderer: WebGLRenderer) {
  const s = new Scene(), panel = (w: number, h: number, power: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(1, 1, 1).multiplyScalar(power), side: DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  s.background = new Color(0.33, 0.34, 0.35);
  panel(9, 9, 5, 0, 10, 0);
  panel(3, 9, 9, -10, 4, 4);
  panel(2, 10, 6, 9, 5, -5);
  panel(12, 1.4, 7, 0, 3, 11);
  panel(12, 3, 3, 0, 5, -11);
  const g = new PMREMGenerator(renderer), env = g.fromScene(s, 0.03).texture;
  g.dispose();
  return env;
}

function sheet(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  paint(canvas.getContext("2d")!);
  const x = new CanvasTexture(canvas);
  x.colorSpace = SRGBColorSpace;
  x.anisotropy = 8;
  return x;
}

function holes() {
  const x = sheet(64, 64, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = "#0a0b0b";
    for (const [cx, cy] of [[16, 16], [48, 16], [0, 48], [32, 48], [64, 48]] as const) {
      c.beginPath();
      c.arc(cx, cy, 11, 0, 7);
      c.fill();
    }
  });
  x.wrapS = x.wrapT = RepeatWrapping;
  return x;
}

const wordmark = () => sheet(1480, 312, (c) => {
  c.font = '700 250px "Archivo Wide", sans-serif';
  c.fillStyle = "#e9ecee";
  c.textBaseline = "middle";
  const w = c.measureText("Forktrix").width;
  c.setTransform(1440 / w, 0, 0, 1, 20, 0);
  c.fillText("Forktrix", 0, 166);
});

/** Small web pages, as a visitor might see them. */
function page(look: number) {
  return sheet(420, 270, (c) => {
    const bar = (x: number, y: number, w: number, h: number, color: string, r = 4) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    bar(0, 0, 420, 270, "#f6f7f7", 14);
    bar(0, 0, 420, 34, "#d9dddf", 14);
    bar(0, 20, 420, 14, "#d9dddf", 0);
    for (let i = 0; i < 3; i++) bar(14 + i * 17, 12, 10, 10, "#aeb5b9", 5);
    bar(110, 9, 200, 16, "#fff", 8);
    if (look === 0) { bar(22, 54, 170, 22, "#17191c"); bar(22, 84, 130, 10, "#aeb5b9"); for (let i = 0; i < 3; i++) { bar(22 + i * 128, 116, 118, 98, i === 1 ? ORANGE : "#cfd5d8", 8); bar(22 + i * 128, 224, 80, 10, "#aeb5b9"); } }
    if (look === 1) { bar(0, 34, 110, 236, "#e6e9ea", 0); for (let i = 0; i < 5; i++) bar(16, 56 + i * 24, 74, 10, i === 1 ? ORANGE : "#b9c0c3"); for (let i = 0; i < 9; i++) { const h = [40, 70, 52, 96, 80, 120, 104, 140, 126][i]!; bar(136 + i * 30, 242 - h, 20, h, i > 6 ? ORANGE : "#aab2b6", 3); } }
    if (look === 2) { bar(0, 34, 420, 96, "#17191c", 0); bar(28, 62, 190, 18, "#fff"); bar(28, 90, 84, 20, ORANGE, 10); for (let i = 0; i < 4; i++) bar(28, 152 + i * 24, [360, 330, 350, 210][i]!, 10, "#c4cbce"); }
    if (look === 3) for (let i = 0; i < 4; i++) { bar(i % 2 ? 180 : 24, 54 + i * 50, 214, 38, i % 2 ? ORANGE : "#d4dadc", 16); }
  });
}
