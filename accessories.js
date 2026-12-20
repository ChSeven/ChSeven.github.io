(() => {
"use strict";
const C = window.CZN, $ = s => document.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const TAU = Math.PI * 2;

// ---- the kit. Edit names, colours and text here. -------------------------
// ex = where the piece floats in "explode" view, pop = single pop-out.
const ITEMS = [
  { id: "glasses", key: "1", slot: "Eyes", short: "Glasses", name: "Sport sunglasses", color: "#ff8a2a", swatch: "Mirrored orange lenses",
    desc: "Wraparound mirrored lenses that cut glare on bright road and trail miles. They show up in the Namma Run and Backyard Ultra photos.",
    why: "Keeps squinting off the clock when the sun is up.", focusY: 3.4, dist: 3.4, anchor: [0, 3.22, .24], ex: [0, .75, 1.2] },
  { id: "tank", key: "2", slot: "Torso", short: "Tank", name: "Running tank", color: "#2f55d4", swatch: "Blue for the morning races",
    desc: "A sleeveless top that leaves the shoulders free and lets heat out. Blue at Namma Run, white for the midnight run.",
    why: "The lightest layer for a hot start.", focusY: 2.6, dist: 4.6, anchor: [0, 2.42, .22], ex: [1.6, .95, .2] },
  { id: "shorts", key: "3", slot: "Waist", short: "Shorts", name: "Running shorts", color: "#15161b", swatch: "Black",
    desc: "Loose black shorts with room to stride out. They sit over the tights when it's cold.",
    why: "Freedom for the hips on long efforts.", focusY: 1.9, dist: 4.4, anchor: [0, 1.58, .2], ex: [-1.6, 1.0, .2] },
  { id: "tights", key: "4", slot: "Legs", short: "Tights", name: "Running tights", color: "#3a4256", swatch: "Graphite",
    desc: "Full-length tights for cool starts, hill work and recovery runs. Worn under the shorts at the Backyard Ultra.",
    why: "Keeps the legs warm and the muscles snug.", focusY: 1.3, dist: 7.0, anchor: [0, .88, .14], ex: [1.6, .6, .2] },
  { id: "socks", key: "5", slot: "Ankles", short: "Socks", name: "Running socks", color: "#f2f2ee", swatch: "White",
    desc: "Low-friction socks that stay put through thousands of steps.",
    why: "Blisters end races. These help prevent them.", focusY: .32, dist: 3.6, anchor: [0, .27, .12], ex: [-1.6, 1.0, .2] },
  { id: "shoes", key: "6", slot: "Feet", short: "Shoes", name: C.shoes.name, color: "#f4cf20", swatch: "Bright orange / black Swoosh / white / teal",
    desc: "The only pair on the Strava gear list, and worn in all three running events of 2026.",
    why: "Every race kilometre this year. Modelled after your bright orange Winflo 11: black Swoosh, sculpted white midsole and teal outsole.", metric: [`${C.shoes.km} km`, "Logged on Strava"], focusY: .12, dist: 3.6, anchor: [0, .08, .18], ex: [-.95, .3, 1.4] },
  { id: "belt", key: "7", slot: "Waist", short: "Run belt", name: "Two-pocket running belt", color: "#e8c32b", swatch: "Black stretch belt with two zip pockets", desc: "A low-profile running belt with a compact pocket for an earbud case and a larger pocket sized for a phone or a small soft flask.", why: "Carry essentials hands-free on training runs.", focusY: 2.02, dist: 3.5, anchor: [0, 1.72, .25], ex: [0, .3, 1.35] }
];
const POP = [0, .3, 1.45];

// ---- selection state and the cards (these work without WebGL) -----------
let sel = null, explode = false, gl = null;
const hotbar = $("#hotbar"), card = $("#card");
hotbar.innerHTML = ITEMS.map((it, i) => `<button class="slot" style="--c:${it.color}" data-i="${i}" aria-pressed="false" aria-label="${it.short}, ${it.slot} slot"><i></i>${it.short}<kbd>${it.key}</kbd></button>`).join("");

function renderCard() {
  if (sel === null) { card.hidden = true; return; }
  const it = ITEMS[sel];
  card.style.setProperty("--c", it.color);
  card.innerHTML = `<div class="slotname"><i></i>${it.slot} slot, ${it.swatch}</div>
    <h2>${it.name}</h2><p>${it.desc}</p><p>${it.why}</p>
    ${it.metric ? `<dl><div><dt>${it.metric[1]}</dt><dd>${it.metric[0]}</dd></div></dl>` : ""}
    <div class="nav"><button class="btn" data-go="-1">Previous</button><button class="btn" data-go="1">Next</button><button class="btn" data-go="x">Close</button></div>`;
  card.hidden = false;
  card.classList.remove("show"); void card.offsetWidth; card.classList.add("show");
}
function syncUI() {
  hotbar.querySelectorAll(".slot").forEach((b, i) => b.setAttribute("aria-pressed", i === sel));
  $("#explode").setAttribute("aria-pressed", explode);
}
function select(i) {
  sel = (i === null) ? null : (i + ITEMS.length) % ITEMS.length;
  if (sel !== null && gl) gl.snap();
  renderCard(); syncUI();
}
hotbar.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) select(+b.dataset.i === sel ? null : +b.dataset.i); });
card.addEventListener("click", e => { const g = e.target.dataset.go; if (!g) return; select(g === "x" ? null : sel + +g); });
$("#explode").addEventListener("click", () => { explode = !explode; syncUI(); });
$("#reset").addEventListener("click", () => { explode = false; select(null); if (gl) gl.reset(); });
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const n = ITEMS.findIndex(it => it.key === e.key);
  if (n >= 0) select(n === sel ? null : n);
  else if (e.key === "e" || e.key === "E") { explode = !explode; syncUI(); }
  else if (e.key === "Escape") { explode = false; select(null); }
});

