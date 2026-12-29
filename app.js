import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const MODELS = {
  ugv: { file: 'models/ugv.glb', label: 'Full rover', up: 'y' },
  suspension: { file: 'models/suspension.glb', label: 'Suspension & steering', up: 'y' },
  lara: { file: 'models/lara.glb', label: 'LARA arm' },
  arm6: { file: 'models/arm6.glb', label: '6 DoF arm' },
  sysmic: { file: 'models/sysmic.glb', label: 'SYSMIC V1' },
  cycloidal: { file: 'models/cycloidal.glb', label: 'Gearbox' },
  wheel: { file: 'models/wheel-v2.glb', label: 'Wheel V2 (TPU)' },
  steering: { file: 'models/steering.glb', label: 'Wheel mount V2' },
};

const PROJECTS = [
  { id: 'ugv', title: 'Unmanned Ground Vehicle', short: '4 and 6 wheel rover with a robotic arm', models: ['ugv', 'suspension'],
    lead: 'A 4 and 6 wheel unmanned ground vehicle designed to cross rough terrain in harsh conditions, carrying a robotic arm to work with its surroundings.',
    pointsH: 'Result', points: ['Compared passive suspension systems and designed the rover around one.', 'Designed for manufacture by CNC and water-jet cutting, with GD&T on every drawing.', 'Modelled in Fusion 360 and SolidWorks; validated with SolidWorks, Ansys and CFD simulation.', 'Ran material procurement and outsourced jobs; rapid prototyped and tested with 3D printing.', 'Kept project documentation and CAD under version control.'],
    tools: ['Fusion 360', 'SolidWorks', 'Ansys', 'CFD', 'GD&T', 'DFM'],
    imgs: ['ugv-field-1', 'ugv-field-2', 'ugv-render', 'ugv-render-annot', 'ugv-chassis', 'steer-ugv'] },
  { id: 'lara', title: 'LARA: linearly actuated robotic arm', short: '5 DoF arm, 8 kg payload', models: ['lara'],
    lead: 'A manipulator that transfers a 5 kg payload. It works from a computer interface or a joystick and handles objects and controls around it.',
    pointsH: 'How', points: ['Linear actuators drive the link rotation.', 'Designed as a 5 DoF arm with generative design to shrink its form factor.', 'GD&T applied to all drawings.'],
    result: 'Lightweight design and a streamlined 2D profile cut cost, and the arm lifts 8 kg, above its 5 kg target.',
    tools: ['Generative design', 'Fusion 360', 'GD&T'],
    imgs: ['lara-cad', 'lara-drawing', 'lara-photo'] },
  { id: 'arm6', title: '6 DoF manipulator arm', short: 'Belt-driven joints, RViz motion planning', models: ['arm6'], flip: 1,
    lead: 'A 6 DoF manipulator for flexible positioning and orientation of the end effector, designed in SolidWorks.',
    pointsH: 'How', points: ['A pulley and belt system moves the motors close to the rotation points, cutting the torque each link needs.', 'Motion planning simulated in RViz to validate the workspace.', 'Wrote an algorithm that computes the workspace in cylindrical coordinates from DH parameters.', 'Links water-jet cut; 3D printed parts kept cost down and made geometry experiments easy.'],
    tools: ['SolidWorks', 'RViz', 'DH parameters', 'Water-jet', '3D printing'],
    imgs: ['arm6-cad-1', 'arm6-cad-2', 'arm6-rviz', 'arm6-photo-1', 'arm6-photo-2', 'arm6-render'] },
  { id: 'cyclo', title: 'Cycloidal gearbox', short: 'High-ratio, low-backlash reducer', models: ['cycloidal'],
    lead: 'A single-stage cycloidal reducer for robot joints: very high reduction in a compact package, with load shared across many pins.',
    whyL: ['Very high reduction ratio in a compact, single-stage package.', 'Handles high torque because load is shared across many pins.', 'Low backlash, so better precision than conventional gear trains.', 'More resistant to shock loads than planetary gearboxes.', 'Suited to robot joints, actuators and heavy-duty drives.'],
    pointsH: 'How', points: ['Optimised the lobe profile and eccentric motion.', 'Calculated the reduction ratio, pin geometry and contact mechanics.', 'Designed for high torque with minimal backlash, with tolerances set for proper meshing.', 'Fabricated and assembled the full gearbox and validated motion and load transfer experimentally.'],
    tools: ['CAD', 'Tolerancing', 'Contact mechanics', '3D printing'],
    imgs: ['cyclo-exploded', 'cyclo-housing', 'cyclo-arm', 'cyclo-print-1', 'cyclo-print-2', 'cyclo-bench'] },
  { id: 'wheels', title: 'UGV wheels', short: 'PETG failed, TPU passed', models: ['wheel'], flip: 1,
    lead: '3D printed wheels that carry the rover\'s weight and absorb shock. The first version failed in testing; the second fixed every problem.',
    vs: [
      { h: 'Version 1, PETG', r: 'Failed', ok: 0, li: ['Redesigned to print without supports on a small bed, so fewer prints failed', 'Split into 10 parts, joined with adhesive and bolts', 'Very low traction', 'Damaged under impact loads', 'Squeaked while moving and wore out fast'] },
      { h: 'Version 2, TPU 95A', r: 'Passed', ok: 1, li: ['3 support-free parts, bolted together', 'Tread pattern built for skid steering', 'Climbs 60° slopes', 'Survives a 30 cm drop with the rover\'s weight, runs silently'] }],
    tools: ['TPU 95A', 'PETG', 'Design for printing'],
    imgs: ['wheel-v2-cad', 'wheel-tpu-photo', 'wheel-v1-cad', 'wheel-v1-orange', 'wheel-v1-photo'] },
  { id: 'steer', title: 'Steering mechanism', short: 'Herringbone to spur gears', models: ['steering'],
    lead: 'The gear drive that steers each rover wheel. Both iterations were 3D printed and tested on the rover.',
    vs: [
      { h: 'Iteration 1, double herringbone', r: 'Replaced', ok: 0, li: ['No axial thrust, good load sharing', 'But meshing problems from print and alignment tolerances', 'Complex to assemble, higher friction'] },
      { h: 'Iteration 2, spur gears', r: 'Adopted', ok: 1, li: ['Smoother meshing and power transmission', 'Simpler to make, assemble and maintain', 'Trade-off: slightly less steering range and higher radial load, handled with supports'] }],
    tools: ['Gear design', '3D printing', 'Iteration'],
    imgs: ['steer-1', 'steer-2', 'steer-3', 'steer-4', 'steer-5', 'steer-6', 'steer-7'] },
  { id: 'sysmic', title: 'SYSMIC hospitality robot', short: 'Service robot, 2-week prototype', models: ['sysmic'], flip: 1,
    lead: 'A multi-tier service robot designed and built as a two-week rapid prototype, then developed toward a product.',
    pointsH: 'Version 1 prototype and product development', points: ['3-tier load-bearing tray on a modular chassis.', 'Differential drive base with casters; centre of gravity and load spread tuned to stop tipping.', 'CAD in Fusion 360 with basic FEA; built from sheet metal and 3D printed parts.', 'Product version: IP54 enclosure against dust and splashes, stronger structure, better sealing and mounting, DFM throughout.'],
    tools: ['Fusion 360', 'FEA', 'Sheet metal', 'IP54', 'DFM'],
    imgs: ['hosp-cad-1', 'hosp-cad-2', 'hosp-v1-photo', 'hosp-product-1', 'hosp-product-2'] },
  { id: 'gripper', title: 'Soil collection gripper', short: 'Science-mission end effector',
    lead: 'A gripper and jaw for the rover\'s science missions: it collects about 10 g of soil for on-board testing.',
    pointsH: 'How', points: ['Sheet metal jaws scoop soil and sand from the ground.', 'Picks up to 5 kg of sand in one go.', '3D printed gripper body.'],
    tools: ['Sheet metal', '3D printing'],
    imgs: ['gripper-cad-1', 'gripper-cad-2', 'gripper-1', 'gripper-2', 'gripper-3'] },
];

