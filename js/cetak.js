/* TOKO BJA - Struk 58 mm: dialog cetak browser, RawBT (Android), atau Bluetooth (Chrome) */
'use strict';
const Cetak = {
  MODE: [['browser', 'Dialog cetak'], ['rawbt', 'RawBT'], ['bluetooth', 'Bluetooth'], ['tanpa', 'Tidak otomatis']],
  LAYANAN: ['000018f0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '49535343-fe7d-4ae5-8fa9-9fafd205e455', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'],
  kanal: null,
  get mode() { try { return localStorage.bja_cetak || 'browser'; } catch (e) { return 'browser'; } },
  /* 32 huruf per baris. Teks panjang turun ke baris berikutnya, tidak dipotong. */
  bungkus(t, n = 32) { const o = []; let b = ''; for (let k of String(t).split(' ')) { while (k.length > n) { if (b) { o.push(b); b = ''; } o.push(k.slice(0, n)); k = k.slice(n); } if ((b + ' ' + k).trim().length > n) { o.push(b); b = k; } else b = (b + ' ' + k).trim(); } if (b) o.push(b); return o; },
  dua(a, b) { a = String(a); b = String(b); return a.length + b.length + 1 <= 32 ? [a + ' '.repeat(32 - a.length - b.length) + b] : [...this.bungkus(a), b.padStart(32)]; },
  tengah: t => ' '.repeat(Math.max(0, Math.floor((32 - t.length) / 2))) + t,
  baris(s) {
    const g = '-'.repeat(32), c = t => t ? this.bungkus(t).map(this.tengah) : [];
    return [...c(s.toko.nama), ...c('ATM Mini, Foto Copy, ATK, Cetak'), ...c(s.toko.alamat), ...c(s.toko.telepon), g, ...c(s.judul), ...(s.batal ? c('*** DIBATALKAN ***') : []), ...this.dua('No', s.nomor), ...this.dua('Waktu', this.waktu(s)), ...(s.kasir ? this.dua('Kasir', s.kasir) : []), g,
      ...s.baris.flatMap(b => b.length === 1 ? this.bungkus(b[0]) : this.dua(...b)), g, ...this.dua(...s.total), ...(s.sesudah || []).flatMap(b => this.dua(...b)), g, ...c(s.toko.kaki), ...c('Simpan struk ini sebagai bukti sah.')];
  },
  waktu: s => String(s.waktu).replace(/^(\d+)-(\d+)-(\d+)/, '$3/$2/$1'),
  /* Tampilan struk sesuai rancangan Stitch, dipakai di layar dan dialog cetak browser */
  html(s) {
    const b = (x, k = '') => x.length === 1 ? `<div class="sb nama"><span>${esc(x[0])}</span></div>` : `<div class="sb ${k}"><span>${esc(x[0].trim())}</span><span>${esc(x[1])}</span></div>`;
    return `<article class="struk"><header><h1>${esc(s.toko.nama.toUpperCase())}</h1><p>ATM Mini • Foto Copy • ATK • Cetak</p>${s.toko.alamat || s.toko.telepon ? `<p>${esc([s.toko.alamat, s.toko.telepon].filter(Boolean).join(' • '))}</p>` : ''}</header>${s.batal ? '<p class="btl">*** DIBATALKAN ***</p>' : ''}
<div class="sk">${b(['No. Nota', s.nomor])}${b(['Waktu', this.waktu(s)])}${s.kasir ? b(['Kasir', s.kasir]) : ''}</div><div class="sk">${s.baris.map((x, i) => b(x, i === 0 ? 'nama' : '')).join('')}</div><div class="sk">${b(s.total, 'total')}${(s.sesudah || []).map(x => b(x)).join('')}</div>
<footer>${s.toko.kaki ? `<p>${esc(s.toko.kaki)}</p>` : ''}<p>Simpan struk ini sebagai bukti sah.</p></footer></article>`;
  },
  escpos(s) { const t = this.baris(s).join('\n').normalize('NFKD').replace(/[^\x0a\x20-\x7e]/g, ''); return new TextEncoder().encode('\x1b@' + t + '\n\n\n\n'); },
  async jalan(s) {
    if (this.mode === 'rawbt') { location.href = 'rawbt:base64,' + btoa(String.fromCharCode(...this.escpos(s))); return; }
    if (this.mode === 'bluetooth') return this.kirimBluetooth(this.escpos(s));
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-999px'; document.body.append(f);
    const d = f.contentDocument; d.open(); d.write('<!doctype html><title>Struk</title><style>@page{size:58mm auto;margin:0}body{margin:0;padding:2mm 1.5mm;width:56mm;box-sizing:border-box;font:600 2.9mm/1.35 "Red Hat Mono","Courier New",monospace}p,h1{margin:0}h1{font:700 4.4mm/1.3 "Plus Jakarta Sans",Arial,sans-serif}header,footer,.btl{text-align:center}header,.sk{border-bottom:.3mm dashed #000;padding-bottom:1.5mm;margin-bottom:1.5mm}.sb{display:flex;justify-content:space-between;gap:2mm}.sb span:last-child{text-align:right}.nama{font-weight:700}.total{font:700 4mm/1.4 "Plus Jakarta Sans",Arial,sans-serif}</style>' + this.html(s)); d.close();
    f.contentWindow.onafterprint = () => setTimeout(() => f.remove(), 500);
    f.contentWindow.focus(); f.contentWindow.print();
  },
  async sambung() {
    if (!navigator.bluetooth) throw new Error('Browser ini tidak mendukung Bluetooth. Pakai Chrome di Android atau komputer, atau pilih RawBT.');
    const alat = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: this.LAYANAN }), g = await alat.gatt.connect();
    alat.addEventListener('gattserverdisconnected', () => { this.kanal = null; });
    for (const l of await g.getPrimaryServices()) for (const c of await l.getCharacteristics()) if (c.properties.write || c.properties.writeWithoutResponse) { this.kanal = c; return alat.name || 'Printer'; }
    throw new Error('Perangkat ini tidak dikenali sebagai printer struk.');
  },
  async kirimBluetooth(b) {
    if (!this.kanal) await this.sambung();
    for (let i = 0; i < b.length; i += 100) { const p = b.slice(i, i + 100); await (this.kanal.properties.write ? this.kanal.writeValueWithResponse(p) : this.kanal.writeValueWithoutResponse(p)); }
  }
};
