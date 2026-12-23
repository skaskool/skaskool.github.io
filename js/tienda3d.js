// SkaSkool · tienda 3D progresiva (capa 2). La capa 1 (HTML) ya funciona sin esto.
// Cámara en puntos fijos con transiciones; hotspots por plataforma (tele, tocadiscos, póster, puerta).
// Solo se carga cuando el usuario lo pide desde la vista simple (es un extra opcional).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const BASE = new URL('../assets/3d/', import.meta.url).href;
const DRACO = new URL('../vendor/three/draco/', import.meta.url).href;
const LOGO = new URL('../img/logo-skaskool-480.webp', import.meta.url).href;
// Blender (Z arriba, Y al fondo) -> three (Y arriba)
const b2t = (a) => new THREE.Vector3(a[0], a[2], -a[1]);

const URLS = {
  instagram: 'https://www.instagram.com/skaskool',
  tiktok: 'https://www.tiktok.com/@skaskool',
  youtube: 'https://www.youtube.com/@skaskool',
  facebook: 'https://www.facebook.com/profile.php?id=61597992412354',
};
// Puntos fijos de cámara (coordenadas Blender de la tienda v8: x ancho, y fondo, z alto; metros)
const PUNTOS = [
  // inicio = Vista A aprobada: detrás de la pared trasera con plano de recorte (como en Blender, clip 1.0 m)
  { id: 'inicio', nombre: 'La tienda', pos: [0.05, -0.55, 1.45], mira: [0.05, 3.2, 1.3], fov: 1 },
  { id: 'youtube', nombre: 'YouTube · la tele', hs: 'pantalla', pos: [0.5, 1.28, 1.5], mira: [0.78, 1.98, 1.2] },
  { id: 'tiktok', nombre: 'TikTok · el tocadiscos', hs: 'tornamesa', pos: [-0.98, 0.92, 1.62], mira: [-1.98, 1.5, 0.86] },
  { id: 'instagram', nombre: 'Instagram · el póster', hs: 'poster', pos: [-0.72, 1.55, 1.62], mira: [-2.25, 2.0, 1.5] },
  { id: 'facebook', nombre: 'Facebook · la puerta', hs: 'puerta', pos: [0.15, 2.7, 1.62], mira: [0.1, 0.0, 1.05] },
];
const TARJETAS = {
  pantalla: { etiqueta: 'YouTube', titulo: 'La tele de la tienda', texto: 'Los Shorts de SkaSkool, aquí mismo.',
    acciones: [{ t: 'Ver videos', video: 'TDXKZ3z1mio' }, { t: 'Canal de YouTube', href: URLS.youtube }] },
  tornamesa: { etiqueta: 'TikTok', titulo: 'El tocadiscos', texto: 'Lo que suena en SkaSkool, en TikTok.',
    acciones: [{ t: 'Abrir TikTok', href: URLS.tiktok }] },
  poster: { etiqueta: 'Instagram', titulo: 'El póster', texto: 'Reels y fotos en Instagram.',
    acciones: [{ t: 'Abrir Instagram', href: URLS.instagram }] },
  puerta: { etiqueta: 'Facebook', titulo: 'La puerta', texto: 'Pásale a nuestra página de Facebook.',
    acciones: [{ t: 'Abrir Facebook', href: URLS.facebook }] },
};

// Métricas (GoatCounter): cuenta un evento si el script cargó; si está bloqueado no hace nada.
function contar(path, title) {
  try { const g = window.goatcounter; if (g && typeof g.count === 'function') g.count({ path, title, event: true }); } catch (e) { /* nada */ }
}
const NOMBRE_EVENTO = { 'Ver videos': 'ver-videos', 'Canal de YouTube': 'canal-youtube', 'Abrir TikTok': 'abrir-tiktok', 'Abrir Instagram': 'abrir-instagram', 'Abrir Facebook': 'abrir-facebook' };