const SKILLS = [
  ['CAD', 'PTC Creo, SolidWorks, Fusion 360, Onshape'],
  ['Drafting & tolerancing', 'GD&T, tolerance stack-up, production drawings, BOMs'],
  ['Design practice', 'DFM, DFA, material and process selection, fastener and joint design'],
  ['Manufacturing', 'CNC machining, VMC, lathe, milling, sheet metal, 3D printing'],
  ['Analysis', 'ANSYS FEA, structural and deflection analysis, MATLAB, kinematics'],
  ['Communication', 'Design documentation, assembly SOPs, mentoring and training'],
];
const EXP = [
  { h: 'Accio Robotics, Bengaluru', r: 'Mechatronics & Mechanical Engineer · Aug 2026 to now', li: ['Mechanical and mechatronics design of AccioPick, an AMR that moves in 3D through warehouse storage to pick items', 'Delivery robots: mechanical design and electromechanical integration', 'Robotic welding and other prototyping and testing projects'] },
  { h: 'Sysmic, Bengaluru', r: 'Founding Hardware Engineer · Dec 2025 to Jul 2026', li: ['Owned the mechanical design of a self-propelled service machine from concept to production (25 kg payload, 60 kg machine, 2 m/s, 48 V)', 'Drawing packages with GD&T and tolerance stack-ups on wheel alignment, bearing seats and panel fit-up', 'DFM/DFA to turn prototype parts into production sheet metal and machined parts, cutting part count and cost', 'FEA and calculations to size the frame and brackets; BOMs and SOPs released to vendors through pilot production'] },
  { h: 'Addverb Technologies, Delhi', r: 'Mechanical Engineer Intern · May 2025 to Dec 2025', li: ['Development, testing and validation of subsystems on Veloce, Addverb\'s most complex machine platform', 'Production drawings and BOMs; machined precision parts on CNC lathe, mill and VMC', 'Built a hardware-in-the-loop testbench for Veloce and Zippy that made software testing 50% more efficient', 'NPD team for a next-generation multi-directional rail warehouse machine'] },
  { h: 'MaRS Research Station, Chennai', r: 'Mechanical & Mechatronics Lead · Feb 2024 to Apr 2025', li: ['Led and mentored a team of 40+ engineers, running design reviews and CAD, GD&T and DFM training', 'Designed triple-bogie, rocker-bogie and dual-bogie suspensions and 5 to 6 DoF manipulators', 'Led rapid prototyping and in-house manufacturing'] },
];
const ACH = [
  { h: 'ISRO Robotics Challenge 2024', r: '6th of 273 teams', li: ['Autonomous rover and manipulator with team SHUNYA', 'Rs 2 lakh cash award on National Space Day'] },
  { h: 'European Rover Challenge 2023', r: '2nd globally, 1st in India', li: ['Finalist in the remote edition'] },
  { h: 'International Rover Challenge 2024', r: '21st of 78 teams', li: ['Rover, manipulator and science cache for a Mars exploration task; completed all main-competition tasks'] },
];

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = n => `img/${n}.jpg`;

