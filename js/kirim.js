/* TOKO BJA - Halaman pelanggan: kirim file untuk dicetak, dibuka dari QR di meja kasir. Tanpa login. */
'use strict';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
const kode = new URLSearchParams(location.search).get('k') || '';
const KEPERLUAN = [['Cetak Foto', 'image'], ['Print Dokumen', 'print'], ['Foto Copy', 'content_copy'], ['Lainnya', 'edit_note']];
const MAKS_FILE = 10, MAKS_BYTE = 20 * 1048576, TERIMA = 'image/jpeg,image/png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.jpg,.jpeg,.png,.pdf,.doc,.docx';
const ukuran = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const baru = () => ({ id: uid(), nama: '', keperluan: 'Cetak Foto', catatan: '', file: [], ke: 0, nomor: '', kirim: false, galat: '', tahap: '' });
let S = baru(), toko = 'Toko BJA', tolak = '';

const KARTU = 'rounded-lg bg-kartu border border-outline-variant', LBL = 'font-body text-label-md text-on-surface';
const kepala = () => `<header class="flex items-center gap-gsm"><div class="w-11 h-11 rounded-md bg-primary flex items-center justify-center text-on-primary shrink-0">${ms('store', 'text-headline-sm', 1)}</div><div class="min-w-0"><p class="font-headline text-title-lg text-on-surface leading-tight">${esc(toko)}</p><p class="font-body text-label-md text-on-surface-variant">Kirim file untuk dicetak</p></div></header>`;
const bungkus = isi => `<main class="min-h-[100dvh] px-page-margin py-glg max-w-md mx-auto flex flex-col gap-glg">${kepala()}${isi}</main>`;
const barisFile = (f, i) => `<li class="flex items-center gap-gsm p-gsm rounded-md bg-isian border border-outline-variant">${f.gambar ? `<img src="${f.gambar}" alt="" class="w-12 h-12 rounded-sm object-cover shrink-0">` : `<span class="w-12 h-12 rounded-sm bg-surface-container flex items-center justify-center shrink-0">${ms('receipt', 'text-title-lg')}</span>`}<span class="flex-1 min-w-0"><span class="block font-body text-body-md text-on-surface truncate">${esc(f.nama)}</span><span class="block font-body text-label-sm text-on-surface-variant">${ukuran(f.isi.size)}${f.sudah ? ' • Terkirim' : ''}</span></span>${f.sudah ? ms('check_circle', 'text-success text-title-lg shrink-0') : S.kirim ? '' : `<button type="button" data-hapus="${i}" aria-label="Hapus ${esc(f.nama)}" class="w-11 h-11 rounded-full flex items-center justify-center text-error shrink-0">${ms('close', 'text-title-lg')}</button>`}</li>`;

function gambar() {
  if (tolak) { $('#app').innerHTML = bungkus(`<section class="${KARTU} segera">${ms('qr_code_2', 'text-[48px] text-on-surface-variant')}<h1 class="font-headline text-title-lg">QR tidak berlaku</h1><p class="redup">${esc(tolak)}</p></section>`); return; }
  if (S.tahap === 'selesai') { $('#app').innerHTML = bungkus(`<section class="${KARTU} segera" role="status">${ms('check_circle', 'text-[48px] text-success', 1)}<h1 class="font-headline text-title-lg">File sudah terkirim</h1><p class="redup">Tunjukkan nomor ini ke kasir</p><p class="nomor-kirim">${esc(S.nomor)}</p><p class="font-body text-body-md text-on-surface">${esc(S.nama.trim())} • ${esc(S.keperluan)} • ${S.file.length} file</p></section><button type="button" id="lagi" class="tombol">${ms('add', 'text-title-md')}Kirim file lain</button>`); return; }
  const kunci = S.kirim || S.nomor ? 'disabled' : '', n = S.file.filter(f => f.sudah).length;
  $('#app').innerHTML = bungkus(`<form class="flex flex-col gap-glg" novalidate>
<label class="isian flex flex-col gap-gxs"><span class="${LBL}">Nama Anda</span><input name="nama" value="${esc(S.nama)}" maxlength="60" autocomplete="name" placeholder="Contoh: Budi" ${kunci}></label>
<fieldset class="flex flex-col gap-gxs" ${kunci}><legend class="${LBL} pb-gxs">Keperluan</legend><div class="grid grid-cols-2 gap-gsm">${KEPERLUAN.map(([k, i]) => `<button type="button" data-perlu="${k}" aria-pressed="${k === S.keperluan}" class="pilih-perlu">${ms(i, 'text-title-lg')}<span>${k}</span></button>`).join('')}</div></fieldset>
<label class="isian flex flex-col gap-gxs"><span class="${LBL}">Catatan (boleh kosong)</span><textarea name="catatan" maxlength="300" rows="2" placeholder="Contoh: 4x6, 10 lembar, glossy" ${kunci}>${esc(S.catatan)}</textarea></label>
<div class="flex flex-col gap-gsm"><span class="${LBL}">File (${S.file.length} dari ${MAKS_FILE})</span>${S.file.length ? `<ul class="flex flex-col gap-gsm">${S.file.map(barisFile).join('')}</ul>` : ''}
${S.kirim || S.file.length >= MAKS_FILE ? '' : `<label class="unggah-kirim">${ms('upload_file', 'text-[32px]')}<b>${S.file.length ? 'Tambah file' : 'Pilih foto atau dokumen'}</b><small>JPG, PNG, PDF, atau Word. Maksimal 20 MB per file.</small><input type="file" class="sr" multiple accept="${TERIMA}"></label>`}</div>
${S.kirim ? `<div class="flex flex-col gap-gxs" role="status"><div class="maju"><i style="width:${Math.round((n + .3) / (S.file.length + .3) * 100)}%"></i></div><p class="redup text-center">Mengirim file ${Math.min(n + 1, S.file.length)} dari ${S.file.length}. Jangan tutup halaman ini.</p></div>` : ''}
<div class="flex flex-col gap-gsm"><p class="salah" role="alert">${esc(S.galat)}</p><button class="utama" ${S.kirim ? 'disabled' : ''}>${S.kirim ? 'Mengirim…' : S.nomor ? 'Lanjutkan mengirim' : 'Kirim'}</button><p class="font-body text-label-sm text-center text-on-surface-variant">File hanya dilihat petugas toko untuk keperluan cetak.</p></div></form>`);
}
const keGalat = m => { S.galat = m; gambar(); const x = $('.salah'); if (x && m) x.scrollIntoView({ block: 'center' }); };
const bacaFile = f => new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => gagal(new Error('File tidak dapat dibaca. Pilih ulang filenya.')); r.readAsDataURL(f); });

