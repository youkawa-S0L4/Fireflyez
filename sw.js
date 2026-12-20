/* Service worker – Tsukuyomi-den. Đổi V khi muốn ép xóa cache cũ. */
const V = 'vnc-v32';
const SHELL = ['./', './index.html', './3dmigoto.js', './xxmi-android.js', './bc7.js', './gimi.js', './skin.js', './migoto-runtime.js', './core/unified-model.js', './core/kk-bones.js', './core/kk-card.js', './core/kk-mesh.js', './core/kkbp-pipeline.js', './core/hub-ui.js', './core/mobile-model-importer.js', './core/card-model-pairing.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './loading.webp', './mods/mod-core.js', './mods/mod-store.js', './mods/mod-ui.js', './mobile.js', './extras.js', './session.js', './policy.html'];

/* Mọi script CDN trong index.html (wiring.test kiểm tra). */
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  'https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/inflate.min.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/FBXLoader.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/OBJLoader.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/MTLLoader.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/animation/CCDIKSolver.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/shaders/CopyShader.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/shaders/LuminosityHighPassShader.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/shaders/GammaCorrectionShader.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/EffectComposer.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/RenderPass.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/ShaderPass.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/MaskPass.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/UnrealBloomPass.js',
];
const CDN = ['cdn.jsdelivr.net', 'fastly.jsdelivr.net', 'gcore.jsdelivr.net', 'cdnjs.cloudflare.com', 'unpkg.com'];

/* Thư viện vật lý (Rigid body): tải sẵn ngay lần đầu để dùng offline mà không cần bật "Rigid" khi có mạng. */
const RB_BASES = ['https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/', 'https://unpkg.com/three@0.128.0/examples/js/'];
const RB_FILES = ['libs/ammo.wasm.js', 'libs/ammo.wasm.wasm', 'animation/MMDPhysics.js'];

const SZ_BASES = ['https://cdn.jsdelivr.net/npm/7z-wasm@1.2.0/', 'https://fastly.jsdelivr.net/npm/7z-wasm@1.2.0/', 'https://unpkg.com/7z-wasm@1.2.0/'];
const SZ_FILES = ['7zz.es6.js', '7zz.wasm'];
async function precacheSZ(c) {
  for (const b of SZ_BASES) {
    const ok = await Promise.all(SZ_FILES.map(f => fetch(b + f, { mode: 'cors' })
      .then(n => (n && n.ok ? c.put(b + f, n.clone()).then(() => true) : false))
      .catch(() => false)));
    if (ok.every(Boolean)) return;
  }
}

async function precacheRB(c) {
  for (const b of RB_BASES) {
    const ok = await Promise.all(RB_FILES.map(f => fetch(b + f, { mode: 'cors' })
      .then(n => (n && n.ok ? c.put(b + f, n.clone()).then(() => true) : false))
      .catch(() => false)));
    if (ok.every(Boolean)) return; // đủ bộ từ CDN này thì không cần thử CDN dự phòng
  }
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(V)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))).then(() => Promise.allSettled(LIBS.map(u => c.add(new Request(u, { mode: 'cors' }))))).then(() => precacheRB(c)).then(() => precacheSZ(c)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function navFetch(r) {
  const c = await caches.open(V);
  try {
    const n = await Promise.race([fetch(r), new Promise((_, j) => setTimeout(j, 4000))]);
    if (n && n.ok) c.put('./index.html', n.clone());
    return n;
  } catch (_) {
    return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
  }
}

async function cacheFirst(r) {
  const c = await caches.open(V);
  const m = await c.match(r);
  if (m) return m;
  const n = await fetch(r);
  if (n && (n.ok || n.type === 'opaque')) c.put(r, n.clone());
  return n;
}

/* có mạng: luôn lấy bản mới; mất mạng hoặc quá 4 giây: dùng bản đã lưu */
async function swr(r) {
  const c = await caches.open(V);
  const m = await c.match(r);
  const p = fetch(r.url, { cache: 'no-cache' }).then(n => { if (n && n.ok) c.put(r, n.clone()); return n; });
  if (!m) return p;
  return Promise.race([p.then(n => (n.ok ? n : m)), new Promise(res => setTimeout(() => res(m), 1500))]).catch(() => m);
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (r.mode === 'navigate') { e.respondWith(navFetch(r)); return; }
  if (CDN.includes(u.hostname)) { e.respondWith(cacheFirst(r)); return; }
  if (u.origin === location.origin) { e.respondWith(swr(r)); }
  /* translate.googleapis.com và các nguồn khác: để mạng xử lý, không cache */
});
