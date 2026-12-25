/* TOKO BJA - Backup & Migrasi: periksa, backup, pindah database, dan grafik kemampuan Supabase (hanya Pemilik) */
'use strict';
/* Batas resmi paket gratis Supabase dan Google Sheets, dicek 25 Desember 2026 */
const BATAS_DB = 500 * 1024 * 1024, BATAS_SEL = 1e7;
const NAMA_TABEL = { Transaksi_ATM: 'Transaksi ATM', Pindah_Saldo: 'Pindah saldo', Tarif_Admin: 'Tarif admin', Produk_Layanan: 'Produk', Foto_Produk: 'Foto produk', Penjualan: 'Penjualan', Penjualan_Detail: 'Rincian penjualan', Pesanan_Cetak: 'Pesanan cetak', Pembayaran_Pesanan: 'Pembayaran pesanan', Pembayaran_Jual: 'Pembayaran penjualan', Mutasi_Stok: 'Catatan stok', Akun: 'Akun', Mutasi_Akun: 'Catatan saldo akun', Pengeluaran: 'Pengeluaran', Tutup_Kasir: 'Tutup kasir', Pengajuan_Batal: 'Pengajuan batal', Transaksi_CV: 'Transaksi CV', Dokumen_CV: 'Dokumen CV', Sekolah_CV: 'Data sekolah', File_Masuk: 'File masuk', Pengguna: 'Pengguna', Pengaturan: 'Pengaturan', Log_Aktivitas: 'Log aktivitas' };
const desimal = (n, d = 1) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: d });
const ukuranTeks = b => b < 1024 * 1024 ? `${desimal(b / 1024, b < 10240 ? 1 : 0)} KB` : b < 1024 ** 3 ? `${desimal(b / 1024 / 1024)} MB` : `${desimal(b / 1024 ** 3)} GB`;
const persenTeks = p => p <= 0 ? '0%' : p < .1 ? 'Kurang dari 0,1%' : desimal(p) + '%';
const waktuTeks = w => `${tglSedang(w.slice(0, 10))}, ${w.slice(11, 16).replace(':', '.')}`;
const milidetik = n => n < 1000 ? `${jml(n)} milidetik` : `${desimal(n / 1000)} detik`;
let sqlSetup = null; // diambil lebih dulu supaya tombol salin langsung bekerja

const syarat = (ok, judul, ket, belum = 'Belum') => `<div class="flex items-start justify-between gap-gsm py-gsm"><div class="min-w-0"><p class="font-headline text-label-lg text-on-surface">${judul}</p><p class="font-body text-label-md text-on-surface-variant break-words">${ket}</p></div><span class="tanda ${ok === null ? '' : ok ? 'hijau' : 'merah'}">${ms(ok === null ? 'info' : ok ? 'check_circle' : 'warning', 'text-label-lg')}&nbsp;${ok === null ? 'Belum dicek' : ok ? 'Siap' : belum}</span></div>`;