document.getElementById('idx').innerHTML = PROJECTS.map(p => `<a href="#${p.id}"><img src="${img(p.imgs[0])}" alt="" loading="lazy"><div><strong>${esc(p.title)}${p.models ? '<span class="tag3d">3D</span>' : ''}</strong><small>${esc(p.short)}</small></div></a>`).join('');
const card = v => `<div><h3>${esc(v.h)}</h3><span class="r ok" style="color:var(--acc)">${esc(v.r)}</span><ul>${v.li.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
document.getElementById('exp').innerHTML = EXP.map(card).join('');
document.getElementById('ach').innerHTML = ACH.map(card).join('');
document.getElementById('skills').innerHTML = SKILLS.map(([h, t]) => `<div><h3>${h}</h3><p>${t}</p></div>`).join('');
document.getElementById('projects').innerHTML = PROJECTS.map(p => `
<section id="${p.id}"><div class="wrap proj${p.flip ? ' flip' : ''}">
  <div class="media">
    ${p.models ? `${p.models.length > 1 ? `<div class="tabs">${p.models.map((m, i) => `<button data-m="${m}" aria-pressed="${!i}">${MODELS[m].label}</button>`).join('')}</div>` : ''}
    <div class="stage" data-models="${p.models[0]}" data-poster="${img(p.imgs[0])}"></div>` : `<div class="nomodel"><img src="${img(p.imgs[0])}" alt=""></div>`}
    <div class="gal">${p.imgs.map(n => `<img src="${img(n)}" alt="" loading="lazy">`).join('')}</div>
  </div>
  <div>
    <h2>${esc(p.title)}</h2>
    <p class="lead">${esc(p.lead)}</p>
    ${p.whyL ? `<h3 class="sub">Why</h3><ul>${p.whyL.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${p.points ? `${p.pointsH ? `<h3 class="sub">${esc(p.pointsH)}</h3>` : ''}<ul>${p.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${p.result ? `<h3 class="sub">Result</h3><p>${esc(p.result)}</p>` : ''}
        ${p.vs ? `<div class="vs">${p.vs.map(v => `<div><h3>${esc(v.h)}</h3><span class="r ${v.ok ? 'ok' : 'bad'}">${v.r}</span><ul>${v.li.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>` : ''}
    <div class="chips">${p.tools.map(t => `<span>${esc(t)}</span>`).join('')}</div>
  </div>
</div></section>`).join('');

if (location.hash) requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView());

// lightbox
const lb = document.getElementById('lb');
document.addEventListener('click', e => {
  if (e.target.matches('.gal img, .nomodel img')) { lb.querySelector('img').src = e.target.src; lb.classList.add('on'); }
  else if (e.target.closest('#lb')) lb.classList.remove('on');
});
addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('on'); });

