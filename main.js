/* Floating island, Santa's air drop, and a random picture with a random quote. three.js r128. */
const $ = id => document.getElementById(id), T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/* ---------- random picks: nothing repeats until everything has been seen ---------- */
function draw(key, n) {
  let bag = []; try { bag = (JSON.parse(store.get(key)) || []).filter(i => Number.isInteger(i) && i >= 0 && i < n); } catch (e) {}
  if (!bag.length) { bag = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
  const got = bag.pop(); store.set(key, JSON.stringify(bag)); mem[key] = bag; return got;
}
const mem = {}, realGet = store.get; store.get = k => { const v = realGet(k); return v === null && mem[k] ? JSON.stringify(mem[k]) : v; };

/* ---------- renderer, tweens, camera ---------- */
const ren = new T.WebGLRenderer({ canvas: $('gl'), antialias: true });
ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.outputEncoding = T.sRGBEncoding; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 200), isle = new T.Group(); scene.add(isle, cam);
const tweens = [], ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, out = k => 1 - Math.pow(1 - k, 3), inn = k => k * k, lin = k => k, lerp = (a, b, k) => a + (b - a) * k, ramp = (a, b, k) => Math.max(0, Math.min(1, (k - a) / (b - a)));
const tw = (d, f, e = ease) => new Promise(r => tweens.push({ t: 0, d, f, e, r })), wait = s => tw(s, () => {});
// view: look-at x, y, z, pitch, width and height that must fit
const VIEWS = { far: [0, 2, 0, .5, 15, 17], isle: [0, 1.3, 0, .3, 8.6, 9.6], sky: [0, 2.7, 0, .16, 8.6, 11.5], gift: [.2, .95, 2.7, .3, 3.1, 4.6] };
let view = VIEWS.far.slice(), yaw = -1.2, yawT = -1.2, spin = 0;
const goView = (n, d = 1.5) => { const a = view.slice(), b = VIEWS[n]; return tw(d, k => { view = a.map((v, i) => lerp(v, b[i], k)); }); };
const faceFront = (to = 0) => { yawT = to + Math.round((yawT - to) / TAU) * TAU; spin = 0; };
function aim() {
  const [x, y, z, p, w, h] = view, th = Math.tan(cam.fov * Math.PI / 360), D = Math.max(h / 2 / th, w / 2 / (th * cam.aspect));
  cam.position.set(x + Math.sin(yaw) * Math.cos(p) * D, y + Math.sin(p) * D, z + Math.cos(yaw) * Math.cos(p) * D); cam.lookAt(x, y, z); cam.updateMatrixWorld();
}
function size() { ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }

/* ---------- low-poly helpers ---------- */
const C = c => new T.Color(c).convertSRGBToLinear(), M = (c, o) => new T.MeshPhongMaterial(Object.assign({ color: C(c), flatShading: true, shininess: 0 }, o)), lit = (c, i = .9) => M(c, { emissive: C(c), emissiveIntensity: i });
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const put = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const G = (p, x = 0, y = 0, z = 0, ry = 0, s = 1) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); p.add(g); return g; };
const cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), cube = (x, y, z) => new T.BoxGeometry(x, y, z);
function rough(geo, k) { const p = geo.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const id = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), o = m[id] || (m[id] = [rnd() - .5, rnd() - .5, rnd() - .5]); p.setXYZ(i, p.getX(i) + o[0] * k, p.getY(i) + o[1] * k, p.getZ(i) + o[2] * k); } geo.computeVertexNormals(); return geo; }
const glowTex = (() => { const s = canvas(64, 64), g = s.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(s); })();
const halo = (p, c, x, y, z, k, o = .8) => { const q = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: C(c), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); q.position.set(x, y, z); q.scale.set(k, k, 1); p.add(q); return q; };
const SNOW = M('#f7f2ff'), WOOD = M('#8a5140'), DARK = M('#4a3040'), RED = M('#e23d5b'), GOLD = M('#ffc94d'), COAL = M('#2b2740'), ORANGE = M('#ff8b3d'), WHITE = M('#ffffff');

/* ---------- sky and light ---------- */
{
  const sky = new T.Mesh(new T.SphereGeometry(90, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){vec3 a=vec3(1.,.66,.55),b=vec3(.74,.36,.62),c=vec3(.25,.2,.52),d=vec3(.1,.1,.3);float t=h+.32;vec3 k=mix(a,b,smoothstep(-.12,.2,t));k=mix(k,c,smoothstep(.12,.5,t));k=mix(k,d,smoothstep(.45,1.1,t));gl_FragColor=vec4(k,1.);}' })); scene.add(sky);
  const p = []; for (let i = 0; i < 420; i++) { const a = rnd() * TAU, y = -.05 + rnd() * 1.05, r = Math.sqrt(Math.max(0, 1 - y * y)); p.push(Math.cos(a) * r * 80, y * 80, Math.sin(a) * r * 80); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); scene.add(new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: .75 })));
  const moon = put(scene, ball(4, 2), new T.MeshBasicMaterial({ color: 0xfff0d2 }), -24, 17, -52); moon.castShadow = false; halo(scene, '#ffd9b0', -24, 17, -52, 26, .45);
}
const sun = new T.DirectionalLight(0xffd0b0, .74); sun.position.set(6, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.001; sun.shadow.normalBias = .04; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 8, bottom: -7, far: 30 });
const warm = new T.PointLight(0xffa84d, 1.1, 7, 1.6); warm.position.set(-1.5, 1.6, 1.2); scene.add(sun, new T.HemisphereLight(0xb9b0ff, 0xd77a8c, .7)); isle.add(warm);