function kartuStatus(d) {
  const c = d.cek, supa = d.database === 'Supabase';
  return `<section class="kartu-db rounded-lg bg-primary text-on-primary p-glg flex flex-wrap items-center justify-between gap-gmd"><div class="flex items-center gap-gmd min-w-0"><div class="w-14 h-14 rounded-lg bg-atm-accent text-on-surface flex items-center justify-center shrink-0">${ms('database', 'text-[36px]')}</div><div class="min-w-0"><p class="font-body text-label-md">Database yang dipakai sekarang</p><h2 class="font-headline text-headline-md">${esc(d.database)}</h2><p class="font-body text-label-md">${c ? 'Terakhir diperiksa ' + esc(waktuTeks(c.waktu)) : 'Belum pernah diperiksa'}</p></div></div>
<div class="flex flex-wrap gap-gsm"><button type="button" class="tombol" data-aksi="cekmigrasi">${ik('sync')}Periksa sekarang</button>${supa ? '' : `<a class="tombol" href="${esc(d.tautan)}" target="_blank" rel="noopener">${ms('table_view', 'text-title-md')}Buka Sheets</a>`}</div></section>`;
}
function kartuBackup(d) {
  return kartuReport('Backup', 'Salinan lengkap data toko di Google Drive Anda, folder TOKO BJA / Backup.', `<button type="button" class="utama" data-aksi="backup">${ms('backup', 'text-title-lg')}Backup sekarang</button>
${d.backup.length ? `<div class="flex flex-col divide-y divide-outline-variant">${d.backup.map(x => `<div class="py-gsm flex items-center justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-label-lg text-on-surface">${esc(waktuTeks(x.waktu))}</p><p class="font-body text-label-md text-on-surface-variant">${jml(x.baris)} baris dari ${esc(x.dari)}</p></div><a class="tombol" href="${esc(x.url)}" target="_blank" rel="noopener">Buka</a></div>`).join('')}</div>` : '<p class="catatan">Belum ada backup dari menu ini. Buat satu sebelum memindahkan database.</p>'}
<p class="font-body text-label-md text-on-surface-variant">File dari pelanggan dan bukti transaksi sudah tersimpan terpisah di Google Drive, jadi tidak ikut disalin.</p>`);
}
function kartuPindah(d) {
  const c = d.cek, s = c && c.supabase, tunda = Tunda.daftar().length;
  if (d.database === 'Supabase') return kartuReport('Migrasi', 'Data toko sekarang disimpan di Supabase.', `<div class="flex flex-col divide-y divide-outline-variant">${syarat(s ? !!s.tersambung : null, 'Sambungan Supabase', s ? (s.tersambung ? `Menjawab dalam ${milidetik(s.ms)}.` : esc(s.pesan)) : 'Tekan Periksa sekarang.', 'Gagal')}${syarat(s ? s.ok : null, 'Tabel Supabase', s ? (s.ok ? `${c.tabel.length} tabel lengkap.` : esc(s.pesan)) : 'Tekan Periksa sekarang.')}</div>
<details><summary>Kembali memakai Google Sheets</summary><div class="flex flex-col gap-gsm pt-gsm"><p class="font-body text-body-md">Semua data terbaru di Supabase disalin ke Google Sheets, lalu aplikasi memakai Sheets lagi. Lakukan saat toko tutup.</p><button type="button" class="tombol merah" data-aksi="kembalisheets">Kembali ke Google Sheets</button></div></details>`);
  const siap = !!(c && c.siap && d.disetel);
  return kartuReport('Migrasi ke Supabase', 'Semua syarat harus Siap sebelum data bisa dipindahkan.', `<div class="flex flex-col divide-y divide-outline-variant">
${syarat(d.disetel, 'Alamat dan kunci Supabase', d.disetel ? 'Sudah diisi di Apps Script.' : 'Belum diisi. Ikuti cara menyiapkan di bawah.')}
${syarat(s && s.disetel ? !!s.tersambung : d.disetel ? null : false, 'Sambungan Supabase', s && s.disetel ? (s.tersambung ? `Menjawab dalam ${milidetik(s.ms)}.` : esc(s.pesan)) : d.disetel ? 'Tekan Periksa sekarang.' : 'Menunggu alamat dan kunci.')}
${syarat(s && s.tersambung ? s.ok : d.disetel ? null : false, 'Tabel di Supabase', s && s.tersambung ? (s.ok ? `${c.tabel.length} tabel lengkap.` : esc(s.pesan)) : 'Dibuat dengan skrip SQL.')}
${syarat(c ? !c.jumlahMasalah : null, 'Data di Google Sheets', c ? (c.jumlahMasalah ? `${jml(c.jumlahMasalah)} masalah perlu diperbaiki dulu.` : `${jml(c.tabel.reduce((n, x) => n + x.sheets, 0))} baris, tidak ada yang rusak atau ganda.`) : 'Tekan Periksa sekarang.', 'Perbaiki')}
${syarat(!tunda, 'Transaksi di perangkat ini', tunda ? `${jml(tunda)} transaksi belum terkirim.` : 'Semua sudah terkirim. Periksa juga perangkat kasir lain.', 'Kirim dulu')}</div>
${c && c.jumlahMasalah ? `<details><summary>Lihat masalahnya</summary><div class="flex flex-col gap-gxs pt-gsm">${c.masalah.map(x => `<p class="font-body text-body-md break-words">${esc(x)}</p>`).join('')}${c.jumlahMasalah > c.masalah.length ? `<p class="redup">Dan ${jml(c.jumlahMasalah - c.masalah.length)} lainnya.</p>` : ''}</div></details>` : ''}
<button type="button" class="utama" data-aksi="pindahsupabase"${siap && !tunda ? '' : ' disabled'}>${ik('swap')}Pindahkan ke Supabase</button>${siap ? '' : '<p class="font-body text-label-md text-on-surface-variant">Tombol aktif setelah semua syarat Siap.</p>'}
<details${d.disetel ? '' : ' open'}><summary>Cara menyiapkan Supabase</summary><ol class="langkah-pasang pt-gsm"><li>Buat akun dan <b>New project</b> di Supabase. Pilih wilayah <b>Southeast Asia (Singapore)</b>.</li><li>Buka <b>SQL Editor</b>, tempel skrip dari tombol di bawah, lalu klik <b>Run</b>.</li><li>Salin <b>Project URL</b> dari tombol Connect, dan <b>secret key</b> dari Settings &gt; API Keys.</li><li>Di Apps Script buka <b>Setelan proyek &gt; Properti skrip</b>. Isi <b>SUPABASE_URL</b> dan <b>SUPABASE_KEY</b>.</li><li>Kembali ke sini, lalu tekan <b>Periksa sekarang</b>.</li></ol>
<div class="flex flex-wrap gap-gsm pt-gsm"><button type="button" class="tombol" data-aksi="salinsql">${ik('copy')}Salin skrip SQL</button><a class="tombol" href="https://supabase.com/dashboard" target="_blank" rel="noopener">Buka Supabase</a></div><p class="catatan">Kunci Supabase bisa membuka semua data toko. Isi hanya di Apps Script, jangan dikirim ke siapa pun.</p></details>`);
}

