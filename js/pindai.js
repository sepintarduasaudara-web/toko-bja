/* TOKO BJA - Scan barcode: alat scan (USB/Bluetooth) dan kamera HP, serta ambil foto langsung dari kamera */
'use strict';
/* Sebagian alat scan membuang nol di depan, jadi 0899... dan 899... dianggap sama */
const rapiKode = s => { s = String(s || '').trim(); return /^\d+$/.test(s) ? s.replace(/^0+(?=\d)/, '') : s; };
const samaKode = (a, b) => !!a && !!b && rapiKode(a) === rapiKode(b);
const cariKode = (l, kode) => l.find(p => samaKode(p.barcode, kode));

const Pindai = {
  bunyi(baik) {
    try { const A = window.AudioContext || window.webkitAudioContext, c = this.suara = this.suara || new A(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime; if (c.state === 'suspended') c.resume(); o.frequency.value = baik ? 1760 : 260; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + (baik ? .12 : .35)); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .4); } catch (e) { }
    if (navigator.vibrate) navigator.vibrate(baik ? 60 : [80, 60, 80]);
  },
  async nyalakan(video) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Kamera tidak tersedia di browser ini.');
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }); video.srcObject = s; await video.play().catch(() => { }); return s; }
    catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Buka pengaturan situs di browser, izinkan Kamera, lalu coba lagi.' : e.name === 'NotFoundError' ? 'Kamera tidak ditemukan di perangkat ini.' : 'Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakai kamera, lalu coba lagi.'); }
  },
  /* hasil(kode) mengembalikan { teks, baik, selesai }. Bila selesai, kamera ditutup. */
  async kamera(judul, hasil) {
    const d = dialog(`<h2>${esc(judul)}</h2><div class="kamera"><video playsinline muted></video><span class="bidik" aria-hidden="true"></span></div><p class="hasil-scan" role="status">Menyalakan kamera…</p><button type="button" class="tombol" data-lampu hidden>Nyalakan lampu</button><form class="ketik-kode"><input inputmode="text" maxlength="48" placeholder="Atau ketik kodenya" aria-label="Ketik kode barang" autocomplete="off"><button class="tombol">Pakai</button></form><button type="button" class="utama" data-aksi="tutupdialog">Selesai</button>`);
    const v = $('video', d), info = $('.hasil-scan', d), tulis = (t, k) => { info.textContent = t; info.className = 'hasil-scan ' + (k || ''); }; let aliran = null, terakhir = '', saat = 0, calon = '', sibuk = false;
    const pakai = async kode => { if (sibuk) return; sibuk = true; terakhir = kode; try { const h = await hasil(kode); this.bunyi(h.baik); if (h.selesai) d.close(); else tulis(h.teks, h.baik ? 'baik' : 'gagal'); } catch (e) { this.bunyi(false); tulis(e.message, 'gagal'); } finally { sibuk = false; saat = Date.now(); } };
    d.addEventListener('close', () => { if (aliran) aliran.getTracks().forEach(t => t.stop()); });
    $('form', d).addEventListener('submit', e => { e.preventDefault(); const x = $('input', d), k = x.value.trim(); if (k) { x.value = ''; pakai(k); } });
    try { aliran = await this.nyalakan(v); } catch (e) { return tulis(e.message + ' Kodenya masih bisa diketik.', 'gagal'); }
    if (!d.open) return aliran.getTracks().forEach(t => t.stop());
    tulis('Arahkan garis ke barcode.');
    const jalur = aliran.getVideoTracks()[0], bisa = jalur.getCapabilities ? jalur.getCapabilities() : {}, lampu = $('[data-lampu]', d); if (bisa.torch) { let on = false; lampu.hidden = false; lampu.onclick = () => { on = !on; jalur.applyConstraints({ advanced: [{ torch: on }] }).catch(() => { }); lampu.textContent = on ? 'Matikan lampu' : 'Nyalakan lampu'; }; }
    if ((bisa.focusMode || []).includes('continuous')) jalur.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => { });
    const baca = await this.pembaca();
    while (d.open) {
      if (v.readyState >= 2 && !sibuk) {
        const k = await baca(v).catch(() => '');
        /* Dua kali terbaca sama baru dipakai. Barang yang sama baru dihitung lagi setelah 1,5 detik tidak terlihat kamera. */
        if (k && k === terakhir && Date.now() - saat < 1500) saat = Date.now(); else if (k && k === calon) { calon = ''; await pakai(k); } else if (k) calon = k;
      }
      await jeda(70);
    }
  },
  async pembaca() {
    if (window.BarcodeDetector) try {
      const ada = await BarcodeDetector.getSupportedFormats(), f = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'codabar', 'qr_code'].filter(x => ada.includes(x));
      if (f.includes('ean_13')) { const b = new BarcodeDetector({ formats: f }); return async v => { const h = await b.detect(v); return h.length ? h[0].rawValue.trim() : ''; }; }
    } catch (e) { }
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    return async v => {
      const l = v.videoWidth, t = v.videoHeight, tegak = l < t; if (!l) return ''; c.width = Math.min(1280, l); c.height = 15; const tinggi = t * (tegak ? .22 : .5), y0 = (t - tinggi) / 2;
      x.drawImage(v, 0, y0, l, tinggi, 0, 0, c.width, c.height); const p = x.getImageData(0, 0, c.width, c.height).data;
      for (const b of [7, 5, 9, 3, 11, 1, 13]) { const g = new Uint8Array(c.width); for (let i = 0, q = b * c.width * 4; i < c.width; i++, q += 4) g[i] = (p[q] * 77 + p[q + 1] * 150 + p[q + 2] * 29) >> 8; const k = Garis.baca(g); if (k) return k; }
      return '';
    };
  },
  /* Foto produk. HP memakai aplikasi kameranya sendiri, komputer memakai kamera di dalam dialog. */
  async foto(kotak) {
    const d = dialog(`<h2>Ambil foto</h2><div class="kamera foto"><video playsinline muted></video></div><p class="hasil-scan" role="status">Menyalakan kamera…</p><button type="button" class="utama" data-jepret disabled>${ms('photo_camera', 'text-title-lg')}Ambil Foto</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button>`), v = $('video', d), info = $('.hasil-scan', d); let s = null;
    d.addEventListener('close', () => { if (s) s.getTracks().forEach(t => t.stop()); });
    try { s = await this.nyalakan(v); } catch (e) { info.textContent = e.message; info.className = 'hasil-scan gagal'; return; }
    if (!d.open) return s.getTracks().forEach(t => t.stop()); info.textContent = 'Letakkan barang di tengah.'; $('[data-jepret]', d).disabled = false;
    $('[data-jepret]', d).onclick = async () => { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92)); d.close(); try { isiGambar(kotak, await gambarKecil(b, 280, 210, 16000)); } catch (e) { toast(e.message, true); } };
  }
};