/* ---------- island ---------- */
const act3 = [], poke = (g, f) => g.traverse(o => { if (o.isMesh) { o.userData.f = f; act3.push(o); } });
put(isle, rough(cyl(5, 4.75, .7, 22), .22), SNOW, 0, -.36, 0);
put(isle, rough(cyl(4.7, 3.5, 1.3, 14), .5), M('#8d6a8f'), 0, -1.25, 0); put(isle, rough(cyl(3.5, .3, 3.2, 11), .7), M('#6b4f7d'), 0, -3.4, 0);
const bergs = [[-7.5, -1.2, -4, .9], [7.8, .6, -5, .7], [6.8, -2.6, 3.4, .5], [-6.6, 1.9, 3.5, .38]].map(([x, y, z, s]) => { const g = G(scene, x, y, z, rnd() * 6, s); put(g, rough(cyl(1.5, 1.35, .4, 10), .15), SNOW); put(g, rough(cyl(1.35, .1, 1.7, 8), .3), M('#7a5a86'), 0, -1, 0); pine(g, .1, .15, 0, .85); return g; });
function pine(p, x, y, z, s) { const g = G(p, x, y, z, rnd() * 6, s); put(g, cyl(.1, .13, .4, 6), WOOD, 0, .2, 0); [[.62, .8, .7], [.48, .7, 1.12], [.32, .6, 1.52]].forEach(([r, h, y0], i) => { put(g, new T.ConeGeometry(r, h, 7), M(['#2f7f78', '#378f84', '#43a091'][i]), 0, y0, 0, 0, i); put(g, new T.ConeGeometry(r * .55, h * .5, 7), SNOW, 0, y0 + h * .27, 0, 0, i); }); return g; }
[[-4, 0, .4, .8], [-3.4, 0, -2.6, 1.1], [-1.6, 0, -3.8, 1], [.5, 0, -4.2, .85], [3.9, 0, -1.2, 1.05], [3.5, 0, 2.2, .7], [-3.2, 0, 2.7, .65]].forEach(a => pine(isle, ...a));

// the big tree
const tree = G(isle, 0, 0, -.7), bulbs = []; let cheer = 0;
put(tree, cyl(.24, .3, .7, 8), WOOD, 0, .35, 0);
[[1.5, 1.5, 1.2], [1.2, 1.35, 1.95], [.9, 1.2, 2.65], [.58, 1, 3.3]].forEach(([r, h, y], i) => {
  put(tree, new T.ConeGeometry(r, h, 10), M(['#1f6d66', '#24786f', '#2b867a', '#339485'][i]), 0, y, 0, 0, i * .4);
  const n = 9 - i * 2; for (let j = 0; j < n; j++) { const a = j / n * TAU + i, m = lit(['#ff5c7a', '#ffd257', '#7de3ff', '#ffffff', '#c79bff'][(i + j) % 5]); put(tree, ball(.085), m, Math.cos(a) * r * .97, y - h / 2 + .05, Math.sin(a) * r * .97).castShadow = false; bulbs.push(m); }
});
const star = put(tree, new T.OctahedronGeometry(.3), lit('#ffd257', 1), 0, 4.05, 0); star.scale.set(1, 1.35, .6); const starH = halo(tree, '#ffc04d', 0, 4.05, 0, 2.2);
poke(tree, () => { cheer = 1; chime([523, 659, 784, 1047]); tip('Pretty lights activated.'); });

// cabin with chimney smoke
const cabin = G(isle, -2.45, 0, -.35, .55), puffs = []; let knock = 0;
put(cabin, cube(1.9, 1.15, 1.5), M('#b5654a'), 0, .57, 0); for (let i = 0; i < 4; i++) put(cabin, cube(1.96, .05, 1.56), WOOD, 0, .16 + i * .27, 0);
{ const s = new T.Shape(); s.moveTo(-1.02, 0); s.lineTo(1.02, 0); s.lineTo(0, .95); put(cabin, new T.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false }), M('#b5654a'), 0, 1.14, -.75); }
for (const k of [-1, 1]) { put(cabin, cube(1.55, .16, 1.9), RED, k * .58, 1.6, 0, 0, 0, -k * .75); put(cabin, cube(1.5, .13, 1.95), SNOW, k * .6, 1.73, 0, 0, 0, -k * .75); }
const door = put(cabin, cube(.46, .8, .08), M('#3f7f8c'), 0, .4, .77); put(cabin, ball(.04), GOLD, .15, .4, .84); put(cabin, new T.TorusGeometry(.14, .05, 5, 9), M('#339485'), 0, .6, .84);
for (const x of [-.62, .62]) { put(cabin, cube(.4, .4, .06), WHITE, x, .66, .76); put(cabin, cube(.32, .32, .08), lit('#ffcf70', 1), x, .66, .77); } halo(cabin, '#ffb14d', 0, .6, 1.1, 2.4, .4);
put(cabin, cube(.3, .8, .3), M('#8d6a8f'), .55, 2.05, -.35); put(cabin, cube(.38, .1, .38), SNOW, .55, 2.47, -.35);
for (let i = 0; i < 5; i++) { const m = M('#ffffff', { transparent: true }), o = put(cabin, ball(.16), m); o.castShadow = o.receiveShadow = false; puffs.push(o); }
poke(cabin, () => { knock = 1; [0, .16, .32].forEach(w => tone(150, .12, .3, w, 'square')); tip('Nobody home. The elves are on leave.'); });

