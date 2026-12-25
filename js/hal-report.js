/* TOKO BJA - Kasir Toko > Report Barang: sisa stok, kondisi, dan barang yang laku */
'use strict';
const reportAwal = () => ({ q: '', kat: '', hari: '30', urut: 'hampir', kond: '', semua: false, n: 20 });
let reportKini = null;
/* Kondisi selalu tampil sebagai ikon dan tulisan, bukan warna saja */
const KONDISI = { aman: ['Aman', 'check_circle', 'hijau', 'bg-success text-on-success'], menipis: ['Menipis', 'warning', '', 'bg-warning text-on-warning'], habis: ['Habis', 'close', 'merah', 'bg-error text-on-error'] };
const kondisiBarang = p => p.stok <= 0 ? 'habis' : p.minimum > 0 && p.stok <= p.minimum ? 'menipis' : 'aman';
const tandaKondisi = k => `<span class="tanda ${KONDISI[k][2]}">${ms(KONDISI[k][1], 'text-label-lg')}&nbsp;${KONDISI[k][0]}</span>`;
const sisaTeks = p => `${jml(p.stok)} ${p.satuan || 'pcs'}`;
/* Perkiraan lama stok bertahan, memakai rata-rata terjual per hari */
const cukupHari = p => p.stok > 0 && p.terjual > 0 ? Math.floor(p.stok / (p.terjual / reportKini.hari)) : null;
const cukupTeks = p => { const n = cukupHari(p); return p.stok <= 0 ? 'Habis' : n === null ? 'Belum terjual' : n > 365 ? 'Lebih dari 1 tahun' : n < 1 ? 'Kurang dari 1 hari' : `± ${jml(n)} hari`; };

/* Grafik batang mendatar. l: {nama, v, teks, tip:[judul, [label, nilai]...], batas, tambah, atr, pilih} */
function batang(l, kelas = '') {
  const maks = Math.max(1, ...l.map(x => Math.max(x.v, x.batas || 0)));
  return `<div class="batang ${kelas}">${l.map(x => `<button type="button" class="btg${x.redup ? ' pudar' : ''}" data-tip="${esc(JSON.stringify(x.tip))}" aria-label="${esc(x.tip[0] + ': ' + x.tip.slice(1).map(t => t.join(' ')).join(', '))}" ${x.atr || ''}><span class="btg-nama">${esc(x.nama)}${x.tambah || ''}</span><span class="btg-nilai">${esc(x.teks)}</span><span class="btg-jalur"><i style="width:${x.v > 0 ? Math.max(.6, x.v / maks * 100).toFixed(2) : 0}%"></i>${x.batas ? `<u style="left:${(x.batas / maks * 100).toFixed(2)}%"></u>` : ''}</span></button>`).join('')}<div class="tip" hidden></div></div>`;
}
function tipBatang(b) {
  document.querySelectorAll('.batang').forEach(el => {
    const tip = $('.tip', el); if (!b || !el.contains(b)) { tip.hidden = true; return; }
    const [judul, ...l] = JSON.parse(b.dataset.tip); tip.innerHTML = `<b>${esc(judul)}</b>${l.map(([a, v]) => `<span class="flex justify-between gap-gmd">${esc(a)}<b>${esc(v)}</b></span>`).join('')}`; tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(el.clientWidth - tip.offsetWidth, el.clientWidth * .4)) + 'px'; const atas = b.offsetTop - tip.offsetHeight - 4; tip.style.top = (atas < 0 ? b.offsetTop + b.offsetHeight + 4 : atas) + 'px';
  });
}
['pointerover', 'focusin', 'pointerdown'].forEach(n => document.addEventListener(n, e => { if (e.target.closest && $('.batang')) tipBatang(e.target.closest('.btg')); }));
document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('.btg')) tipBatang(null); });

const saringReport = () => { const s = St.rb, q = s.q.trim(); return reportKini.daftar.filter(p => (!s.kat || p.kategori === s.kat) && (!q || cocokCari(p.nama + ' ' + p.kategori, q))); };
const kartuReport = (judul, ket, isi, kanan = '', kelas = '') => `<section class="${KARTU} p-gmd flex flex-col gap-gmd ${kelas}"><div class="flex flex-wrap items-start justify-between gap-gsm"><div class="min-w-0"><h2 class="font-headline text-title-lg text-on-surface">${judul}</h2><p class="font-body text-label-md text-on-surface-variant">${ket}</p></div>${kanan}</div>${isi}</section>`;
const tipBarang = p => [p.nama, ['Sisa', sisaTeks(p)], ['Stok minimum', p.minimum ? jml(p.minimum) : 'Belum diisi'], [`Terjual ${reportKini.hari} hari`, jml(p.terjual)], ['Cukup untuk', cukupTeks(p)]].concat(milik() ? [['Nilai modal', rp(p.nilai)]] : []);