// ---- the 3D scene ---------------------------------------------------------
function supportsGL() {
  try { const c = document.createElement("canvas"); return !!(window.THREE && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; }
}
if (!supportsGL()) { document.body.classList.add("nogl"); return; }

const T = window.THREE, V3 = T.Vector3;
const canvas = $("#c"), stage = $("#stage");
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(32, 1, .1, 100);
scene.add(new T.HemisphereLight(0xe8edff, 0x514238, 1.25));
const key = new T.DirectionalLight(0xffffff, 1.65); key.position.set(2, 4, 4); scene.add(key);
const rim = new T.DirectionalLight(0xffa15b, 1.1); rim.position.set(-3, 2, -4); scene.add(rim);

const model = new T.Group(); scene.add(model);

// Prefer the personalised GLB avatar; retain the procedural figure as a safe fallback.
const avatarRoot = new T.Group(); model.add(avatarRoot);
let avatarReady = false, avatarModel = null;
const avatarPartNames = [
  ["sunglass_lens","sunglass_frame","sunglass_lens_1","sunglass_frame_1","sunglass_bridge"],
  ["torso","singlet_side_panel","singlet_side_panel_1"],
  ["shorts_waist","shorts_left","shorts_right"],
  ["left_thigh","right_thigh","left_calf","right_calf"],
  ["left_sock","right_sock"],
  ["left_shoe","right_shoe","left_sole","right_sole"],
  []
];
const avatarParts = avatarPartNames.map(() => []);
if (T.GLTFLoader) {
  new T.GLTFLoader().load("models/team_czn_personal_athlete_avatar.glb", gltf => {
    const root = gltf.scene;
    avatarModel = root;
    // The exported asset is Z-up; convert it to Three.js Y-up before fitting.
    root.rotation.x = -Math.PI / 2;
    root.updateMatrixWorld(true);

    // The GLB has vertex positions and colours but no NORMAL attributes.
    // Generate normals before applying lit materials; otherwise it renders as a dark silhouette.
    const palette = {
      skin: 0xb87958, hair: 0x211b19, sunglass: 0xffa51f,
      torso: 0x315bd5, shorts: 0x17191f, tights: 0x343d52,
      sock: 0xf3f0e9, shoe: 0xf45b0a, sole: 0xf1eee7,
      wristband: 0xe8e8e8, bib: 0xf5f2e9, accent: 0xff8a2a,
      detail: 0x47312b
    };
    root.traverse(o => {
      if (!o.isMesh) return;
      const n = (o.name || "").toLowerCase();
      if (o.geometry && !o.geometry.getAttribute("normal")) o.geometry.computeVertexNormals();
      let color = palette.skin;
      if (/hair/.test(n)) color = palette.hair;
      else if (/sunglass/.test(n)) color = palette.sunglass;
      else if (/torso|singlet/.test(n)) color = palette.torso;
      else if (/shorts/.test(n)) color = palette.shorts;
      else if (/thigh|calf/.test(n)) color = palette.tights;
      else if (/sock/.test(n)) color = palette.sock;
      else if (/shoe/.test(n)) color = palette.shoe;
      else if (/sole/.test(n)) color = palette.sole;
      else if (/wristband/.test(n)) color = palette.wristband;
      else if (/bib/.test(n)) color = palette.bib;
      else if (/accent/.test(n)) color = palette.accent;
      else if (/mouth|nose/.test(n)) color = palette.detail;
      // This generated GLB has no normals; use unlit materials so the
      // model cannot collapse into a black silhouette under changing lights.
      o.material = new T.MeshBasicMaterial({
        color, side: T.DoubleSide, toneMapped: false, vertexColors: false
      });
      o.frustumCulled = false;
      o.castShadow = true; o.receiveShadow = true;
    });

    // Center the complete T-pose and place its feet on the display plinth.
    root.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(root);
    const center = bounds.getCenter(new T.Vector3());
    root.position.x -= center.x;
    root.position.y -= bounds.min.y;
    root.position.z -= center.z;
    root.updateMatrixWorld(true);

    root.traverse(o => {
      const idx = avatarPartNames.findIndex(names => names.includes(o.name));
      if (idx >= 0) avatarParts[idx].push(o);
    });
    avatarRoot.add(root);
    avatarReady = true;
    console.info("Team CZN GLB avatar loaded and normalized.", bounds.getSize(new T.Vector3()));
  }, undefined, err => console.warn("Team CZN GLB avatar could not be loaded; using the built-in fallback.", err));
}
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .75, metalness: 0, flatShading: false, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
function limb(a, b, r1, r2, m, open = false, seg = 12) {
  a = new V3(...a); b = new V3(...b);
  const d = b.clone().sub(a), g = new T.CylinderGeometry(r2, r1, d.length(), seg, 1, open);
  const o = new T.Mesh(g, m);
  o.position.copy(a).add(b).multiplyScalar(.5);
  o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  return o;
}
const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new T.SphereGeometry(r, 24, 18), m, x, y, z); o.scale.set(sx, sy, sz); return o; };

