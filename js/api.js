/* TOKO BJA - Sambungan ke server dan simpanan data di perangkat */
'use strict';
const BACA = new Set(['auth.boot', 'landing.atur', 'pengguna.list', 'batch', 'tarif.list', 'akun.list', 'riwayat.list', 'riwayat.ambil', 'struk.ambil', 'toko.ambil', 'produk.list', 'pesanan.list', 'tutup.info', 'beranda.data', 'laporan.data', 'atur.ambil', 'pesanan.rinci', 'batal.list', 'peralihan.data', 'migrasi.data', 'migrasi.status', 'foto.ambil', 'stok.riwayat', 'barang.report', 'keluar.list', 'berkas.lihat', 'cv.list', 'cv.profil', 'cv.dokumen', 'cv.foto', 'cv.nomor', 'cv.sekolah', 'kirim.list', 'kirim.ambil', 'kirim.info', 'kirim.mulai', 'kirim.berkas']); // yang boleh diulang otomatis: aksi baca, dan kiriman file yang dikenali server dari id-nya
class ApiError extends Error { constructor(kode, pesan) { super(pesan); this.kode = kode; } }
const jeda = ms => new Promise(ok => setTimeout(ok, ms));

/* Token bertahan 12 jam di perangkat. Data keuangan hanya di sessionStorage dan hilang saat keluar. */
const Simpan = {
  get token() { try { return localStorage.bja_token || ''; } catch (e) { return ''; } },
  set token(v) { try { v ? localStorage.bja_token = v : localStorage.removeItem('bja_token'); } catch (e) { } },
  get boot() { try { return JSON.parse(sessionStorage.bja_boot || 'null'); } catch (e) { return null; } },
  set boot(v) { try { v ? sessionStorage.bja_boot = JSON.stringify(v) : sessionStorage.removeItem('bja_boot'); } catch (e) { } }
};

const API = {
  saatSesiHabis: () => { }, saatGantiPin: () => { },
  async panggil(action, payload = {}, batas) {
    const token = Simpan.token, res = await this._kirim({ action, token, payload }, 0, batas);
    if (res.ok) return res.data;
    const e = res.error || {};
    if (token === Simpan.token) this._sesi(e, action); // abaikan jawaban milik sesi sebelumnya
    throw new ApiError(e.code, e.message || 'Terjadi kesalahan.');
  },
  _sesi(e, action) {
    if (e.code === 'AUTH' && action !== 'auth.login') this.saatSesiHabis(e.message);
    if (e.code === 'GANTI_PIN') this.saatGantiPin();
  },
  async _kirim(req, coba, lama = 45000) {
    const c = window.CONFIG;
    if (!c) throw new ApiError('CONFIG', 'Berkas js/config.js salah tulis atau tidak ada. Isinya harus satu baris: window.CONFIG = { GAS_URL: \'alamat /exec\' };');
    if (!/^(https:\/\/script\.google\.com\/.+)?\/exec$/.test(c.GAS_URL || '')) throw new ApiError('CONFIG', c.GAS_URL ? 'Alamat server di js/config.js salah. Harus diawali https://script.google.com/ dan berakhiran /exec.' : 'Alamat server belum diisi di js/config.js.');
    const ctrl = new AbortController(), batas = setTimeout(() => ctrl.abort(), lama);
    let res;
    try {
      // text/plain supaya browser tidak mengirim pemeriksaan awal (preflight) yang ditolak Apps Script
      const r = await fetch(window.CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), signal: ctrl.signal });
      res = JSON.parse(await r.text());
    } catch (e) {
      if (BACA.has(req.action) && coba < 2) { await jeda(600 * (coba + 1)); return this._kirim(req, coba + 1, lama); }
      throw new ApiError('JARINGAN', 'Tidak dapat terhubung ke server. Periksa internet Anda.');
    } finally { clearTimeout(batas); }
    if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) { await jeda(700 * (coba + 1)); return this._kirim(req, coba + 1, lama); } // belum ada yang tertulis, aman diulang
    return res;
  }
};

/* Data yang pernah dibuka tampil seketika, lalu disegarkan di latar. Baca bersamaan digabung jadi satu permintaan. */
const Data = {
  c: {}, jalan: {}, zaman: 0, antre: null, saatBerubah: () => { },
  kunci: (a, p) => a + '|' + JSON.stringify(p || {}),
  ambil(a, p) {
    const k = this.kunci(a, p), e = this.c[k];
    if (!e) return this._muat(a, p, k);
    if (Date.now() - e.t > 30000) this._muat(a, p, k).then(d => { if (JSON.stringify(d) !== JSON.stringify(e.d)) this.saatBerubah(); }, () => { });
    return Promise.resolve(e.d);
  },
  _muat(a, p, k) {
    if (this.jalan[k]) return this.jalan[k];
    const zaman = this.zaman, pr = new Promise((ok, gagal) => {
      if (!this.antre) { this.antre = []; setTimeout(() => this._kirim(), 0); }
      this.antre.push({ a, p, ok, gagal });
    }).then(d => { if (zaman === this.zaman) this.c[k] = { d, t: Date.now() }; return d; })
      .finally(() => { if (this.jalan[k] === pr) delete this.jalan[k]; });
    return this.jalan[k] = pr;
  },
  async _kirim() {
    const q = this.antre; this.antre = null;
    while (q.length) {
      const paket = q.splice(0, 10);
      if (paket.length === 1) { const j = paket[0]; API.panggil(j.a, j.p).then(j.ok, j.gagal); continue; }
      API.panggil('batch', { calls: paket.map(j => ({ action: j.a, payload: j.p })) }).then(h => paket.forEach((j, i) => {
        if (h[i].ok) return j.ok(h[i].data);
        API._sesi(h[i].error, j.a); j.gagal(new ApiError(h[i].error.code, h[i].error.message));
      }), e => paket.forEach(j => j.gagal(e)));
    }
  },
  /* Dipanggil setelah menyimpan: data lama tidak boleh tampil lagi. */
  kosongkan() { this.c = {}; this.jalan = {}; this.zaman++; },
  isi(a, p, d) { this.c[this.kunci(a, p)] = { d, t: Date.now() }; }
};
