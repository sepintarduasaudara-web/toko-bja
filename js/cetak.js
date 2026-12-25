/* TOKO BJA - Struk 58 atau 80 mm: dialog cetak browser, RawBT (Android), atau Bluetooth (Chrome) */
'use strict';
const Cetak = {
  MODE: [['browser', 'Dialog cetak'], ['rawbt', 'RawBT'], ['bluetooth', 'Bluetooth'], ['tanpa', 'Tidak otomatis']],
  LAYANAN: ['000018f0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '49535343-fe7d-4ae5-8fa9-9fafd205e455', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'],
  kanal: null, alat: null,
  get kertas() { return B && B.toko && B.toko.kertas === 80 ? 80 : 58; },
  get kol() { return this.kertas === 80 ? 48 : 32; },
  get logo() { return B && B.toko && B.toko.logo || ''; },
  get namaPrinter() { try { return localStorage.bja_printer || ''; } catch (e) { return ''; } },
  get mode() { try { return localStorage.bja_cetak || 'browser'; } catch (e) { return 'browser'; } },
  /* 32 huruf per baris di kertas 58 mm, 48 huruf di 80 mm. Teks panjang turun ke baris berikutnya, tidak dipotong. */
  bungkus(t, n = this.kol) { const o = []; let b = ''; for (let k of String(t).split(' ')) { while (k.length > n) { if (b) { o.push(b); b = ''; } o.push(k.slice(0, n)); k = k.slice(n); } if ((b + ' ' + k).trim().length > n) { o.push(b); b = k; } else b = (b + ' ' + k).trim(); } if (b) o.push(b); return o; },
  dua(a, b) { const n = this.kol; a = String(a); b = String(b); return a.length + b.length + 1 <= n ? [a + ' '.repeat(n - a.length - b.length) + b] : [...this.bungkus(a), ...this.bungkus(b).map(x => x.padStart(n))]; },
  tengah(t) { return ' '.repeat(Math.max(0, Math.floor((this.kol - t.length) / 2))) + t; },
  baris(s) {
    const g = '-'.repeat(this.kol), c = t => t ? this.bungkus(t).map(x => this.tengah(x)) : [];
    return [...c(s.toko.nama), ...c('ATM Mini, Foto Copy, ATK, Cetak'), ...c(s.toko.alamat), ...c(s.toko.telepon), g, ...c(s.judul), ...(s.batal ? c('*** DIBATALKAN ***') : []), ...this.dua('No', s.nomor), ...this.dua('Waktu', this.waktu(s)), ...(s.kasir ? this.dua('Kasir', s.kasir) : []), g,
      ...s.baris.flatMap(b => b.length === 1 ? this.bungkus(b[0]) : this.dua(...b)), g, ...this.dua(...s.total), ...(s.sesudah || []).flatMap(b => this.dua(...b)), g, ...c(s.toko.kaki), ...c('Simpan struk ini sebagai bukti sah.')];
  },
  waktu: s => String(s.waktu).replace(/^(\d+)-(\d+)-(\d+)/, '$3/$2/$1'),
  /* Tampilan struk sesuai rancangan Stitch, dipakai di layar dan dialog cetak browser */
  html(s) {
    const b = (x, k = '') => x.length === 1 ? `<div class="sb nama"><span>${esc(x[0])}</span></div>` : `<div class="sb ${k}"><span>${esc(x[0].trim())}</span><span>${esc(x[1])}</span></div>`;
    return `<article class="struk"><header>${this.logo ? `<img class="logo" src="${esc(this.logo)}" alt="">` : ''}<h1>${esc(s.toko.nama.toUpperCase())}</h1><p>ATM Mini • Foto Copy • ATK • Cetak</p>${s.toko.alamat || s.toko.telepon ? `<p>${esc([s.toko.alamat, s.toko.telepon].filter(Boolean).join(' • '))}</p>` : ''}</header>${s.batal ? '<p class="btl">*** DIBATALKAN ***</p>' : ''}
<div class="sk">${b(['No. Nota', s.nomor])}${b(['Waktu', this.waktu(s)])}${s.kasir ? b(['Kasir', s.kasir]) : ''}</div><div class="sk">${s.baris.map((x, i) => b(x, i === 0 ? 'nama' : '')).join('')}</div><div class="sk">${b(s.total, 'total')}${(s.sesudah || []).map(x => b(x)).join('')}</div>
<footer>${s.toko.kaki ? `<p>${esc(s.toko.kaki)}</p>` : ''}<p>Simpan struk ini sebagai bukti sah.</p></footer></article>`;
  },
  /* Logo menjadi titik hitam putih (Floyd-Steinberg), 8 titik per byte, untuk perintah gambar ESC/POS GS v 0 */
  async raster() {
    if (!this.logo) return new Uint8Array(0); if (this._r && this._r.dari === this.logo + this.kertas) return this._r.byte;
    const g = new Image(); g.src = this.logo; await g.decode(); const maks = this.kertas === 80 ? 384 : 256, k = Math.min(maks / g.width, 200 / g.height, 1.5), L = Math.max(8, Math.floor(g.width * k / 8) * 8), T = Math.max(1, Math.round(g.height * k)), c = document.createElement('canvas');
    c.width = L; c.height = T; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, L, T); x.drawImage(g, 0, 0, L, T); const d = x.getImageData(0, 0, L, T).data, a = new Float32Array(L * T); for (let i = 0; i < a.length; i++) a[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114;
    const w = L / 8, bit = new Uint8Array(w * T);
    for (let y = 0; y < T; y++) for (let q = 0; q < L; q++) { const n = y * L + q, hitam = a[n] < 128, e = a[n] - (hitam ? 0 : 255); if (hitam) bit[y * w + (q >> 3)] |= 128 >> (q & 7); if (q + 1 < L) a[n + 1] += e * 7 / 16; if (y + 1 < T) { if (q) a[n + L - 1] += e * 3 / 16; a[n + L] += e * 5 / 16; if (q + 1 < L) a[n + L + 1] += e / 16; } }
    const o = [27, 97, 1]; for (let y = 0; y < T; y += 48) { const t = Math.min(48, T - y); o.push(29, 118, 48, 0, w, 0, t, 0, ...bit.subarray(y * w, (y + t) * w)); } o.push(10, 27, 97, 0); // per 48 baris: ingatan printer murah kecil
    this._r = { dari: this.logo + this.kertas, byte: Uint8Array.from(o) }; return this._r.byte;
  },
  async escpos(s) {
    const t = this.baris(s).join('\n').normalize('NFKD').replace(/[^\x0a\x20-\x7e]/g, ''), logo = await this.raster().catch(() => new Uint8Array(0)), a = [27, 64], b = new TextEncoder().encode(t + '\n\n\n\n'), o = new Uint8Array(2 + logo.length + b.length);
    o.set(a); o.set(logo, 2); o.set(b, 2 + logo.length); return o;
  },
  async jalan(s, mode = this.mode) {
    if (mode === 'rawbt') { let t = ''; (await this.escpos(s)).forEach(x => { t += String.fromCharCode(x); }); location.href = 'rawbt:base64,' + btoa(t); return; }
    if (mode === 'bluetooth') return this.kirimBluetooth(await this.escpos(s));
    const k = this.kertas, f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-999px'; document.body.append(f);
    const d = f.contentDocument; d.open(); d.write(`<!doctype html><title>Struk</title><style>@page{size:${k}mm auto;margin:0}body{margin:0;padding:2mm ${k === 80 ? 3 : 1.5}mm;width:${k === 80 ? 76 : 56}mm;box-sizing:border-box;font:600 ${k === 80 ? 3.3 : 2.9}mm/1.35 "Red Hat Mono","Courier New",monospace}p,h1{margin:0}h1{font:700 4.4mm/1.3 "Plus Jakarta Sans",Arial,sans-serif}.logo{display:block;margin:0 auto 1.5mm;max-width:${k === 80 ? 48 : 34}mm;max-height:25mm;filter:grayscale(1)}header,footer,.btl{text-align:center}header,.sk{border-bottom:.3mm dashed #000;padding-bottom:1.5mm;margin-bottom:1.5mm}.sb{display:flex;justify-content:space-between;gap:2mm}.sb span:last-child{text-align:right}.nama{font-weight:700}.total{font:700 4mm/1.4 "Plus Jakarta Sans",Arial,sans-serif}</style>` + this.html(s)); d.close();
    const g = d.querySelector('.logo'); if (g) await g.decode().catch(() => { });
    f.contentWindow.onafterprint = () => setTimeout(() => f.remove(), 500);
    f.contentWindow.focus(); f.contentWindow.print();
  },
  /* pilihBaru: buka daftar printer di sekitar. Tanpa itu, printer yang terakhir dipakai disambungkan lagi. */
  async sambung(pilihBaru) {
    if (!navigator.bluetooth) throw new Error('Browser ini tidak mendukung Bluetooth. Pakai Chrome di Android atau komputer, atau pilih RawBT.');
    try {
      if (pilihBaru) { this.lepas(); this.alat = null; }
      if (!this.alat && !pilihBaru && this.namaPrinter && navigator.bluetooth.getDevices) this.alat = (await navigator.bluetooth.getDevices().catch(() => [])).find(x => x.name === this.namaPrinter) || null;
      if (!this.alat) this.alat = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: this.LAYANAN });
    } catch (e) { throw new Error(e.name === 'NotFoundError' ? 'Belum ada printer yang dipilih. Pastikan printer menyala dan Bluetooth aktif.' : e.name === 'SecurityError' ? 'Tekan tombol Cari Printer Terdekat dulu.' : 'Bluetooth tidak aktif atau belum diizinkan di perangkat ini.'); }
    const alat = this.alat; let g;
    try { g = await alat.gatt.connect(); } catch (e) { this.alat = null; throw new Error('Printer ' + (alat.name || '') + ' tidak menjawab. Nyalakan printer dan dekatkan, atau pilih RawBT bila printernya hanya mendukung Bluetooth biasa.'); }
    alat.addEventListener('gattserverdisconnected', () => { this.kanal = null; });
    for (const l of await g.getPrimaryServices().catch(() => [])) for (const c of await l.getCharacteristics().catch(() => [])) if (c.properties.write || c.properties.writeWithoutResponse) { this.kanal = c; try { localStorage.bja_printer = alat.name || 'Printer'; } catch (e) { } return alat.name || 'Printer'; }
    this.alat = null; g.disconnect(); throw new Error('Perangkat ini tidak dikenali sebagai printer struk. Pilih perangkat lain, atau pakai RawBT.');
  },
  lepas() { if (this.alat && this.alat.gatt.connected) this.alat.gatt.disconnect(); this.kanal = null; },
  async kirimBluetooth(b) {
    if (!this.kanal) await this.sambung();
    try { for (let i = 0; i < b.length; i += 100) { const p = b.slice(i, i + 100); await (this.kanal.properties.write ? this.kanal.writeValueWithResponse(p) : this.kanal.writeValueWithoutResponse(p)); } }
    catch (e) { this.kanal = null; throw new Error('Sambungan ke printer terputus. Coba cetak lagi.'); }
  }
};