// snowman
const man = G(isle, 2.35, 0, .75, -.35); let hop = 0;
put(man, ball(.55, 2), WHITE, 0, .48, 0); put(man, ball(.4, 2), WHITE, 0, 1.18, 0); const head = G(man, 0, 1.72, 0); put(head, ball(.3, 2), WHITE);
put(head, new T.ConeGeometry(.06, .36, 6), ORANGE, 0, 0, .42, Math.PI / 2); for (const x of [-.1, .1]) put(head, ball(.04), COAL, x, .09, .27); for (let i = -2; i < 3; i++) put(head, ball(.022), COAL, i * .055, -.13 + Math.abs(i) * .02, .27);
put(head, cyl(.32, .32, .05, 12), COAL, 0, .25, 0); put(head, cyl(.2, .22, .34, 12), COAL, 0, .42, 0); put(head, cyl(.225, .225, .07, 12), RED, 0, .31, 0);
put(man, new T.TorusGeometry(.27, .08, 6, 12), RED, 0, 1.47, 0, Math.PI / 2); put(man, cube(.14, .42, .07), RED, .16, 1.24, .34, -.2, 0, .1);
for (const k of [-1, 1]) { put(man, cyl(.025, .03, .75, 5), WOOD, k * .6, 1.35, 0, 0, 0, -k * 1.05); put(man, ball(.045), COAL, 0, 1.18 + k * .11, .385); }
poke(man, () => { hop = 1; chime([392, 523, 659], .09, .07); tip(['He loves it when you do that.', 'Snow problem at all.', 'Please don’t bring him indoors.'][Math.floor(Math.random() * 3)]); });

// a penguin who has somewhere to be
const pen = G(isle); let sulk = 0, pa = 2.1;
put(pen, ball(.27, 2), COAL, 0, .32, 0).scale.set(.95, 1.25, .9); put(pen, ball(.22, 2), WHITE, 0, .3, .09).scale.set(.9, 1.2, .85); put(pen, ball(.19, 2), COAL, 0, .72, 0); put(pen, new T.ConeGeometry(.05, .16, 5), ORANGE, 0, .7, .23, Math.PI / 2);
for (const k of [-1, 1]) { put(pen, ball(.05), WHITE, k * .08, .76, .15); put(pen, ball(.026), COAL, k * .08, .76, .195); put(pen, cube(.05, .34, .15), COAL, k * .27, .36, 0, 0, 0, k * .3); put(pen, cube(.13, .05, .2), ORANGE, k * .1, .03, .06); }
poke(pen, () => { sulk = 2.6; tone(300, .3, .12, 0, 'sawtooth'); tone(220, .45, .12, .2, 'sawtooth'); tip('He looked back once. He has places to be.'); });

// frozen pond, lamps, candy canes
put(isle, cyl(1, 1, .05, 14), M('#a9dcf5', { shininess: 90 }), 2.3, .02, -2.4).scale.z = .75;
for (const [x, z] of [[-1.55, 1.7], [1.65, 2.3]]) { put(isle, cyl(.04, .06, 1.35, 6), DARK, x, .67, z); put(isle, cube(.22, .28, .22), lit('#ffcf70', 1), x, 1.45, z); put(isle, new T.ConeGeometry(.22, .16, 4), DARK, x, 1.66, z, 0, Math.PI / 4); halo(isle, '#ffb14d', x, 1.45, z, 1.7, .55); }
for (const [x, z, r] of [[-.95, 3.7, .4], [1.35, 3.7, -.4]]) { const g = G(isle, x, 0, z, r); for (let i = 0; i < 6; i++) put(g, cyl(.06, .06, .14, 7), i % 2 ? RED : WHITE, 0, .07 + i * .14, 0); for (let i = 0; i < 5; i++) { const a = i / 4 * Math.PI; put(g, cyl(.06, .06, .15, 7), i % 2 ? RED : WHITE, .16 - Math.cos(a) * .16, .88 + Math.sin(a) * .16, 0, 0, 0, -a); } }

