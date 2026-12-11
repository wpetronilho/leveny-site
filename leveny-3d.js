// Leveny Spa — cenas 3D que a câmera percorre conforme a pessoa rola a página.
// 1) Espelho de mão rose gold (o símbolo da logo)  2) Hélice de pérolas (ciência / enzimas)
// 3) Seda em movimento (corpo)  4) Pedras quentes sobre a água (spa)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const canvas = document.getElementById('gl');
const cenas = [...document.querySelectorAll('.cena')];
const mobile = matchMedia('(max-width: 820px)').matches;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.documentElement.classList.add('sem3d');
  window.dispatchEvent(new Event('leveny:pronto'));
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
// tema claro: off-white com rose gold (pedido da cliente)
// valores já compensados para o filtro ACES: na tela saem #FBF6F2, #F8EFEA, #FAF2EC, #F7EDE7
const FUNDOS = [[4.5412, 2.6502, 1.8675], [2.9827, 1.6301, 1.2465], [3.6969, 1.94, 1.3302], [2.6895, 1.4718, 1.1018]].map(([r, g, b]) => new THREE.Color().setRGB(r, g, b));
scene.background = FUNDOS[0].clone();
scene.fog = new THREE.Fog(FUNDOS[0].clone(), mobile ? 15 : 13, mobile ? 34 : 31); // só some o que está longe, na cor exata do fundo
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 200);
scene.add(camera);
scene.add(new THREE.AmbientLight('#ffe6da', 0.55));
const key = new THREE.DirectionalLight('#fff1ea', 1.4); key.position.set(3, 5, 4); camera.add(key);
const rim = new THREE.PointLight('#ff9d7a', 18, 30, 1.7); rim.position.set(-5, 2, -3); camera.add(rim);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.5, 0.86);
bloom.enabled = false; // fundo claro: sem brilho difuso
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------- materiais ---------- */
const roseGold = new THREE.MeshPhysicalMaterial({ color: '#C98468', metalness: 1, roughness: .24, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.0 });
const perola = new THREE.MeshPhysicalMaterial({ color: '#FFF1EA', metalness: 0, roughness: .16, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, sheen: 1, sheenColor: new THREE.Color('#ffc9b4'), envMapIntensity: 1.1 });
const perolaRosa = perola.clone(); perolaRosa.color = new THREE.Color('#F2BBA6');

