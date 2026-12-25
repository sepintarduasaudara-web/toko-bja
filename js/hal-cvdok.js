/* TOKO BJA - Akun CV: mengisi data dan mengunduh enam dokumen pesanan, serta Profil CV untuk kopnya */
'use strict';
const MED_SEKOLAH = [['alamatSekolah', 'Alamat Sekolah', 200], ['npwpSekolah', 'NPWP Sekolah', 40], ['kepalaSekolah', 'Nama Kepala Sekolah', 80], ['nipKepala', 'NIP Kepala Sekolah', 40], ['bendahara', 'Nama Bendahara Sekolah', 80], ['nipBendahara', 'NIP Bendahara', 40], ['pemeriksa', 'Nama Pemeriksa Barang', 80], ['nipPemeriksa', 'NIP Pemeriksa', 40]];
const MED_SURAT = [['tanggalPesanan', 'Tanggal Surat Pesanan', 0], ['tahunAnggaran', 'Tahun Anggaran', 20], ['nomorBast', 'Nomor Berita Acara', 80], ['tanggalBast', 'Tanggal Berita Acara', 0], ['nomorPeriksa', 'Nomor Surat Hasil Pemeriksaan', 80], ['tanggalPeriksa', 'Tanggal Pemeriksaan', 0], ['tanggalInvoice', 'Tanggal Invoice', 0], ['nomorKuitansi', 'Nomor Kuitansi', 80], ['tanggalKuitansi', 'Tanggal Kuitansi', 0], ['catatan', 'Catatan Hasil Pemeriksaan', 300]];
const FotoCv = {}; // foto yang sudah diunduh, disimpan selama aplikasi terbuka
const dokAwal = () => ({ id: '', q: '', batas: 50, draf: null, kotor: false });
/* Draf memakai teks apa adanya dari isian, dan baru diubah menjadi angka saat disimpan */
const keBaris = b => ({ nama: b.nama, satuan: b.satuan, qty: koma(b.qty), harga: b.harga, diterima: koma(b.diterima), kondisi: b.kondisi });
function drafBaru(t, r) {
  const d = { ...Object.fromEntries(MED_SEKOLAH.concat(MED_SURAT).map(m => [m[0], ''])), ...r.sekolah };
  if (r.isi) Object.assign(d, r.isi); else Object.assign(d, { nomorBast: 'BAST-' + t.nomorPesanan, nomorPeriksa: 'HP-' + t.nomorPesanan, nomorKuitansi: 'KW-' + t.nomorPesanan, tahunAnggaran: (t.tanggalPenerusan || B.hariIni).slice(0, 4), tanggalKuitansi: t.tanggalPenerusan });
  d.barang = (r.isi ? r.isi.barang : []).map(keBaris); if (!d.barang.length) { const q = t.jumlah || 1, h = t.nilaiPesanan / q; d.barang.push(keBaris({ nama: '', satuan: '', qty: q, harga: Number.isInteger(h) ? h : 0, diterima: q, kondisi: 'Baik' })); }
  return d;
}
/* Baris tanpa nama barang tidak ikut disimpan */
const isiDraf = d => ({ ...d, barang: d.barang.filter(b => b.nama.trim()).map(b => ({ ...b, nama: b.nama.trim(), qty: des(b.qty), diterima: des(b.diterima) })) });
const trxDok = () => cvKini.find(x => x.id === St.cvdok.id);
function kurangDok(t, p) {
  const d = St.cvdok.draf, l = [], b = d.barang.filter(x => x.nama.trim()); let total = null; try { total = jumlahBarang(isiDraf(d).barang); } catch (e) { l.push(e.message); }
  if (!p.profil.nama || !p.profil.direktur) l.push('<a href="#/cvprofil" class="underline">Profil CV</a> belum lengkap: nama CV dan direktur.'); if (!d.kepalaSekolah.trim()) l.push('Nama Kepala Sekolah belum diisi.'); if (!b.length) l.push('Nama barang belum diisi.');
  else if (total !== null && total !== t.nilaiPesanan) l.push(`Total barang ${rp(total)}, sedangkan Nilai Pesanan ${rp(t.nilaiPesanan)}.`);
  const tg = MED_SURAT.filter(m => !m[2] && !d[m[0]]); if (tg.length) l.push(`${tg.length} tanggal belum diisi.`); if (!p.foto.length) l.push('Foto BAST belum ada.'); return l;
}
const kotakKurang = l => l.length ? `<div class="catatan flex flex-col gap-gxs"><b>Periksa dulu</b>${l.map(x => `<span>• ${x}</span>`).join('')}<span>Dokumen tetap bisa diunduh. Data yang kosong menjadi titik-titik.</span></div>` : `<p class="rounded-md bg-success-container text-on-success-container px-gmd py-gsm font-body text-body-md">Datanya lengkap, siap diunduh.</p>`;
const barisBarang = (b, i) => { const m = (k, l, atr, v = b[k]) => `<label class="isian flex flex-col gap-gxs"><span class="${LBL}">${l}</span><input data-brg="${i}.${k}" value="${esc(v)}" ${atr} autocomplete="off"></label>`; return `<div class="barang-cv">${m('nama', 'Nama Barang/Jasa', 'maxlength="160"')}${m('qty', 'Jumlah', 'inputmode="decimal"')}${m('satuan', 'Satuan', 'maxlength="20" placeholder="buah"')}${m('harga', 'Harga Satuan', 'data-rp inputmode="numeric" placeholder="0"', rib(b.harga))}${m('diterima', 'Diterima', 'inputmode="decimal"')}${m('kondisi', 'Kondisi', 'maxlength="40"')}<button type="button" class="tombol merah" data-aksi="hapusbarangcv" data-i="${i}" aria-label="Hapus barang ke-${i + 1}">${ms('close', 'text-title-md')}</button></div>`; };
const medDok = ([k, l, maks]) => `<label class="isian flex flex-col gap-gxs"><span class="${LBL}">${l}</span><input data-dok="${k}" ${maks ? `maxlength="${maks}"` : 'type="date"'} value="${esc(St.cvdok.draf[k] || '')}" autocomplete="off"></label>`;
const kartuDok = (judul, ket, isi) => `<section class="${KARTU} p-gmd flex flex-col gap-gmd"><div><h2 class="font-headline text-title-md text-on-surface">${judul}</h2>${ket ? `<p class="font-body text-label-md text-on-surface-variant">${ket}</p>` : ''}</div>${isi}</section>`;
function daftarDok() {
  const s = St.cvdok, q = s.q.trim().toLowerCase(), l = cvKini.filter(x => !batalCv(x) && (!q || [x.nomorPesanan, x.namaSekolah, x.nomorInvoice].join(' ').toLowerCase().includes(q)));
  if (!l.length) return cvKini.length ? kosong('Tidak ada yang cocok', 'Ubah pencariannya.') : kosong('Belum ada pesanan', 'Catat dulu pesanannya di Transaksi Manual atau SIPLAH.');
  return l.slice(0, s.batas).map(x => `<button type="button" data-aksi="pilihdok" data-id="${esc(x.id)}" class="${KARTU} p-gmd flex items-center justify-between gap-gsm text-left w-full"><span class="min-w-0"><span class="block font-headline text-title-md text-on-surface break-words">${esc(x.namaSekolah)}</span><span class="block font-body text-label-sm text-on-surface-variant break-words">${esc(x.nomorPesanan)} • ${SUB_CV[x.sumber]} • ${rp(x.nilaiPesanan)}</span></span>${x.dokumen ? lencana('Sudah diisi', 'hijau') : lencana('Belum diisi', 'oranye')}</button>`).join('') + (l.length > s.batas ? `<button type="button" class="tombol" data-aksi="doklagi">Tampilkan lebih banyak (${jml(l.length - s.batas)})</button>` : '');
}
Halaman.cvdokumen = async () => {
  const s = st('cvdok', dokAwal()), desk = lebar(); if (!('draf' in s)) Object.assign(s, { ...dokAwal(), id: s.id }); cvKini = await Data.ambil('cv.list'); const t = trxDok();
  if (!t) { s.id = ''; return halCv('cvdokumen', 'Pilih pesanan, isi datanya, lalu unduh enam dokumennya.', `${desk ? '' : kotakCari('cvdok.q', 'Cari sekolah, nomor pesanan...')}<section id="daftardok" class="flex flex-col gap-gsm">${daftarDok()}</section>`, { cari: ['cvdok.q', 'Cari sekolah, nomor pesanan, atau invoice...'] }); }
  const r = await Data.ambil('cv.dokumen', { id: t.id }); if (St.cvdok.id !== t.id) return ''; if (!s.draf) s.draf = drafBaru(t, r);
  const d = s.draf, fotoIsi = r.foto.map((f, i) => `<figure>${FotoCv[f] ? `<img src="${esc(FotoCv[f])}" alt="Foto BAST ${i + 1}">` : `<div class="kotak redup" data-fotocv="${esc(f)}">Memuat…</div>`}<button type="button" class="tombol merah" data-aksi="hapusfotocv" data-f="${esc(f)}">Hapus Foto ${i + 1}</button></figure>`).join('');
  const isi = `<section class="${KARTU} p-gmd flex flex-wrap items-center justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-title-lg text-on-surface break-words">${esc(t.namaSekolah)}</p><p class="font-body text-label-md text-on-surface-variant break-words">${esc(t.nomorPesanan)} • ${SUB_CV[t.sumber]} • Nilai Pesanan ${rp(t.nilaiPesanan)}</p></div><button type="button" class="tombol" data-aksi="pilihdok" data-id="">${ms('arrow_back', 'text-title-md')}Ganti Pesanan</button></section>
${kartuDok('Data Sekolah', r.sekolah && !r.isi ? 'Diambil dari dokumen terakhir untuk sekolah ini. Periksa lagi sebelum diunduh.' : 'Diisi sekali. Pesanan berikutnya dari sekolah yang sama terisi sendiri.', `<div class="kisi-form renggang">${MED_SEKOLAH.map(medDok).join('')}</div>`)}
${kartuDok('Nomor dan Tanggal Surat', `Nomor Pesanan, Nomor Invoice${t.nomorInvoice ? '' : ' (masih kosong)'}, dan Sumber Dana diambil dari transaksinya.`, `<div class="kisi-form renggang">${MED_SURAT.map(medDok).join('')}</div>`)}
${kartuDok('Daftar Barang', 'Dipakai di surat pesanan, berita acara, hasil pemeriksaan, dan invoice.', `<div>${d.barang.map(barisBarang).join('')}</div><div class="flex flex-wrap items-center justify-between gap-gsm"><button type="button" class="tombol" data-aksi="tambahbarangcv">${ms('add', 'text-title-md')}Tambah Barang</button><p class="font-body text-body-md text-on-surface-variant">Total <b id="totaldok" class="font-headline text-title-md tabular-nums text-on-surface">${totalDok()}</b></p></div>`)}
${kartuDok('Gambar BAST', `Foto serah terima barang, paling banyak 6. ${r.foto.length ? '' : 'Tanpa foto, dokumennya berisi kotak kosong untuk ditempeli.'}`, `<div class="foto-cv">${fotoIsi}</div>${r.foto.length < 6 ? `<label class="tombol">${ms('upload_file', 'text-title-md')}<span>Tambah Foto</span><input type="file" class="sr" data-fotobast accept="image/jpeg,image/png" multiple></label>` : ''}`)}`;
  const tombol = (k, l) => `<div class="pasangan-unduh flex gap-gsm"><button type="button" class="tombol" data-aksi="unduhdok" data-d="${k}" data-f="pdf" aria-label="Unduh ${l} PDF">PDF</button><button type="button" class="tombol" data-aksi="unduhdok" data-d="${k}" data-f="word" aria-label="Unduh ${l} Word">Word</button></div>`;
  const kanan = `<h2 class="font-headline text-title-lg text-on-surface">Unduh Dokumen</h2><div id="kurangdok">${kotakKurang(kurangDok(t, r))}</div>${DOKUMEN_CV.map(([k, l, i]) => `<div class="flex flex-col gap-gxs"><span class="flex items-center gap-gsm font-headline text-label-lg text-on-surface">${ms(i, 'text-title-md text-primary')}${l}</span>${tombol(k, l)}</div>`).join('')}`;
  setTimeout(muatFotoCv, 0);
  return halCv('cvdokumen', 'Isi datanya, lalu unduh sebagai PDF atau Word.', isi, { kanan, bawah: `<div class="flex gap-gsm pasangan-unduh"><button type="button" class="utama kecil" data-aksi="unduhdok" data-d="semua" data-f="pdf">Semua PDF</button><button type="button" class="tombol" data-aksi="unduhdok" data-d="semua" data-f="word">Semua Word</button></div><button type="button" class="tombol" data-aksi="simpandok">${ms('save', 'text-title-md')}Simpan Data</button>` });
};
const totalDok = () => { try { return rp(jumlahBarang(St.cvdok.draf.barang.map(b => ({ qty: des(b.qty), harga: b.harga })))); } catch (e) { return '–'; } };
Ubah.cvdok = () => { St.cvdok.batas = 50; const d = $('#daftardok'); if (d) d.innerHTML = daftarDok(); };
Aksi.doklagi = () => { St.cvdok.batas += 100; $('#daftardok').innerHTML = daftarDok(); };
Aksi.pilihdok = async b => { if (St.cvdok.kotor) await simpanDok(); St.cvdok = { ...dokAwal(), id: b.dataset.id }; await tampil(); };
document.addEventListener('input', e => {
  const x = e.target, s = St.cvdok; if (!s || !s.draf || !x.dataset) return;
  if (x.dataset.dok) s.draf[x.dataset.dok] = x.value;
  else if (x.dataset.brg) {
    const [i, k] = x.dataset.brg.split('.'), b = s.draf.barang[i], ikut = k === 'qty' && b.diterima === b.qty; b[k] = k === 'harga' ? ang(x.value) : x.value; if (ikut) { b.diterima = x.value; $(`[data-brg="${i}.diterima"]`).value = x.value; } $('#totaldok').textContent = totalDok();
  } else return;
  s.kotor = true; $('#isi').firstElementChild.dataset.kotor = 1; segarKurang();
});
const segarKurang = () => { const t = trxDok(), e = $('#kurangdok'), r = t && Data.c[Data.kunci('cv.dokumen', { id: t.id })]; if (e && r) e.innerHTML = kotakKurang(kurangDok(t, r.d)); };
Aksi.tambahbarangcv = async () => { const l = St.cvdok.draf.barang; if (l.length >= 60) throw new Error('Daftar barang paling banyak 60 baris.'); l.push(keBaris({ nama: '', satuan: '', qty: 1, harga: 0, diterima: 1, kondisi: 'Baik' })); St.cvdok.kotor = true; await tampil(true); $(`[data-brg="${l.length - 1}.nama"]`).focus(); };
Aksi.hapusbarangcv = b => { const l = St.cvdok.draf.barang; l.splice(Number(b.dataset.i), 1); if (!l.length) l.push(keBaris({ nama: '', satuan: '', qty: 1, harga: 0, diterima: 1, kondisi: 'Baik' })); St.cvdok.kotor = true; return tampil(true); };
/* Hasil simpanan langsung mengisi data di perangkat, jadi tidak perlu mengunduh ulang */
async function simpanDok() {
  const s = St.cvdok, id = s.id, lama = await Data.ambil('cv.dokumen', { id }), r = await API.panggil('cv.dokumenSimpan', { id, isi: isiDraf(s.draf) });
  Data.kosongkan(); Data.isi('cv.list', undefined, r.daftar); cvKini = r.daftar; Data.isi('cv.dokumen', { id }, { ...lama, isi: r.isi }); s.kotor = false; const e = $('#isi').firstElementChild; if (e) delete e.dataset.kotor; return r.isi;
}
Aksi.simpandok = async () => { await simpanDok(); toast('Data dokumen tersimpan'); };
async function ambilFotoCv(id, f) { if (!FotoCv[f]) { const b = await API.panggil('cv.foto', { id, foto: f }); FotoCv[f] = `data:${b.mime};base64,${b.data}`; } return FotoCv[f]; }
function muatFotoCv() { const id = St.cvdok && St.cvdok.id; document.querySelectorAll('[data-fotocv]').forEach(async x => { try { const u = await ambilFotoCv(id, x.dataset.fotocv), g = new Image(); g.src = u; g.alt = 'Foto BAST'; x.replaceWith(g); } catch (e) { x.textContent = 'Gagal dimuat'; } }); }
const gantiFotoCv = async (id, foto) => { const k = await Data.ambil('cv.dokumen', { id }); Data.isi('cv.dokumen', { id }, { ...k, foto }); };
document.addEventListener('change', async e => {
  const x = e.target; if (!x.dataset || !('fotobast' in x.dataset) || !x.files.length) return; const id = St.cvdok.id, l = [...x.files]; x.value = '';
  try { for (let i = 0; i < l.length; i++) { if (!/^image\/(jpeg|png)$/.test(l[i].type)) throw new Error('Foto harus JPG atau PNG.'); toast(`Mengunggah foto ${i + 1} dari ${l.length}…`); const m = await siapkanBerkas(l[i]), r = await API.panggil('cv.fotoTambah', { id, ...m }); FotoCv[r.foto[r.foto.length - 1]] = `data:${m.mime};base64,${m.data}`; await gantiFotoCv(id, r.foto); } toast('Foto tersimpan'); } catch (g) { toast(g.message, true); }
  tampil(true);
});
Aksi.hapusfotocv = async b => { if (!b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = 'Yakin hapus?'; return; } const id = St.cvdok.id, r = await API.panggil('cv.fotoHapus', { id, foto: b.dataset.f }); await gantiFotoCv(id, r.foto); await tampil(true); toast('Foto dihapus'); };
Aksi.unduhdok = async b => {
  const s = St.cvdok, t = trxDok(), semua = b.dataset.d === 'semua', teks = b.textContent; b.textContent = 'Menyiapkan…';
  try {
    if (s.kotor) await simpanDok(); const r = await Data.ambil('cv.dokumen', { id: t.id }), foto = semua || b.dataset.d === 'gambar' ? await Promise.all(r.foto.map(async f => gambarSurat(await ambilFotoCv(t.id, f)))) : [], logo = r.profil.logo ? await gambarSurat(r.profil.logo) : null;
    const o = susunDokumenCv(t, isiDraf(s.draf), r.profil, foto, logo), judul = semua ? 'Dokumen Pesanan' : DOKUMEN_CV.find(x => x[0] === b.dataset.d)[1], l = semua ? DOKUMEN_CV.map(x => o[x[0]]) : [o[b.dataset.d]], word = b.dataset.f === 'word';
    Ekspor.unduh((word ? wordCv : pdfCv)(judul, l), `${judul} - ${t.namaSekolah} - ${t.nomorPesanan}`.replace(/[\\/:*?"<>|]+/g, '-').slice(0, 150) + (word ? '.docx' : '.pdf'), word ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf'); toast(judul + ' diunduh');
  } finally { b.textContent = teks; }
};

/* ---------- Profil CV ---------- */
const MED_PROFIL = [['nama', 'Nama CV *', 100, 'required placeholder="CV Contoh Jaya"'], ['alamat', 'Alamat', 200], ['kota', 'Kota', 60], ['telepon', 'Telepon', 40, 'inputmode="tel"'], ['email', 'Email', 80], ['npwp', 'NPWP', 40], ['direktur', 'Nama Direktur', 80], ['jabatan', 'Jabatan Penanda Tangan', 60, 'placeholder="Direktur"'], ['bank', 'Bank', 60], ['rekening', 'Nomor Rekening', 40, 'inputmode="numeric"'], ['atasNama', 'Rekening Atas Nama', 80]];
Halaman.cvprofil = async () => {
  const p = await Data.ambil('cv.profil'), desk = lebar();
  return halCv('cvprofil', 'Dipakai untuk kop, tanda tangan, dan rekening di dokumen pesanan. Tidak mengubah identitas toko.', `<section class="${KARTU} p-glg"><form data-form="profilcv" class="flex flex-col gap-gmd"><div class="kisi-form renggang">${MED_PROFIL.map(([k, l, m, a]) => medan(k, l, p[k], `maxlength="${m}" ${a || ''}`)).join('')}</div><div class="flex flex-col gap-gsm"><span class="${LBL}">Logo CV</span>${kotakGambar('logo', 'logo', p.logo, 'Pilih Logo')}</div><p class="salah" role="alert"></p><button class="utama ringkas">${ms('save', 'text-title-md')}Simpan Profil CV</button></form></section>
<section class="flex ${desk ? 'flex-wrap' : 'flex-col'} gap-gsm">${desk ? '' : `<a href="#/beranda" class="tombol">${ms('storefront', 'text-title-md')}Buka ATM &amp; Toko</a>`}<button class="tombol merah" data-aksi="keluar">${ik('out')}Keluar</button></section>`);
};
Form.profilcv = async d => { const r = await API.panggil('cv.profilSimpan', d); Data.kosongkan(); Data.isi('cv.profil', undefined, r); await tampil(true); toast('Profil CV tersimpan'); };