// Athlete body: softer anatomical volumes, articulated joints and a relaxed running stance.
const skin = mat(0x986044, { roughness: .92 });
const body = new T.Group(); model.add(body);
const hair = mat(0x211b19), eyeWhite = mat(0xf3ece3), iris = mat(0x34251f), brow = mat(0x33231d);
const lip = mat(0x704238), shadow = mat(0x754b3d);
const skinDetail = mat(0x98664f);
const addLimb = (a,b,r1,r2,material,seg=18) => body.add(limb(a,b,r1,r2,material,false,seg));
const addJoint = (x,y,z,sx,sy,sz) => body.add(ball(1,skin,x,y,z,sx,sy,sz));
// Refined head: more tapered jaw, fuller cheeks, defined nose and a natural short hairstyle.
addJoint(0,3.435,0,.218,.25,.19);
addJoint(0,3.315,.018,.157,.14,.158);
addJoint(0,3.275,.035,.112,.075,.132);
for(const s of [-1,1]){
  // ears and cheek planes
  addJoint(s*.184,3.425,0,.038,.064,.047);
  addJoint(s*.112,3.405,.112,.067,.078,.052);
  addJoint(s*.074,3.455,.158,.035,.022,.012);
  addLimb([s*.043,3.49,.163],[s*.105,3.485,.153],.013,.009,brow,10);
  // eyes are subtly recessed so the face still reads naturally without eyewear
  addJoint(s*.073,3.455,.169,.022,.014,.009);
  addJoint(s*.073,3.455,.178,.009,.009,.006);
}
addLimb([0,3.46,.16],[0,3.355,.205],.025,.018,skin,14);
addJoint(0,3.35,.207,.038,.027,.026);
addJoint(0,3.315,.171,.052,.014,.012);
addJoint(0,3.285,.158,.057,.019,.012);
// Hair: close-cut sides, rounded crown and a slightly swept front hairline.
const crown = mesh(new T.SphereGeometry(1,40,24),hair,0,3.585,-.012);
crown.scale.set(.218,.145,.192); body.add(crown);
for(const s of [-1,1]){
  const sideFade = mesh(new T.SphereGeometry(1,24,16),hair,s*.174,3.535,.015);
  sideFade.scale.set(.047,.105,.145); body.add(sideFade);
}
// swept fringe sits at the front, not as a tall floating cap
const fringe = mesh(new T.SphereGeometry(1,32,18),hair,-.035,3.655,.105);
fringe.scale.set(.17,.052,.105); fringe.rotation.z=-.18; body.add(fringe);
const temple = mesh(new T.SphereGeometry(1,24,16),hair,.115,3.625,.065);
temple.scale.set(.095,.045,.105); temple.rotation.z=.22; body.add(temple);
// Neck and torso: tapered waist, broad upper chest and defined shoulders.
addLimb([0,3.18,0],[0,3.29,0],.075,.082,skin);
addJoint(0,2.64,0,.315,.49,.19);
addJoint(0,2.83,.012,.32,.255,.195);
addJoint(0,2.45,.008,.255,.29,.16);
addJoint(0,2.12,0,.225,.16,.15);
for(const s of [-1,1]){
  addJoint(s*.305,2.96,0,.15,.17,.16);
  addJoint(s*.19,2.72,.125,.11,.16,.055);
  // Upper arm, elbow and forearm are separated by soft joint volumes.
  addLimb([s*.34,2.94,0],[s*.46,2.55,.09],.105,.083,skin);
  addJoint(s*.46,2.55,.09,.086,.09,.084);
  addLimb([s*.46,2.55,.09],[s*.37,2.22,.28],.083,.06,skin);
  addJoint(s*.34,2.22,.28,.055,.075,.055);
  // Palm and fingers; one hand sits slightly forward in a natural running carriage.
  addJoint(s*.34,2.12,.31,.072,.105,.045);
  for(let f=0;f<4;f++){
    const fx=s*.34+(f-1.5)*.026;
    addLimb([fx,2.095,.34],[fx+s*.008,2.035,.345],.012,.008,skin,8);
  }
  addLimb([s*.29,2.14,.33],[s*.25,2.085,.38],.018,.012,skin,8);
  // Hip, thigh, kneecap and calf, with a slight stagger to suggest forward motion.
  addJoint(s*.14,2.02,0,.15,.19,.145);
  addLimb([s*.14,1.99,0],[s*.17,1.18,.075],.145,.095,skin);
  addJoint(s*.17,1.18,.075,.096,.10,.095);
  addLimb([s*.17,1.18,.075],[s*.14,.28,-.015],.095,.06,skin);
  addJoint(s*.13,.28,-.015,.055,.075,.06);
  addJoint(s*.13,.12,.095,.085,.075,.17);
}
// Fine skin detail keeps the surface from reading as a featureless toy.
for(const s of [-1,1]){
  addJoint(s*.13,2.86,.171,.045,.018,.009);
  addJoint(s*.12,2.78,.176,.052,.012,.008);
}
// // accessories, each in its own group so it can pop out
const groups = ITEMS.map(() => new T.Group());
groups.forEach(g => model.add(g));
const [gGlasses, gTank, gShorts, gTights, gSocks, gShoes, gBelt] = groups;