function brilho() { // sprite redondo para partículas
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,220,205,.75)'); r.addColorStop(1, 'rgba(255,200,180,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const texBrilho = brilho();

/* ---------- posições de cada cena ---------- */
const PASSO = 26;
const lado = el => (el.dataset.lado === 'direita' ? -1 : 1); // painel à esquerda => objeto à direita
// quanto mais larga a tela, mais o objeto se afasta do texto
const desvio = () => mobile ? 0 : THREE.MathUtils.clamp((innerWidth / innerHeight) * 1.75, 1.9, 3.3);
const ESTACOES = cenas.map((el, i) => ({ z: -i * PASSO, x: lado(el) * desvio(), y: mobile ? 1.1 : 0, lado: lado(el) }));

/* ===== 1. Espelho de mão ===== */
const espelho = new THREE.Group();
{
  const aro = new THREE.Mesh(new THREE.TorusGeometry(1.5, .085, 32, 160), roseGold); aro.scale.y = 1.32; espelho.add(aro);
  const aro2 = new THREE.Mesh(new THREE.TorusGeometry(1.36, .025, 16, 160), roseGold); aro2.scale.y = 1.32; espelho.add(aro2);
  // contas em volta do aro
  const contas = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 16, 12), perola, 54);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 54; i++) { const a = i / 54 * Math.PI * 2; m.makeTranslation(Math.cos(a) * 1.64, Math.sin(a) * 1.64 * 1.32, 0); contas.setMatrixAt(i, m); }
  espelho.add(contas);
  // ornamento no topo (coroa de folhas)
  const orn = new THREE.Group();
  for (let i = -2; i <= 2; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(.16, 24, 16), roseGold);
    f.scale.set(.45, 1.15, .3); f.position.set(i * .17, 2.17 + (2 - Math.abs(i)) * .07, 0); f.rotation.z = -i * .38; orn.add(f);
  }
  const jo = new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 16), perolaRosa); jo.position.set(0, 2.08, .08); orn.add(jo);
  espelho.add(orn);
  // cabo
  const pts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector2(.07 + Math.sin(t * Math.PI * 3) * .035 + t * .05, -t * 1.7)); }
  const cabo = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), roseGold); cabo.position.y = -2.02; espelho.add(cabo);
  [-2.05, -2.7, -3.35, -3.82].forEach((y, i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(i === 3 ? .17 : .12, 24, 16), i % 2 ? perola : roseGold); b.position.y = y; b.scale.y = .8; espelho.add(b);
  });
  // superfície do espelho: névoa perolada que se move (shader)
  const vidro = new THREE.Mesh(new THREE.CircleGeometry(1.42, 96), new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 p=vUv*3.; float a=n(p+vec2(t*.15,-t*.1))*.6+n(p*2.1-vec2(t*.08,t*.12))*.4;
        vec3 c=mix(vec3(.93,.80,.74),vec3(.99,.93,.89),smoothstep(.3,.85,a));
        c=mix(c,vec3(.86,.6,.5),smoothstep(.6,1.,a)*.35);
        float d=distance(vUv,vec2(.5)); c*=1.02-d*.22; gl_FragColor=vec4(c,.96); }`
  }));
  vidro.scale.y = 1.32; vidro.position.z = -.02; espelho.add(vidro);
  espelho.userData.vidro = vidro;
}
scene.add(espelho);

// pérolas orbitando o espelho
const ORB = 22;
const orbitas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), perola, ORB);
const orbData = Array.from({ length: ORB }, () => ({ r: 2.3 + Math.random() * 1.1, a: Math.random() * 6.28, s: .03 + Math.random() * .06, y: (Math.random() - .5) * 4.2, v: .08 + Math.random() * .18, inc: (Math.random() - .5) * .8 }));
scene.add(orbitas);

/* ===== 2. Hélice de pérolas (DNA) ===== */
const helice = new THREE.Group();
{
  const N = 46, alt = 9;
  const a = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 20, 14), perola, N);
  const b = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 20, 14), perolaRosa, N);
  const hastes = new THREE.InstancedMesh(new THREE.CylinderGeometry(.022, .022, 1, 8), roseGold, N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const t = i / N, ang = t * Math.PI * 5.2, y = (t - .5) * alt, R = 1.05;
    const pa = new THREE.Vector3(Math.cos(ang) * R, y, Math.sin(ang) * R), pb = new THREE.Vector3(-pa.x, y, -pa.z);
    a.setMatrixAt(i, m.makeTranslation(pa.x, pa.y, pa.z)); b.setMatrixAt(i, m.makeTranslation(pb.x, pb.y, pb.z));
    const dir = pb.clone().sub(pa); q.setFromUnitVectors(up, dir.clone().normalize());
    m.compose(pa.clone().add(pb).multiplyScalar(.5), q, new THREE.Vector3(1, dir.length() - .26, 1)); hastes.setMatrixAt(i, m);
  }
  helice.add(a, b, hastes);
  // moléculas soltas (como nas artes da Leveny)
  for (let k = 0; k < 5; k++) {
    const mol = new THREE.Group();
    const c = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), perola); mol.add(c);
    for (let j = 0; j < 4; j++) {
      const d = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(.62);
      const s = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 14), j % 2 ? perolaRosa : perola); s.position.copy(d); mol.add(s);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .62, 6), roseGold);
      l.position.copy(d.clone().multiplyScalar(.5)); l.quaternion.setFromUnitVectors(up, d.clone().normalize()); mol.add(l);
    }
    const ang = k / 5 * 6.28; mol.position.set(Math.cos(ang) * 3.1, (k - 2) * 1.5, Math.sin(ang) * 1.8 - 1);
    mol.userData.rv = new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(.4);
    helice.add(mol);
  }
  helice.rotation.z = .35;
}
scene.add(helice);

/* ===== 3. Seda ===== */
const seda = new THREE.Group();
const SW = 150, SH = 34;
const sedaGeo = new THREE.PlaneGeometry(11, 2.6, SW, SH);
const sedaBase = sedaGeo.attributes.position.array.slice();
const sedaMat = new THREE.MeshPhysicalMaterial({ color: '#E9B49C', roughness: .38, metalness: .15, sheen: 1, sheenRoughness: .35, sheenColor: new THREE.Color('#fff0e8'), side: THREE.DoubleSide, clearcoat: .4, envMapIntensity: .9 });
const sedaMesh = new THREE.Mesh(sedaGeo, sedaMat);
seda.add(sedaMesh);
const seda2 = new THREE.Mesh(sedaGeo, sedaMat.clone()); seda2.material.color = new THREE.Color('#C98468'); seda2.position.set(.4, -1.3, -1.4); seda2.rotation.set(.3, .2, -.25); seda2.scale.set(.85, .7, 1);
seda.add(seda2);
seda.rotation.set(-.15, -.35, .25);
scene.add(seda);

/* ===== 4. Pedras quentes + água ===== */
const spa = new THREE.Group();
{
  const pedraMat = new THREE.MeshPhysicalMaterial({ color: '#4A3830', roughness: .42, metalness: .05, clearcoat: .6, clearcoatRoughness: .3, envMapIntensity: .7 });
  const tam = [[1.25, .42], [1.05, .38], [.86, .34], [.66, .3], [.46, .26]];
  let y = -1.1;
  tam.forEach(([r, h], i) => {
    const g = new THREE.SphereGeometry(r, 48, 24);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const s = 1 + Math.sin(p.getX(k) * 3.1 + i) * .04 + Math.cos(p.getZ(k) * 2.7) * .04; p.setXYZ(k, p.getX(k) * s, p.getY(k), p.getZ(k) * s); }
    g.computeVertexNormals();
    const st = new THREE.Mesh(g, pedraMat); st.scale.y = h / r; y += h * (i ? 1.65 : .8); st.position.set(Math.sin(i * 1.7) * .06, y, Math.cos(i * 2.3) * .05); st.rotation.y = i;
    spa.add(st);
  });
  const flor = new THREE.Group(); // pequena flor rose gold no topo
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 12), roseGold); p.scale.set(.45, .12, 1); p.position.set(Math.cos(i / 6 * 6.28) * .12, 0, Math.sin(i / 6 * 6.28) * .12); p.rotation.y = -i / 6 * 6.28; flor.add(p); }
  const miolo = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), perola); flor.add(miolo);
  flor.position.y = y + .3; spa.add(flor);
  // água
  const agua = new THREE.Mesh(new THREE.CircleGeometry(2.7, 96), new THREE.MeshPhysicalMaterial({ color: '#EBCFC1', roughness: .1, metalness: .2, clearcoat: 1, transparent: true, opacity: .85, envMapIntensity: 1.1 }));
  agua.rotation.x = -Math.PI / 2; agua.position.y = -1.12; spa.add(agua);
  const ondas = [];
  for (let i = 0; i < 4; i++) {
    const o = new THREE.Mesh(new THREE.RingGeometry(1, 1.025, 120), new THREE.MeshBasicMaterial({ color: '#B97559', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    o.rotation.x = -Math.PI / 2; o.position.y = -1.1; o.userData.fase = i / 4; spa.add(o); ondas.push(o);
  }
  spa.userData.ondas = ondas;
  const vela = new THREE.PointLight('#ffb27a', 14, 9, 1.6); vela.position.set(1.6, .4, 1.2); spa.add(vela); spa.userData.vela = vela;
}
spa.rotation.x = .18;
scene.add(spa);

const OBJETOS = [espelho, helice, seda, spa];
OBJETOS.forEach((o, i) => { const e = ESTACOES[i] || ESTACOES[ESTACOES.length - 1]; o.position.set(e.x, e.y, e.z); o.userData.base = o.position.clone(); });
if (mobile) OBJETOS.forEach(o => o.scale.multiplyScalar(.72));

/* ---------- pétalas / poeira de luz ---------- */
const PET = mobile ? 500 : 1100;
const petPos = new Float32Array(PET * 3), petVel = new Float32Array(PET);
for (let i = 0; i < PET; i++) {
  petPos[i * 3] = (Math.random() - .5) * 26; petPos[i * 3 + 1] = (Math.random() - .5) * 16; petPos[i * 3 + 2] = 10 - Math.random() * (PASSO * cenas.length + 10);
  petVel[i] = .15 + Math.random() * .35;
}
const petGeo = new THREE.BufferGeometry(); petGeo.setAttribute('position', new THREE.BufferAttribute(petPos, 3));
const petalas = new THREE.Points(petGeo, new THREE.PointsMaterial({ size: .06, map: texBrilho, color: '#C98468', transparent: true, opacity: .45, depthWrite: false }));
scene.add(petalas);

/* ---------- rolagem → câmera ---------- */
const mouse = new THREE.Vector2(), mouseS = new THREE.Vector2();
addEventListener('pointermove', e => { mouse.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5); });

let alvo = 0, prog = 0;
function lerRolagem() {
  // progresso contínuo entre as cenas: 0 = primeira, N-1 = última
  const fim = cenas[cenas.length - 1];
  const topo0 = cenas[0].offsetTop, topoN = fim.offsetTop;
  const y = scrollY;
  alvo = THREE.MathUtils.clamp((y - topo0) / Math.max(1, topoN - topo0) * (cenas.length - 1), 0, cenas.length - 1);
  const passou = y > fim.offsetTop + fim.offsetHeight;
  canvas.style.visibility = passou ? 'hidden' : 'visible';
  return !passou;
}
let ativo = true;
addEventListener('scroll', () => { ativo = lerRolagem(); }, { passive: true });
lerRolagem();

const camPos = new THREE.Vector3(), olhar = new THREE.Vector3(), tmp = new THREE.Color();
const suave = t => t * t * (3 - 2 * t);
function posCamera(p) {
  const i0 = Math.floor(p), i1 = Math.min(cenas.length - 1, i0 + 1), f = suave(p - i0);
  const a = ESTACOES[i0], b = ESTACOES[i1];
  const x = THREE.MathUtils.lerp(a.x, b.x, f), y = THREE.MathUtils.lerp(a.y, b.y, f), z = THREE.MathUtils.lerp(a.z, b.z, f);
  const dist = mobile ? 11.5 : 9.6;
  // durante a viagem a câmera faz um leve arco
  const arco = Math.sin(f * Math.PI) * 1.4;
  camPos.set(x * .06 + arco * (b.x - a.x > 0 ? -1 : 1) * .5, y * .3 + arco * .3, z + dist);
  olhar.set(x * .12, y * .5, z); // olha quase reto: o objeto fica ao lado do texto
  // fundo claro não esconde o que está longe: só mostra a cena atual e a vizinha
  OBJETOS.forEach((o, i) => { o.visible = Math.abs(i - p) < 1.6; });
  tmp.copy(FUNDOS[i0]).lerp(FUNDOS[i1], f);
  scene.background.copy(tmp); scene.fog.color.copy(tmp);
}

/* ---------- loop ---------- */
const relogio = new THREE.Clock();
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
function quadro() {
  requestAnimationFrame(quadro);
  if (!ativo || document.hidden) return;
  const dt = Math.min(relogio.getDelta(), .05), t = relogio.elapsedTime * (calmo ? .3 : 1);
  prog += (alvo - prog) * Math.min(1, dt * 3.2);
  mouseS.lerp(mouse, .05);
  posCamera(prog);
  camera.position.copy(camPos).add(v3.set(mouseS.x * .8, -mouseS.y * .5, 0));
  camera.lookAt(olhar);

  // espelho
  espelho.rotation.y = Math.sin(t * .35) * .35 + mouseS.x * .4;
  espelho.rotation.x = Math.sin(t * .27) * .06 - mouseS.y * .15;
  espelho.position.y = espelho.userData.base.y + Math.sin(t * .8) * .12;
  espelho.userData.vidro.material.uniforms.t.value = t;
  const eb = espelho.position;
  orbData.forEach((d, i) => {
    d.a += d.v * dt;
    v3.set(eb.x + Math.cos(d.a) * d.r, eb.y + d.y + Math.sin(d.a * 2 + i) * .2, eb.z + Math.sin(d.a) * d.r * .6 + Math.cos(d.a) * d.inc);
    m4.compose(v3, q4, s3.setScalar(d.s)); orbitas.setMatrixAt(i, m4);
  });
  orbitas.instanceMatrix.needsUpdate = true;

  // hélice
  helice.rotation.y = t * .35;
  helice.children.forEach(c => { if (c.userData.rv) { c.rotation.x += c.userData.rv.x * dt; c.rotation.y += c.userData.rv.y * dt; } });

  // seda ondulando
  const p = sedaGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = sedaBase[i * 3], y = sedaBase[i * 3 + 1];
    const z = Math.sin(x * .7 + t * 1.1) * .55 + Math.sin(x * 1.6 - t * .8 + y * 1.2) * .18 + Math.cos(y * 1.4 + t * .6) * .12;
    const tw = x * .12 + Math.sin(t * .3) * .2; // torção suave
    p.setXYZ(i, x, y * Math.cos(tw) - z * Math.sin(tw) * .4, z + y * Math.sin(tw) * .4);
  }
  p.needsUpdate = true; sedaGeo.computeVertexNormals();
  seda.rotation.z = .25 + Math.sin(t * .2) * .06;

  // spa: ondas e vela
  spa.rotation.y = t * .12 + mouseS.x * .3;
  spa.userData.ondas.forEach(o => {
    const k = (t * .22 + o.userData.fase) % 1;
    o.scale.setScalar(1.3 + k * 1.35); o.material.opacity = (1 - k) * .55 * Math.min(1, k * 6);
  });
  spa.userData.vela.intensity = 13 + Math.sin(t * 7) * 1.2 + Math.sin(t * 13) * .8;

  // pétalas subindo devagar
  for (let i = 0; i < PET; i++) {
    petPos[i * 3 + 1] += petVel[i] * dt * .5; petPos[i * 3] += Math.sin(t * .4 + i) * dt * .08;
    if (petPos[i * 3 + 1] > 8) petPos[i * 3 + 1] = -8;
  }
  petGeo.attributes.position.needsUpdate = true;

  composer.render();
  quadros++;
}
let quadros = 0;
window.__leveny = { get prog() { return prog; }, get alvo() { return alvo; }, get quadros() { return quadros; },
  // teste: posiciona a câmera numa cena e desenha um quadro
  ir(p) { alvo = prog = p; posCamera(p); camera.position.copy(camPos); camera.lookAt(olhar); composer.render(); } };

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); bloom.setSize(innerWidth, innerHeight);
  ESTACOES.forEach(e => e.x = e.lado * desvio());
  OBJETOS.forEach((o, i) => { const e = ESTACOES[i]; if (e) { o.userData.base.x = e.x; o.position.x = e.x; } });
  lerRolagem();
});

posCamera(0); camera.position.copy(camPos); camera.lookAt(olhar);
composer.render();
window.dispatchEvent(new Event('leveny:pronto'));
quadro();