/* ---------- Alat scan: bekerja seperti papan ketik yang sangat cepat, lalu menekan Enter ---------- */
if (typeof document !== 'undefined') {
  const A = { buf: '', t: 0, el: null, awal: '' };
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing || !B) return;
    const el = document.activeElement, isian = el && /^(INPUT|TEXTAREA)$/.test(el.tagName) && el.type !== 'password' && el.type !== 'date';
    if (e.key.length === 1) { if (e.timeStamp - A.t > 70 || el !== A.el) { A.buf = ''; A.el = el; A.awal = isian ? el.value : ''; } A.buf += e.key; A.t = e.timeStamp; return; }
    if (e.key !== 'Enter') { if (e.key !== 'Shift') A.buf = ''; return; }
    const kode = A.buf.trim(), cepat = kode.length >= 4 && e.timeStamp - A.t <= 120; A.buf = '';
    if (isian && 'barcode' in el.dataset) { e.preventDefault(); if (cepat) { el.value = kode; Pindai.bunyi(true); } return; } // kolom Barcode: Enter dari alat scan tidak menyimpan formulir
    const pakai = cepat ? tujuanScan() : null;
    if (pakai) {
      e.preventDefault(); e.stopPropagation();
      if (isian && el.isConnected && el.value !== A.awal) { el.value = A.awal; el.dispatchEvent(new Event('input', { bubbles: true })); } // angka scan tidak tertinggal di isian lain
      return Promise.resolve(pakai(kode)).then(h => { Pindai.bunyi(h.baik); if (h.teks) toast(h.teks, !h.baik); }, x => { Pindai.bunyi(false); toast(x.message, true); });
    }
    /* Kode diketik dengan tangan di kotak pencarian, lalu Enter */
    if (isian && ['jual.q', 'atur.q'].includes(el.dataset.isi) && /^\S{4,}$/.test(el.value.trim())) { const f = tujuanScan(), l = el.dataset.isi === 'jual.q' ? produkKini : daftarKini; if (f && cariKode(l, el.value)) { e.preventDefault(); f(el.value.trim()).then(h => { if (h.teks) toast(h.teks, !h.baik); }, x => toast(x.message, true)); } }
  }, true);
}