// glasses
{
  const frame = mat(0x14161c), lens = new T.MeshPhongMaterial({ color: 0xff8a1f, specular: 0xffffff, shininess: 120, transparent: true, opacity: .92 });
  for (const s of [-1, 1]) {
    const l = mesh(new T.CylinderGeometry(.09, .09, .012, 20), lens, s * .1, 3.45, .21);
    l.rotation.set(Math.PI / 2, 0, 0); l.rotation.y = s * .25; l.scale.set(1.2, 1, .82); gGlasses.add(l);
    const r = mesh(new T.TorusGeometry(.095, .01, 6, 20), frame, s * .1, 3.45, .213);
    r.scale.set(1.2, .82, 1); r.rotation.y = s * .25; gGlasses.add(r);
    const t = mesh(new T.BoxGeometry(.012, .014, .24), frame, s * .205, 3.45, .1); t.rotation.y = s * -.12; gGlasses.add(t);
  }
  gGlasses.add(mesh(new T.BoxGeometry(.06, .014, .014), frame, 0, 3.46, .22));
}
// tank
{
  const m = mat(0x2f55d4, { side: T.DoubleSide });
  const shell = mesh(new T.CylinderGeometry(.345, .275, .88, 32, 1, false), m, 0, 2.56, 0); shell.scale.z = .74; gTank.add(shell);
  for (const s of [-1, 1]) { const st = mesh(new T.BoxGeometry(.075, .3, .05), m, s * .17, 3.06, .01); st.rotation.z = s * -.08; gTank.add(st); }
  const hem = mesh(new T.CylinderGeometry(.278, .278, .045, 32, 1, true), m, 0, 2.13, 0); hem.scale.z = .72; gTank.add(hem);
}
// shorts
{
  const m = mat(0x15161b, { side: T.DoubleSide });
  gShorts.add(ball(.265, m, 0, 2.035, 0, 1, .72, .9));
  for (const s of [-1, 1]) gShorts.add(limb([s * .12, 2.0, 0], [s * .135, 1.48, .02], .155, .145, m, false, 24));
}
// tights
{
  const m = mat(0x3a4256);
  gTights.add(ball(.235, m, 0, 2.035, -.006, 1, .72, .84));
  for (const s of [-1, 1]) {
    // Continuous full-length legs remove exposed skin gaps between shorts and tights.
    gTights.add(limb([s * .12, 1.99, 0], [s * .17, 1.18, .075], .126, .091, m, false, 24));
    gTights.add(ball(.092, m, s * .17, 1.18, .075));
    gTights.add(limb([s * .17, 1.18, .075], [s * .13, .28, -.015], .091, .064, m, false, 24));
  }
}
// socks
{
  const m = mat(0xf2f2ee, { side: T.DoubleSide }), band = mat(0x9aa0aa);
  for (const s of [-1, 1]) {
    gSocks.add(limb([s * .12, .1, -.01], [s * .12, .46, -.016], .079, .075, m, true));
    gSocks.add(limb([s * .12, .43, -.016], [s * .12, .47, -.016], .081, .081, band, true));
  }
}
// Nike Winflo 11: layered orange engineered-mesh upper, black Swoosh,
 // sculpted white Cushlon-style midsole, teal outsole and visible lace system.
{
  const upper = mat(0xf45b0a, { roughness: .88 });
  const upperLight = mat(0xff7a20, { roughness: .92 });
  const sole = mat(0xf1eee7, { roughness: .72 });
  const outsole = mat(0x078f91, { roughness: .8 });
  const swoosh = mat(0x101114, { roughness: .58 });
  const lace = mat(0xffa13b, { roughness: .9 });
  const trim = mat(0xe64b08);
  for (const side of [-1, 1]) {
    const g = new T.Group(); g.position.x = side * .12;
    // Longitudinal orientation: toe points forward (+Z).
    const mid = mesh(new T.CapsuleGeometry(.105, .34, 5, 20), sole, 0, .045, .065);
    mid.rotation.x = Math.PI / 2; mid.scale.set(1.05, 1, .58); g.add(mid);
    const rubber = mesh(new T.CapsuleGeometry(.082, .36, 4, 18), outsole, 0, .006, .075);
    rubber.rotation.x = Math.PI / 2; rubber.scale.set(1.04, 1, .55); g.add(rubber);
    const toe = ball(.095, upper, 0, .135, .19, .92, .88, 1.85); g.add(toe);
    const vamp = ball(.085, upperLight, 0, .188, .045, .82, .75, 1.5); g.add(vamp);
    const heel = ball(.09, upper, 0, .145, -.16, .92, .95, 1.0); g.add(heel);
    const collar = mesh(new T.TorusGeometry(.075, .022, 8, 24), trim, 0, .235, -.17);
    collar.rotation.x = Math.PI / 2; collar.scale.set(1, 1.5, 1); g.add(collar);
    // Swoosh silhouette approximated as a tapered curved tube on the outer quarter.
    const points = [
      new V3(side*.088,.205,-.13), new V3(side*.091,.235,-.04),
      new V3(side*.092,.242,.045), new V3(side*.09,.205,.14),
      new V3(side*.085,.175,.245), new V3(side*.078,.17,.29)
    ];
    const swooshCurve = new T.CatmullRomCurve3(points);
    const mark = new T.Mesh(new T.TubeGeometry(swooshCurve, 28, .018, 8, false), swoosh);
    g.add(mark);
    // Tongue and crossed laces.
    const tongue = mesh(new T.BoxGeometry(.085,.025,.16), upperLight, 0,.245,.025); tongue.rotation.x=-.18; g.add(tongue);
    for(let j=0;j<4;j++){
      const z=.105-j*.045;
      const laceBar=mesh(new T.BoxGeometry(.105,.012,.018),lace,0,.255-j*.006,z);
      laceBar.rotation.y=(j%2===0?.22:-.22); g.add(laceBar);
      for(const x of [-.052,.052]) g.add(ball(.009,trim,x,.247-j*.006,z));
    }
    // Orange eyestay overlays and mesh ventilation dots.
    for(const sideX of [-1,1]){
      const eyestay=mesh(new T.BoxGeometry(.018,.018,.19),upperLight,sideX*.064,.226,.04);
      eyestay.rotation.y=sideX*.16; g.add(eyestay);
      for(let k=0;k<5;k++) g.add(ball(.004,trim,sideX*.071,.18,.13-k*.045));
    }
    // White sculpted foam sidewall and teal rubber toe/heel flashes.
    g.add(mesh(new T.BoxGeometry(.09,.018,.29),sole,side*.035,.08,.01));
    gShoes.add(g);
  }
}
// two-pocket running belt: wraparound band, compact earbud pocket and phone/flask pocket
{
  const band = mat(0x17191d), trim = mat(0xe8c32b), pocket = mat(0x252a31);
  const wrap = mesh(new T.CylinderGeometry(.278, .278, .115, 48, 1, true), band, 0, 2.075, 0);
  wrap.scale.z = .82; gBelt.add(wrap);
  const front = mesh(new T.BoxGeometry(.40, .115, .03), pocket, 0, 2.075, .245); gBelt.add(front);
  const small = mesh(new T.BoxGeometry(.12, .095, .045), pocket, -.17, 2.075, .268); gBelt.add(small);
  const large = mesh(new T.BoxGeometry(.22, .095, .045), pocket, .105, 2.075, .268); gBelt.add(large);
  for (const x of [-.17, .105]) gBelt.add(mesh(new T.BoxGeometry(.01, .01, .008), trim, x, 2.123, .296));
  gBelt.add(mesh(new T.BoxGeometry(.32, .01, .01), trim, .0, 2.022, .276));
}
// turntable
{
  const base = mesh(new T.CylinderGeometry(1.5, 1.6, .12, 56), mat(0x161b2b, { flatShading: false }), 0, -.06, 0);
  const ring = mesh(new T.TorusGeometry(1.45, .022, 8, 80), new T.MeshBasicMaterial({ color: 0xff6a1f }), 0, .005, 0); ring.rotation.x = Math.PI / 2;
  model.add(base, ring);
}