function isiReport() {
  const s = St.rb, P = milik(), desk = lebar(), semua = saringReport(), barang = semua.filter(p => p.tipe !== 'jasa'), r = reportKini, jumlah = { aman: 0, menipis: 0, habis: 0 };
  if (!semua.length) return kosong('Barang tidak ditemukan', 'Ubah pencarian atau kategorinya.');
  barang.forEach(p => { jumlah[kondisiBarang(p)]++; });
  const total = f => barang.reduce((a, p) => a + f(p), 0), persen = n => barang.length ? Math.round(n / barang.length * 100) + '%' : '0%', tanpaMin = barang.filter(p => !p.minimum).length;
  const kartu = (kelas, l, v, ket, kond) => `<${kond ? `button type="button" data-aksi="rbkondisi" data-v="${kond}"` : 'article'} class="wadah-angka h-full rounded-lg ${kelas} p-gmd flex flex-col justify-between gap-gxs text-left"><span class="font-body text-label-md">${l}</span><span class="font-headline text-headline-md tabular-nums whitespace-nowrap" ${ukAngka(v)}>${v}</span><span class="font-body text-label-sm">${ket}</span></${kond ? 'button' : 'article'}>`;
  const ringkas = `<section aria-label="Ringkasan stok" class="angka4 grid ${desk ? 'grid-cols-4 gap-gmd' : 'grid-cols-2 gap-gsm'} items-stretch">${kartu('bg-primary text-on-primary', 'Jenis barang', jml(barang.length), `${jml(total(p => Math.max(0, p.stok)))} satuan tersisa`)}${P ? kartu('bg-secondary text-on-secondary', 'Nilai stok', rp(total(p => p.nilai)), 'Menurut harga modal') : kartu('bg-secondary text-on-secondary', 'Stok aman', jml(jumlah.aman), persen(jumlah.aman) + ' dari semua barang')}${kartu('bg-warning-container text-on-warning-container', 'Menipis', jml(jumlah.menipis), 'Lihat daftarnya', 'menipis')}${kartu('bg-error-container text-on-error-container', 'Habis', jml(jumlah.habis), 'Lihat daftarnya', 'habis')}</section>`;

  const potong = Object.keys(KONDISI).filter(k => jumlah[k]), kondisi = !barang.length ? '' : kartuReport('Kondisi Stok', tanpaMin ? `${jml(tanpaMin)} barang belum diisi stok minimumnya, jadi tidak bisa ditandai Menipis.` : 'Dibandingkan dengan stok minimum tiap barang.', `<div class="pita" role="img" aria-label="${potong.map(k => `${KONDISI[k][0]} ${jumlah[k]} barang`).join(', ')}">${potong.map(k => `<span class="${KONDISI[k][3]}" style="flex-grow:${jumlah[k]}" title="${KONDISI[k][0]}: ${jml(jumlah[k])} barang (${persen(jumlah[k])})">${jumlah[k] / barang.length > .12 ? persen(jumlah[k]) : ''}</span>`).join('')}</div><div class="flex flex-wrap gap-gmd font-body text-body-md">${Object.keys(KONDISI).map(k => `<span class="inline-flex items-center gap-gxs">${tandaKondisi(k)}<b class="tabular-nums">${jml(jumlah[k])}</b></span>`).join('')}</div>`, P && tanpaMin ? '<a href="#/stok" class="tombol">Buka Stok</a>' : '');

  /* Semua kategori tetap tampil saat salah satunya dipilih, supaya bisa dibandingkan */
  const kat = {}; r.daftar.filter(p => p.tipe !== 'jasa' && (!s.q.trim() || cocokCari(p.nama + ' ' + p.kategori, s.q.trim()))).forEach(p => { const o = kat[p.kategori] = kat[p.kategori] || { n: 0, stok: 0, nilai: 0, kurang: 0 }; o.n++; o.stok += Math.max(0, p.stok); o.nilai += p.nilai || 0; if (kondisiBarang(p) !== 'aman') o.kurang++; });
  const lk = Object.entries(kat).sort((a, b) => b[1].stok - a[1].stok), lkTampil = s.semua ? lk : lk.slice(0, 10);
  const perKat = !lk.length ? '' : kartuReport('Sisa Stok per Kategori', 'Jumlah semua satuan. Ketuk kategori untuk melihat barangnya.', batang(lkTampil.map(([k, o]) => ({ nama: k, v: o.stok, teks: jml(o.stok), redup: s.kat && s.kat !== k, atr: `data-set="rb.kat" data-v="${esc(s.kat === k ? '' : k)}" aria-pressed="${s.kat === k}"`, tip: [k, ['Jenis barang', jml(o.n)], ['Sisa stok', jml(o.stok)], ['Menipis atau habis', jml(o.kurang)]].concat(P ? [['Nilai modal', rp(o.nilai)]] : []) }))) + (lk.length > 10 ? `<button type="button" class="tombol" data-aksi="rbsemua">${s.semua ? 'Tampilkan 10 teratas' : `Tampilkan semua (${lk.length})`}</button>` : ''));

  const adaStok = barang.filter(p => p.stok > 0), rasio = p => p.minimum ? p.stok / p.minimum : 1e6 + p.stok, lb = (s.urut === 'banyak' ? adaStok.slice().sort((a, b) => b.stok - a.stok) : adaStok.slice().sort((a, b) => rasio(a) - rasio(b))).slice(0, 12), adaBatas = lb.some(p => p.minimum);
  const perBarang = kartuReport('Sisa Stok per Barang', (s.urut === 'banyak' ? '12 barang dengan stok terbanyak.' : '12 barang yang paling dekat habis.') + (adaBatas ? ' Garis tegak adalah stok minimum.' : ''), lb.length ? batang(lb.map(p => ({ nama: p.nama, v: p.stok, teks: sisaTeks(p), batas: p.minimum, tambah: kondisiBarang(p) === 'aman' ? '' : ' ' + tandaKondisi(kondisiBarang(p)), tip: tipBarang(p) }))) : '<p class="redup">Belum ada barang yang stoknya terisi.</p>', pil('rb.urut', [['hampir', 'Hampir habis'], ['banyak', 'Terbanyak']], s.urut, 'toko'));

  const laku = semua.filter(p => p.tipe !== 'bahan' && p.terjual > 0).sort((a, b) => b.terjual - a.terjual).slice(0, 10);
  const terlaris = kartuReport('Paling Laku', `Jumlah terjual ${r.hari} hari terakhir, ${esc(tglPendek(r.dari))} – ${esc(tglSedang(r.sampai))}.`, laku.length ? batang(laku.map(p => ({ nama: p.nama, v: p.terjual, teks: `${jml(p.terjual)} ${p.satuan || 'pcs'}`, tip: [p.nama, ['Terjual', jml(p.terjual)], ['Rata-rata per hari', jml(Math.round(p.terjual / r.hari * 10) / 10)]].concat(p.tipe === 'jasa' ? [] : [['Sisa', sisaTeks(p)]], P ? [['Penjualan', rp(p.pendapatan)]] : []) })), 'dua') : '<p class="redup">Belum ada penjualan pada rentang ini.</p>');
  const diam = barang.filter(p => p.tipe === 'barang' && p.stok > 0 && !p.terjual).sort((a, b) => P ? b.nilai - a.nilai : b.stok - a.stok);
  const mati = kartuReport('Belum Terjual', `${jml(diam.length)} barang masih ada stoknya tetapi tidak terjual ${r.hari} hari terakhir.`, diam.length ? `<div class="flex flex-col gap-gsm font-body text-body-md">${diam.slice(0, 10).map(p => barisTeks(esc(p.nama), P ? rp(p.nilai) : esc(sisaTeks(p)), P ? 'Sisa ' + esc(sisaTeks(p)) : esc(p.kategori))).join('')}</div>${diam.length > 10 ? '<button type="button" class="tombol" data-aksi="rbkondisi" data-v="diam">Lihat semua</button>' : ''}` : '<p class="redup">Semua barang yang ada stoknya sudah terjual.</p>');

  const lt = daftarReport(), tampilkan = lt.slice(0, s.n);
  const kolom = [['Barang', p => esc(p.nama)], ['Kategori', p => esc(p.kategori)], ['Sisa', p => esc(sisaTeks(p)), 1], ['Minimum', p => p.minimum ? jml(p.minimum) : '–', 1], ['Kondisi', p => tandaKondisi(kondisiBarang(p))], ['Terjual', p => jml(p.terjual), 1], ['Cukup untuk', p => cukupTeks(p), 1]].concat(P ? [['Nilai modal', p => rp(p.nilai), 1]] : []);
  const rinci = `<section id="rb-daftar" class="${KARTU} p-gmd flex flex-col gap-gmd"><div class="flex flex-wrap items-center justify-between gap-gsm"><div><h2 class="font-headline text-title-lg text-on-surface">Daftar Lengkap</h2><p class="font-body text-label-md text-on-surface-variant">${jml(lt.length)} barang</p></div><button type="button" class="tombol" data-aksi="excelreport">${ms('table_view', 'text-title-md')}Unduh Excel</button></div>${pil('rb.kond', [['', 'Semua'], ['habis', `Habis (${jumlah.habis})`], ['menipis', `Menipis (${jumlah.menipis})`], ['aman', `Aman (${jumlah.aman})`], ['diam', `Belum terjual (${diam.length})`]], s.kond, 'toko')}
${!lt.length ? '<p class="redup">Tidak ada barang pada kondisi ini.</p>' : desk ? `<div class="gulir"><table><thead><tr>${kolom.map(k => `<th class="${k[2] ? 'ka' : ''}">${k[0]}</th>`).join('')}</tr></thead><tbody>${tampilkan.map(p => `<tr>${kolom.map(k => `<td class="${k[2] ? 'ka' : ''}">${k[1](p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<div class="flex flex-col divide-y divide-outline-variant">${tampilkan.map(p => `<div class="py-gsm flex items-start justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-label-lg break-words">${esc(p.nama)}</p><p class="font-body text-label-sm text-on-surface-variant">${esc(p.kategori)} • Terjual ${jml(p.terjual)} • ${esc(cukupTeks(p))}</p></div><div class="flex flex-col items-end gap-gxs shrink-0"><span class="font-headline text-title-md tabular-nums">${esc(sisaTeks(p))}</span>${tandaKondisi(kondisiBarang(p))}</div></div>`).join('')}</div>`}
${lt.length > tampilkan.length ? `<button type="button" class="tombol" data-aksi="rblagi">Tampilkan lebih banyak (${jml(lt.length - tampilkan.length)})</button>` : ''}</section>`;
  return `${ringkas}${kondisi}<div class="dua-report">${perKat}${perBarang}${terlaris}${mati}</div>${rinci}`;
}
function daftarReport() {
  const k = St.rb.kond, l = saringReport().filter(p => p.tipe !== 'jasa' && (!k || (k === 'diam' ? p.tipe === 'barang' && p.stok > 0 && !p.terjual : kondisiBarang(p) === k)));
  return l.sort((a, b) => a.stok - b.stok || (a.nama < b.nama ? -1 : 1));
}
TabKasir.report = async () => {
  const s = st('rb', reportAwal()); reportKini = await Data.ambil('barang.report', { hari: Number(s.hari) }); st('kasir', { tab: 'report' });
  const kat = [...new Set(reportKini.daftar.map(p => p.kategori))]; if (s.kat && !kat.includes(s.kat)) s.kat = '';
  const saring = `<div class="flex flex-wrap items-center gap-gxs"><select data-isi="rb.kat" aria-label="Saring kategori" class="pil">${opsi([['', 'Semua kategori']].concat(kat.map(k => [k, k])), s.kat)}</select>${pil('rb.hari', [['7', 'Terjual 7 hari'], ['30', '30 hari'], ['90', '90 hari']], s.hari, 'toko')}</div>`;
  return halamanKasir('toko', 'Sisa stok, barang yang perlu diisi, dan barang yang laku.', `${lebar() ? '' : kotakCari('rb.q', 'Cari nama barang...')}${saring}<div id="isireport" class="flex flex-col gap-gmd">${isiReport()}</div>`, { judul: 'Report Barang', cari: ['rb.q', 'Cari nama barang atau kategori...'] });
};
Ubah.rb = (k, x) => { St.rb.n = 20; if (k === 'q') $('#isireport').innerHTML = isiReport(); else if (x.tagName === 'SELECT') tampil(true); };
Aksi.rbkondisi = async b => { St.rb.kond = b.dataset.v; St.rb.n = 20; await tampil(true); $('#rb-daftar').scrollIntoView({ block: 'start' }); };
Aksi.rbsemua = () => { St.rb.semua = !St.rb.semua; $('#isireport').innerHTML = isiReport(); };
Aksi.rblagi = () => { St.rb.n += 50; $('#isireport').innerHTML = isiReport(); };
Aksi.excelreport = () => {
  const P = milik(), l = daftarReport(), r = reportKini; if (!l.length) throw new Error('Tidak ada barang untuk diunduh.');
  Ekspor.unduh(Ekspor.xlsx([{ nama: 'Report Barang', kolom: [['Barang', 32], ['Kategori', 16], ['Sisa', 10], ['Satuan', 10], ['Stok Minimum', 14], ['Kondisi', 12], [`Terjual ${r.hari} hari`, 16], ['Cukup untuk', 20]].concat(P ? [['Nilai Modal', 16]] : []), baris: l.map(p => [p.nama, p.kategori, p.stok, p.satuan, p.minimum, KONDISI[kondisiBarang(p)][0], p.terjual, cukupTeks(p)].concat(P ? [p.nilai] : [])) }]), `Report Barang ${r.sampai}.xlsx`, XLSX);
};
