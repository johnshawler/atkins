import * as THREE from 'three/webgpu';
import {
  pass,
  screenUV,
  smoothstep,
  float,
  vec2,
  vec3,
  time,
  sin,
  cos,
  uv,
  color,
  instancedBufferAttribute,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeNoteTextures, makeNameplateTexture } from './textures.js';

// 61 keys, C2..C7
const LOW = 36;
const HIGH = 96;
const P = 0.25; // white key pitch
const WHITE = { w: 0.232, h: 0.2, d: 1.6 };
const BLACK = { w: 0.14, h: 0.2, d: 1.0, lift: 0.12 };
const Z_BACK = -0.8;
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);
const BLACK_OFFSET = { 1: -0.09, 3: 0.09, 6: -0.11, 8: 0, 10: 0.11 };

const GOLD = new THREE.Color(0xffb04a);
const VIOLET = new THREE.Color(0x9b7bff);

// Camera framings per page region. `drift` is applied across the region's
// scroll progress, so the camera keeps gliding while you read.
const POSES = {
  hero: {
    pos: [3.9, 2.35, 4.4],
    target: [-0.5, 0.25, -0.35],
    roll: 0,
    drift: [-0.4, 1.6, 1.4],
    tdrift: [0, -0.3, 0],
    portrait: { pos: [2.8, 6.0, 7.6], target: [0.1, 2.75, -0.3], roll: 0 },
  },
  overhead: {
    pos: [-0.6, 8.6, 2.2],
    target: [0.5, 0, -0.2],
    roll: -0.52,
    drift: [3.2, 0.2, 0],
    tdrift: [3.2, 0, 0],
    portrait: { pos: [0.3, 12.5, 2.2], target: [0.3, 0, -0.1], roll: -1.15 },
  },
  close: {
    pos: [4.7, 0.95, 2.3],
    target: [-0.6, 0.42, -0.6],
    roll: -0.03,
    drift: [-1.4, -0.15, -0.3],
    tdrift: [-0.9, 0, 0],
    portrait: { pos: [-2.4, 3.6, 6.4], target: [0.6, 1.5, -0.4], roll: 0.02 },
  },
};

// Gentle I–vi–IV–V arpeggios for the "player piano" idle mode
const PROGRESSION = [
  [48, 55, 60, 64, 67, 72, 76, 79],
  [45, 52, 57, 60, 64, 69, 72, 76],
  [41, 48, 53, 57, 60, 65, 69, 72],
  [43, 50, 55, 59, 62, 67, 71, 74],
];
const ARP = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1];

const v3 = (a) => new THREE.Vector3(...a);
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));

export class Stage {
  constructor(canvas, { reducedMotion = false, onKeyDown, onKeyUp } = {}) {
    this.canvas = canvas;
    this.reducedMotion = reducedMotion;
    this.onKeyDown = onKeyDown;
    this.onKeyUp = onKeyUp;
    this.isMobile = matchMedia('(hover: none), (max-width: 760px)').matches;

    this.pointer = new THREE.Vector2(9, 9);
    this.parallax = new THREE.Vector2();
    this.parallaxTarget = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this.hovered = null;
    this.dragging = false;
    this.pointerNote = null;
    this.lastUserInput = -10;
    this.clock = new THREE.Timer();
    this.time = 0;
    this.visible = false;
    this.region = 'hero';
    this.ambient = 0;
    this.ghostStep = 0;
    this.ghostNext = 1.6;
    this.introSweep = this.reducedMotion ? -1 : 0.6;
    this.frameTimes = [];
    this.lowered = false;

    this.camPos = new THREE.Vector3();
    this.camTarget = new THREE.Vector3();
    this.camRoll = 0;
    this.camInit = false;

    this.sections = [...document.querySelectorAll('[data-stage]')];
  }