/* ---------- Santa ---------- */
const santa = G(scene, -40, 6, 1), deer = [];
{
  put(santa, cube(1.5, .38, .8), RED, 0, .4, 0); put(santa, cube(.25, .75, .8), RED, -.7, .65, 0); put(santa, cube(1.55, .07, .86), GOLD, 0, .6, 0);
  for (const z of [-.32, .32]) { put(santa, cube(2, .07, .07), GOLD, .1, .06, z); put(santa, cube(.07, .3, .07), GOLD, 1.07, .19, z, 0, 0, -.4); put(santa, cube(.06, .22, .06), GOLD, -.4, .17, z); put(santa, cube(.06, .22, .06), GOLD, .4, .17, z); }
  put(santa, ball(.42, 1), WOOD, -.4, .95, 0); const s = G(santa, .2, .75, 0); put(s, ball(.36, 1), RED, 0, .15, 0); put(s, cyl(.34, .36, .09, 10), WHITE, 0, .02, 0); put(s, ball(.2, 1), M('#ffc9a8'), .04, .6, 0); put(s, ball(.19, 1), WHITE, .1, .47, 0); put(s, new T.ConeGeometry(.2, .4, 8), RED, -.04, .86, 0, 0, 0, .3); put(s, cyl(.21, .21, .08, 9), WHITE, .02, .71, 0, 0, 0, .15); put(s, ball(.07), WHITE, -.12, 1.06, 0);
  s.name = 'arm'; const arm = G(s, .05, .35, .3); put(arm, cyl(.08, .08, .42, 6), RED, 0, .18, 0); put(arm, ball(.1), WHITE, 0, .42, 0); santa.userData.arm = arm;
  for (let i = 0; i < 2; i++) for (const z of [-.28, .28]) {
    const d = G(santa, 2.1 + i * 1.15, .1, z), b = M('#a8694a'); put(d, cube(.62, .3, .24), b, 0, .42, 0); put(d, cube(.15, .36, .15), b, .32, .64, 0, 0, 0, -.4); put(d, cube(.3, .18, .17), b, .47, .85, 0);
    put(d, ball(.055), i === 1 && z > 0 ? lit('#ff3352', 1) : COAL, .64, .87, 0); for (const k of [-1, 1]) { put(d, cube(.03, .28, .03), WOOD, .38, 1.05, k * .08, k * .3); put(d, cube(.14, .03, .03), WOOD, .44, 1.08, k * .1); }
    d.userData.legs = [[-.22, -.08], [-.22, .08], [.22, -.08], [.22, .08]].map(([x, y]) => put(d, cube(.06, .34, .06), b, x, .17, y)); if (i === 1 && z > 0) halo(d, '#ff3352', .68, .87, 0, .6); deer.push(d);
  }
  for (const z of [-.28, .28]) put(santa, cube(2.6, .02, .02), GOLD, 2, .58, z);
}
santa.visible = false;

/* ---------- the present ---------- */
const gift = G(scene, .2, 20, 2.7), box = G(gift), lid = G(gift, 0, .82, 0), chute = G(gift, 0, 1, 0), LOOKS = [['#e23d5b', '#ffd257'], ['#2b867a', '#fff8f0'], ['#5b4fc4', '#ff9fb6'], ['#ffb23d', '#e23d5b'], ['#3a9ad9', '#fff8f0']];
const paper = M('#e23d5b', { side: T.DoubleSide }), ribbon = M('#ffd257'); let taps = 0;
for (const [w, d, x, z] of [[1.1, .06, 0, .52], [1.1, .06, 0, -.52], [.06, 1.1, .52, 0], [.06, 1.1, -.52, 0]]) put(box, cube(w, .8, d), paper, x, .4, z); put(box, cube(1.05, .05, 1.05), paper, 0, .03, 0);
for (const [w, d] of [[.2, 1.12], [1.12, .2]]) { for (const k of [-1, 1]) put(box, cube(w < 1 ? .2 : .02, .8, w < 1 ? .02 : .2), ribbon, w < 1 ? 0 : k * .56, .4, w < 1 ? k * .56 : 0); put(lid, cube(w + (w > 1 ? .1 : 0), .22, d + (d > 1 ? .1 : 0)), ribbon, 0, .015, 0); }
put(lid, cube(1.2, .2, 1.2), paper); for (const k of [-1, 1]) put(lid, new T.TorusGeometry(.17, .055, 6, 12), ribbon, k * .19, .26, 0, 0, .4 * k, k * .5); put(lid, ball(.1), ribbon, 0, .18, 0);
{ // parachute
  const n = 10; for (let i = 0; i < n; i++) put(chute, new T.SphereGeometry(1.25, 2, 6, i / n * TAU, TAU / n, 0, Math.PI * .42), M(i % 2 ? '#fff8f0' : '#e23d5b', { side: T.DoubleSide }), 0, 1.35, 0);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, s = V(Math.cos(a) * 1.2, 1.65, Math.sin(a) * 1.2), l = s.length(), o = put(chute, cyl(.012, .012, l, 4), WHITE, s.x / 2, s.y / 2, s.z / 2); o.quaternion.setFromUnitVectors(V(0, 1, 0), s.clone().normalize()); o.castShadow = false; }
}
const beam = halo(gift, '#ffd98a', 0, 1, 0, 4, 0); gift.visible = false;
gift.traverse(o => { if (o.isMesh) { o.userData.f = () => doAct(); act3.push(o); } });