const CSS = `
.sk3d-ui{position:absolute;inset:0;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#f4efe4}
.sk3d-ui *{pointer-events:auto}
.sk3d-top{position:absolute;top:0;left:0;right:0;display:flex;align-items:flex-start;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 12px 0;pointer-events:none}
.sk3d-top img{width:120px;height:auto;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6));pointer-events:none}
.sk3d-simple{margin-right:52px;min-height:44px;padding:0 16px;border-radius:999px;border:2px solid #111;background:#f4efe4;color:#111;font:inherit;font-weight:900;font-size:.9rem;cursor:pointer;box-shadow:3px 3px 0 #ffc20e}
.sk3d-bot{position:absolute;left:0;right:0;bottom:0;padding:0 12px calc(12px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;align-items:center;pointer-events:none}
.sk3d-tarjeta{width:min(100%,440px);background:#f4efe4;color:#111;border-radius:16px;border:3px solid #111;box-shadow:5px 5px 0 #ffc20e;padding:12px 14px;transform:translateY(12px);opacity:0;transition:opacity .3s,transform .3s;pointer-events:none}
.sk3d-tarjeta.ver{opacity:1;transform:none;pointer-events:auto}
.sk3d-tarjeta:not(.ver) *{pointer-events:none}
.sk3d-tarjeta b{display:block;font-size:1.05rem;font-weight:900}
.sk3d-tarjeta p{margin:2px 0 10px;font-size:.92rem}
.sk3d-acc{display:flex;gap:8px;flex-wrap:wrap}
.sk3d-acc a,.sk3d-acc button{flex:1;min-height:46px;display:flex;align-items:center;justify-content:center;border-radius:12px;border:2px solid #111;background:#111;color:#f4efe4;font:inherit;font-weight:900;text-decoration:none;cursor:pointer;padding:0 10px}
.sk3d-acc :nth-child(2){background:transparent;color:#111}
.sk3d-nav{display:flex;align-items:center;gap:8px;width:min(100%,440px)}
.sk3d-nav button{width:48px;height:48px;border-radius:50%;border:2px solid #f4efe4;background:rgba(17,17,17,.75);color:#f4efe4;font-size:1.5rem;font-weight:900;cursor:pointer}
.sk3d-nav .nom{flex:1;text-align:center;font-weight:900;font-size:.95rem;text-shadow:0 1px 4px #000;background:rgba(17,17,17,.6);border-radius:999px;padding:12px 8px}
.sk3d-red{display:flex;gap:10px;justify-content:center}
.sk3d-red a{width:46px;height:46px;border-radius:50%;background:#f4efe4;color:#111;display:flex;align-items:center;justify-content:center;border:2px solid #111;box-shadow:2px 2px 0 #ffc20e}
.sk3d-red svg{width:24px;height:24px}
.sk3d-ui .sk3d-aviso{margin:-4px 0 0;padding:2px 10px;border-radius:999px;background:rgba(17,17,17,.6);color:#f4efe4;font-size:.68rem;font-weight:700;letter-spacing:.04em;text-align:center;opacity:.8;pointer-events:none}
.sk3d-etq{position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:flex;align-items:center;gap:6px;padding:6px 10px 6px 6px;border-radius:999px;background:rgba(17,17,17,.82);border:2px solid #ffc20e;color:#f4efe4;font:inherit;font-weight:900;font-size:.82rem;cursor:pointer;white-space:nowrap;will-change:transform}
.sk3d-etq i{width:12px;height:12px;border-radius:50%;background:#ffc20e;box-shadow:0 0 0 0 rgba(255,194,14,.7);animation:sk3dlatido 1.6s infinite}
.sk3d-etq.oculta{display:none}
@keyframes sk3dlatido{70%{box-shadow:0 0 0 10px rgba(255,194,14,0)}100%{box-shadow:0 0 0 0 rgba(255,194,14,0)}}
.sk3d-pista{position:absolute;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);background:rgba(17,17,17,.75);padding:8px 14px;border-radius:999px;font-weight:800;font-size:.85rem;transition:opacity .6s;pointer-events:none;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.sk3d-etq i{animation:none}}
`;
const ICONOS = {
  instagram: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="17.3" cy="6.7" r="1.3"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 3h3c.2 2 1.6 3.6 3.5 3.8v3.1a7 7 0 0 1-3.5-1.1v6.4a5.8 5.8 0 1 1-5.8-5.8c.3 0 .6 0 .9.1v3.2a2.7 2.7 0 1 0 1.9 2.5z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="1.5" y="5" width="21" height="14" rx="4.5"/><path d="M10 9l5.5 3-5.5 3z" fill="#f4efe4"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10.5"/><path d="M13.2 21.5v-7h2.4l.4-2.9h-2.8V9.8c0-.8.3-1.4 1.5-1.4h1.4V5.8c-.3 0-1.1-.1-2.1-.1-2.1 0-3.4 1.3-3.4 3.6v2.3H8.2v2.9h2.4v7" fill="#f4efe4"/></svg>',
};