/* ---------- Grafik ---------- */
/* Skrip SQL sebelum versi 1.9 belum mengirim ukuran database: jangan tampilkan angka 0 yang menyesatkan */
const tanpaUkuran = c => c.database === 'Supabase' && !c.nyata;
function kartuKapasitas(c) {
  if (tanpaUkuran(c)) return kartuReport('Kapasitas Supabase', 'Isi database dibanding batas paket gratis, 500 MB.', c.supabase.tersambung ? `<p class="catatan">Ukuran database belum bisa dibaca karena skrip SQL di Supabase masih versi lama. Data toko aman dan aplikasi tetap berjalan.</p><ol class="langkah-pasang"><li>Tekan <b>Salin skrip SQL</b>.</li><li>Di Supabase buka <b>SQL Editor</b>, tempel skripnya, lalu klik <b>Run</b>. Data tidak dihapus.</li><li>Kembali ke sini, lalu tekan <b>Periksa sekarang</b>.</li></ol><div class="flex flex-wrap gap-gsm"><button type="button" class="tombol" data-aksi="salinsql">${ik('copy')}Salin skrip SQL</button><a class="tombol" href="https://supabase.com/dashboard" target="_blank" rel="noopener">Buka Supabase</a></div>` : '<p class="redup">Supabase tidak terhubung, jadi ukurannya belum terbaca. Coba periksa lagi.</p>');
  const p = c.terpakai / BATAS_DB * 100, cukup = c.perHari > 0 && c.hari >= 3, tahun = n => c.terpakai + c.perHari * 365 * n, sisa = cukup ? (BATAS_DB - c.terpakai) / c.perHari / 365 : null;
  const l = [['Sekarang', 0], ['1 tahun lagi', 1], ['3 tahun lagi', 3], ['5 tahun lagi', 5]].map(([nama, n]) => ({ nama, v: tahun(n), teks: ukuranTeks(tahun(n)), batas: BATAS_DB, tambah: tahun(n) > BATAS_DB ? ` <span class="tanda merah">${ms('warning', 'text-label-lg')}&nbsp;Lewat batas</span>` : '', tip: [nama, ['Isi database', ukuranTeks(tahun(n))], ['Dari 500 MB', persenTeks(tahun(n) / BATAS_DB * 100)]] }));
  const lama = sisa === null ? 'Perkiraan ke depan muncul setelah ada transaksi selama 3 hari.' : c.terpakai >= BATAS_DB ? 'Isi sudah melewati batas paket gratis.' : sisa > 20 ? 'Dengan kecepatan sekarang, cukup untuk lebih dari 20 tahun.' : sisa < 1 ? `Dengan kecepatan sekarang, cukup untuk ± ${jml(Math.max(1, Math.floor(sisa * 12)))} bulan.` : `Dengan kecepatan sekarang, cukup untuk ± ${desimal(sisa)} tahun.`;
  return kartuReport('Kapasitas Supabase', 'Isi database dibanding batas paket gratis, 500 MB.', `<div class="flex flex-wrap items-end gap-gsm"><span class="font-headline text-headline-lg-mobile tabular-nums text-on-surface">${ukuranTeks(c.terpakai)}</span><span class="font-body text-body-md text-on-surface-variant">${c.nyata ? 'terpakai' : 'perkiraan setelah pindah'}, ${persenTeks(p).toLowerCase()} dari 500 MB</span></div>
<p class="font-headline text-title-md text-on-surface">${lama}</p>${batang(cukup ? l : l.slice(0, 1))}<p class="font-body text-label-md text-on-surface-variant">Garis tegak adalah batas 500 MB.${cukup ? ` Perkiraan kasar dari rata-rata ${ukuranTeks(c.perHari)} per hari selama ${jml(c.hari)} hari terakhir.${c.hari < 14 ? ' Datanya masih sedikit, jadi bisa berubah banyak.' : ''}` : ''}</p>`);
}
function kartuBanding(c) {
  const a = c.sel / BATAS_SEL * 100, b = c.terpakai / BATAS_DB * 100;
  return kartuReport('Sheets dan Supabase', 'Berapa persen batas masing-masing yang terpakai.', batang([{ nama: 'Google Sheets', v: a, teks: persenTeks(a), batas: 100, tip: ['Google Sheets', ['Sel terpakai', jml(c.sel)], ['Batas', '10 juta sel']] }, ...tanpaUkuran(c) ? [] : [{ nama: 'Supabase', v: b, teks: persenTeks(b), batas: 100, tip: ['Supabase', [c.nyata ? 'Terpakai' : 'Perkiraan', ukuranTeks(c.terpakai)], ['Batas gratis', '500 MB']] }]]) + '<p class="font-body text-label-md text-on-surface-variant">Garis tegak adalah batas 100%. Sel kosong di Sheets ikut dihitung.' + (tanpaUkuran(c) ? ' Supabase belum terbaca.' : '') + '</p>');
}
function kartuCepat(c) {
  const k = c.cepat, l = k ? [['Google Sheets', k.sheets], ['Supabase', k.supabase]] : [];
  return kartuReport('Kecepatan Membaca', k ? `Waktu membaca ${jml(k.baris)} baris ${esc(NAMA_TABEL[k.t] || k.t)}. Makin pendek makin cepat.` : 'Waktu membaca data yang sama dari kedua tempat.', k ? batang(l.map(([nama, v]) => ({ nama, v, teks: milidetik(v), tip: [nama, ['Waktu baca', milidetik(v)], ['Jumlah baris', jml(k.baris)]] })), 'dua') + '<p class="font-body text-label-md text-on-surface-variant">Diukur sekali saat pemeriksaan terakhir. Hasilnya bisa berubah tergantung jaringan.</p>' : `<p class="redup">${c.supabase.tersambung ? `Supabase menjawab dalam ${milidetik(c.supabase.ms)}. ` : ''}Perbandingan muncul setelah data di kedua tempat sama banyak. ${c.database === 'Supabase' ? 'Tekan Backup sekarang' : 'Pindahkan data'}, lalu tekan Periksa sekarang.</p>`);
}
function kartuTabel(c) {
  const s = st('mig', {}), l = c.tabel.filter(x => x.ukuran > 0).sort((a, b) => b.ukuran - a.ukuran), tampilkan = s.semua ? l : l.slice(0, 8), supa = c.database === 'Supabase';
  return kartuReport('Isi Database', `Ukuran tiap jenis data${c.nyata ? ' di Supabase' : ', perkiraan'}.`, (l.length ? batang(tampilkan.map(x => ({ nama: NAMA_TABEL[x.t] || x.t, v: x.ukuran, teks: ukuranTeks(x.ukuran), tip: [NAMA_TABEL[x.t] || x.t, ['Ukuran', ukuranTeks(x.ukuran)], [supa ? 'Baris di Supabase' : 'Baris di Sheets', jml(supa ? x.supabase : x.sheets)], [supa ? 'Baris di Sheets (arsip)' : 'Baris di Supabase', supa ? jml(x.sheets) : x.supabase === null ? 'Belum ada' : jml(x.supabase)]] }))) : '<p class="redup">Ukuran belum terbaca. Ikuti petunjuk di kartu Kapasitas Supabase.</p>') + (l.length > 8 ? `<button type="button" class="tombol" data-aksi="migtabel">${s.semua ? 'Tampilkan 8 terbesar' : `Tampilkan semua (${l.length})`}</button>` : ''));
}
const kartuPaket = () => kartuReport('Batas Paket Supabase', 'Paket gratis cukup untuk mencoba. Periksa harga terbaru sebelum berlangganan.', `<div class="gulir rapat"><table><thead><tr><th>Kemampuan</th><th>Gratis</th><th>Pro</th></tr></thead><tbody>${[['Isi database', '500 MB', '8 GB'], ['Lalu lintas data per bulan', '5 GB', '250 GB'], ['Berhenti bila 1 minggu tidak dipakai', 'Ya', 'Tidak'], ['Backup otomatis', 'Tidak ada', 'Harian']].map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div><a class="tombol" href="https://supabase.com/pricing" target="_blank" rel="noopener">Lihat harga Supabase</a>`);