// per-item materials (so non-selected pieces can fade) and pick targets
const picks = [];
const state = ITEMS.map((it, i) => {
  const mats = new Set();
  groups[i].traverse(o => { if (o.isMesh) { o.userData.idx = i; picks.push(o); mats.add(o.material); } });
  mats.forEach(m => { m.userData.base = m.opacity; });
  return { cur: new V3(), scale: 1, spin: 0, op: 1, mats: [...mats] };
});

// dots that float over each piece
const dotsEl = $("#dots");
dotsEl.innerHTML = ITEMS.map(it => `<span class="dot" style="--c:${it.color}"></span>`).join("");
const dots = [...dotsEl.children];

// ---- camera + input ---------------------------------------------------------
let w = 1, h = 1, rotY = .5, vel = 0, elev = .12, dragging = false, moved = 0, px = 0, py = 0;
let lastInput = -1e9, snapUntil = 0, dist = 8, last = performance.now();
const look = new V3(0, 1.95, 0), tgt = new V3(), ray = new T.Raycaster(), ndc = new T.Vector2();
const tanH = Math.tan(T.MathUtils.degToRad(cam.fov / 2));
const fit = (halfH, halfW) => Math.max(halfH / tanH, halfW / (tanH * (w / h)));

function resize() {
  w = stage.clientWidth; h = stage.clientHeight;
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage); resize();