async function kirim() {
  if (S.kirim) return;
  if (!S.nama.trim()) { keGalat('Isi nama Anda dulu.'); $('[name=nama]').focus(); return; }
  if (!S.file.length) return keGalat('Pilih minimal satu file.');
  S.kirim = true; S.galat = ''; gambar();
  try {
    const jumlah = S.file.length;
    if (!S.nomor) S.nomor = (await API.panggil('kirim.mulai', { kode, id: S.id, nama: S.nama, keperluan: S.keperluan, catatan: S.catatan, jumlah })).nomor;
    for (const f of S.file) {
      if (f.sudah) continue;
      f.ke = f.ke || ++S.ke; // urutan tetap sama saat diulang, supaya server tidak menyimpan dua kali
      await API.panggil('kirim.berkas', { kode, id: S.id, ke: f.ke, jumlah, nama: f.nama, data: await bacaFile(f.isi) }, 240000);
      f.sudah = true; gambar();
    }
    S.tahap = 'selesai';
  } catch (e) { S.galat = e.kode === 'JARINGAN' ? 'Internet terputus. Tekan Lanjutkan, file yang sudah terkirim tidak diulang.' : e.message; if (e.kode === 'KODE') tolak = e.message; }
  S.kirim = false; gambar(); scrollTo(0, S.galat ? document.body.scrollHeight : 0);
}
document.addEventListener('submit', e => { e.preventDefault(); kirim(); });
document.addEventListener('input', e => { if (e.target.name) S[e.target.name] = e.target.value; });
document.addEventListener('change', e => {
  if (e.target.type !== 'file') return; const salah = [];
  for (const f of e.target.files) {
    let nama = f.name || 'file'; if (!/\.(jpe?g|png|pdf|docx?)$/i.test(nama)) { const x = { 'image/jpeg': '.jpg', 'image/png': '.png', 'application/pdf': '.pdf' }[f.type]; if (!x) { salah.push(`${nama}: jenis file tidak didukung.`); continue; } nama += x; }
    if (!f.size) { salah.push(`${nama}: file kosong.`); continue; }
    if (f.size > MAKS_BYTE) { salah.push(`${nama}: lebih dari 20 MB. Minta bantuan kasir.`); continue; }
    if (S.file.some(x => x.nama === nama && x.isi.size === f.size)) continue;
    if (S.file.length >= MAKS_FILE) { salah.push(`Maksimal ${MAKS_FILE} file sekali kirim.`); break; }
    S.file.push({ nama, isi: f, gambar: /^image\//.test(f.type) ? URL.createObjectURL(f) : '' });
  }
  S.galat = salah.join(' '); gambar();
});
document.addEventListener('click', e => {
  const p = e.target.closest('[data-perlu]'), h = e.target.closest('[data-hapus]');
  if (p) { S.keperluan = p.dataset.perlu; document.querySelectorAll('[data-perlu]').forEach(x => x.setAttribute('aria-pressed', x === p)); }
  if (h) { const f = S.file.splice(Number(h.dataset.hapus), 1)[0]; if (f.gambar) URL.revokeObjectURL(f.gambar); S.galat = ''; gambar(); }
  if (e.target.closest('#lagi')) { S.file.forEach(f => f.gambar && URL.revokeObjectURL(f.gambar)); const nama = S.nama; S = baru(); S.nama = nama; gambar(); }
});
addEventListener('beforeunload', e => { if (S.kirim) e.preventDefault(); });
gambar();
API.panggil('kirim.info', { kode }).then(r => { if (r.toko && r.toko !== toko) { toko = r.toko; document.title = 'Kirim File | ' + toko; $('header p').textContent = toko; } }, e => { if (e.kode === 'KODE') { tolak = e.message; gambar(); } });