Halaman.migrasi = async () => {
  const d = await Data.ambil('migrasi.data'), c = d.cek;
  if (!sqlSetup) fetch('sql/SETUP_SUPABASE.sql').then(r => r.ok ? r.text() : null).then(t => { sqlSetup = t; }, () => { });
  const kiri = [kartuPindah(d)].concat(c ? [kartuKapasitas(c), kartuBanding(c)] : []), kanan = [kartuBackup(d)].concat(c ? [kartuTabel(c), kartuCepat(c)] : []), lajur = l => `<div class="flex flex-col gap-gmd min-w-0">${l.join('')}</div>`;
  return halamanBiasa('migrasi', 'Periksa, simpan salinan, dan pindahkan data toko ke Supabase.', `${kartuStatus(d)}${lebar() ? `<div class="dua-report">${lajur(kiri)}${lajur(kanan)}</div>` : kiri.map((x, i) => x + kanan[i]).join('')}
${c ? '' : kosong('Grafik kemampuan Supabase', 'Tekan Periksa sekarang untuk menghitung isi data toko. Data toko tidak diubah.')}${kartuPaket()}`);
};

/* ---------- Pekerjaan panjang: kemajuannya ditanyakan ke server, dan hasilnya tetap diketahui walau sambungan putus ---------- */
async function kerjaPanjang(aksi, isi, judul) {
  const id = uid(), d = dialog(`<div class="flex flex-col gap-gmd" role="status"><h2>${esc(judul)}</h2><p class="font-body text-body-md" data-teks>Menyiapkan</p><div class="btg-jalur"><i style="width:2%"></i></div><p class="redup">Jangan tutup halaman ini. Kasir belum bisa menyimpan sampai selesai.</p></div>`), mulai = Date.now();
  d.addEventListener('cancel', e => e.preventDefault());
  let akhir = null;
  const kirim = API.panggil(aksi, { ...isi, id }, 390000).then(r => { akhir = { selesai: true, hasil: r }; }, e => { if (e.kode !== 'JARINGAN') akhir = { gagal: e.message, kode: e.kode }; });
  try {
    while (!akhir) {
      await Promise.race([jeda(2500), kirim.then(() => akhir ? 0 : jeda(2500))]); if (akhir) break;
      const s = await API.panggil('migrasi.status', { id }).catch(e => e.kode === 'AUTH' ? { gagal: e.message } : {});
      if (akhir) break;
      if (s.selesai || s.gagal) akhir = s;
      else if (s.dari) { $('[data-teks]', d).textContent = `${s.teks} (${Math.min(s.ke + 1, s.dari)} dari ${s.dari})`; $('i', d).style.width = Math.max(2, s.ke / s.dari * 100) + '%'; }
      if (!akhir && Date.now() - mulai > 420000) akhir = { gagal: 'Prosesnya terhenti sebelum selesai. Muat ulang halaman, lalu lihat database yang dipakai sekarang.' };
    }
  } finally { d.close(); }
  if (akhir.gagal) throw new ApiError(akhir.kode || 'MIGRASI', akhir.gagal);
  return akhir.hasil;
}
async function muatMigrasi() { Data.kosongkan(); pasangBoot(await API.panggil('auth.boot')); kerangka(); await tampil(true); }
Aksi.cekmigrasi = async b => {
  const isi = b.innerHTML; b.textContent = 'Memeriksa…';
  try { const r = await API.panggil('migrasi.cek', {}, 180000); Data.isi('migrasi.data', undefined, r); await tampil(true); toast('Pemeriksaan selesai'); } finally { b.innerHTML = isi; }
};
Aksi.backup = async () => { const r = await kerjaPanjang('migrasi.backup', {}, 'Membuat backup'); Data.kosongkan(); await tampil(true); toast(`Backup selesai: ${jml(r.baris)} baris`); };
const tanyaPin = (judul, isi, form, tombol, merah) => dialog(`<form data-form="${form}" class="flex flex-col gap-gmd"><h2>${judul}</h2>${isi}${kotakPin('pin', 'PIN Anda', 'off')}<p class="salah" role="alert"></p><button class="utama${merah ? ' bahaya' : ''}">${tombol}</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></form>`);
Aksi.pindahsupabase = () => tanyaPin('Pindahkan ke Supabase?', `<ul class="langkah-pasang"><li>Lakukan saat toko tutup. Kasir tidak bisa menyimpan selama proses.</li><li>Pastikan perangkat kasir lain tidak punya transaksi yang belum terkirim.</li><li>Google Sheets tidak dihapus. Bila gagal, aplikasi tetap memakai Sheets.</li></ul>`, 'pindahsupabase', 'Pindahkan sekarang');
Aksi.kembalisheets = () => tanyaPin('Kembali ke Google Sheets?', '<p class="font-body text-body-md">Isi Google Sheets ditimpa dengan data terbaru dari Supabase. Data di Supabase tidak dihapus.</p>', 'kembalisheets', 'Kembali ke Sheets', true);
Form.pindahsupabase = async (d, f) => { tutupForm(f); await hasilPindah('migrasi.pindah', d.pin, 'Memindahkan ke Supabase', 'Selesai. Toko BJA sekarang memakai Supabase', Aksi.pindahsupabase); };
Form.kembalisheets = async (d, f) => { tutupForm(f); await hasilPindah('migrasi.kembali', d.pin, 'Kembali ke Google Sheets', 'Selesai. Toko BJA memakai Google Sheets lagi', Aksi.kembalisheets); };
async function hasilPindah(aksi, pin, judul, pesan, tanya) {
  try { await kerjaPanjang(aksi, { pin }, judul); await muatMigrasi(); toast(pesan); }
  catch (e) {
    if (!B) return; if (e.kode === 'SALAH') { $('.salah', tanya()).textContent = 'PIN salah. Belum ada yang dipindahkan.'; return; }
    await muatMigrasi().catch(() => { }); dialog(`<div class="flex flex-col gap-gsm"><h2>Belum berhasil</h2><p>${esc(e.message)}</p><p class="catatan">Database yang dipakai sekarang: <b>${esc(namaDb())}</b>.</p><button type="button" class="utama" data-aksi="tutupdialog">Mengerti</button></div>`); }
}
Aksi.migtabel = () => { St.mig.semua = !St.mig.semua; return tampil(true); };
Aksi.salinsql = async () => {
  if (!sqlSetup) throw new Error('Skrip belum terbaca. Periksa internet, lalu coba lagi.');
  try { await navigator.clipboard.writeText(sqlSetup); toast('Skrip SQL tersalin. Tempel di SQL Editor Supabase'); }
  catch (e) { const d = dialog(`<div class="flex flex-col gap-gsm"><h2>Salin skrip SQL</h2><p class="redup">Teks sudah terpilih. Tekan Ctrl+C.</p><textarea readonly rows="8" aria-label="Skrip SQL"></textarea><button type="button" class="utama" data-aksi="tutupdialog">Tutup</button></div>`), t = $('textarea', d); t.value = sqlSetup; t.focus(); t.select(); }
};