/* ---------- the card: picture on top, quote underneath ---------- */
const CW = 860, CH = 1200, front = canvas(CW, CH), fx = front.getContext('2d'), INK = '#1d1b4b';
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const wrap = (g, s, w) => { const L = ['']; for (const x of s.split(' ')) { const t = L[L.length - 1] ? L[L.length - 1] + ' ' + x : x; if (g.measureText(t).width > w && L[L.length - 1]) L.push(x); else L[L.length - 1] = t; } return L; };
function paint(img, quote) {
  const g = fx; g.clearRect(0, 0, CW, CH); g.fillStyle = '#fffaf3'; rr(g, 0, 0, CW, CH, 44); g.fill(); g.save(); rr(g, 36, 36, CW - 72, CW - 72, 26); g.clip(); g.drawImage(img, 36, 36, CW - 72, CW - 72); g.restore();
  let s = 74, L; do { s -= 2; g.font = `400 ${s}px "Bagel Fat One", sans-serif`; L = wrap(g, quote, CW - 110); } while (s > 34 && (L.length * s * 1.12 > CH - CW - 50 || L.some(l => g.measureText(l).width > CW - 110)));
  while (L.length > 1) { const t = L[L.length - 1], u = L[L.length - 2].split(' '), m = u[u.length - 1]; if (u.length > 2 && g.measureText(m + ' ' + t).width < g.measureText(u.slice(0, -1).join(' ')).width * .8) { L[L.length - 2] = u.slice(0, -1).join(' '); L[L.length - 1] = m + ' ' + t; } else break; } // no lonely last word
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; const mid = CW - 36 + (CH - CW + 36) / 2, lh = s * 1.12; L.forEach((l, i) => g.fillText(l, CW / 2, mid + (i - (L.length - 1) / 2) * lh)); faceT.needsUpdate = true;
}
const faceT = new T.CanvasTexture(front); faceT.encoding = T.sRGBEncoding; faceT.anisotropy = ren.capabilities.getMaxAnisotropy();
const backT = (() => { const s = canvas(430, 600), g = s.getContext('2d'); g.fillStyle = '#e23d5b'; rr(g, 0, 0, 430, 600, 22); g.fill(); g.save(); g.clip(); g.fillStyle = '#ef5a75'; for (let i = -600; i < 430; i += 72) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 34, 0); g.lineTo(i + 634, 600); g.lineTo(i + 600, 600); g.fill(); } g.restore(); g.fillStyle = '#ffd257'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 46 : 104; g.lineTo(215 + Math.cos(a) * r, 300 + Math.sin(a) * r); } g.fill(); const t = new T.CanvasTexture(s); t.encoding = T.sRGBEncoding; return t; })();
const card = G(scene), cg = new T.PlaneGeometry(CW / CH, 1), fMat = new T.MeshBasicMaterial({ map: faceT, transparent: true }), bMat = new T.MeshBasicMaterial({ map: backT, transparent: true });
const cf = new T.Mesh(cg, fMat), cb = new T.Mesh(cg, bMat); cb.rotation.y = Math.PI; card.add(cf, cb); card.visible = false; cf.renderOrder = cb.renderOrder = 12;
const shade = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ color: C('#1d1b4b'), transparent: true, opacity: 0, depthTest: false, depthWrite: false })); shade.position.z = -6; shade.renderOrder = 10; cam.add(shade);
let fly = 0, tx = 0, ty = 0; const from = V(0, 0, 0), qa = new T.Quaternion(), qb = new T.Quaternion(), eu = new T.Euler();
function placeCard() { // fly 0: inside the box, 1: held up to the camera
  const up = ramp(0, .38, fly), hold = ease(ramp(.32, 1, fly)), H = 2 * 5 * Math.tan(cam.fov * Math.PI / 360), W = H * cam.aspect, low = innerHeight < 560;
  const h = Math.min(H * (low ? .74 : .7), W * .88 * CH / CW, H * 760 / innerHeight), to = V(0, H * (low ? .1 : .085), -5).applyMatrix4(cam.matrixWorld);
  from.set(gift.position.x, gift.position.y + lerp(.42, 1.75, out(up)), gift.position.z); card.position.lerpVectors(from, to, hold); card.scale.setScalar(lerp(.72, h, hold));
  qa.setFromEuler(eu.set(0, yaw, 0)); qb.copy(cam.quaternion).multiply(new T.Quaternion().setFromEuler(eu.set(ty * hold, tx * hold + Math.PI * (1 - ease(ramp(.3, .92, fly))) * 3, 0))); card.quaternion.copy(qa).multiply(new T.Quaternion().setFromEuler(eu.set(0, Math.PI * 3, 0))).slerp(qb, ramp(.2, .4, fly));
  const top = fly > .36; fMat.depthTest = bMat.depthTest = !top; shade.material.opacity = .72 * hold;
}

/* ---------- snow and confetti ---------- */
const SN = 420, sp = new Float32Array(SN * 3), sg = new T.BufferGeometry(); for (let i = 0; i < SN; i++) { sp[i * 3] = (rnd() - .5) * 18; sp[i * 3 + 1] = rnd() * 14 - 4; sp[i * 3 + 2] = (rnd() - .5) * 18; } sg.setAttribute('position', new T.BufferAttribute(sp, 3));
scene.add(new T.Points(sg, new T.PointsMaterial({ map: glowTex, size: .13, transparent: true, depthWrite: false, opacity: .9 })));
const CN = 160, conf = new T.InstancedMesh(new T.PlaneGeometry(.1, .1), new T.MeshBasicMaterial({ side: T.DoubleSide }), CN), bits = [...Array(CN)].map(() => ({ l: 0 })), dummy = new T.Object3D(), PARTY = ['#ff5c7a', '#ffd257', '#7de3ff', '#ffffff', '#c79bff']; let ci = 0;
conf.frustumCulled = false; for (let i = 0; i < CN; i++) conf.setColorAt(i, C('#fff')); scene.add(conf);
function burst(p, n, v = 4) { if (calm) n = 14; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (.3 + Math.random()), j = ci++ % CN; bits[j] = { l: 1.4 + Math.random(), x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s * .5, vy: v * (.5 + Math.random() * .8), vz: Math.sin(a) * s * .5, r: Math.random() * 9 }; conf.setColorAt(j, C(PARTY[i % 5])); } conf.instanceColor.needsUpdate = true; }