/* Ke mana hasil scan dikirim, menurut layar yang sedang terbuka. null = tidak dipakai. */
function tujuanScan() {
  const d = [...document.querySelectorAll('dialog[open]')].pop(), h = document.body.dataset.hal;
  if (d) {
    if ($('.ketik-kode', d)) return null;
    const p = $('#d-produkId', d), k = $('[data-barcode]', d);
    if (p) return async kode => { const x = cariKode(daftarKini, kode); if (!x || ![...p.options].some(o => o.value === x.id)) return { baik: false, teks: `Kode ${kode} belum terdaftar` }; p.value = x.id; p.dispatchEvent(new Event('input', { bubbles: true })); const q = $('#d-qty', d); if (q) q.focus(); return { baik: true, teks: x.nama }; };
    if (k) return async kode => { k.value = kode; k.dispatchEvent(new Event('input', { bubbles: true })); return { baik: true, teks: 'Barcode terisi' }; };
    return async () => ({ baik: false, teks: 'Tutup jendela ini dulu, lalu scan lagi' });
  }
  if (h === 'toko' && St.kasir && St.kasir.tab === 'jual') return scanJual;
  if (['pengaturan', 'produk', 'stok'].includes(h) && St.atur) return St.atur.tab === 'produk' ? scanProduk : St.atur.tab === 'stok' && St.atur.lihat !== 'riwayat' ? scanStok : null;
  return null;
}
const tombolScan = (aksi, teks = 'Scan') => `<button type="button" class="tombol tombol-scan" data-aksi="${aksi}" aria-label="Scan barcode dengan kamera">${ms('barcode_scanner', 'text-title-lg')}<span>${teks}</span></button>`;

/* Kasir Toko > Jualan: barang langsung masuk keranjang */
async function scanJual(kode) {
  let p = cariKode(produkKini, kode);
  if (!p) { const l = await API.panggil('toko.ambil'); Data.isi('toko.ambil', undefined, l); produkKini = l; p = cariKode(l, kode); } // barcode mungkin baru didaftarkan di perangkat lain
  if (!p || p.tipe === 'bahan') { if (p || !milik()) return { baik: false, teks: p ? p.nama + ' adalah bahan, tidak dijual' : `Kode ${kode} belum terdaftar. Minta Pemilik memasang barcodenya.` }; pasangKode(kode, 'jual'); return { baik: false, teks: `Kode ${kode} belum terdaftar` }; }
  const n = St.jual.isi[p.id] || 0; if (p.tipe === 'barang' && n + 1 > p.stok) return { baik: false, teks: `Stok ${p.nama} ${p.stok > 0 ? 'hanya ' + jml(p.stok) : 'habis'}` };
  St.jual.q = ''; ubahItem(p.id, n + 1); await tampil(true); return { baik: true, teks: `${p.nama} × ${jml(n + 1)} • Total ${rp(hitungJual().total)}` };
}
Aksi.scanjual = () => { Pindai.kamera('Scan barang', async kode => { const h = await scanJual(kode); return { ...h, selesai: !!$('#pasangkode') }; }); };

