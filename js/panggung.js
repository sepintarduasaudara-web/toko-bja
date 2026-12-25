/* TOKO BJA - Panggung 3 dimensi di halaman masuk. Murni CSS, tanpa pustaka dan tanpa gambar. */
'use strict';
/* Balok 3D: lebar, tinggi, dalam (em), lalu posisi tengah x, dasar y, dan z */
const balok = (kelas, l, t, d, x, y, z, depan = '', atas = '', kiri = '') => `<div class="balok ${kelas}" style="--l:${l}em;--t:${t}em;--d:${d}em;transform:translate3d(${x}em,${-(y + t / 2)}em,${z}em)"><i class="s-kiri">${kiri}</i><i class="s-kanan"></i><i class="s-atas">${atas}</i><i class="s-depan">${depan}</i></div>`;
const tumpukKoin = (n, x, z) => `<div class="koin-tumpuk" style="transform:translate3d(${x}em,0,${z}em)">${Array.from({ length: n * 3 }, (_, i) => `<b class="${i % 3 === 2 ? 'muka' : ''}" style="transform:rotateX(90deg) translateZ(${(i * .22).toFixed(2)}em)">${i === n * 3 - 1 ? 'Rp' : ''}</b>`).join('')}</div>`;
const panggung = () => `<div class="panggung" aria-hidden="true"><div class="adegan">
${balok('b-lantai', 36, 1.4, 25, 0, -1.4, 0)}
${balok('b-atm', 11, 20, 8, -10, 0, -3, '<span class="atm-nama">ATM MINI</span><span class="atm-layar"><em>Tarik Tunai</em><strong>Rp 500.000</strong><s></s><s></s></span><span class="atm-tuts">' + '<b></b>'.repeat(12) + '</span><span class="atm-kartu"></span><span class="atm-uang"></span>')}
${balok('b-meja', 14, 5, 10, 7, 0, -4, '<span class="laci"></span><span class="laci"></span>')}
${balok('b-cetak', 13, 5.5, 9, 7, 5, -4, '<span class="cetak-panel"><b></b><b></b><b></b></span><span class="cetak-mulut"></span>', '<span class="cetak-kaca"></span>')}
<div class="lembar"><b></b><b></b><b></b><u></u></div>
${balok('b-buku biru', 6.5, 1.1, 5, 13, 0, 7)}${balok('b-buku kuning', 6, 1, 4.6, 12.8, 1.1, 7.1)}${balok('b-buku ungu', 5.6, 1.1, 4.4, 13.1, 2.1, 6.9)}
${tumpukKoin(3, -2.5, 6)}${tumpukKoin(5, -7, 7)}${tumpukKoin(2, 2, 8.5)}
<div class="kartu-bank"><b></b><span>BJA</span><u></u></div>
<div class="struk-3d"><strong>STRUK</strong><b></b><b></b><b></b><em>LUNAS</em></div>
</div></div>`;
/* Panggung miring sedikit mengikuti kursor */
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return; const a = $('.masuk .adegan'); if (!a || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  a.style.setProperty('--my', ((e.clientX / innerWidth - .5) * 14).toFixed(2) + 'deg'); a.style.setProperty('--mx', ((.5 - e.clientY / innerHeight) * 8).toFixed(2) + 'deg');
});