/* ---------- sound: all synthesised, melody is We Wish You a Merry Christmas (traditional) ---------- */
let ac, master, music, muted = store.get('isle-mute') === '1', mi = 0, nextAt = 0;
function audioOn() { if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination); music = ac.createGain(); music.gain.value = .5; music.connect(master); nextAt = ac.currentTime + .3; setInterval(play, 200); } catch (e) { ac = null; } }
function tone(f, d = .3, v = .1, w = 0, type = 'triangle', dest) { if (!ac) return; const t = ac.currentTime + w, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + d + .05); }
function noise(d, f0, f1, v = .2) { if (!ac) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = b; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl); fl.connect(g); g.connect(master); s.start(); }
const NOTE = { d: 293.7, e: 329.6, f: 370, g: 392, a: 440, b: 493.9, C: 523.3, D: 587.3 };
const SONG = 'd1 g1 g.5 a.5 g.5 f.5 e1 e1 e1 a1 a.5 b.5 a.5 g.5 f1 d1 d1 b1 b.5 C.5 b.5 a.5 g1 e1 d.5 d.5 e1 a1 f1 g2 d1 g1 g1 g1 f2 f1 g1 f1 e1 d2 a1 b1 a1 g1 D1 d1 d.5 d.5 e1 a1 f1 g2 -3'.split(' ').map(s => [NOTE[s[0]], +s.slice(1)]);
function play() { if (!ac || ac.state !== 'running') return; if (nextAt < ac.currentTime) nextAt = ac.currentTime + .05; while (nextAt < ac.currentTime + .5) { const [f, b] = SONG[mi++ % SONG.length], w = nextAt - ac.currentTime; if (f) { tone(f * 2, 1.3, .055, w, 'sine', music); tone(f * 6, .3, .01, w, 'sine', music); if (b >= 1) tone(f / 2, 1, .03, w, 'triangle', music); } nextAt += b * .38; } }
const chime = (a, v = .1, gap = .09) => a.forEach((f, i) => tone(f, .7, v, i * gap)), bells = n => { for (let i = 0; i < n; i++) { tone(2100, .1, .045, i * .19, 'square'); tone(2800, .12, .03, i * .19 + .02, 'sine'); } };
const setMute = m => { muted = m; store.set('isle-mute', m ? '1' : '0'); $('mute').textContent = m ? 'Music off' : 'Music on'; if (master) master.gain.value = m ? 0 : 1; };