  async init() {
    const renderer = new THREE.WebGPURenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    await renderer.init();
    this.renderer = renderer;
    this.backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';

    renderer.setPixelRatio(Math.min(devicePixelRatio, this.isMobile ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !this.isMobile;

    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x0b0a1a);
    scene.fog = new THREE.Fog(0x0b0a1a, 7.5, 19);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.32;

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);

    this.#lights();
    this.#keyboard();
    this.#floor();
    this.#notes();
    this.#dust();
    this.#post();

    this.resize();
    addEventListener('resize', () => this.resize());
    this.#bindInput();

    renderer.setAnimationLoop(() => this.#frame());
    return this;
  }

  // ---------------------------------------------------------------- scene

  #lights() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0x6b5cff, 0x0b0a1a, 0.7));

    const key = new THREE.SpotLight(0xffe0b5, 95, 0, 0.62, 0.9, 2);
    key.position.set(0.6, 7.8, -0.4);
    key.target.position.set(0, 0, -0.2);
    if (this.renderer.shadowMap.enabled) {
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.015;
      key.shadow.radius = 3;
      key.shadow.camera.near = 3;
      key.shadow.camera.far = 14;
    }
    s.add(key, key.target);

    const rim = new THREE.DirectionalLight(0x8d7dff, 2.2);
    rim.position.set(-5, 3.5, -6);
    s.add(rim);

    // A warm light that follows whatever is being played
    this.playLight = new THREE.PointLight(0xffa64d, 0, 3.2, 2);
    this.playLight.position.set(0, 0.9, 0.3);
    s.add(this.playLight);
  }

  #keyboard() {
    const group = (this.keyboard = new THREE.Group());
    this.scene.add(group);