/* Pengaturan > Produk: membuka barangnya. Pengaturan > Stok: membuka formulir tambah stok. */
async function scanProduk(kode) {
  const p = cariKode(daftarKini, kode); if (!p) { pasangKode(kode, 'produk'); return { baik: false, teks: `Kode ${kode} belum terdaftar` }; }
  if ($('.kanan [data-kotor]') || $('.kanan[data-kotor]')) return { baik: false, teks: 'Simpan dulu perubahan produk yang sedang dibuka' };
  St.atur.q = ''; bukaEditor('produk', p.id); return { baik: true, teks: p.nama };
}
async function scanStok(kode) {
  const p = cariKode(daftarKini, kode); if (!p) { pasangKode(kode, 'stok'); return { baik: false, teks: `Kode ${kode} belum terdaftar` }; }
  if (p.tipe === 'jasa' || p.aktif !== 'ya') return { baik: false, teks: p.nama + (p.tipe === 'jasa' ? ' adalah jasa, tidak punya stok' : ' sedang nonaktif') };
  St.atur.q = p.nama; St.atur.tipis = false; await tampil(true); await Aksi.ubahstok({ dataset: { id: p.id }, closest: () => null }); const q = $('dialog[open] #d-qty'); if (q) q.focus(); return { baik: true, teks: p.nama };
}
const sekali = (judul, f) => { Pindai.kamera(judul, async kode => { setTimeout(() => f(kode).then(h => toast(h.teks, !h.baik), e => toast(e.message, true)), 60); return { baik: true, teks: '', selesai: true }; }); };
Aksi.scanproduk = () => sekali('Scan untuk membuka produk', scanProduk);
Aksi.scanstok = () => sekali('Scan untuk menambah stok', scanStok);
Aksi.scankolom = b => { const x = $('[data-barcode]', b.parentElement); Pindai.kamera('Scan barcode barang', async kode => { x.value = kode; x.dispatchEvent(new Event('input', { bubbles: true })); return { baik: true, teks: kode, selesai: true }; }); };

/* ---------- Kode belum dikenal (Pemilik): pasang ke barang yang sudah ada, atau buat barang baru ---------- */
const barangKode = () => { const q = St.kode.q.trim(), l = St.kode.l.filter(p => p.tipe !== 'bahan' || St.kode.dari !== 'jual').filter(p => q ? cocokCari(p.nama + ' ' + p.kategori, q) : !p.barcode); return l.slice(0, 8).map(p => `<button type="button" class="tombol pilih-kode" data-aksi="simpankode" data-id="${esc(p.id)}"><span class="min-w-0 break-words">${esc(p.nama)}</span><small>${p.barcode ? 'ganti ' + esc(p.barcode) : p.tipe === 'bahan' ? 'Bahan' : rp(p.hargaJual)}</small></button>`).join('') || '<p class="redup">Barang tidak ditemukan.</p>'; };
async function pasangKode(kode, dari) {
  St.kode = { kode, dari, q: '', l: (await Data.ambil('produk.list')).slice().sort((a, b) => a.nama.localeCompare(b.nama)) };
  dialog(`<div id="pasangkode" class="flex flex-col gap-gsm"><h2>Kode belum terdaftar</h2><p class="font-mono text-mono-md break-words">${esc(kode)}</p><p class="redup">Pilih barangnya sekali saja. Setelah itu kode ini langsung dikenal di Jualan, Produk, dan Stok.</p>${kotakCari('kode.q', 'Cari nama barang...')}<div id="daftarkode" class="flex flex-col gap-gxs">${barangKode()}</div><button type="button" class="tombol" data-aksi="produkkode">${ms('add', 'text-title-md')}Buat barang baru</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></div>`);
}
Ubah.kode = () => { $('#daftarkode').innerHTML = barangKode(); };
Aksi.simpankode = async b => {
  const s = St.kode, r = await API.panggil('produk.barcode', { id: b.dataset.id, barcode: s.kode }), p = r.daftar.find(x => x.id === b.dataset.id);
  setelahSimpan(r); Data.isi('produk.list', undefined, r.daftar); daftarKini = r.daftar.slice().sort((x, y) => x.nama.localeCompare(y.nama)); tutupForm(b);
  if (s.dari === 'jual' && document.body.dataset.hal === 'toko') { const h = await scanJual(s.kode); return toast(h.baik ? 'Barcode tersimpan. ' + h.teks : h.teks, !h.baik); }
  toast('Barcode dipasang ke ' + p.nama); await tampil(true); if (s.dari === 'stok') { const h = await scanStok(s.kode); if (!h.baik) toast(h.teks, true); }
};
Aksi.produkkode = async b => { const k = St.kode.kode; tutupForm(b); st('atur', { tab: 'produk' }).tab = 'produk'; St.atur.q = ''; if (location.hash !== '#/pengaturan') { St.atur.kodeBaru = k; daftarKini = St.kode.l; history.pushState(null, '', '#/pengaturan'); await tampil(); } bukaEditor('produk', 'baru', k); };
