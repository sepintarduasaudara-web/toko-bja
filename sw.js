/* TOKO BJA - Service worker: menyimpan berkas tampilan supaya aplikasi terpasang cepat dibuka, juga saat internet putus.
   Data toko TIDAK pernah disimpan di sini: permintaan ke server Apps Script selalu lewat jaringan.
   Naikkan VERSI bersama angka ?v= di index.html setiap kali tampilan berubah. */
'use strict';
const VERSI = 18, SIMPANAN = 'bja-' + VERSI, HURUF = 'bja-huruf', RUMAH = './';
const IKON = ['manifest.json', 'ikon/ikon-192.png', 'ikon/ikon-512.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(SIMPANAN), r = await fetch(RUMAH, { cache: 'reload' });
  if (!r.ok) throw new Error('Halaman utama tidak terbaca');
  const isi = await r.clone().text(), berkas = [...isi.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
  await c.addAll([...berkas, ...IKON].map(u => new Request(u, { cache: 'reload' }))); await c.put(RUMAH, r);
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(k => k.startsWith('bja-') && k !== SIMPANAN && k !== HURUF).map(k => caches.delete(k)));
  await self.clients.claim();
})()));

/* Halaman: jaringan dulu supaya pembaruan langsung terlihat. Bila putus atau lebih dari 4 detik, pakai simpanan. */
async function halaman(req) {
  const c = await caches.open(SIMPANAN), jaringan = fetch(req).then(r => { if (r.ok && !r.redirected) c.put(RUMAH, r.clone()); return r; });
  const cadangan = async () => (await c.match(RUMAH)) || jaringan;
  return Promise.race([jaringan.catch(cadangan), new Promise(ok => setTimeout(ok, 4000)).then(cadangan)]);
}
/* Berkas tampilan dan huruf: simpanan dulu, karena alamatnya berubah setiap versi */
async function berkas(req, nama) {
  const c = await caches.open(nama), ada = await c.match(req); if (ada) return ada;
  const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r;
}

/* config.js berisi alamat server: jaringan dulu, supaya alamat baru langsung dipakai */
async function setelan(req) {
  const c = await caches.open(SIMPANAN);
  const jaringan = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(req, r.clone()); return r; }), cadangan = async () => (await c.match(req)) || jaringan;
  return Promise.race([jaringan.catch(cadangan), new Promise(ok => setTimeout(ok, 4000)).then(cadangan)]);
}

self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return e.respondWith(berkas(q, HURUF));
  if (u.origin !== location.origin) return;
  const akar = new URL(RUMAH, self.registration.scope).pathname;
  if (q.mode === 'navigate') { if (u.pathname === akar || u.pathname === akar + 'index.html') e.respondWith(halaman(q)); return; } // kirim.html milik pelanggan tidak disentuh
  if (u.pathname.endsWith('/js/config.js')) return e.respondWith(setelan(q));
  if (/\/(js|css)\//.test(u.pathname) ? u.searchParams.has('v') : /\/(ikon\/|manifest\.json$)/.test(u.pathname)) e.respondWith(berkas(q, SIMPANAN));
});