// ---------- 3D viewers ----------
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = {};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function fetchModel(key, onProgress) {
  if (!cache[key]) cache[key] = new Promise((res, rej) => loader.load(MODELS[key].file, g => res(g.scene), onProgress, rej));
  return cache[key];
}

// Machines without graphics acceleration render WebGL on the CPU and freeze; show photos there unless asked.
const FAST_GPU = (() => {
  try {
    const c = document.createElement('canvas'), o = { failIfMajorPerformanceCaveat: true };
    const gl = c.getContext('webgl2', o) || c.getContext('webgl', o);
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render/i.test(r);
  } catch { return false; }
})();
let force3D = false;

class Viewer {
  constructor(el) {
    this.el = el; this.auto = el.dataset.auto === '1' && !reduced; this.explode = 0;
    el.innerHTML = `<div class="load">Loading 3D model<i><b></b></i></div>
      <div class="tools"><button data-a="spin" aria-pressed="${this.auto}">Spin</button><button data-a="reset">Reset view</button><button data-a="full">Fullscreen</button></div>
      <label class="xp">Explode <input type="range" min="0" max="1" step="0.01" value="0"></label>
      <span class="hint">Drag to rotate · scroll or pinch to zoom</span>`;
    this.bar = el.querySelector('.load b');
    el.querySelector('.tools').addEventListener('click', e => this.act(e.target.dataset.a, e.target));
    el.querySelector('.xp input').addEventListener('input', e => { this.explode = +e.target.value; this.applyExplode(); this.kick(); });
    this.key = el.dataset.models;
    if (el.dataset.poster) { el.style.background = `#fff url(${el.dataset.poster}) center / contain no-repeat`; }
  }
  start() {
    if (!FAST_GPU && !force3D) {
      const l = this.el.querySelector('.load'); l.style.display = 'grid'; l.style.pointerEvents = 'auto';
      l.innerHTML = '<div style="background:rgba(17,19,22,.88);padding:14px 16px;border-radius:10px;text-align:center;max-width:300px;color:#eef0f2">Your browser has graphics acceleration turned off, so 3D is paused to keep the page smooth.<br><button class="btn pri" style="margin-top:10px">Load 3D anyway</button></div>';
      l.querySelector('button').onclick = () => { force3D = true; l.innerHTML = 'Loading 3D model<i><b></b></i>'; l.style.pointerEvents = 'none'; this.bar = l.querySelector('b'); this.start(); };
      return;
    }
    if (this.renderer) return;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    this.el.prepend(r.domElement);
    const s = this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(3, 5, 4); s.add(d);
    this.cam = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    const c = this.ctl = new OrbitControls(this.cam, r.domElement);
    c.enableDamping = true; c.autoRotate = this.auto; c.autoRotateSpeed = 1.2;
    c.addEventListener('change', () => this.kick());
    c.addEventListener('start', () => { this.dragging = true; });
    c.addEventListener('end', () => { this.dragging = false; });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.el);
    this.resize(); this.el.querySelector('.load').style.display = 'grid'; this.load(this.key);
  }
  async load(key) {
    this.key = key; this.el.querySelector('.load').style.display = 'grid'; this.bar.style.width = '0';
    let model;
    try { model = await fetchModel(key, e => { if (e.total) this.bar.style.width = Math.min(100, 100 * e.loaded / e.total) + '%'; }); }
    catch (err) { this.el.querySelector('.load').textContent = 'Could not load this model.'; return; }
    if (!this.renderer || this.key !== key) return;
    this.el.style.background = '';
    if (this.model) this.scene.remove(this.model);
    this.model = model.clone();
    if (MODELS[key].up === 'y') this.model.rotation.x = Math.PI / 2;
    this.model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.model), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    this.model.position.sub(ctr);
    const wrap = new THREE.Group(); wrap.add(this.model); this.scene.add(wrap); this.model.updateMatrixWorld(true);
    this.radius = size.length() / 2;
    this.parts = [];
    this.model.traverse(o => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); this.parts.push({ o, base: o.position.clone(), dir: b.clone(), }); } });
    // explode direction in each mesh's parent space
    for (const p of this.parts) { const inv = p.o.parent.matrixWorld.clone().invert(); const a = new THREE.Vector3().applyMatrix4(inv); const b = p.dir.clone().applyMatrix4(inv); p.dir = b.sub(a); }
    if (this.model.parent !== wrap) wrap.add(this.model);
    this.applyExplode(); this.reset();
    this.el.querySelector('.load').style.display = 'none';
  }
  applyExplode() { if (this.parts) for (const p of this.parts) p.o.position.copy(p.base).addScaledVector(p.dir, this.explode * 1.2); }
  reset() {
    const R = this.radius || 1, fov = this.cam.fov * Math.PI / 180, dist = R / Math.sin(fov / 2) * 0.95;
    this.cam.position.set(dist * 0.62, dist * 0.42, dist * 0.66); this.cam.near = dist / 100; this.cam.far = dist * 10; this.cam.updateProjectionMatrix();
    this.ctl.target.set(0, 0, 0); this.ctl.minDistance = R * 0.3; this.ctl.maxDistance = dist * 3; this.ctl.update(); this.kick();
  }
  act(a, btn) {
    if (a === 'spin') { this.auto = !this.auto; this.ctl.autoRotate = this.auto; btn.setAttribute('aria-pressed', this.auto); this.kick(); }
    if (a === 'reset') this.reset();
    if (a === 'full') { const f = document.fullscreenElement ? document.exitFullscreen() : this.el.requestFullscreen?.(); f?.catch?.(() => {}); }
  }
  resize() { if (!this.renderer) return; const w = this.el.clientWidth, h = this.el.clientHeight; this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.kick(); }
  kick() { this.frames = 90; if (!this.raf && this.renderer && this.visible) this.raf = requestAnimationFrame(() => this.tick()); }
  tick() {
    this.raf = 0; if (!this.renderer || !this.visible) return;
    this.ctl.update(); this.renderer.render(this.scene, this.cam);
    if (this.auto || this.dragging || --this.frames > 0) this.raf = requestAnimationFrame(() => this.tick());
  }
  stop() {
    if (!this.renderer) return;
    cancelAnimationFrame(this.raf); this.raf = 0; this.ro.disconnect(); this.ctl.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
    if (this.el.dataset.poster) this.el.style.background = `#fff url(${this.el.dataset.poster}) center / contain no-repeat`;
    this.renderer = null; if (this.model) this.scene.remove(this.model); this.model = null; this.parts = null; this.scene = null;
  }
}