    const whiteGeo = new RoundedBoxGeometry(WHITE.w, WHITE.h, WHITE.d, 3, 0.028);
    const blackGeo = new RoundedBoxGeometry(BLACK.w, BLACK.h, BLACK.d, 3, 0.024);
    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: 0xf3ede1,
      roughness: 0.3,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      emissive: GOLD,
      emissiveIntensity: 0,
    });
    const blackMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b0a10,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      emissive: VIOLET,
      emissiveIntensity: 0,
    });

    const whites = [];
    for (let m = LOW; m <= HIGH; m++) if (!BLACK_PCS.has(m % 12)) whites.push(m);
    const half = ((whites.length - 1) * P) / 2;
    this.halfWidth = half + P / 2;

    this.keys = [];
    this.byMidi = new Map();
    this.meshes = [];
    let wi = 0;
    for (let m = LOW; m <= HIGH; m++) {
      const pc = m % 12;
      const black = BLACK_PCS.has(pc);
      let x;
      if (black) x = (wi - 0.5 + BLACK_OFFSET[pc]) * P - half;
      else x = wi++ * P - half;

      const dim = black ? BLACK : WHITE;
      const pivot = new THREE.Group();
      pivot.position.set(x, black ? BLACK.lift : 0, Z_BACK);
      const mat = (black ? blackMat : whiteMat).clone();
      const mesh = new THREE.Mesh(black ? blackGeo : whiteGeo, mat);
      mesh.position.set(0, dim.h / 2, dim.d / 2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      pivot.add(mesh);
      group.add(pivot);

      const key = { midi: m, black, x, pivot, mesh, mat, press: 0, held: 0, ghostUntil: 0, glow: 0, hover: 0, ambient: 0 };
      mesh.userData.key = key;
      this.keys.push(key);
      this.byMidi.set(m, key);
      this.meshes.push(mesh);
    }

    // Case: key bed, fallboard, felt, cheek blocks
    const lacquer = new THREE.MeshPhysicalMaterial({
      color: 0x0d0b14,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const W = this.halfWidth * 2;

    const bed = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.08, 1.9), lacquer);
    bed.position.set(0, -0.045, 0.02);
    bed.receiveShadow = true;
    group.add(bed);

    const fallboard = new THREE.Mesh(new RoundedBoxGeometry(W + 0.1, 0.52, 0.6, 3, 0.03), lacquer);
    fallboard.position.set(0, 0.2, Z_BACK - 0.33);
    fallboard.castShadow = true;
    fallboard.receiveShadow = true;
    group.add(fallboard);

    const felt = new THREE.Mesh(
      new THREE.BoxGeometry(W, 0.05, 0.035),
      new THREE.MeshStandardMaterial({ color: 0x5c1630, roughness: 1 })
    );
    felt.position.set(0, 0.215, Z_BACK - 0.018);
    group.add(felt);

    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.13),
      new THREE.MeshBasicMaterial({
        map: makeNameplateTexture(),
        transparent: true,
        color: new THREE.Color(1.6, 1.25, 0.85),
        fog: true,
      })
    );
    plate.position.set(0, 0.36, Z_BACK - 0.03 + 0.001);
    group.add(plate);

    const cheekGeo = new RoundedBoxGeometry(0.3, 0.46, 2.05, 3, 0.05);
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(cheekGeo, lacquer);
      cheek.position.set(side * (this.halfWidth + 0.17), 0.16, -0.1);
      cheek.castShadow = true;
      cheek.receiveShadow = true;
      group.add(cheek);
    }
  }

  #floor() {
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(40, 64),
      new THREE.MeshStandardMaterial({ color: 0x100e22, roughness: 0.6, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.09;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  #notes() {
    const textures = makeNoteTextures();
    this.notePool = [];
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.SpriteNodeMaterial({
        map: textures[i % textures.length],
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0,
      });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      s.userData = { life: 1, speed: 0, sway: 0, phase: 0, x: 0, z: 0, size: 0.3 };
      this.scene.add(s);
      this.notePool.push(s);
    }
    this.noteCursor = 0;
  }

  #dust() {
    const N = this.isMobile ? 220 : 520;
    const arr = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      arr[i * 4 + 0] = (Math.random() * 2 - 1) * 9;
      arr[i * 4 + 1] = Math.random() * 5 - 0.2;
      arr[i * 4 + 2] = Math.random() * 10 - 6;
      arr[i * 4 + 3] = Math.random();
    }
    const data = instancedBufferAttribute(new THREE.InstancedBufferAttribute(arr, 4));
    const phase = data.w.mul(6.2831);
    const mat = new THREE.PointsNodeMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    mat.positionNode = data.xyz.add(
      vec3(
        sin(time.mul(0.13).add(phase)).mul(0.45),
        sin(time.mul(0.09).add(phase.mul(1.7))).mul(0.3),
        cos(time.mul(0.11).add(phase)).mul(0.45)
      )
    );
    mat.sizeNode = data.w.mul(0.035).add(0.012);
    mat.colorNode = color(0xffd9a1);
    const d = uv().sub(0.5).length();
    const twinkle = sin(time.mul(1.3).add(phase.mul(3))).mul(0.35).add(0.65);
    mat.opacityNode = float(1).sub(smoothstep(0.0, 0.5, d)).pow(2).mul(twinkle).mul(0.55);

    const dust = new THREE.Sprite(mat);
    dust.count = N;
    dust.frustumCulled = false;
    this.scene.add(dust);
  }

  #post() {
    const pipeline = new THREE.RenderPipeline(this.renderer);
    const scenePass = pass(this.scene, this.camera);
    const sceneColor = scenePass.getTextureNode('output');
    this.bloom = bloom(sceneColor, 0.55, 0.4, 1.05);
    const vignette = float(1).sub(
      smoothstep(0.45, 1.25, screenUV.sub(0.5).mul(vec2(1.25, 1.0)).length().mul(2.0)).mul(0.6)
    );
    pipeline.outputNode = sceneColor.add(this.bloom).mul(vignette);
    this.pipeline = pipeline;
  }

  // ---------------------------------------------------------------- input

  #bindInput() {
    const EXCLUDE =
      'a, button, input, select, textarea, label, h1, h2, h3, p, blockquote, figcaption, li, dl, form, .nav, .menu, .beliefs, .contact__info, .hero__inner';

    const stageAt = (e) => {
      if (!this.visible) return false;
      if (e.target instanceof Element && e.target.closest(EXCLUDE)) return false;
      return this.sections.some((el) => {
        const r = el.getBoundingClientRect();
        return e.clientY >= r.top && e.clientY <= r.bottom;
      });
    };

    const setPointer = (e) => {
      this.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      this.parallaxTarget.set(this.pointer.x, this.pointer.y);
    };

    addEventListener(
      'pointermove',
      (e) => {
        this.pointerOnStage = stageAt(e);
        setPointer(e);
        if (!this.pointerOnStage) this.pointer.set(9, 9);
      },
      { passive: true }
    );

    addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !stageAt(e)) return;
      setPointer(e);
      const key = this.#pick();
      if (!key) return;
      if (e.pointerType === 'mouse') e.preventDefault();
      this.dragging = e.pointerType === 'mouse';
      this.#userDown(key.midi, 0.85);
      this.pointerNote = key.midi;
      if (e.pointerType !== 'mouse') {
        // Taps: release shortly after so touch-scrolling still works
        const m = key.midi;
        setTimeout(() => {
          if (this.pointerNote === m) {
            this.#userUp(m);
            this.pointerNote = null;
          }
        }, 260);
      }
    });

    const up = () => {
      this.dragging = false;
      if (this.pointerNote != null) this.#userUp(this.pointerNote);
      this.pointerNote = null;
    };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    addEventListener('blur', () => {
      up();
      this.keys.forEach((k) => (k.held = 0));
    });
  }

  #pick() {
    if (Math.abs(this.pointer.x) > 1.5) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.meshes, false)[0];
    return hit ? hit.object.userData.key : null;
  }

  #userDown(midi, velocity) {
    const key = this.byMidi.get(midi);
    if (!key) return;
    key.held++;
    key.glow = Math.max(key.glow, 0.9 + velocity * 0.4);
    this.lastUserInput = this.time;
    this.#spawnNote(key, 1);
    this.onKeyDown?.(midi, velocity);
  }

  #userUp(midi) {
    const key = this.byMidi.get(midi);
    if (!key) return;
    key.held = Math.max(0, key.held - 1);
    this.onKeyUp?.(midi);
  }

  /** Public API for the computer-keyboard player. */
  press(midi, velocity = 0.8) {
    this.#userDown(midi, velocity);
  }
  release(midi) {
    this.#userUp(midi);
  }
  hasKey(midi) {
    return this.byMidi.has(midi);
  }

  // ---------------------------------------------------------------- effects

  #spawnNote(key, strength) {
    const s = this.notePool[this.noteCursor];
    this.noteCursor = (this.noteCursor + 1) % this.notePool.length;
    const u = s.userData;
    u.life = 0;
    u.strength = strength;
    u.speed = 0.55 + Math.random() * 0.35;
    u.sway = 0.12 + Math.random() * 0.18;
    u.phase = Math.random() * Math.PI * 2;
    u.x = key.x + (Math.random() - 0.5) * 0.15;
    u.z = (key.black ? -0.2 : 0.25) + (Math.random() - 0.5) * 0.2;
    u.y = key.black ? 0.5 : 0.4;
    u.size = (0.22 + Math.random() * 0.12) * (0.75 + strength * 0.25);
    const c = key.black ? VIOLET : GOLD;
    s.material.color.copy(c).multiplyScalar(1.6 + strength);
    s.visible = true;
  }

  #ghost(dt) {
    if (this.reducedMotion) return;

    // Intro: a quick glissando up the white keys when the page loads
    if (this.introSweep >= 0) {
      this.introSweep += dt;
      const t = (this.introSweep - 0.6) / 1.6;
      if (t > 0 && t <= 1) {
        const idx = Math.floor(t * this.keys.length);
        for (let i = 0; i <= idx; i++) {
          const k = this.keys[i];
          if (!k.black && !k._swept) {
            k._swept = true;
            k.ghostUntil = this.time + 0.16;
            k.glow = Math.max(k.glow, 0.7);
            if (i % 3 === 0) this.#spawnNote(k, 0.4);
          }
        }
      }
      if (t > 1) this.introSweep = -1;
      return;
    }

    const idle = this.time - this.lastUserInput > 4.5;
    const wanted = this.region === 'overhead' || (idle && this.region !== 'close') || this.region === 'close';
    if (!wanted || this.time < this.ghostNext) return;

    const step = this.ghostStep++;
    const chord = PROGRESSION[Math.floor(step / ARP.length) % PROGRESSION.length];
    const midi = chord[ARP[step % ARP.length]];
    const k = this.byMidi.get(midi);
    const slow = this.region === 'close';
    if (k) {
      k.ghostUntil = this.time + (slow ? 0.38 : 0.2);
      k.glow = Math.max(k.glow, slow ? 0.45 : 0.55);
      if (step % 3 === 0) this.#spawnNote(k, 0.45);
    }
    // bass note on each new chord
    if (step % ARP.length === 0) {
      const bass = this.byMidi.get(chord[0] - 12);
      if (bass) {
        bass.ghostUntil = this.time + 1.1;
        bass.glow = Math.max(bass.glow, 0.6);
      }
    }
    this.ghostNext = this.time + (slow ? 0.28 : 0.165);
  }

  // ---------------------------------------------------------------- camera

  #pose(name, p) {
    const base = POSES[name];
    const portrait = this.camera.aspect < 0.9;
    const src = portrait ? { ...base, ...base.portrait } : base;
    const k = (p - 0.5) * 2; // -1 .. 1 across the region
    const pos = v3(src.pos).addScaledVector(v3(base.drift), k * (portrait ? 0.4 : 1));
    const target = v3(src.target).addScaledVector(v3(base.tdrift), k * (portrait ? 0.4 : 1));
    // Narrow-but-landscape screens: pull back a touch
    if (!portrait && this.camera.aspect < 1.35) {
      pos.sub(target).multiplyScalar(1.18).add(target);
    }
    return { pos, target, roll: src.roll };
  }

  #updateRegion() {
    let best = null;
    let bestVis = 0;
    const H = innerHeight;
    for (const el of this.sections) {
      const r = el.getBoundingClientRect();
      const vis = Math.min(r.bottom, H) - Math.max(r.top, 0);
      if (vis > bestVis) {
        bestVis = vis;
        best = { el, r };
      }
    }
    const wasVisible = this.visible;
    this.visible = bestVis > 1;
    if (!best || !this.visible) return;
    this.region = best.el.dataset.stage;
    const p = THREE.MathUtils.clamp((H - best.r.top) / (best.r.height + H), 0, 1);
    this.goal = this.#pose(this.region, p);
    if (!wasVisible || !this.camInit) this.#snapCamera(!this.camInit);
  }

  #snapCamera(intro) {
    const g = this.goal;
    this.camPos.copy(g.pos);
    this.camTarget.copy(g.target);
    this.camRoll = g.roll;
    if (intro && !this.reducedMotion) {
      this.camPos.add(new THREE.Vector3(1.8, 2.4, 3.2));
      this.camRoll = 0.08;
    }
    this.camInit = true;
  }

  #applyCamera(dt) {
    const g = this.goal;
    const l = this.reducedMotion ? 30 : 2.4;
    this.camPos.x = damp(this.camPos.x, g.pos.x, l, dt);
    this.camPos.y = damp(this.camPos.y, g.pos.y, l, dt);
    this.camPos.z = damp(this.camPos.z, g.pos.z, l, dt);
    this.camTarget.x = damp(this.camTarget.x, g.target.x, l, dt);
    this.camTarget.y = damp(this.camTarget.y, g.target.y, l, dt);
    this.camTarget.z = damp(this.camTarget.z, g.target.z, l, dt);
    this.camRoll = damp(this.camRoll, g.roll, l, dt);

    this.parallax.x = damp(this.parallax.x, this.parallaxTarget.x, 3, dt);
    this.parallax.y = damp(this.parallax.y, this.parallaxTarget.y, 3, dt);
    const par = this.reducedMotion || this.isMobile ? 0 : 1;

    const cam = this.camera;
    cam.position.copy(this.camPos);
    cam.position.x += this.parallax.x * 0.35 * par;
    cam.position.y += this.parallax.y * 0.2 * par;
    cam.up.set(0, 1, 0);
    cam.lookAt(this.camTarget);
    cam.rotateZ(this.camRoll);
  }

  // ---------------------------------------------------------------- loop

  resize() {
    const w = innerWidth;
    const h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 42 : 34;
    this.camera.updateProjectionMatrix();
  }

  #frame() {
    this.clock.update();
    const dt = Math.min(this.clock.getDelta(), 1 / 20);
    this.time += dt;

    this.#updateRegion();
    if (!this.visible) return;

    this.#applyCamera(dt);
    this.#ghost(dt);

    // Hover + glissando
    const hovered = this.pointerOnStage ? this.#pick() : null;
    if (hovered !== this.hovered) {
      this.hovered = hovered;
      document.body.style.cursor = hovered ? 'pointer' : '';
      if (this.dragging && hovered && hovered.midi !== this.pointerNote) {
        if (this.pointerNote != null) this.#userUp(this.pointerNote);
        this.#userDown(hovered.midi, 0.7);
        this.pointerNote = hovered.midi;
      }
    }

    // Overhead "wave" that rolls along the keys
    const ambientGoal = this.reducedMotion ? 0 : this.region === 'overhead' ? 1 : 0;
    this.ambient = damp(this.ambient, ambientGoal, 1.5, dt);

    let glowSum = 0;
    let glowX = 0;
    const t = this.time;
    for (let i = 0; i < this.keys.length; i++) {
      const k = this.keys[i];
      const down = k.held > 0 || t < k.ghostUntil;
      const wave = this.ambient > 0.01 ? Math.pow(Math.max(0, Math.sin(i * 0.22 - t * 2.4)), 10) * this.ambient : 0;
      const target = down ? 1 : wave * 0.55;
      k.press = damp(k.press, target, down ? 38 : 13, dt);
      k.pivot.rotation.x = k.press * (k.black ? 0.06 : 0.072);

      if (k.held > 0) k.glow = damp(k.glow, 1.1, 8, dt);
      else k.glow *= Math.exp(-dt * 2.3);
      k.hover = damp(k.hover, this.hovered === k ? 1 : 0, 14, dt);

      const g = k.glow + wave * 0.35;
      k.mat.emissiveIntensity = g * (k.black ? 3.0 : 1.1) + k.hover * 0.22;
      glowSum += k.glow;
      glowX += k.glow * k.x;
    }

    // Play light follows the music
    const pl = this.playLight;
    pl.intensity = damp(pl.intensity, Math.min(6, glowSum * 2.2), 10, dt);
    if (glowSum > 0.01) pl.position.x = damp(pl.position.x, glowX / glowSum, 8, dt);

    // Floating notes
    for (const s of this.notePool) {
      if (!s.visible) continue;
      const u = s.userData;
      u.life += dt / 2.6;
      if (u.life >= 1) {
        s.visible = false;
        continue;
      }
      const l = u.life;
      s.position.set(
        u.x + Math.sin(l * 6 + u.phase) * u.sway * l,
        u.y + l * 2.2 * u.speed + l * l * 0.6,
        u.z - l * 0.4
      );
      const sc = u.size * (0.6 + Math.min(1, l * 6) * 0.4);
      s.scale.set(sc, sc, sc);
      s.material.opacity = Math.min(1, l * 12) * Math.pow(1 - l, 1.6) * (0.5 + u.strength * 0.5);
    }

    this.pipeline.render();
    this.#adapt(dt);
  }

  // Drop resolution if the device is struggling
  #adapt(dt) {
    if (this.lowered) return;
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 90) return;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes.length = 0;
    if (avg > 1 / 40) {
      this.lowered = true;
      this.renderer.setPixelRatio(1);
      this.resize();
    }
  }
}
