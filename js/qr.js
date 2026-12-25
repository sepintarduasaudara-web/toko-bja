/* TOKO BJA - Pembuat QR code untuk tautan kirim file. Dibuat di perangkat ini, tanpa layanan luar.
   Mode byte, koreksi galat M, versi 2 sampai 6 (tautan paling panjang 106 huruf). */
'use strict';
const QR = {
  VERSI: [[2, 28, 16, 1], [3, 44, 26, 1], [4, 64, 18, 2], [5, 86, 24, 2], [6, 108, 16, 4]], // versi, byte data, byte koreksi per blok, jumlah blok
  kali(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; },
  koreksi(data, n) {
    const g = Array(n).fill(0), r = Array(n).fill(0); g[n - 1] = 1; let akar = 1;
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { g[j] = this.kali(g[j], akar); if (j + 1 < n) g[j] ^= g[j + 1]; } akar = this.kali(akar, 2); }
    for (const b of data) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= this.kali(c, f); }); }
    return r;
  },
  isi(teks) {
    const b = [...new TextEncoder().encode(teks)], v = this.VERSI.find(x => b.length <= x[1] - 2); if (!v) throw new Error('Tautan terlalu panjang untuk QR.');
    const [, D, E, N] = v, bit = [], tulis = (n, p) => { for (let i = p - 1; i >= 0; i--) bit.push((n >>> i) & 1); };
    tulis(4, 4); tulis(b.length, 8); b.forEach(x => tulis(x, 8)); tulis(0, Math.min(4, D * 8 - bit.length)); while (bit.length % 8) bit.push(0);
    const d = []; for (let i = 0; i < bit.length; i += 8) d.push(parseInt(bit.slice(i, i + 8).join(''), 2)); for (let p = 0xEC; d.length < D; p ^= 0xEC ^ 0x11) d.push(p);
    const blok = Array.from({ length: N }, (_, i) => d.slice(i * D / N, (i + 1) * D / N)), kor = blok.map(x => this.koreksi(x, E)), selang = l => l[0].flatMap((_, i) => l.map(x => x[i]));
    return { v: v[0], byte: [...selang(blok), ...selang(kor)] };
  },
  TOPENG: [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2],
  /* Kotak hitam-putih: m[y][x] */
  buat(teks) {
    const { v, byte } = this.isi(teks), n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(0)), tetap = m.map(r => r.map(() => 0));
    const set = (x, y, h) => { if (x < 0 || y < 0 || x >= n || y >= n) return; m[y][x] = h ? 1 : 0; tetap[y][x] = 1; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const j = Math.max(Math.abs(a), Math.abs(b)); set(cx + a, cy + b, j !== 2 && j !== 4); }
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) set(n - 7 + a, n - 7 + b, Math.max(Math.abs(a), Math.abs(b)) !== 1);
    const format = t => {
      let r = t; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const f = (t << 10 | r) ^ 0x5412, b = i => (f >>> i) & 1; // koreksi M = 00
      for (let i = 0; i < 6; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, b(i)); set(8, n - 8, 1);
    };
    format(0); let k = 0;
    for (let kanan = n - 1; kanan >= 1; kanan -= 2) { if (kanan === 6) kanan = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = kanan - j, y = (kanan + 1) & 2 ? i : n - 1 - i; if (!tetap[y][x] && k < byte.length * 8) { m[y][x] = (byte[k >>> 3] >>> (7 - (k & 7))) & 1; k++; } } }
    const topeng = t => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!tetap[y][x] && !this.TOPENG[t](x, y)) m[y][x] ^= 1; };
    let pilih = 0, kecil = Infinity; for (let t = 0; t < 8; t++) { topeng(t); format(t); const s = this.nilai(m); if (s < kecil) { kecil = s; pilih = t; } topeng(t); }
    topeng(pilih); format(pilih); return m;
  },
  /* Nilai buruk sebuah pola: deret sewarna, blok 2x2, mirip penanda sudut, dan tidak seimbang */
  nilai(m) {
    const n = m.length; let s = 0, hitam = 0;
    for (const g of [m, m[0].map((_, x) => m.map(r => r[x]))]) for (const r of g) { const t = r.join(''); for (const d of t.match(/0{5,}|1{5,}/g) || []) s += d.length - 2; for (let i = 0; i + 11 <= n; i++) { const q = t.substr(i, 11); if (q === '10111010000' || q === '00001011101') s += 40; } }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { hitam += m[y][x]; if (x + 1 < n && y + 1 < n && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) s += 3; }
    return s + Math.floor(Math.abs(hitam / (n * n) - .5) * 20) * 10;
  },
  svg(teks) { const m = this.buat(teks), n = m.length + 8; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR code kirim file"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${m.flatMap((r, y) => r.map((h, x) => h ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('')}"/></svg>`; }
};
if (typeof module !== 'undefined') module.exports = QR;