/* ---------- flow: hello, isle, drop, gift, open, result ---------- */
let state = 'hello', busy = true, now = { quote: '', pic: 0 }; const imgs = {};
const tip = s => { $('tip').textContent = s; }, go = t => { $('go').hidden = !t; $('go').textContent = t || ''; };
const load = i => imgs[i] || (imgs[i] = new Promise((r, j) => { const m = new Image(); m.onload = () => r(m); m.onerror = j; m.src = PHOTOS[i]; }));
async function begin() { if (state !== 'hello') return; state = 'start'; audioOn(); $('hello').classList.add('off'); $('mute').hidden = false; faceFront(); chime([392, 494, 587, 784]); await goView('isle', 2.4); document.querySelector('h1').classList.remove('off'); ready(); }
function ready() { state = 'isle'; busy = false; tip('Spin the island. Poke things. Then call the big guy.'); go('Call Santa'); }
async function callSanta() {
  busy = true; state = 'drop'; go(); tip('Ho ho ho! Incoming.'); document.querySelector('h1').classList.add('off'); faceFront(); now = { pic: draw('isle-pics', PHOTOS.length), quote: QUOTES[draw('isle-quotes', QUOTES.length)] }; const img = load(now.pic);
  const [a, b] = LOOKS[Math.floor(Math.random() * LOOKS.length)]; paper.color.copy(C(a)); ribbon.color.copy(C(b)); bells(16); goView('sky', 1.3); lid.position.set(0, .82, 0); lid.rotation.set(0, 0, 0); lid.visible = true; box.scale.set(1, 1, 1); chute.visible = true; chute.scale.setScalar(.01); taps = 0; gift.rotation.set(0, 0, 0); santa.visible = true;
  let gone = false; const X = Math.max(11, 9 * cam.aspect + 5), pass = tw(4.2, k => { const x = lerp(-X, X, k); santa.position.set(x, 4.9 + Math.sin(k * Math.PI) * .5, 1.6 + Math.sin(k * Math.PI) * 1.1); santa.rotation.z = Math.cos(k * Math.PI) * .12; santa.userData.arm.rotation.x = Math.sin(k * 40) * .5; if (!gone && x >= .2) { gone = true; drop(); } }, lin);
  let landed; const down = new Promise(r => { landed = r; });
  async function drop() {
    const y0 = santa.position.y - .2, z0 = santa.position.z; gift.visible = true; noise(.5, 500, 1800, .2); tw(.7, k => chute.scale.setScalar(Math.max(.01, k)), out); goView('gift', 3);
    await tw(3, k => { gift.position.set(.2 + Math.sin(k * 9) * .35 * (1 - k), lerp(y0, 0, k), lerp(z0, 2.7, out(ramp(0, .5, k)))); gift.rotation.z = Math.sin(k * 9 + 1) * .16 * (1 - k); }, k => k < .15 ? k * k * 3.2 : lerp(.072, 1, (k - .15) / .85));
    gift.rotation.z = 0; tone(90, .25, .4, 0, 'sine'); noise(.25, 700, 200, .25); burstSnow(); tw(.5, k => { const s = Math.sin(k * Math.PI) * .16; box.scale.set(1 + s, 1 - s, 1 + s); lid.position.y = .82 * (1 - s); }, lin); await tw(.8, k => { chute.scale.set(1 + k * .2, Math.max(.01, 1 - k), 1 + k * .2); chute.position.x = k * 1.2; }); chute.visible = false; chute.position.x = 0; landed();
  }
  await Promise.all([pass, down, img]); santa.visible = false; state = 'gift'; busy = false; tip('Tap it. It might be stuck.'); go('Shake it');
}
const burstSnow = () => { const p = gift.position; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, j = ci++ % CN; bits[j] = { l: .8, x: p.x, y: .1, z: p.z, vx: Math.cos(a) * 1.8, vy: 1.4, vz: Math.sin(a) * 1.8, r: i }; conf.setColorAt(j, C('#ffffff')); } conf.instanceColor.needsUpdate = true; };
async function shake() {
  busy = true; taps++; tone(180 + taps * 90, .15, .25, 0, 'square'); noise(.12, 900, 1600, .2);
  await tw(.45, k => { const w = Math.sin(k * Math.PI * 5) * (1 - k) * .13 * taps; gift.rotation.z = w; gift.position.y = Math.sin(k * Math.PI) * .16 * taps; lid.position.y = .82 + Math.sin(k * Math.PI) * .1 * taps; }, lin);
  gift.rotation.z = 0; if (taps < 3) { busy = false; tip(['', 'It moved. Harder.', 'One more. You’ve got this.'][taps]); go(taps === 2 ? 'Open it' : 'Shake it again'); return; }
  open();
}
async function open() {
  state = 'open'; go(); tip(''); paint(await load(now.pic), now.quote); fly = 0; card.visible = true; placeCard();
  chime([523, 659, 784, 1047, 1319], .12, .07); noise(.6, 400, 4000, .25); burst(V(gift.position.x, 1, gift.position.z), 90, 4.6);
  tw(1.1, k => { lid.position.set(k * 1.5, .82 + Math.sin(k * 2.3) * 2.1, -k * 1.6); lid.rotation.set(-k * 5, 0, -k * 4); }, lin); tw(.5, k => { beam.material.opacity = k * .9; });
  await tw(2.6, k => { fly = k; }, lin); tw(.5, k => { beam.material.opacity = .9 * (1 - k); }); tip(''); $('read').textContent = now.quote; $('after').hidden = false; state = 'result'; busy = false;
}
async function again() {
  if (state !== 'result' || busy) return; busy = true; $('after').hidden = true; const s = card.scale.x, y = card.position.clone(); state = 'leave'; noise(.3, 1500, 500, .15); const upv = V(0, 1, 0).applyQuaternion(cam.quaternion);
  await tw(.5, k => { card.position.copy(y).addScaledVector(upv, k * 5); shade.material.opacity = .72 * (1 - k); }, inn); card.visible = false; tw(.4, k => { gift.scale.setScalar(Math.max(.01, 1 - k)); }).then(() => { gift.visible = false; gift.scale.setScalar(1); }); await goView('isle', 1.1); callSanta();
}
function doAct() { if (busy) return; if (state === 'isle') callSanta(); else if (state === 'gift') shake(); }

