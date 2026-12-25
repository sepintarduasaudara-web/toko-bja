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
const TOMBOL_HAPUS = 'min-h-[44px] px-gmd font-headline text-label-md text-error shrink-0 hover:bg-surface-container';
function daftarDok() {
  const s = St.cvdok, q = s.q.trim().toLowerCase(), l = cvKini.filter(x => !batalCv(x) && (!q || [x.nomorPesanan, x.namaSekolah, x.nomorInvoice].join(' ').toLowerCase().includes(q)));
  if (!l.length) return cvKini.length ? kosong('Tidak ada yang cocok', 'Ubah pencariannya.') : kosong('Belum ada pesanan', 'Catat dulu pesanannya di Transaksi Manual atau SIPLAH.');
  return `<div class="dua-lajur">${l.slice(0, s.batas).map(x => `<div class="${KARTU} flex items-center overflow-hidden"><button type="button" data-aksi="pilihdok" data-id="${esc(x.id)}" class="p-gmd flex flex-1 items-center justify-between gap-gsm text-left min-w-0 hover:bg-surface-container"><span class="min-w-0"><span class="block font-headline text-title-md text-on-surface break-words">${esc(x.namaSekolah)}</span><span class="block font-body text-label-sm text-on-surface-variant break-words">${esc(x.nomorPesanan)} • ${SUB_CV[x.sumber]} • ${rp(x.nilaiPesanan)}</span></span>${x.dokumen ? lencana('Sudah diisi', 'hijau') : lencana('Belum diisi', 'oranye')}</button><button type="button" data-aksi="formhapusdok" data-id="${esc(x.id)}" aria-label="Hapus dokumen ${esc(x.namaSekolah)} ${esc(x.nomorPesanan)}" class="${TOMBOL_HAPUS}">Hapus</button></div>`).join('')}</div>` + (l.length > s.batas ? `<button type="button" class="tombol" data-aksi="doklagi">Tampilkan lebih banyak (${jml(l.length - s.batas)})</button>` : '');
}
Halaman.cvdokumen = async () => {
  const s = st('cvdok', dokAwal()), desk = lebar(); if (!('draf' in s)) Object.assign(s, { ...dokAwal(), id: s.id }); cvKini = await Data.ambil('cv.list'); const t = trxDok();
  if (!t) { s.id = ''; return halCv('cvdokumen', 'Pilih pesanan, isi datanya, lalu unduh enam dokumennya.', `${desk ? '' : kotakCari('cvdok.q', 'Cari sekolah, nomor pesanan...')}<section id="daftardok" class="flex flex-col gap-gsm">${daftarDok()}</section>`, { cari: ['cvdok.q', 'Cari sekolah, nomor pesanan, atau invoice...'] }); }
  const [r, sek] = await Promise.all([Data.ambil('cv.dokumen', { id: t.id }), Data.ambil('cv.sekolah')]); SekolahCv = sek.daftar; if (St.cvdok.id !== t.id) return ''; if (!s.draf) s.draf = drafBaru(t, r);
  const d = s.draf, fotoIsi = r.foto.map((f, i) => `<figure>${FotoCv[f] ? `<img src="${esc(FotoCv[f])}" alt="Foto BAST ${i + 1}">` : `<div class="kotak redup" data-fotocv="${esc(f)}">Memuat…</div>`}<button type="button" class="tombol merah" data-aksi="hapusfotocv" data-f="${esc(f)}">Hapus Foto ${i + 1}</button></figure>`).join('');
  const isi = `<section class="${KARTU} p-gmd flex flex-wrap items-center justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-title-lg text-on-surface break-words">${esc(t.namaSekolah)}</p><p class="font-body text-label-md text-on-surface-variant break-words">${esc(t.nomorPesanan)} • ${SUB_CV[t.sumber]} • Nilai Pesanan ${rp(t.nilaiPesanan)}</p></div><div class="flex flex-wrap gap-gsm"><button type="button" class="tombol" data-aksi="pilihdok" data-id="">${ms('arrow_back', 'text-title-md')}Ganti Pesanan</button><button type="button" class="tombol merah" data-aksi="formhapusdok" data-id="${esc(t.id)}">Hapus Dokumen</button></div></section>
${kartuDok('Data Sekolah', r.sekolah && !r.isi ? 'Sudah terisi dari Data Sekolah. Periksa lagi sebelum diunduh.' : 'Tersimpan di menu Data Sekolah, jadi pesanan berikutnya dari sekolah yang sama terisi sendiri.', `<div class="flex flex-wrap items-end gap-gsm"><label class="isian flex flex-col gap-gxs flex-1 min-w-0"><span class="${LBL}">Ambil dari Data Sekolah</span><select data-ambilsekolah>${opsi([['', sek.daftar.length ? 'Pilih sekolah…' : 'Belum ada Data Sekolah']].concat(sek.daftar.map(s => [s.id, s.namaSekolah])), '')}</select></label><button type="button" class="tombol" data-aksi="simpankesekolah">${ms('save', 'text-title-md')}Simpan ke Data Sekolah</button></div><div class="kisi-form renggang">${MED_SEKOLAH.map(medDok).join('')}</div>`)}
${kartuDok('Nomor dan Tanggal Surat', `Nomor Pesanan, Nomor Invoice${t.nomorInvoice ? '' : ' (masih kosong)'}, dan Sumber Dana diambil dari transaksinya.`, `<div class="kisi-form renggang">${MED_SURAT.map(medDok).join('')}</div>`)}
${kartuDok('Daftar Barang', 'Dipakai di surat pesanan, berita acara, hasil pemeriksaan, dan invoice.', `<div>${d.barang.map(barisBarang).join('')}</div><div class="flex flex-wrap items-center justify-between gap-gsm"><button type="button" class="tombol" data-aksi="tambahbarangcv">${ms('add', 'text-title-md')}Tambah Barang</button><p class="font-body text-body-md text-on-surface-variant">Total <b id="totaldok" class="font-headline text-title-md tabular-nums text-on-surface">${totalDok()}</b></p></div>`)}
${kartuDok('Gambar BAST', `Foto serah terima barang, paling banyak 6. ${r.foto.length ? '' : 'Tanpa foto, dokumennya berisi kotak kosong untuk ditempeli.'}`, `<div class="foto-cv">${fotoIsi}</div>${r.foto.length < 6 ? `<label class="tombol">${ms('upload_file', 'text-title-md')}<span>Tambah Foto</span><input type="file" class="sr" data-fotobast accept="image/jpeg,image/png" multiple></label>` : ''}`)}`;
  const tombol = (k, l) => `<div class="pasangan-unduh flex gap-gsm"><button type="button" class="tombol" data-aksi="lihatdok" data-d="${k}" data-f="pdf" aria-label="Lihat ${l} PDF">PDF</button><button type="button" class="tombol" data-aksi="lihatdok" data-d="${k}" data-f="word" aria-label="Lihat ${l} Word">Word</button></div>`;
  const kanan = `<h2 class="font-headline text-title-lg text-on-surface">Lihat dan Unduh</h2><p class="font-body text-label-md text-on-surface-variant">Tekan PDF atau Word untuk melihat dulu. Berkasnya baru diunduh setelah Anda menekan Unduh.</p><div id="kurangdok">${kotakKurang(kurangDok(t, r))}</div>${DOKUMEN_CV.map(([k, l, i]) => `<div class="flex flex-col gap-gxs"><span class="flex items-center gap-gsm font-headline text-label-lg text-on-surface">${ms(i, 'text-title-md text-primary')}${l}</span>${tombol(k, l)}</div>`).join('')}`;
  setTimeout(muatFotoCv, 0);
  return halCv('cvdokumen', 'Isi datanya, lihat hasilnya, lalu unduh sebagai PDF atau Word.', isi, { kanan, bawah: `<div class="flex gap-gsm pasangan-unduh"><button type="button" class="utama kecil" data-aksi="lihatdok" data-d="semua" data-f="pdf">Semua PDF</button><button type="button" class="tombol" data-aksi="lihatdok" data-d="semua" data-f="word">Semua Word</button></div><button type="button" class="tombol" data-aksi="simpandok">${ms('save', 'text-title-md')}Simpan Data</button>` });
};
/* Memilih sekolah hanya mengisi kolomnya. Dokumen baru berubah setelah disimpan atau diunduh. */
document.addEventListener('change', e => {
  if (!e.target.matches || !e.target.matches('[data-ambilsekolah]')) return; const s = SekolahCv.find(x => x.id === e.target.value); if (!s) return;
  MED_SEKOLAH.forEach(([k]) => { St.cvdok.draf[k] = s[k]; $(`[data-dok="${k}"]`).value = s[k]; }); St.cvdok.kotor = true; $('#isi').firstElementChild.dataset.kotor = 1; segarKurang(); toast('Data ' + s.namaSekolah + ' dipakai');
});
Aksi.simpankesekolah = async () => {
  const t = trxDok(), nama = t.namaSekolah.trim().toLowerCase(), s = SekolahCv.find(x => x.namaSekolah.trim().toLowerCase() === nama), d = St.cvdok.draf;
  const r = await API.panggil('cv.sekolahSimpan', { id: s ? s.id : '', namaSekolah: t.namaSekolah, kotaTujuan: s && s.kotaTujuan || t.kotaTujuan, ...Object.fromEntries(MED_SEKOLAH.map(([k]) => [k, d[k]])) });
  Data.isi('cv.sekolah', undefined, r); await tampil(true); toast('Data ' + t.namaSekolah + (s ? ' diperbarui' : ' tersimpan'));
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
/* Pratinjau dulu. Berkas PDF atau Word baru dibuat saat tombol Unduh ditekan. */
let dokSiap = null;
Aksi.lihatdok = async b => {
  const s = St.cvdok, t = trxDok(), semua = b.dataset.d === 'semua', teks = b.textContent; b.textContent = 'Menyiapkan…';
  try {
    const r = await Data.ambil('cv.dokumen', { id: t.id }), foto = semua || b.dataset.d === 'gambar' ? await Promise.all(r.foto.map(async f => gambarSurat(await ambilFotoCv(t.id, f)))) : [], logo = r.profil.logo ? await gambarSurat(r.profil.logo) : null;
    const o = susunDokumenCv(t, isiDraf(s.draf), r.profil, foto, logo), judul = semua ? 'Dokumen Pesanan' : DOKUMEN_CV.find(x => x[0] === b.dataset.d)[1], l = semua ? DOKUMEN_CV.map(x => o[x[0]]) : [o[b.dataset.d]], word = b.dataset.f === 'word';
    dokSiap = { judul, l, nama: `${judul} - ${t.namaSekolah} - ${t.nomorPesanan}`.replace(/[\\/:*?"<>|]+/g, '-').slice(0, 150) };
    const tombol = (f, utama) => `<button type="button" class="${utama ? 'utama ringkas' : 'tombol'}" data-aksi="unduhdok" data-f="${f}">${ms('save', 'text-title-md')}Unduh ${f === 'word' ? 'Word' : 'PDF'}</button>`;
    dialog(`<header><div class="min-w-0"><h2>${esc(judul)}</h2><p class="redup break-words">${esc(t.namaSekolah)} • ${esc(t.nomorPesanan)}</p></div><button type="button" class="tombol" data-aksi="tutupdialog" aria-label="Tutup pratinjau">${ms('close', 'text-title-md')}</button></header><div class="lembaran" tabindex="0">${layarCv(judul, l)}</div><footer>${word ? '<p class="redup">Di Word, jarak barisnya bisa sedikit berbeda.</p>' : ''}<div class="flex flex-wrap gap-gsm">${word ? tombol('word', 1) + tombol('pdf') : tombol('pdf', 1) + tombol('word')}<button type="button" class="tombol" data-aksi="tutupdialog">Tutup</button></div></footer>`).classList.add('pratinjau-dok');
  } finally { b.textContent = teks; }
};
Aksi.unduhdok = async b => {
  const word = b.dataset.f === 'word', { judul, l, nama } = dokSiap; if (St.cvdok.kotor) await simpanDok();
  Ekspor.unduh((word ? wordCv : pdfCv)(judul, l), nama + (word ? '.docx' : '.pdf'), word ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf'); tutupForm(b); toast(judul + ' diunduh');
};

/* ---------- Hapus: isi dokumennya saja, atau beserta pesanannya ---------- */
Aksi.formhapusdok = b => {
  const x = cvKini.find(y => y.id === b.dataset.id), pilih = (v, judul, ket, aktif) => `<label class="pilih-hapus"><input type="radio" name="yang" value="${v}"${aktif ? ' checked' : ''}><span><b>${judul}</b><span class="redup">${ket}</span></span></label>`;
  dialog(`<form data-form="hapusdok"><h2>Hapus Dokumen</h2><p class="break-words"><b>${esc(x.namaSekolah)}</b><br>${esc(x.nomorPesanan)} • ${rp(x.nilaiPesanan)}</p><input type="hidden" name="id" value="${esc(x.id)}">${pilih('isi', 'Isi dokumen saja', 'Data surat, daftar barang, dan foto BAST dikosongkan. Pesanannya tetap ada.', true)}${pilih('pesanan', 'Pesanan beserta dokumennya', `Pesanan ini juga hilang dari ${SUB_CV[x.sumber]} dan Grafik Pendapatan.`)}<p class="catatan">Yang sudah dihapus tidak bisa dikembalikan dari aplikasi. Data Sekolah tidak ikut terhapus.</p><p class="salah" role="alert"></p><button class="utama bahaya">Hapus</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></form>`);
};
Form.hapusdok = async (d, f) => {
  const pesanan = d.yang === 'pesanan', r = selesaiCv(await API.panggil(pesanan ? 'cv.hapus' : 'cv.dokumenHapus', { id: d.id }));
  cvKini = r.daftar; St.cvdok = { ...dokAwal(), q: St.cvdok.q }; tutupForm(f); await tampil(); toast(pesanan ? 'Pesanan dan dokumennya dihapus' : 'Isi dokumen dihapus');
};

/* ---------- Data Sekolah ---------- */
function formSekolah(x, dalam) {
  const v = x || {};
  return `<form data-form="sekolahcv"${dalam ? ' data-dalam' : ''} class="flex flex-col gap-gmd">${dalam ? '' : `<h2>${v.id ? 'Ubah' : 'Isi'} Data Sekolah</h2>`}<input type="hidden" name="id" value="${esc(v.id || '')}"><div class="kisi-form renggang">${medan('namaSekolah', 'Nama Sekolah *', v.namaSekolah, 'required maxlength="120"', v.id ? '' : 'Tulis sama persis dengan nama di pesanannya.')}${medan('kotaTujuan', 'Kota Tujuan', v.kotaTujuan, 'maxlength="60"')}${MED_SEKOLAH.map(([k, l, m]) => medan(k, l, v[k], `maxlength="${m}"`)).join('')}</div><p class="salah" role="alert"></p>${dalam ? `<button class="utama ringkas">${ms('save', 'text-title-md')}Simpan Data Sekolah</button>` : `<button class="utama">Simpan</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button>${v.id ? `<button type="button" class="tombol merah" data-aksi="hapussekolah" data-id="${esc(v.id)}">Hapus Data Sekolah</button>` : ''}`}</form>`;
}
let sekolahKini = { daftar: [], belum: [] };
function daftarSekolah() {
  const q = St.cvsek.q.trim().toLowerCase(), cocok = s => !q || [s.namaSekolah, s.kotaTujuan, s.kepalaSekolah].join(' ').toLowerCase().includes(q), l = sekolahKini.daftar.filter(cocok), b = sekolahKini.belum.filter(cocok);
  const belum = b.length ? `<div class="catatan flex flex-col gap-gsm"><b>${jml(b.length)} sekolah punya pesanan, tetapi datanya belum disimpan</b><div class="flex flex-wrap gap-gsm">${b.slice(0, 30).map(s => `<button type="button" class="pil" data-aksi="isisekolah" data-n="${esc(s.namaSekolah)}">Isi ${esc(s.namaSekolah)}</button>`).join('')}</div></div>` : '';
  if (!l.length) return belum + (sekolahKini.daftar.length ? kosong('Tidak ada yang cocok', 'Ubah pencariannya.') : kosong('Belum ada Data Sekolah', 'Isi sekali saja. Setelah itu dokumen pesanan dari sekolah yang sama terisi sendiri.'));
  if (!lebar()) return belum + l.map(s => `<button type="button" data-aksi="ubahsekolah" data-id="${esc(s.id)}" class="${KARTU} p-gmd flex items-center justify-between gap-gsm text-left w-full"><span class="min-w-0"><span class="block font-headline text-title-md text-on-surface break-words">${esc(s.namaSekolah)}</span><span class="block font-body text-label-sm text-on-surface-variant break-words">${esc([s.kotaTujuan, s.kepalaSekolah].filter(Boolean).join(' • ') || 'Belum lengkap')}</span></span>${ms('chevron_right', 'text-title-lg text-on-surface-variant')}</button>`).join('');
  const K = [['Nama Sekolah', 'namaSekolah'], ['Kota Tujuan', 'kotaTujuan'], ['Alamat', 'alamatSekolah'], ['NPWP', 'npwpSekolah'], ['Kepala Sekolah', 'kepalaSekolah'], ['Bendahara', 'bendahara'], ['Pemeriksa', 'pemeriksa']];
  return `${belum}<div class="${KARTU} gulir tabel-cv" tabindex="0" role="region" aria-label="Daftar Data Sekolah"><table><thead><tr><th>No</th>${K.map(k => `<th>${k[0]}</th>`).join('')}</tr></thead><tbody>${l.map((s, i) => `<tr data-aksi="ubahsekolah" data-id="${esc(s.id)}" tabindex="0"><td>${i + 1}</td>${K.map(k => `<td>${esc(s[k[1]] || '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
Halaman.cvsekolah = async () => {
  st('cvsek', { q: '' }); sekolahKini = await Data.ambil('cv.sekolah'); const desk = lebar();
  return halCv('cvsekolah', 'Diisi sekali, lalu dipakai berulang di Dokumen Pesanan.', `${desk ? `<section class="${KARTU} p-glg flex flex-col gap-gmd"><h2 class="font-headline text-title-lg text-on-surface">Tambah Data Sekolah</h2>${formSekolah(null, true)}</section>` : `${kotakCari('cvsek.q', 'Cari sekolah, kota...')}<button type="button" class="utama" data-aksi="tambahsekolah">${ms('add')}Tambah Data Sekolah</button>`}<section id="daftarsekolah" class="flex flex-col gap-gsm">${daftarSekolah()}</section>`, { cari: ['cvsek.q', 'Cari sekolah, kota, atau kepala sekolah...'] });
};
Ubah.cvsek = () => { const d = $('#daftarsekolah'); if (d) d.innerHTML = daftarSekolah(); };
const bukaSekolah = x => dialog(formSekolah(x)).classList.add('lebar-dialog');
Aksi.tambahsekolah = () => bukaSekolah(null);
Aksi.ubahsekolah = b => bukaSekolah(sekolahKini.daftar.find(s => s.id === b.dataset.id));
Aksi.isisekolah = b => bukaSekolah(sekolahKini.belum.find(s => s.namaSekolah === b.dataset.n));
const selesaiSekolah = r => { Data.kosongkan(); Data.isi('cv.list', undefined, cvKini); Data.isi('cv.sekolah', undefined, r); };
Form.sekolahcv = async (d, f) => { selesaiSekolah(await API.panggil('cv.sekolahSimpan', d)); tutupForm(f); await tampil(true); toast('Data ' + d.namaSekolah.trim() + ' tersimpan'); };
Aksi.hapussekolah = async b => { if (!b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = 'Yakin hapus? Tekan sekali lagi'; return; } selesaiSekolah(await API.panggil('cv.sekolahHapus', { id: b.dataset.id })); tutupForm(b); await tampil(true); toast('Data sekolah dihapus'); };

/* ---------- Profil CV ---------- */
const MED_PROFIL = [['nama', 'Nama CV *', 100, 'required placeholder="CV Contoh Jaya"'], ['alamat', 'Alamat', 200], ['kota', 'Kota', 60], ['telepon', 'Telepon', 40, 'inputmode="tel"'], ['email', 'Email', 80], ['npwp', 'NPWP', 40], ['direktur', 'Nama Direktur', 80], ['jabatan', 'Jabatan Penanda Tangan', 60, 'placeholder="Direktur"'], ['bank', 'Bank', 60], ['rekening', 'Nomor Rekening', 40, 'inputmode="numeric"'], ['atasNama', 'Rekening Atas Nama', 80]];
Halaman.cvprofil = async () => {
  const p = await Data.ambil('cv.profil'), desk = lebar();
  return halCv('cvprofil', 'Dipakai untuk kop, tanda tangan, dan rekening di dokumen pesanan. Tidak mengubah identitas toko.', `<section class="${KARTU} p-glg"><form data-form="profilcv" class="flex flex-col gap-gmd"><div class="kisi-form renggang">${MED_PROFIL.map(([k, l, m, a]) => medan(k, l, p[k], `maxlength="${m}" ${a || ''}`)).join('')}</div><div class="flex flex-col gap-gsm"><span class="${LBL}">Logo CV</span>${kotakGambar('logo', 'logo', p.logo, 'Pilih Logo')}</div><p class="salah" role="alert"></p><button class="utama ringkas">${ms('save', 'text-title-md')}Simpan Profil CV</button></form></section>
<section class="flex ${desk ? 'flex-wrap' : 'flex-col'} gap-gsm">${desk ? '' : `<a href="#/beranda" class="tombol">${ms('storefront', 'text-title-md')}Buka ATM &amp; Toko</a>`}<button class="tombol merah" data-aksi="keluar">${ik('out')}Keluar</button></section>`);
};
Form.profilcv = async d => { const r = await API.panggil('cv.profilSimpan', d); Data.kosongkan(); Data.isi('cv.profil', undefined, r); await tampil(true); toast('Profil CV tersimpan'); };