function el(tag, attrs = {}, html = '') {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (html) e.innerHTML = html;
  return e;
}
function texturaRadial(c0, c1, n = 64) {
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'); const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, n, n);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const suave = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export async function crear(contenedor, { progreso = () => {}, salir = () => {} } = {}) {
  // ---------- manifiesto y carga con progreso por bytes ----------
  const man = await (await fetch(BASE + 'escena.json')).json();
  const total = man.archivos.reduce((s, a) => s + a.bytes, 0);
  const hecho = {};
  const avisar = () => progreso(Math.min(0.99, Object.values(hecho).reduce((s, v) => s + v, 0) / total));
  const tam = Object.fromEntries(man.archivos.map((a) => [a.nombre, a.bytes]));

  const draco = new DRACOLoader().setDecoderPath(DRACO).setDecoderConfig({ type: 'wasm' });
  const gltfL = new GLTFLoader().setDRACOLoader(draco);
  const cargaGLB = (n) => new Promise((ok, mal) => gltfL.load(BASE + n, (g) => { hecho[n] = tam[n]; avisar(); ok(g); },
    (e) => { if (e.total) { hecho[n] = tam[n] * e.loaded / e.total; avisar(); } }, mal));
  const texL = new THREE.TextureLoader();
  const cargaTex = (n) => texL.loadAsync(BASE + n).then((t) => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; hecho[n] = tam[n]; avisar(); return t;
  });

  const renderer = new THREE.WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
  let dprMax = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dprMax);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  const nombresTex = man.archivos.filter((a) => a.tipo === 'tex').map((a) => a.nombre);
  const [tienda, ...texs] = await Promise.all([cargaGLB('tienda.glb'), ...nombresTex.map(cargaTex)]);
  const T = Object.fromEntries(nombresTex.map((n, i) => [n.replace(/\.\w+$/, ''), texs[i]]));
  for (const t of Object.values(T)) t.anisotropy = aniso;

  // ---------- escena ----------
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0806);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.03, 30);
  scene.add(tienda.scene);
  let disco = null;
  tienda.scene.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name || '';
    o.matrixAutoUpdate = false; o.updateMatrix();
    if (n.startsWith('BAKE_')) {
      const g = n.slice(5).replace(/\.\d+$/, '');
      o.material = new THREE.MeshBasicMaterial({ map: T['bake_' + g] || null, toneMapped: false });
      if (g === 'disco') disco = o;
    } else if (n === 'FOCOS') {
      o.material = new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false });
    } else if (n === 'VIDRIO') {
      o.material = new THREE.MeshBasicMaterial({ color: 0x9aa4a6, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false });
    } else if (n === 'HOJAS') {
      o.material = new THREE.MeshBasicMaterial({ map: T.hojas, color: 0x8a7a52, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
    } else if (n === 'LOGO') {
      o.material = new THREE.MeshBasicMaterial({ map: T.logo_recorte, color: 0xf3e6cf, transparent: true, alphaTest: 0.35, toneMapped: false });
    }
  });
  // disco de la tornamesa: gira sobre su centro
  if (disco) {
    disco.geometry.computeBoundingBox();
    const c = disco.geometry.boundingBox.getCenter(new THREE.Vector3());
    disco.geometry.translate(-c.x, 0, -c.z);
    disco.position.set(c.x, 0, c.z); disco.matrixAutoUpdate = true;
  }

  // brillo de los focos de la guirnalda
  const brillo = texturaRadial('rgba(255,214,150,0.9)', 'rgba(255,170,80,0)');
  const focos = [];
  for (const p of man.focos) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, toneMapped: false }));
    s.position.copy(b2t(p)); s.scale.setScalar(0.16); s.userData.f = Math.random() * 10; scene.add(s); focos.push(s);
  }
  // polvo flotando en la luz de las lámparas
  const N = 140, pp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * 2.6; pp[i * 3 + 1] = 0.9 + Math.random() * 1.3; pp[i * 3 + 2] = -(1.2 + Math.random() * 1.2); }
  const polvoG = new THREE.BufferGeometry(); polvoG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const polvo = new THREE.Points(polvoG, new THREE.PointsMaterial({ map: brillo, size: 0.018, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  scene.add(polvo);

  // cajas tocables (mundo)
  const cajas = {};
  for (const [k, [mn, mx]] of Object.entries(man.hotspots)) {
    const a = b2t(mn), b = b2t(mx);
    const box = new THREE.Box3().setFromPoints([a, b]).expandByScalar(0.04);
    cajas[k] = box;
  }

  // ---------- interfaz ----------
  contenedor.appendChild(el('style', {}, CSS));
  contenedor.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Tienda SkaSkool en 3D');
  const ui = el('div', { class: 'sk3d-ui' }); contenedor.appendChild(ui);
  const top = el('div', { class: 'sk3d-top' }, `<img src="${LOGO}" alt="SkaSkool" width="120" height="80">`);
  const bSimple = el('button', { class: 'sk3d-simple', type: 'button' }, 'Vista simple');
  bSimple.addEventListener('click', () => { contar('tienda-3d-vista-simple', '3D: Vista simple'); salir(); }); top.appendChild(bSimple); ui.appendChild(top);
  const pista = el('div', { class: 'sk3d-pista' }, 'Usa ‹ › o desliza para recorrer la tienda');
  ui.appendChild(pista);
  const bot = el('div', { class: 'sk3d-bot' }); ui.appendChild(bot);
  const tarjeta = el('div', { class: 'sk3d-tarjeta', role: 'status' }); bot.appendChild(tarjeta);
  const nav = el('div', { class: 'sk3d-nav' },
    '<button type="button" aria-label="Punto anterior">‹</button><div class="nom"></div><button type="button" aria-label="Punto siguiente">›</button>');
  bot.appendChild(nav);
  const red = el('div', { class: 'sk3d-red' });
  for (const k of ['instagram', 'tiktok', 'youtube', 'facebook'])
  {
    const a = el('a', { href: URLS[k], target: '_blank', rel: 'noopener', 'aria-label': k[0].toUpperCase() + k.slice(1) }, ICONOS[k]);
    a.addEventListener('click', () => contar('3d-red-' + k, '3D: ícono ' + k));
    red.appendChild(a);
  }
  bot.appendChild(red);
  bot.appendChild(el('p', { class: 'sk3d-aviso' }, '© 2026 SkaSkool. Todos los derechos reservados.'));
  const [bPrev, bNext] = nav.querySelectorAll('button');
  const nom = nav.querySelector('.nom');
  const etqs = {};
  for (const [k, c] of Object.entries(TARJETAS)) {
    const e = el('button', { class: 'sk3d-etq oculta', type: 'button' }, `<i></i>${c.etiqueta}`);
    e.addEventListener('click', (ev) => { ev.stopPropagation(); tocar(k); });
    ui.appendChild(e); etqs[k] = e;
  }

  // ---------- cámara en puntos fijos ----------
  let idx = 0;
  const camPos = new THREE.Vector3(), camMira = new THREE.Vector3();
  const tw = { de: [new THREE.Vector3(), new THREE.Vector3()], a: [new THREE.Vector3(), new THREE.Vector3()], t0: 0, dur: 0 };
  function ir(i, dur = 1.3) {
    idx = (i + PUNTOS.length) % PUNTOS.length;
    const p = PUNTOS[idx];
    tw.de[0].copy(camPos); tw.de[1].copy(camMira);
    tw.a[0].copy(b2t(p.pos)); tw.a[1].copy(b2t(p.mira));
    tw.t0 = performance.now() / 1000; tw.dur = dur;
    tw.fov0 = fovExtra; tw.fov1 = p.fov ? 1 : 0;
    nom.textContent = p.nombre;
    mostrarTarjeta(p.hs || null);
    pedirCuadro();
  }
  function mostrarTarjeta(hs) {
    if (!hs) { tarjeta.classList.remove('ver'); tarjeta.innerHTML = ''; return; }
    const c = TARJETAS[hs];
    tarjeta.innerHTML = `<b>${c.titulo}</b><p>${c.texto}</p><div class="sk3d-acc"></div>`;
    const acc = tarjeta.querySelector('.sk3d-acc');
    for (const a of c.acciones) {
      let x;
      if (a.href) x = el('a', { href: a.href, target: '_blank', rel: 'noopener' }, a.t);
      else { x = el('button', { type: 'button' }, a.t); x.addEventListener('click', () => window.SK && SK.abrirVideo(a.video)); }
      x.addEventListener('click', () => contar('3d-tarjeta-' + (NOMBRE_EVENTO[a.t] || a.t), '3D tarjeta: ' + a.t));
      acc.appendChild(x);
    }
    tarjeta.classList.add('ver');
  }
  function tocar(hs) {
    const i = PUNTOS.findIndex((p) => p.hs === hs);
    if (TARJETAS[hs]) contar('3d-' + (i === idx ? 'abrir-' : 'ver-') + TARJETAS[hs].etiqueta.toLowerCase(), '3D hotspot: ' + TARJETAS[hs].titulo + (i === idx ? ' (abrir)' : ' (enfocar)'));
    if (i === idx) {            // ya enfocado: acción directa
      const a = TARJETAS[hs].acciones[0];
      if (a.href) window.open(a.href, '_blank', 'noopener'); else if (window.SK) SK.abrirVideo(a.video);
      return;
    }
    if (i >= 0) ir(i);
    if (hs === 'logo') ir(0);
  }
  bPrev.addEventListener('click', () => ir(idx - 1));
  bNext.addEventListener('click', () => ir(idx + 1));

  // toques en la escena (rayo contra cajas; sin raycast de mallas)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3();
  function quePega(x, y) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let mejor = null, dmin = 1e9;
    for (const [k, b] of Object.entries(cajas)) {
      if (!TARJETAS[k] && k !== 'logo') continue;
      const h = ray.ray.intersectBox(b, tmp);
      if (h) { const d = h.distanceTo(ray.ray.origin); if (d < dmin) { dmin = d; mejor = k; } }
    }
    return mejor;
  }
  let pd = null;
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { pd = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener('click', (e) => {
    if (!pd) return;
    const dx = e.clientX - pd.x, dy = e.clientY - pd.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) { ir(idx + (dx < 0 ? 1 : -1)); pd = null; return; }
    if (Math.hypot(dx, dy) < 10) { const k = quePega(e.clientX, e.clientY); if (k) tocar(k); }
    pd = null;
  });
  // deslizar con el dedo (el click no siempre llega tras arrastrar)
  cv.addEventListener('pointerup', (e) => {
    if (!pd) return;
    const dx = e.clientX - pd.x, dy = e.clientY - pd.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4 && performance.now() - pd.t < 800) { ir(idx + (dx < 0 ? 1 : -1)); pd = null; }
  });
  const par = new THREE.Vector2();
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = cv.getBoundingClientRect();
    par.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    cv.style.cursor = quePega(e.clientX, e.clientY) ? 'pointer' : 'default';
    pedirCuadro();
  });
  addEventListener('keydown', (e) => {
    if (!activo) return;
    if (e.key === 'ArrowRight') ir(idx + 1);
    if (e.key === 'ArrowLeft') ir(idx - 1);
  });

  // ---------- tamaño ----------
  let fovExtra = 0;
  function aplicarFov() {
    const base = camera.aspect < 0.7 ? 74 : camera.aspect < 1.2 ? 64 : 52;
    const ancho = camera.aspect < 0.7 ? 88 : camera.aspect < 1.2 ? 76 : 60;   // vista amplia (Vista A)
    camera.fov = base + (ancho - base) * fovExtra;
    camera.updateProjectionMatrix();
  }
  function ajustar() {
    const w = contenedor.clientWidth || innerWidth, h = contenedor.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    aplicarFov();
    pedirCuadro();
  }
  addEventListener('resize', ajustar);

  // ---------- bucle (solo mientras la vista 3D está activa) ----------
  let activo = false, rafId = 0, ultimo = performance.now() / 1000, frames = 0, acum = 0, ajusteHecho = false;
  const reloj = { t: 0 };
  function pedirCuadro() { if (activo && !rafId) rafId = requestAnimationFrame(cuadro); }
  const vP = new THREE.Vector3(), vM = new THREE.Vector3(), der = new THREE.Vector3(), arr = new THREE.Vector3(0, 1, 0);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function cuadro() {
    rafId = 0;
    if (!activo) return;
    const ahora = performance.now() / 1000, dt = Math.min(0.05, ahora - ultimo); ultimo = ahora; reloj.t += dt;
    // transición
    const k = tw.dur ? Math.min(1, (ahora - tw.t0) / tw.dur) : 1;
    const e = suave(k);
    camPos.lerpVectors(tw.de[0], tw.a[0], e); camMira.lerpVectors(tw.de[1], tw.a[1], e);
    {
      // recorte cercano como la Vista A de Blender: mientras la cámara está detrás de la pared trasera
      const by = -camPos.z;
      camera.near = by < 0.03 ? Math.max(0.03, 0.4 - by) : 0.03;
      fovExtra = tw.fov0 + (tw.fov1 - tw.fov0) * e;
      aplicarFov();
    }
    if (k < 1) { const arco = Math.sin(Math.PI * k) * 0.06; camPos.y += arco; }
    // respiración de cámara + paralaje del ratón (pequeños; no es vuelo libre)
    vP.copy(camPos); vM.copy(camMira);
    der.subVectors(vM, vP).cross(arr).normalize();
    const amp = quieto ? 0 : 1;
    vP.addScaledVector(der, (Math.sin(reloj.t * 0.45) * 0.012 + par.x * 0.05) * amp);
    vP.y += (Math.sin(reloj.t * 0.6) * 0.008 - par.y * 0.03) * amp;
    camera.position.copy(vP); camera.lookAt(vM);
    if (disco) disco.rotation.y -= dt * 3.49;      // 33⅓ rpm
    for (const s of focos) s.material.opacity = 0.42 + 0.08 * Math.sin(reloj.t * 3 + s.userData.f);
    const pa = polvoG.attributes.position.array;
    for (let i = 0; i < N; i++) { pa[i * 3 + 1] += dt * 0.012; if (pa[i * 3 + 1] > 2.3) pa[i * 3 + 1] = 0.9; }
    polvoG.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
    etiquetas();
    // ajuste automático: si el equipo no da, bajamos la resolución interna
    if (!ajusteHecho) {
      frames++; acum += dt;
      if (frames === 90) { ajusteHecho = true; if (acum / frames > 0.028 && dprMax > 1) { dprMax = 1; renderer.setPixelRatio(1); ajustar(); } }
    }
    rafId = requestAnimationFrame(cuadro);
  }
  const vv = new THREE.Vector3();
  function etiquetas() {
    const w = cv.clientWidth, h = cv.clientHeight;
    for (const [k, e] of Object.entries(etqs)) {
      const b = cajas[k]; if (!b) continue;
      b.getCenter(vv);
      if (k === 'tornamesa') vv.y += 0.18;
      vv.project(camera);
      const enfocado = PUNTOS[idx].hs === k;
      if (vv.z > 1 || Math.abs(vv.x) > 0.92 || vv.y < -0.55 || vv.y > 0.8 || enfocado) { e.classList.add('oculta'); continue; }
      e.classList.remove('oculta');
      e.style.transform = `translate(${(vv.x * 0.5 + 0.5) * w}px, ${(-vv.y * 0.5 + 0.5) * h}px) translate(-50%,-50%)`;
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(rafId); rafId = 0; } else pedirCuadro(); });

  // primer cuadro compilado antes de mostrar
  ajustar();
  camPos.copy(b2t(PUNTOS[0].pos)); camMira.copy(b2t(PUNTOS[0].mira)); camera.near = 0.95; fovExtra = 1; aplicarFov();
  camera.position.copy(camPos); camera.lookAt(camMira);
  renderer.compile(scene, camera);
  progreso(1);

  return {
    entrar() {
      activo = true; ultimo = performance.now() / 1000; ajustar();
      camPos.copy(b2t([0.05, -0.55, 1.75])); camMira.copy(b2t([0.05, 3.2, 1.9]));
      camera.near = 0.95; fovExtra = 1; aplicarFov();
      ir(0, 1.6);
      pista.style.opacity = 1; setTimeout(() => { pista.style.opacity = 0; }, 4500);
    },
    salir() {
      activo = false; cancelAnimationFrame(rafId); rafId = 0;
      for (const e of Object.values(etqs)) e.classList.add('oculta');
      ir(0, 0.001);   // al volver, la tienda arranca sin tarjeta abierta
    },
    ir: (id) => ir(PUNTOS.findIndex((p) => p.id === id)),
    // depuración: cámara a una posición libre (coordenadas Blender)
    _ver(pos, mira) { tw.de[0].copy(b2t(pos)); tw.a[0].copy(b2t(pos)); tw.de[1].copy(b2t(mira)); tw.a[1].copy(b2t(mira)); tw.dur = 0.001; pedirCuadro(); },
    // depuración/pruebas: posición en pantalla (px) del centro de un hotspot
    _centro(hs) { const b = cajas[hs]; if (!b) return null; b.getCenter(vv).project(camera); const r = cv.getBoundingClientRect();
      return { x: r.left + (vv.x * 0.5 + 0.5) * r.width, y: r.top + (-vv.y * 0.5 + 0.5) * r.height, z: vv.z }; },
    _escena: scene,
    puntos: PUNTOS.map((p) => p.id),
    renderer,
  };
}
