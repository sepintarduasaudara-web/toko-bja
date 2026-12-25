/* TOKO BJA - Pembaca garis barcode dari gambar kamera */
'use strict';
/* ---------- Pembaca barcode sendiri: EAN-13, EAN-8, UPC-A, dan Code 128. Dipakai bila browser tidak punya pembaca bawaan, misalnya iPhone. ---------- */
const Garis = (() => {
  const E = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map(s => [...s].map(Number)), G = E.map(p => p.slice().reverse());
  const AWAL = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  const C = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ').map(s => [...s].map(Number));
  /* Lebar garis hitam dan putih bergantian, dimulai dari hitam. Batasnya dihitung dari terang gelap di sekitarnya, jadi bayangan tidak mengganggu. */
  function lebar(a) {
    const n = a.length, w = Math.max(12, n >> 5), lo = [], hi = []; let t = 0;
    for (let b = 0; b * w < n; b++) { let x = 255, y = 0; for (let i = b * w; i < Math.min(n, (b + 1) * w); i++) { if (a[i] < x) x = a[i]; if (a[i] > y) y = a[i]; } lo.push(x); hi.push(y); }
    const batas = i => { const b = (i / w) | 0; let x = 255, y = 0; for (let k = Math.max(0, b - 1); k <= Math.min(lo.length - 1, b + 1); k++) { if (lo[k] < x) x = lo[k]; if (hi[k] > y) y = hi[k]; } return y - x < 24 ? -1 : (x + y) / 2; };
    const r = []; let hitam = false, mulai = 0;
    for (let i = 0; i < n; i++) { const b = batas(i), h = b >= 0 && a[i] < b; if (h === hitam) continue; const p = i ? a[i - 1] : a[i], d = p - a[i]; t = b < 0 || !d ? i : i - 1 + Math.min(1, Math.max(0, (p - b) / d)); if (hitam || r.length) r.push(t - mulai); mulai = t; hitam = h; }
    if (hitam) r.push(n - mulai); return r;
  }
  function cocok(r, i, pola, m, maks) { const k = pola[0].length; let s = 0; for (let j = 0; j < k; j++) s += r[i + j]; const u = s / m; let baik = -1, nilai = maks; pola.forEach((p, q) => { let e = 0; for (let j = 0; j < k && e < nilai; j++) e += Math.abs(r[i + j] / u - p[j]); if (e < nilai) { nilai = e; baik = q; } }); return baik; }
  const rata = (r, i, k, u) => { for (let j = 0; j < k; j++) if (r[i + j] < u * .35 || r[i + j] > u * 1.9) return false; return true; };
  const jumlah = (r, i, k) => { let s = 0; for (let j = 0; j < k; j++) s += r[i + j]; return s; };
  const sah = s => { let t = 0; for (let j = s.length - 2, b = 3; j >= 0; j--, b = 4 - b) t += +s[j] * b; return (10 - t % 10) % 10 === +s[s.length - 1]; };
  function ean(r) {
    for (let i = 0; i + 43 <= r.length; i += 2) {
      for (const [n, k, m] of [[6, 59, 95], [4, 43, 67]]) {
        if (i + k > r.length) continue; const u = jumlah(r, i, k) / m; if (!rata(r, i, 3, u) || !rata(r, i + 3 + n * 4, 5, u) || !rata(r, i + k - 3, 3, u) || i && r[i - 1] < u * 4) continue;
        let s = '', par = '', ok = true;
        for (let d = 0; ok && d < n; d++) { const p = i + 3 + d * 4; if (n === 4) { const v = cocok(r, p, E, 7, 1.6); ok = v >= 0; s += v; } else { const v = cocok(r, p, E.concat(G), 7, 1.6); ok = v >= 0; s += v % 10; par += v < 10 ? 'L' : 'G'; } }
        for (let d = 0; ok && d < n; d++) { const v = cocok(r, i + 8 + n * 4 + d * 4, E, 7, 1.6); ok = v >= 0; s += v; }
        if (!ok) continue; if (n === 6) { const a = AWAL.indexOf(par); if (a < 0) continue; s = a + s; } if (sah(s)) return n === 6 && s[0] === '0' ? s.slice(1) : s; // diawali 0 = UPC-A, 12 angka
      }
    }
    return '';
  }
  function c128(r) {
    for (let i = 0; i + 19 <= r.length; i += 2) {
      const a = cocok(r, i, C.slice(103, 106), 11, 1.6); if (a < 0 || i && r[i - 1] < jumlah(r, i, 6) / 11 * 4) continue;
      const k = [103 + a]; let p = i + 6, akhir = false;
      while (p + 7 <= r.length) { if (cocok(r, p, [C[106]], 13, 2) === 0) { akhir = true; break; } const v = cocok(r, p, C.slice(0, 106), 11, 1.8); if (v < 0) break; k.push(v); p += 6; }
      if (!akhir || k.length < 3) continue; const cek = k.pop(); if (k.reduce((s, v, j) => s + v * (j || 1), 0) % 103 !== cek) continue;
      let set = 'ABC'[k[0] - 103], s = '', geser = false;
      for (const v of k.slice(1)) {
        if (set === 'C') { if (v < 100) s += String(v).padStart(2, '0'); else if (v === 100) set = 'B'; else if (v === 101) set = 'A'; continue; }
        const pakai = geser ? (set === 'A' ? 'B' : 'A') : set; geser = false;
        if (v < 96) s += pakai === 'A' && v >= 64 ? '' : String.fromCharCode(v + 32); else if (v === 98) geser = true; else if (v === 99) set = 'C'; else if (v === 100 && set === 'A') set = 'B'; else if (v === 101 && set === 'B') set = 'A';
      }
      if (s) return s;
    }
    return '';
  }
  const baca = a => { const r = lebar(a), b = r.slice().reverse(); return ean(r) || ean(b) || c128(r) || c128(b); };
  return { baca, E, G, AWAL, C };
})();
if (typeof module !== 'undefined') module.exports = Garis;