canvas.addEventListener("pointerdown", e => {
  dragging = true; moved = 0; px = e.clientX; py = e.clientY; vel = 0; lastInput = performance.now();
  canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing";
});
canvas.addEventListener("pointermove", e => {
  if (!dragging) return;
  const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
  moved += Math.abs(dx) + Math.abs(dy);
  rotY += dx * .011; vel = dx * .011;
  elev = Math.max(-.12, Math.min(.5, elev + dy * .004));
  lastInput = performance.now();
});
const endDrag = e => {
  if (!dragging) return; dragging = false; canvas.style.cursor = "grab";
  if (moved < 6 && e.type === "pointerup") {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(picks, false)[0];
    if (hit) { const i = hit.object.userData.idx; select(i === sel && !explode ? null : i); } else select(null);
  }
};
canvas.addEventListener("pointerup", endDrag); canvas.addEventListener("pointercancel", endDrag);
canvas.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") { rotY -= .18; lastInput = performance.now(); }
  if (e.key === "ArrowRight") { rotY += .18; lastInput = performance.now(); }
});
// dots ignore the pointer; clicks reach the canvas and the raycaster picks the piece.

gl = {
  snap() { snapUntil = performance.now() + 1500; },
  reset() { rotY = Math.round(rotY / TAU) * TAU + .5; elev = .12; vel = 0; }
};