const viewers = [...document.querySelectorAll('.stage')].map(el => { const v = new Viewer(el); el._v = v; return v; });
// Only one 3D viewer runs at a time: the one most in view. Others release their GPU context.
const ratios = new Map();
let active = null;
function pick() {
  let best = null, br = 0;
  for (const [v, r] of ratios) if (r > br) { br = r; best = v; }
  if (best === active) return;
  if (active) { active.visible = false; active.stop(); }
  active = best;
  if (active) { active.visible = true; active.start(); active.kick(); }
}
const io = new IntersectionObserver(es => {
  for (const e of es) ratios.set(e.target._v, e.isIntersecting ? e.intersectionRatio : 0);
  clearTimeout(pick.t); pick.t = setTimeout(pick, 150);
}, { threshold: [0, 0.15, 0.3, 0.5, 0.7, 0.9, 1] });
viewers.forEach(v => io.observe(v.el));
document.addEventListener('visibilitychange', () => { if (active) { active.visible = !document.hidden; active.kick(); } });

document.addEventListener('click', e => {
  const b = e.target.closest('.tabs button'); if (!b) return;
  const tabs = b.parentElement; tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const v = tabs.nextElementSibling._v; v.key = b.dataset.m; v.el.dataset.models = b.dataset.m;
  if (v.renderer) v.load(b.dataset.m);
});
