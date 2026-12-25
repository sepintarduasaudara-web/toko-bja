/* TOKO BJA - Akun CV: Transaksi Manual, SIPLAH, dan grafik pendapatan. Terpisah dari kas dan laba toko. */
'use strict';
const KOLOM_CV = [
  { k: 'nomorPesanan', judul: 'Nomor Pesanan', lebar: 24, wajib: 1, nama: ['No Pesanan', 'No. Pesanan', 'Nomor Order'], ket: 'Nomor yang sudah ada akan diperbarui, jadi berkas yang sama aman diunggah lagi.' },
  { k: 'namaSekolah', judul: 'Nama Sekolah', lebar: 30, wajib: 1, nama: ['Sekolah', 'Satuan Pendidikan'], ket: 'Nama sekolah pemesan.' },
  { k: 'kotaTujuan', judul: 'Kota Tujuan', lebar: 18, nama: ['Kota', 'Kabupaten/Kota'], ket: 'Kota atau kabupaten sekolah.' },
  { k: 'jumlah', judul: 'Jumlah', lebar: 10, jenis: 'angka', pecahan: 1, nama: ['Qty', 'Jumlah Barang'], ket: 'Jumlah barang dalam pesanan.' },
  { k: 'nilaiPesanan', judul: 'Nilai Pesanan', lebar: 17, jenis: 'angka', uang: 1, nama: ['Total Pesanan'], ket: 'Nilai pesanan dalam rupiah.' },
  { k: 'jumlahDibayarkan', judul: 'Jumlah Dibayarkan', lebar: 18, jenis: 'angka', uang: 1, nama: ['Dibayarkan'], ket: 'Uang yang dibayarkan sekolah.' },
  { k: 'ppn', judul: 'PPN', lebar: 14, jenis: 'angka', uang: 1, potongan: 1, ket: 'Potongan PPN.' },
  { k: 'pph22', judul: 'PPH 22', lebar: 14, jenis: 'angka', uang: 1, potongan: 1, nama: ['PPH', 'PPH Pasal 22'], ket: 'Potongan PPH 22.' },
  { k: 'biayaAdmin', judul: 'Biaya Admin', lebar: 14, jenis: 'angka', uang: 1, potongan: 1, nama: ['Admin', 'Biaya Layanan'], ket: 'Potongan biaya admin.' },
  { k: 'uangDiterima', judul: 'Uang yang diterima Penyedia', lebar: 27, jenis: 'angka', uang: 1, wajib: 1, nama: ['Uang Diterima', 'Uang Diterima Penyedia', 'Uang yang Diterima'], ket: 'Uang bersih yang masuk ke CV. Angka ini yang dihitung sebagai pendapatan. Isi 0 bila dananya belum cair.' },
  { k: 'pembayarPajak', judul: 'Pembayar Pajak', lebar: 16, ket: 'Siapa yang menyetor pajak.' },
  { k: 'statusPesanan', judul: 'Status', lebar: 16, nama: ['Status Pesanan'], ket: 'Status pesanan, bebas diisi.' },
  { k: 'tanggalPenerusan', judul: 'Tanggal Penerusan Dana', lebar: 23, jenis: 'tanggal', nama: ['Tanggal Penerusan', 'Tgl Penerusan Dana', 'Tanggal Cair'], ket: 'Tanggal dana masuk ke CV, hari/bulan/tahun. Kosongkan bila belum cair.' },
  { k: 'nomorInvoice', judul: 'Nomor Invoice', lebar: 22, nama: ['No Invoice', 'Invoice'], ket: 'Nomor invoice.' },
  { k: 'sumberDana', judul: 'Sumber Dana', lebar: 16, nama: ['Dana'], ket: 'Misalnya BOS Reguler.' },
  { k: 'persenPajakBadan', judul: 'Pajak Badan (%)', lebar: 16, jenis: 'angka', pecahan: 1, persen: 1, nama: ['Persen Pajak Badan', 'Pajak Badan'], ket: 'Persen dari Nilai Pesanan. Tulis angkanya saja, misalnya 0,5. Rupiahnya dihitung aplikasi. Kosongkan bila tidak berubah.' }
];
/* Tampil di tabel dan Excel data, tetapi tidak diisi: hasil hitungan server */
const LIHAT_CV = KOLOM_CV.concat({ k: 'pajakBadan', judul: 'Pajak Badan', lebar: 16, jenis: 'angka', uang: 1 });
const hitungBadan = (nilai, persen) => Math.round(nilai * persen / 100);
const CONTOH_CV = ['INV-2026-000123', 'SDN 1 Contoh', 'Kota Contoh', '10', '1000000', '1000000', '99099', '13514', '10000', '877387', 'Penyedia', 'Selesai', '25/12/2026', 'INV/2026/12/001', 'BOS Reguler', '0,5'];
const SUB_CV = { manual: 'Transaksi Manual', siplah: 'SIPLAH' };
let cvKini = [], nomorKini = {}; // nomorKini: usulan nomor pesanan dan invoice dari server
const NOMOR_CV = ['nomorPesanan', 'nomorInvoice'];
const TAB_CV = { cv: 'manual', cvsiplah: 'siplah', cvgrafik: 'laporan' };
const cvAwal = () => ({ tab: 'manual', q: '', tahun: '', dana: '', thn: B.hariIni.slice(0, 4), batas: 50 });
const cairCv = x => !!x.tanggalPenerusan, batalCv = x => /batal|tolak/i.test(x.statusPesanan);
const tahunCv = () => [...new Set(cvKini.map(x => x.tanggalPenerusan.slice(0, 4)).concat(B.hariIni.slice(0, 4)))].filter(Boolean).sort().reverse();
function saringCv() {
  const s = St.cv, q = s.q.trim().toLowerCase();
  return cvKini.filter(x => x.sumber === s.tab && (!s.tahun || !cairCv(x) || x.tanggalPenerusan.startsWith(s.tahun)) && (!s.dana || (s.dana === 'cair') === cairCv(x)) && (!q || [x.nomorPesanan, x.namaSekolah, x.kotaTujuan, x.nomorInvoice, x.statusPesanan, x.sumberDana].join(' ').toLowerCase().includes(q)));
}
const jumlahCv = (l, k) => l.reduce((a, x) => a + x[k], 0);
const nilaiCv = (x, k) => k.uang ? rp(x[k.k]) : k.persen ? jml(x[k.k]) + '%' : k.jenis === 'angka' ? jml(x[k.k]) : k.jenis === 'tanggal' ? (x[k.k] ? tglSedang(x[k.k]) : 'Belum cair') : x[k.k] || '–';
function isiCv() {
  const s = St.cv, l = saringCv(), p = l.slice(0, s.batas);
  if (!l.length) return cvKini.some(x => x.sumber === s.tab) ? kosong('Tidak ada yang cocok', 'Ubah pencarian atau saringannya.') : kosong(s.tab === 'manual' ? 'Belum ada transaksi manual' : 'Belum ada transaksi SIPLAH', s.tab === 'manual' ? 'Isi formulir Transaksi Manual, atau unduh template lalu unggah Excel-nya.' : 'Unduh template lalu unggah Excel-nya, atau tekan Tambah.');
  const lagi = l.length > p.length ? `<div class="flex justify-center"><button type="button" class="tombol" data-aksi="cvlagi">Tampilkan lebih banyak (${jml(l.length - p.length)})</button></div>` : '';
  if (!lebar()) return p.map(x => `<button type="button" data-aksi="bukacv" data-id="${esc(x.id)}" class="${KARTU} p-gmd flex flex-col gap-gsm text-left w-full"><span class="flex items-start justify-between gap-gsm w-full"><span class="min-w-0"><span class="block font-headline text-title-md text-on-surface break-words">${esc(x.namaSekolah)}</span><span class="block font-mono text-label-sm text-on-surface-variant break-words">${esc(x.nomorPesanan)}</span></span>${cairCv(x) ? lencana('Cair ' + tglPendek(x.tanggalPenerusan), 'hijau') : lencana('Belum cair', 'oranye')}</span><span class="flex items-end justify-between gap-gsm w-full pt-gxs border-t border-outline-variant"><span class="font-body text-label-sm text-on-surface-variant min-w-0 break-words">Nilai ${rp(x.nilaiPesanan)}<br>${esc([x.kotaTujuan, x.statusPesanan].filter(Boolean).join(' • '))}</span><span class="font-headline text-title-lg tabular-nums text-on-surface">${rp(x.uangDiterima)}</span></span></button>`).join('') + lagi;
  return `<div class="${KARTU} gulir tabel-cv" tabindex="0" role="region" aria-label="Tabel ${SUB_CV[s.tab]}, geser ke samping untuk melihat semua kolom"><table><thead><tr><th>No</th>${LIHAT_CV.map(k => `<th class="${k.jenis === 'angka' ? 'ka' : ''}">${k.judul}</th>`).join('')}</tr></thead><tbody>${p.map((x, i) => `<tr data-aksi="bukacv" data-id="${esc(x.id)}" tabindex="0"><td>${i + 1}</td>${LIHAT_CV.map(k => `<td class="${k.jenis === 'angka' ? 'ka' : ''}${k.jenis === 'tanggal' && !x[k.k] ? ' text-warning' : ''}">${esc(nilaiCv(x, k))}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><td></td>${LIHAT_CV.map((k, i) => `<td class="${k.jenis === 'angka' ? 'ka' : ''}">${i === 0 ? `Total ${jml(l.length)} pesanan` : k.uang ? rp(jumlahCv(l, k.k)) : k.persen ? '' : k.jenis === 'angka' ? jml(jumlahCv(l, k.k)) : ''}</td>`).join('')}</tr></tfoot></table></div>${lagi}`;
}
const kartuCv = () => { const l = saringCv(), belum = l.filter(x => !cairCv(x) && !batalCv(x)); return kartuLaporan('bg-kartu border border-outline-variant', 'Pesanan', jml(l.length), 'Sesuai saringan', '', 'text-on-surface-variant') + kartuLaporan('bg-kartu border border-outline-variant', 'Nilai Pesanan', rp(jumlahCv(l, 'nilaiPesanan')), 'Sebelum potongan', '', 'text-on-surface-variant') + kartuLaporan('bg-success-container text-on-success-container', 'Uang Diterima', rp(jumlahCv(l.filter(cairCv), 'uangDiterima')), 'Dana yang sudah cair') + kartuLaporan('bg-warning-container text-on-warning-container', 'Belum Cair', rp(jumlahCv(belum, 'nilaiPesanan')), jml(belum.length) + ' pesanan, nilai pesanan'); };
const TOMBOL_UTAMA = 'min-h-[44px] px-gmd rounded-md bg-primary text-on-primary font-headline text-label-md inline-flex items-center gap-gxs shrink-0 hover:opacity-95';
/* Kepala khusus Akun CV: tanpa pencarian, lonceng, atau tautan milik ATM dan Toko */
const kepalaCv = cari => `<header class="flex items-center justify-between gap-gmd">${cari ? kotakCari(...cari) : '<p class="font-headline text-title-md">Akun CV</p>'}<div class="flex items-center gap-gmd shrink-0"><a href="#/cvprofil" class="flex items-center gap-gsm shrink-0">${foto(B.me.nama)}<span class="leading-tight"><span class="block font-headline text-label-lg text-on-surface">${esc(B.me.nama)}</span><span class="block font-body text-label-sm text-on-surface-variant">Akun CV</span></span></a>${tombolKeluar()}</div></header>`;
const halCv = (id, ket, isi, o = {}) => lebar() ? meja({ kepala: kepalaCv(o.cari), isi: judulMeja(labelHal(id), ket, o.tombol || '') + isi, kanan: o.kanan, bawah: o.bawah }) : hp({ kepala: judulHp(labelHal(id), '', o.tombol || ''), atas: '', isi: isi + (o.kanan || ''), kaki: o.bawah });
async function daftarHalCv(id) {
  const s = st('cv', cvAwal()), desk = lebar(), tab = TAB_CV[id]; if (s.tab !== tab) { s.tab = tab; s.q = ''; s.batas = 50; }
  const [l, no] = await Promise.all([Data.ambil('cv.list'), tab === 'manual' ? Data.ambil('cv.nomor') : nomorKini]); cvKini = l; nomorKini = no; if (tab === 'manual') muatSaranSekolah(); if (tab === 'laporan') return halCv(id, 'Dana yang sudah cair dari SIPLAH dan Transaksi Manual.', laporanCv());
  const manual = tab === 'manual', alat = `<div class="flex flex-wrap items-center justify-between gap-gsm"><div class="flex flex-wrap gap-gsm"><select data-isi="cv.tahun" aria-label="Tahun dana cair" class="pil">${opsi([['', 'Semua tahun']].concat(tahunCv().map(t => [t, 'Tahun ' + t])), s.tahun)}</select><select data-isi="cv.dana" aria-label="Status dana" class="pil">${opsi([['', 'Semua dana'], ['cair', 'Sudah cair'], ['belum', 'Belum cair']], s.dana)}</select></div><div class="flex flex-wrap gap-gsm alat"><button type="button" class="tombol" data-aksi="templatecv">${ms('table_view', 'text-title-md')}Unduh Template</button>${tombolImpor('cv')}<button type="button" class="tombol" data-aksi="excelcv">${ms('table_view', 'text-title-md')}Unduh Data</button></div></div>`;
  const form = !manual ? '' : desk ? `<section class="${KARTU} p-glg flex flex-col gap-gmd"><div><h2 class="font-headline text-title-lg text-on-surface">Formulir Transaksi Manual</h2><p class="font-body text-label-md text-on-surface-variant">Isi lalu simpan. Transaksinya langsung muncul di daftar bawah.</p></div>${isiFormCv(null, 'manual', true)}</section>` : `<button type="button" class="utama" data-aksi="tambahcv">${ms('edit_note')}Isi Transaksi Manual</button>`;
  const tombol = manual ? '' : `<button type="button" data-aksi="tambahcv" class="${TOMBOL_UTAMA}">${ms('add', 'text-title-md')}<span>${desk ? 'Tambah SIPLAH' : 'Tambah'}</span></button>`;
  return halCv(id, manual ? 'Penjualan ke sekolah di luar SIPLAH.' : 'Penjualan ke sekolah lewat SIPLAH. Unggah Excel-nya, atau tambah satu per satu.', `${desk ? '' : kotakCari('cv.q', 'Cari sekolah, nomor pesanan...')}${form}<section aria-label="Ringkasan" id="kartucv" class="angka4 grid ${desk ? 'grid-cols-4 gap-gmd' : 'grid-cols-2 gap-gsm'} items-stretch">${kartuCv()}</section>${alat}<section id="daftarcv" class="flex flex-col gap-gsm">${isiCv()}</section>`, { cari: ['cv.q', 'Cari sekolah, nomor pesanan, atau invoice...'], tombol });
}
['cv', 'cvsiplah', 'cvgrafik'].forEach(id => { Halaman[id] = () => daftarHalCv(id); });
/* Hanya daftar yang digambar ulang, supaya formulir yang sedang diisi tidak hilang */
const segarDaftarCv = () => { const d = $('#daftarcv'); if (d) { d.innerHTML = isiCv(); $('#kartucv').innerHTML = kartuCv(); } };
Ubah.cv = k => { St.cv.batas = 50; if (k === 'thn') tampil(true); else segarDaftarCv(); };
Aksi.cvlagi = () => { St.cv.batas += 100; segarDaftarCv(); };

/* ---------- Formulir: di halaman (komputer) atau dialog (HP, dan saat mengubah) ---------- */
const SARAN_CV = { statusPesanan: ['Selesai', 'Diproses', 'Dibatalkan'], pembayarPajak: ['Penyedia', 'Sekolah'], sumberDana: ['BOS Reguler'], namaSekolah: [], kotaTujuan: [] };
/* Nama sekolah dari Data Sekolah ikut menjadi pilihan, tanpa membuat halamannya menunggu */
const muatSaranSekolah = () => Data.ambil('cv.sekolah').then(r => { SekolahCv = r.daftar; SARAN_CV.namaSekolah = r.daftar.map(s => s.namaSekolah); const d = $('#sh-namaSekolah'); if (d) d.innerHTML = opsiSaran('namaSekolah'); }, () => { });
const opsiSaran = k => [...new Set(SARAN_CV[k].concat(cvKini.map(y => y[k])))].filter(Boolean).slice(0, 200).map(t => `<option value="${esc(t)}">`).join('');
let SekolahCv = [];
const medan = (n, l, v, atr = '', ket = '') => `<label class="isian flex flex-col gap-gxs"><span class="${LBL}">${l}</span><input name="${n}" value="${esc(v ?? '')}" ${atr} autocomplete="off">${ket ? `<span class="font-body text-label-sm text-on-surface-variant">${ket}</span>` : ''}</label>`;
const koma = n => n ? String(n).replace('.', ',') : '';
/* Persen terakhir yang dipakai menjadi isian awal, karena biasanya sama untuk semua pesanan */
const persenAkhir = () => { const l = cvKini.filter(x => x.persenPajakBadan).sort((a, b) => a.input < b.input ? 1 : -1)[0]; return l ? koma(l.persenPajakBadan) : ''; };
function isiFormCv(x, sumber, dalam) {
  const v = x || { ...(sumber === 'manual' ? nomorKini : {}), ...(dalam && St.cvDraf || { persenPajakBadan: persenAkhir() }) }, teks = !x && dalam && St.cvDraf, awal = dalam ? 'sh-' : 'sd-';
  const satu = k => {
    const n = v[k.k], wajib = k.k === 'namaSekolah' || k.k === 'nomorPesanan' && sumber === 'siplah';
    if (k.k === 'persenPajakBadan') return medan(k.k, 'Pajak Badan (%)', teks || !x ? n : koma(n), 'inputmode="decimal" placeholder="Contoh 0,5"', `<span data-badan>${teksBadan(ang(v.nilaiPesanan), teks || !x ? n : koma(n))}</span>`);
    if (k.uang) return medan(k.k, k.judul, teks ? n : rib(n), 'data-rp inputmode="numeric" placeholder="0"') + (k.k === 'uangDiterima' ? '<button type="button" class="tombol" data-aksi="hitungcv">Hitung otomatis</button>' : '');
    if (k.jenis === 'tanggal') return medan(k.k, k.judul, n, 'type="date"', 'Kosongkan bila dananya belum cair.');
    if (k.jenis === 'angka') return medan(k.k, k.judul, teks ? n : koma(n), 'inputmode="decimal" placeholder="0"');
    return medan(k.k, k.judul + (wajib ? ' *' : ''), n, `maxlength="${k.k === 'namaSekolah' ? 120 : 60}"${wajib ? ' required' : ''}${NOMOR_CV.includes(k.k) && sumber === 'manual' ? ' placeholder="Kosong = dibuat otomatis"' : ''}${SARAN_CV[k.k] ? ` list="${awal + k.k}"` : ''}`, NOMOR_CV.includes(k.k) && sumber === 'manual' && !x ? 'Dibuat otomatis, boleh diganti.' : '') + (SARAN_CV[k.k] ? `<datalist id="${awal + k.k}">${opsiSaran(k.k)}</datalist>` : '');
  };
  return `<form data-form="cv"${dalam ? ' data-dalam' : ''} class="flex flex-col gap-gmd">${dalam ? '' : `<h2>${x ? 'Ubah' : 'Tambah'} ${SUB_CV[sumber]}</h2>`}<input type="hidden" name="id" value="${esc(x ? x.id : '')}"><input type="hidden" name="sumber" value="${sumber}"><div class="kisi-form renggang">${KOLOM_CV.map(k => `<div class="flex flex-col gap-gxs">${satu(k)}</div>`).join('')}</div><p class="salah" role="alert"></p>${dalam ? `<div class="flex flex-wrap gap-gsm"><button class="utama ringkas">${ms('save', 'text-title-md')}Simpan Transaksi</button><button type="button" class="tombol" data-aksi="kosongkancv">Kosongkan</button></div>` : `<button class="utama">Simpan</button>${x ? `<button type="button" class="tombol" data-aksi="dokumencv" data-id="${esc(x.id)}">${ms('folder', 'text-title-md')}Dokumen Pesanan</button>` : ''}<button type="button" class="tombol" data-aksi="tutupdialog">Batal</button>${x ? `<button type="button" class="tombol merah" data-aksi="hapuscv" data-id="${esc(x.id)}">Hapus Transaksi</button>` : ''}`}</form>`;
}
/* Rupiah Pajak Badan ikut berubah saat persen atau Nilai Pesanan diketik */
function teksBadan(nilai, persen) {
  let p = 0; try { p = des(persen); } catch (g) { return 'Tulis angkanya saja, misalnya 0,5.'; }
  return p > 100 ? 'Paling besar 100%.' : `Pajak Badan <b class="text-on-surface">${rp(hitungBadan(nilai, p))}</b> dari Nilai Pesanan`;
}
document.addEventListener('input', e => { const f = e.target.closest && e.target.closest('form[data-form=cv]'); if (!f) return; $('[data-badan]', f).innerHTML = teksBadan(ang(f.elements.nilaiPesanan.value), f.elements.persenPajakBadan.value); 
  /* Kota terisi sendiri bila sekolahnya sudah dikenal */
  if (e.target.name === 'namaSekolah' && !f.elements.kotaTujuan.value) { const n = e.target.value.trim().toLowerCase(), s = SekolahCv.concat(cvKini).find(y => y.kotaTujuan && y.namaSekolah.toLowerCase() === n); if (s) f.elements.kotaTujuan.value = s.kotaTujuan; }
  if ('dalam' in f.dataset) { St.cvDraf = Object.fromEntries(new FormData(f)); NOMOR_CV.forEach(k => { if (St.cvDraf[k] === nomorKini[k]) delete St.cvDraf[k]; }); }
});
function formCv(x) { const d = dialog(isiFormCv(x, x ? x.sumber : St.cv.tab)); d.classList.add('lebar-dialog'); }
Aksi.tambahcv = () => formCv();
Aksi.kosongkancv = () => { St.cvDraf = null; tampil(true); };
Aksi.dokumencv = b => { tutupForm(b); if (!St.cvdok || St.cvdok.id !== b.dataset.id) St.cvdok = { id: b.dataset.id }; if (location.hash === '#/cvdokumen') tampil(); else location.hash = '#/cvdokumen'; };
Aksi.bukacv = b => { const x = cvKini.find(y => y.id === b.dataset.id); if (x) formCv(x); };
Aksi.hitungcv = b => { const e = b.form.elements, n = k => ang(e[k].value), v = n('jumlahDibayarkan') - n('ppn') - n('pph22') - n('biayaAdmin'); if (v < 0) throw new Error('Potongan lebih besar dari jumlah dibayarkan.'); e.uangDiterima.value = rib(v); b.form.dataset.kotor = 1; e.uangDiterima.dispatchEvent(new Event('input', { bubbles: true })); };
function selesaiCv(r) { setelahSimpan(r); Data.isi('cv.list', undefined, r.daftar); if (r.nomor) Data.isi('cv.nomor', undefined, r.nomor); return r; }
Form.cv = async (d, f) => { const p = { ...d, jumlah: des(d.jumlah) }; KOLOM_CV.filter(k => k.uang).forEach(k => { p[k.k] = ang(d[k.k]); }); p.persenPajakBadan = des(d.persenPajakBadan);
  /* Nomor usulan yang tidak diubah dikosongkan, supaya server memberi nomor terbaru dan tidak bentrok */
  if (!d.id && d.sumber === 'manual') NOMOR_CV.forEach(k => { if (p[k] === nomorKini[k]) p[k] = ''; });
  const r = selesaiCv(await API.panggil('cv.simpan', p)), x = r.daftar.find(y => y.id === r.id); tutupForm(f); if ('dalam' in f.dataset) St.cvDraf = null; tampil(true); toast(!d.id && x && d.sumber === 'manual' ? `Tersimpan: ${x.nomorPesanan}, ${x.nomorInvoice}` : 'Transaksi CV tersimpan'); };
Aksi.hapuscv = async b => { if (!b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = 'Yakin hapus? Tekan sekali lagi'; return; } selesaiCv(await API.panggil('cv.hapus', { id: b.dataset.id })); tutupForm(b); tampil(true); toast('Transaksi dihapus'); };

/* ---------- Excel ---------- */
Impor.jenis.cv = {
  kolom: KOLOM_CV, kunci: 'nomorPesanan', pesan: 'Nomor Pesanan yang sudah ada akan diperbarui, tidak dicatat dua kali.',
  periksa(b) {
    b.baru = !cvKini.some(x => x.sumber === St.cv.tab && x.nomorPesanan.toLowerCase() === b.nomorPesanan.toLowerCase());
    if (!b.nomorPesanan) b.galat.push('Nomor Pesanan kosong'); if (!b.namaSekolah) b.galat.push('Nama Sekolah kosong');
    if (b.persenPajakBadan > 100) b.galat.push('Pajak Badan (%) paling besar 100'); if (b.persenPajakBadan > 0 && b.persenPajakBadan < .05) b.galat.push('Pajak Badan (%) ditulis angkanya saja, misalnya 0,5, tanpa format persen');
    if (b.tanggalPenerusan && !b.uangDiterima) b.galat.push('Uang yang diterima Penyedia kosong, padahal tanggal penerusan dana sudah diisi');
  },
  lihat: [['Nomor Pesanan', b => b.nomorPesanan], ['Nama Sekolah', b => b.namaSekolah], ['Uang diterima', b => rp(b.uangDiterima || 0), 'ka'], ['Dana cair', b => b.tanggalPenerusan ? tglSedang(b.tanggalPenerusan) : 'Belum']],
  async kirim(baris) { return selesaiCv(await API.panggil('cv.impor', { sumber: St.cv.tab, baris: baris.map(b => { KOLOM_CV.forEach(k => { if (k.jenis === 'angka' && !k.persen && b[k.k] === '') b[k.k] = 0; }); return b; }) })); }
};
Aksi.templatecv = () => Impor.template(SUB_CV[St.cv.tab], KOLOM_CV, CONTOH_CV);
const lembarCv = (l, nama) => ({ nama, kolom: LIHAT_CV.map(k => [k.judul, k.lebar]), baris: l.map(x => LIHAT_CV.map(k => k.jenis === 'tanggal' && x[k.k] ? x[k.k].split('-').reverse().join('/') : x[k.k])) });
Aksi.excelcv = () => Ekspor.unduh(Ekspor.xlsx([lembarCv(saringCv(), SUB_CV[St.cv.tab])]), `${SUB_CV[St.cv.tab]} ${B.hariIni}.xlsx`, XLSX);

/* ---------- Grafik pendapatan: batang bertumpuk per bulan ---------- */
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function bulanCv(thn) {
  const o = BLN.map((b, i) => ({ label: b, judul: new Date(2000, i, 1).toLocaleDateString('id-ID', { month: 'long' }) + ' ' + thn, n: 0, manual: 0, siplah: 0, nilai: 0, pajak: 0, admin: 0, badan: 0 }));
  cvKini.filter(x => x.tanggalPenerusan.startsWith(thn + '-')).forEach(x => { const b = o[Number(x.tanggalPenerusan.slice(5, 7)) - 1]; b.n++; b[x.sumber] += x.uangDiterima; b.nilai += x.nilaiPesanan; b.pajak += x.ppn + x.pph22; b.admin += x.biayaAdmin; b.badan += x.pajakBadan; });
  return o;
}
let batangKini = [];
function grafikCv(k) {
  const desk = lebar(), L = desk ? Math.max(700, innerWidth - 320) : 360, T = desk ? 320 : 230, x0 = desk ? 64 : 46, x1 = L - 6, y0 = 22, y1 = T - 26, tk = skala(0, Math.max(...k.map(x => x.manual + x.siplah))), hi = tk[tk.length - 1], jarak = (x1 - x0) / 12, w = Math.min(desk ? 40 : 24, jarak * .62), Y = v => y1 - v / hi * (y1 - y0), puncak = k.reduce((a, x, i) => x.manual + x.siplah > k[a].manual + k[a].siplah ? i : a, 0); batangKini = k;
  const kotak = (x, atas, bawah, kls, bulat) => { const t = bawah - atas; if (t <= 0) return ''; const r = bulat ? Math.min(4, t, w / 2) : 0; return `<path class="${kls}" d="M${x} ${bawah}V${atas + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${bawah}z"/>`; };
  return `<div class="grafik-cv"><svg viewBox="0 0 ${L} ${T}" role="img" aria-label="Grafik batang pendapatan CV per bulan. Angkanya ada di tabel di bawah grafik.">${tk.map(v => `<line class="kisi-g${v ? '' : ' nol'}" x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${x0 - 8}" y="${Y(v) + 4}" text-anchor="end">${singkat(v)}</text>`).join('')}${k.map((x, i) => { const a = x0 + jarak * i + (jarak - w) / 2, t = x.manual + x.siplah, ys = Y(x.siplah), sela = x.manual && x.siplah ? 2 : 0; return `<g class="kolom" data-i="${i}" tabindex="0" role="img" aria-label="${esc(x.judul)}: SIPLAH ${rp(x.siplah)}, Transaksi Manual ${rp(x.manual)}"><rect class="kena" x="${x0 + jarak * i}" y="${y0 - 14}" width="${jarak}" height="${T - y0 + 14}"/>${kotak(a, ys, y1, 'b-siplah', !x.manual)}${kotak(a, Y(t), ys - sela, 'b-manual', true)}${i === puncak && t ? `<text class="nilai" x="${a + w / 2}" y="${Y(t) - 6}" text-anchor="middle">${singkat(t)}</text>` : ''}<text x="${a + w / 2}" y="${T - 8}" text-anchor="middle">${desk ? x.label : x.label[0]}</text></g>`; }).join('')}</svg><div class="tip" hidden></div></div>`;
}
function tipCv(g) {
  document.querySelectorAll('.grafik-cv').forEach(el => {
    const tip = $('.tip', el); el.querySelectorAll('.kolom').forEach(x => x.classList.toggle('pilih', x === g)); if (!g || !el.contains(g)) { tip.hidden = true; return; }
    const x = batangKini[g.dataset.i]; tip.innerHTML = `<small>${esc(x.judul)}</small><b>${rp(x.siplah + x.manual)}</b><span><i class="titik cv-a"></i>SIPLAH <b>${rp(x.siplah)}</b></span><span><i class="titik cv-b"></i>Transaksi Manual <b>${rp(x.manual)}</b></span>`; tip.hidden = false;
    const r = el.getBoundingClientRect(), k = $('.kena', g).getBoundingClientRect(), c = k.left - r.left + k.width / 2; tip.style.left = Math.max(0, Math.min(r.width - tip.offsetWidth, c > r.width / 2 ? c - tip.offsetWidth - 16 : c + 16)) + 'px';
  });
}
const kolomDari = e => e.target.closest ? e.target.closest('.kolom') : null;
document.addEventListener('pointerover', e => { if (batangKini.length) tipCv(kolomDari(e)); });
document.addEventListener('pointerdown', e => { if (batangKini.length) tipCv(kolomDari(e)); });
document.addEventListener('focusin', e => { const g = kolomDari(e); if (g) tipCv(g); });
document.addEventListener('focusout', e => { if (kolomDari(e)) tipCv(null); });
const BARIS_CV = [['Bulan', x => x.judul], ['Pesanan', x => jml(x.n)], ['Nilai Pesanan', x => rp(x.nilai)], ['PPN + PPH 22', x => rp(x.pajak)], ['Biaya Admin', x => rp(x.admin)], ['SIPLAH', x => rp(x.siplah)], ['Transaksi Manual', x => rp(x.manual)], ['Pendapatan', x => rp(x.siplah + x.manual)], ['Pajak Badan', x => rp(x.badan)], ['Setelah Pajak Badan', x => rp(x.siplah + x.manual - x.badan)]];
const totalCv = k => k.reduce((a, x) => { ['n', 'manual', 'siplah', 'nilai', 'pajak', 'admin', 'badan'].forEach(f => { a[f] += x[f]; }); return a; }, { judul: 'Total', n: 0, manual: 0, siplah: 0, nilai: 0, pajak: 0, admin: 0, badan: 0 });
function laporanCv() {
  const s = St.cv, k = bulanCv(s.thn), T = totalCv(k), semua = T.manual + T.siplah, belum = cvKini.filter(x => !cairCv(x) && !batalCv(x)), desk = lebar(), sekolah = {};
  cvKini.filter(x => x.tanggalPenerusan.startsWith(s.thn + '-')).forEach(x => { const o = sekolah[x.namaSekolah] = sekolah[x.namaSekolah] || { n: 0, v: 0 }; o.n++; o.v += x.uangDiterima; });
  const top = Object.entries(sekolah).sort((a, b) => b[1].v - a[1].v).slice(0, 5), persen = v => semua ? Math.round(v / semua * 100) + '% dari pendapatan' : 'Belum ada';
  return `<div class="flex flex-wrap items-center justify-between gap-gsm"><select data-isi="cv.thn" aria-label="Tahun laporan" class="pil">${opsi(tahunCv().map(t => [t, 'Tahun ' + t]), s.thn)}</select><button type="button" class="tombol" data-aksi="excellapcv">${ms('table_view', 'text-title-md')}Unduh Excel</button></div>
<section aria-label="Ringkasan pendapatan CV" class="angka4 grid ${desk ? 'grid-cols-4 gap-gmd' : 'grid-cols-2 gap-gsm'} items-stretch">${kartuLaporan('bg-success-container text-on-success-container', 'Pendapatan CV ' + esc(s.thn), rp(semua), jml(T.n) + ' pesanan cair')}${kartuLaporan('bg-secondary text-on-secondary', 'SIPLAH', rp(T.siplah), persen(T.siplah), '', 'opacity-90')}${kartuLaporan('bg-tertiary text-on-tertiary', 'Transaksi Manual', rp(T.manual), persen(T.manual), '', 'opacity-90')}${kartuLaporan('bg-warning-container text-on-warning-container', 'Belum Cair', rp(jumlahCv(belum, 'nilaiPesanan')), jml(belum.length) + ' pesanan, nilai pesanan')}</section>
<section class="${KARTU} p-gmd flex flex-col gap-gmd"><div class="flex flex-wrap items-center justify-between gap-gsm"><div><h2 class="font-headline text-title-lg text-on-surface">Pendapatan per Bulan</h2><p class="font-body text-label-md text-on-surface-variant">Uang yang diterima Penyedia, menurut Tanggal Penerusan Dana.</p></div><div class="kunci flex items-center gap-gmd font-body text-label-md"><span class="inline-flex items-center gap-gxs"><i class="titik cv-a"></i>SIPLAH</span><span class="inline-flex items-center gap-gxs"><i class="titik cv-b"></i>Transaksi Manual</span></div></div>${semua ? grafikCv(k) : `<p class="redup">Belum ada dana yang cair di tahun ${esc(s.thn)}.</p>`}</section>
<section class="${KARTU} p-gmd flex flex-col gap-gsm"><h2 class="font-headline text-title-md text-on-surface">Rincian per Bulan</h2><div class="gulir"><table class="lap-cv"><thead><tr>${BARIS_CV.map((c, i) => `<th class="${i ? 'ka' : ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${k.filter(x => x.n).map(x => `<tr>${BARIS_CV.map((c, i) => `<td class="${i ? 'ka' : ''}">${esc(c[1](x))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${BARIS_CV.length}">Belum ada data.</td></tr>`}</tbody><tfoot><tr>${BARIS_CV.map((c, i) => `<td class="${i ? 'ka' : ''}">${esc(c[1](T))}</td>`).join('')}</tr></tfoot></table></div></section>
${top.length ? kartuRinci('Sekolah dengan Pendapatan Terbesar', top.map(([n, o]) => barisTeks(esc(n), rp(o.v), jml(o.n) + ' pesanan')).join('')) : ''}`;
}
Aksi.excellapcv = () => {
  const t = St.cv.thn, k = bulanCv(t), l = s => cvKini.filter(x => x.sumber === s && x.tanggalPenerusan.startsWith(t + '-'));
  Ekspor.unduh(Ekspor.xlsx([{ nama: 'Per Bulan', kolom: BARIS_CV.map((c, i) => [c[0], i ? 18 : 20]), baris: k.concat(totalCv(k)).map(x => [x.judul, x.n, x.nilai, x.pajak, x.admin, x.siplah, x.manual, x.siplah + x.manual, x.badan, x.siplah + x.manual - x.badan]) }, lembarCv(l('siplah'), 'SIPLAH'), lembarCv(l('manual'), 'Transaksi Manual')]), `Pendapatan CV ${t}.xlsx`, XLSX);
};