// ---- animation loop ----------------------------------------------------------
const tmp = new V3(), center = new V3();
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  const ease = 1 - Math.pow(.001, dt);

  if (!dragging) {
    if (Math.abs(vel) > 1e-4) { rotY += vel; vel *= .93; }
    else if (t < snapUntil) rotY += (Math.round(rotY / TAU) * TAU - rotY) * Math.min(1, dt * 5);
    else if (sel === null && !explode && !reduce && t - lastInput > 2500) rotY += dt * .35;
  }
  model.rotation.y = rotY;

  const narrow = Math.min(1, Math.max(.6, (w / h) / .9));
  ITEMS.forEach((it, i) => {
    const s = state[i], g = groups[i];
    const popped = sel === i && !explode;
    const off = explode ? tmp.set(it.ex[0] * narrow, it.ex[1], it.ex[2]) : popped ? tmp.set(...POP) : tmp.set(0, 0, 0);
    s.cur.lerp(off, ease);
    const bob = (popped || explode) && !reduce ? Math.sin(t / 700 + i) * .035 : 0;
    g.position.set(s.cur.x, s.cur.y + bob, s.cur.z);
    const sc = (sel === i ? 1.07 : 1); s.scale += (sc - s.scale) * ease; g.scale.setScalar(s.scale);
    const spinT = popped && !reduce ? Math.sin(t / 900) * .4 : 0; s.spin += (spinT - s.spin) * ease; g.rotation.y = s.spin;
    const opT = (sel !== null && sel !== i && !explode) ? .16 : 1; s.op += (opT - s.op) * ease;
    s.mats.forEach(m => { m.opacity = m.userData.base * s.op; m.transparent = m.userData.base < 1 || s.op < .99; });
  });

  const bodyT = (sel !== null && !explode) ? .35 : 1; skin.opacity += (bodyT - skin.opacity) * ease; skin.transparent = skin.opacity < .99;
  stage.classList.toggle("sel", sel !== null);
  // Selecting Shoes switches to a dedicated product turntable view.
  const shoeOnly = sel === 5 && !explode;
  // The procedural mannequin is deliberately disabled. It was only a temporary
  // fallback and caused the page to switch back to the incomplete rag-doll.
  // Keep the uploaded GLB as the single source of truth for every frame.
  body.visible = false;
  avatarRoot.visible = avatarReady;
  groups.forEach(g => { g.visible = false; });
  if (avatarReady) {
    // Keep every GLB mesh visible. Selection drives the information card and
    // camera focus; it must never hide body geometry (especially either arm).
    avatarParts.forEach(parts => parts.forEach(part => { part.visible = true; }));
  }

  // camera framing
  let halfH, halfW, ly, d;
  if (shoeOnly) { ly = .18; d = Math.max(2.05, fit(.48, .55)); }
  else if (explode) { halfH = 2.8; halfW = 1.05 + 1.35 * narrow; ly = 2.05; d = fit(halfH, halfW); }
  else if (sel !== null) { // Keep the complete athlete in frame while an accessory is selected.
    ly = 1.95; d = fit(w / h < .8 ? 2.9 : 2.45, 1.05);
  }
  else { ly = 1.95; d = fit(w / h < .8 ? 2.9 : 2.45, 1.05); }
  const cardOpen = sel !== null, wide = w / h > 1.15;
  const visH = 2 * d * tanH, visW = visH * (w / h);
  tgt.set(cardOpen && wide ? visW * .17 : 0, ly - (cardOpen && !wide ? visH * .17 : 0), 0);
  look.lerp(tgt, ease); dist += (d - dist) * ease;
  cam.position.set(look.x, look.y + Math.sin(elev) * dist, look.z + Math.cos(elev) * dist);
  cam.lookAt(look);
  renderer.render(scene, cam);

  // dots follow their piece and fade when it is behind the runner
  cam.updateMatrixWorld(); model.updateMatrixWorld(true);
  center.set(0, 1.9, 0).applyMatrix4(model.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
  const show = sel === null && !explode;
  ITEMS.forEach((it, i) => {
    const p = tmp.set(...it.anchor); if (avatarModel) avatarModel.localToWorld(p); else groups[i].localToWorld(p);
    const cs = p.clone().applyMatrix4(cam.matrixWorldInverse);
    p.project(cam);
    const d = dots[i];
    d.style.transform = `translate(${(p.x * .5 + .5) * w}px,${(-p.y * .5 + .5) * h}px)`;
    d.style.opacity = avatarReady && show ? (cs.z > center.z ? 1 : .2) : 0;
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__czn = { select, setRot: v => { rotY = v; lastInput = 1e12; } }; // hook for automated checks
})();