/* ---------- story picture, 1080 x 1920 ---------- */
function story() {
  const s = canvas(1080, 1920), g = s.getContext('2d'), b = g.createLinearGradient(0, 0, 0, 1920); b.addColorStop(0, '#221f57'); b.addColorStop(.55, '#7d3f86'); b.addColorStop(1, '#ff9c86'); g.fillStyle = b; g.fillRect(0, 0, 1080, 1920);
  for (let i = 0; i < 150; i++) { g.globalAlpha = .25 + Math.random() * .6; g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.random() * 1080, Math.random() * 1920, 2 + Math.random() * 7, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.textAlign = 'center'; g.fillStyle = '#fff8f0'; g.font = '400 116px "Bagel Fat One", sans-serif'; g.fillText('Merry Christmas', 540, 345); g.save(); g.shadowColor = 'rgba(20,16,60,.5)'; g.shadowBlur = 50; g.shadowOffsetY = 20; g.drawImage(front, 110, 430); g.restore(); return s;
}
if (self !== top) { $('dl').hidden = true; $('how').textContent = 'Press and hold the picture to save it, or take a screenshot.'; } // embedded pages can’t start downloads
$('save').onclick = () => { const u = story().toDataURL('image/jpeg', .92); $('shot').src = u; $('dl').href = u; $('story').showModal(); };

/* ---------- pointer ---------- */
const ray = new T.Raycaster(), ptr = { x: 0, y: 0, d: 0, sx: 0, sy: 0, lx: 0, m: 0 }, cv = $('gl'), norm = e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - e.clientY / innerHeight * 2; };
cv.addEventListener('pointerdown', e => { norm(e); Object.assign(ptr, { d: 1, sx: e.clientX, sy: e.clientY, lx: e.clientX, m: 0 }); try { cv.setPointerCapture(e.pointerId); } catch (x) {} audioOn(); });
cv.addEventListener('pointermove', e => { norm(e); if (!ptr.d) return; ptr.m = Math.max(ptr.m, Math.hypot(e.clientX - ptr.sx, e.clientY - ptr.sy)); const dx = e.clientX - ptr.lx; ptr.lx = e.clientX; if ((state === 'isle' || state === 'gift') && ptr.m > 8) { spin = -dx * 5 / Math.min(innerWidth, 900); yawT += spin; } });
cv.addEventListener('pointerup', () => { if (!ptr.d) return; ptr.d = 0; if (ptr.m > 8) return; if (state === 'isle' || state === 'gift') { ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(act3.filter(o => state === 'isle' ? gift.visible || !gift.getObjectById(o.id) : true))[0]; if (h) h.object.userData.f(); } });
cv.addEventListener('pointercancel', () => { ptr.d = 0; });
addEventListener('keydown', e => { if (state === 'isle' && !$('story').open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) yawT += e.key === 'ArrowLeft' ? -.4 : .4; });
$('start').onclick = begin; $('go').onclick = doAct; $('again').onclick = again; $('close').onclick = () => $('story').close(); $('mute').onclick = () => { audioOn(); setMute(!muted); }; addEventListener('resize', size);
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/* ---------- loop ---------- */
let prev = 0, T0 = 0; const live = calm ? 0 : 1;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - prev) / 1000 || 0); prev = ms; T0 += dt; const t = T0;
  for (let i = 0; i < tweens.length; i++) { const w = tweens[i]; w.t += dt; const k = Math.min(1, w.t / w.d); w.f(w.e(k)); if (k >= 1) { tweens.splice(i--, 1); w.r(); } }
  if (state === 'isle' && !ptr.d) { yawT += spin + live * dt * .07; spin *= Math.pow(.04, dt); if (Math.abs(spin) < .0004) spin = 0; } yaw += (yawT - yaw) * Math.min(1, dt * 7); aim();
  const bob = Math.sin(t * .8) * .07 * live; isle.position.y = bob; if (state === 'gift') gift.position.y = Math.max(gift.position.y, 0) * 0 + bob; bergs.forEach((b, i) => { b.position.y += Math.sin(t * .6 + i * 2) * .0016 * live; b.rotation.y += dt * .06 * live; });
  cheer = Math.max(0, cheer - dt * .5); hop = Math.max(0, hop - dt * 1.1); knock = Math.max(0, knock - dt * 1.6); sulk = Math.max(0, sulk - dt);
  bulbs.forEach((m, i) => { m.emissiveIntensity = .55 + .4 * Math.sin(t * (1.6 + cheer * 9) * (live || .3) + i * 1.7) + cheer * .6; }); tree.rotation.z = Math.sin(cheer * 22) * .035 * cheer; star.rotation.y = t * .9 * live; starH.material.opacity = .65 + .2 * Math.sin(t * 2);
  man.position.y = Math.abs(Math.sin(hop * Math.PI * 2)) * .55 * hop; man.rotation.y = -.35 + hop * TAU; head.rotation.z = Math.sin(t * 1.3) * .07 * live; door.position.x = Math.sin(knock * 40) * .02 * knock;
  if (!sulk) pa += dt * .16 * live; pen.position.set(Math.cos(pa) * 4.35, 0, Math.sin(pa) * 4.35); pen.rotation.set(0, sulk ? yaw : -pa, sulk ? 0 : Math.sin(t * 7) * .13 * live);
  puffs.forEach((p, i) => { const k = (t * .22 * (live || .2) + i / 5) % 1; p.position.set(.55 + Math.sin(k * 5 + i) * .12 + k * .4, 2.55 + k * 1.7, -.35); p.scale.setScalar(.5 + k * 1.5); p.material.opacity = .75 * (1 - k); });
  if (santa.visible) deer.forEach((d, i) => { d.position.y = .1 + Math.sin(t * 9 + i * 1.4) * .08; d.userData.legs.forEach((l, j) => { l.rotation.z = Math.sin(t * 12 + i + j * 1.6) * .55; }); });
  if (live) { for (let i = 0; i < SN; i++) { sp[i * 3 + 1] -= dt * (.45 + i % 5 * .1); sp[i * 3] += Math.sin(t + i) * dt * .12; if (sp[i * 3 + 1] < -4) sp[i * 3 + 1] = 10; } sg.attributes.position.needsUpdate = true; }
  bits.forEach((b, i) => { if (b.l > 0) { b.l -= dt; b.vy -= 5 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(b.r + t * 6, b.r * 2 + t * 4, b.r); dummy.scale.setScalar(Math.min(1, Math.max(0, b.l) * 2)); } else dummy.scale.setScalar(0); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix); }); conf.instanceMatrix.needsUpdate = true;
  if (state === 'open' || state === 'result') { const f = state === 'result' ? 1 : 0; tx += (f * (ptr.x * .32 + Math.sin(t * .9) * .06 * live) - tx) * Math.min(1, dt * 6); ty += (f * (-ptr.y * .18 + Math.cos(t * .7) * .03 * live) - ty) * Math.min(1, dt * 6); placeCard(); }
  ren.render(scene, cam);
}
size(); setMute(muted); requestAnimationFrame(frame);
Promise.all([document.fonts ? Promise.race([document.fonts.load('400 60px "Bagel Fat One"'), new Promise(r => setTimeout(r, 4000))]) : 0]).catch(() => {}).then(() => { $('start').disabled = false; $('start').textContent = 'Wake Santa up'; });
