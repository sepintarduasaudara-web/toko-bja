/* TOKO BJA - File Masuk: file yang dikirim pelanggan lewat QR, dan QR untuk ditempel di meja kasir */
'use strict';
let fileKini = [], fileKenal = null;
const ukuranFile = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const tautanKirim = k => new URL('kirim.html?k=' + k, location.href).href;
function saringFile() { const s = St.fm, q = s.q.trim().toLowerCase(); return fileKini.filter(x => (s.tab === 'semua' || x.status === s.tab) && (!q || [x.nomor, x.nama, x.keperluan, x.catatan].join(' ').toLowerCase().includes(q))); }
function kartuFile(x) {
  const a = `data-id="${esc(x.id)}"`, kurang = x.jumlah > x.berkas.length;
  return `<article class="${KARTU} min-w-0 p-gmd flex flex-col gap-gsm"><div class="flex items-start justify-between gap-gsm"><div class="flex items-center gap-gsm min-w-0"><span class="rounded-md bg-tertiary-container text-on-tertiary-container px-gsm py-gsm font-headline text-title-lg tabular-nums whitespace-nowrap">${esc(x.nomor)}</span><div class="min-w-0"><p class="font-headline text-title-md text-on-surface break-words">${esc(x.nama)}</p><p class="font-body text-label-md text-on-surface-variant">${esc(x.keperluan)} • ${x.tanggal === B.hariIni ? 'Hari ini' : esc(tglPendek(x.tanggal))} ${esc(x.waktu.slice(11, 16))}</p></div></div>${x.status === 'baru' ? lencana('Baru', 'oranye') : lencana('Selesai', 'hijau')}</div>
${x.catatan ? `<p class="rounded-md bg-isian p-gsm font-body text-body-md text-on-surface break-words">${esc(x.catatan)}</p>` : ''}${kurang ? `<p class="catatan">Baru masuk ${x.berkas.length} dari ${x.jumlah} file. Tanyakan ke pelanggan sebelum mencetak.</p>` : ''}
<ul class="flex flex-col gap-gxs">${x.berkas.map(b => { const lihat = /^image\/|pdf$/.test(b.mime), d = `${a} data-ke="${b.ke}"`; return `<li class="flex items-center gap-gxs"><button type="button" data-aksi="bukafile" ${d} class="flex-1 min-w-0 min-h-[44px] px-gsm rounded-md border border-outline-variant flex items-center gap-gsm text-left hover:bg-surface-container">${ms(/^image/.test(b.mime) ? 'image' : /pdf$/.test(b.mime) ? 'picture_as_pdf' : 'receipt', 'text-title-lg text-on-surface-variant')}<span class="flex-1 min-w-0 truncate font-body text-body-md text-on-surface">${esc(b.nama)}</span><span class="font-body text-label-sm text-on-surface-variant whitespace-nowrap">${ukuranFile(b.byte)}</span></button>${lihat ? `<button type="button" data-aksi="unduhfile" ${d} aria-label="Unduh ${esc(b.nama)}" title="Unduh" class="tombol">${ms('download', 'text-title-md')}</button>` : ''}</li>`; }).join('')}</ul>
<div class="flex flex-wrap gap-gsm"><button type="button" class="tombol ${x.status === 'baru' ? 'hijau' : ''}" data-aksi="statusfile" ${a} data-v="${x.status === 'baru' ? 'selesai' : 'baru'}">${ms(x.status === 'baru' ? 'task_alt' : 'history', 'text-title-md')}${x.status === 'baru' ? 'Selesai' : 'Kembalikan ke Baru'}</button><button type="button" class="tombol" data-aksi="pesandarifile" ${a}>${ms('add', 'text-title-md')}Buat Pesanan</button><a class="tombol" href="${esc(x.folder)}" target="_blank" rel="noopener">${ms('folder', 'text-title-md')}Buka di Drive</a>${milik() ? `<button type="button" class="tombol merah" data-aksi="hapusfile" ${a}>Hapus</button>` : ''}</div></article>`;
}
const isiFile = () => { const l = saringFile(); return l.length ? `<div class="dua-lajur items-start">${l.slice(0, 60).map(kartuFile).join('')}</div>` : kosong(St.fm.q ? 'Tidak ditemukan' : St.fm.tab === 'baru' ? 'Belum ada file baru' : 'Belum ada file', 'File muncul di sini setelah pelanggan scan QR dan mengirim.'); };
Halaman.filemasuk = async () => {
  fileKini = await Data.ambil('kirim.list'); const s = st('fm', { tab: 'baru', q: '' }), n = k => fileKini.filter(x => x.status === k).length;
  if (new Date().toDateString() !== localStorage.bja_bersih) { localStorage.bja_bersih = new Date().toDateString(); API.panggil('kirim.bersih').catch(() => { }); }
  const qr = `<button type="button" data-aksi="qrkirim" class="min-h-[44px] px-gmd rounded-full bg-tertiary text-on-tertiary font-headline text-label-md inline-flex items-center gap-gxs shrink-0">${ms('qr_code_2', 'text-title-md')}<span>QR Pelanggan</span></button>`;
  const isi = `${pil('fm.tab', [['baru', `Baru (${n('baru')})`], ['selesai', `Selesai (${n('selesai')})`], ['semua', 'Semua']], s.tab)}<div id="hasil">${isiFile()}</div>`;
  return lebar() ? meja({ cari: ['fm.q', 'Cari nomor, nama, atau keperluan...'], isi: judulMeja('File Masuk', 'File dari pelanggan 30 hari terakhir. Tersimpan juga di Google Drive.', qr) + isi }) : hp({ kepala: judulHp('File Masuk', '<p class="font-body text-label-md text-on-surface-variant">30 hari terakhir</p>', qr), atas: '', isi: kotakCari('fm.q', 'Cari nomor atau nama...') + isi });
};
Ubah.fm = k => { if (k === 'q') $('#hasil').innerHTML = isiFile(); };
/* Pengingat di halaman Pesanan */
const adaFile = () => Lencana.filemasuk ? `<a href="#/filemasuk" class="rounded-md bg-warning-container text-on-warning-container p-gmd flex items-center justify-between gap-gsm"><span class="flex items-center gap-gsm font-headline text-label-lg">${ms('upload_file', 'text-title-lg')}${Lencana.filemasuk} kiriman file belum dikerjakan</span>${ms('chevron_right', 'text-title-lg')}</a>` : '';

async function isiFileServer(b) { const r = await API.panggil('kirim.ambil', { id: b.dataset.id, ke: Number(b.dataset.ke) }, 180000), s = atob(r.data), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return { nama: r.nama, url: URL.createObjectURL(new Blob([u], { type: r.mime })) }; }
Aksi.unduhfile = async b => { toast('Mengambil file…'); const f = await isiFileServer(b), a = document.createElement('a'); a.href = f.url; a.download = f.nama; a.click(); setTimeout(() => URL.revokeObjectURL(f.url), 60000); };
Aksi.bukafile = async b => {
  const x = fileKini.find(y => y.id === b.dataset.id).berkas.find(y => y.ke === Number(b.dataset.ke)); if (!/^image\/|pdf$/.test(x.mime)) return Aksi.unduhfile(b);
  const w = open('', '_blank'); if (!w) return Aksi.unduhfile(b); // tab dibuka sebelum menunggu server, supaya tidak dianggap iklan
  w.document.title = x.nama; w.document.body.textContent = 'Memuat file…';
  try { w.location = (await isiFileServer(b)).url; } catch (e) { w.close(); throw e; }
};
async function ubahFile(aksi, isi, pesan) { await API.panggil(aksi, isi); Data.kosongkan(); await tampil(true); segarLencana(); toast(pesan); }
Aksi.statusfile = b => ubahFile('kirim.status', { id: b.dataset.id, status: b.dataset.v }, b.dataset.v === 'selesai' ? 'Ditandai selesai' : 'Dikembalikan ke Baru');
Aksi.hapusfile = b => { if (!b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = 'Pindahkan ke Sampah Drive?'; return; } return ubahFile('kirim.hapus', { id: b.dataset.id }, 'Dipindahkan ke Sampah Google Drive'); };
Aksi.pesandarifile = b => { const x = fileKini.find(y => y.id === b.dataset.id); formPesanan(null, { kirimanId: x.id, namaPelanggan: x.nama, jenisCetak: x.keperluan === 'Lainnya' ? '' : x.keperluan, spesifikasi: x.catatan }); };

/* ---------- QR untuk pelanggan ---------- */
let qrKini = null;
const isiQr = () => `<h2>QR kirim file</h2><p class="redup">Cetak dan tempel di meja kasir. Pelanggan cukup scan dengan kamera HP.</p><div class="qr-kirim">${QR.svg(tautanKirim(qrKini.kode))}</div><button type="button" class="utama" data-aksi="cetakqr">${ms('print', 'text-title-lg')}Cetak poster</button><button type="button" class="tombol" data-aksi="salinqr">${ms('content_copy', 'text-title-md')}Salin tautan</button>
${milik() ? `<label for="q-hapus">Kiriman yang sudah selesai</label><select id="q-hapus" data-hapuskirim>${opsi([['30', 'Masuk Sampah Drive setelah 30 hari'], ['90', 'Masuk Sampah Drive setelah 90 hari'], ['0', 'Simpan terus']], String(qrKini.hapus))}</select><button type="button" class="tombol merah" data-aksi="gantiqr">Ganti QR (yang lama tidak berlaku)</button>` : ''}<button type="button" class="tombol" data-aksi="tutupdialog">Tutup</button>`;
Aksi.qrkirim = async () => { qrKini = await API.panggil('kirim.qr'); dialog(isiQr()); };
Aksi.salinqr = async () => { await navigator.clipboard.writeText(tautanKirim(qrKini.kode)); toast('Tautan tersalin'); };
Aksi.gantiqr = async b => {
  if (!b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = 'Poster lama harus diganti. Tekan lagi untuk lanjut'; return; }
  qrKini = await API.panggil('kirim.atur', { ganti: true }); b.closest('dialog').innerHTML = isiQr(); toast('QR baru siap dicetak');
};
document.addEventListener('change', async e => { if (!('hapuskirim' in e.target.dataset)) return; try { qrKini = await API.panggil('kirim.atur', { hapus: e.target.value }); toast('Tersimpan'); } catch (x) { e.target.value = String(qrKini.hapus); toast(x.message, true); } });
const poster = () => `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>QR Kirim File</title><style>@page{size:A5 portrait;margin:10mm}*{box-sizing:border-box;margin:0}body{font-family:"Plus Jakarta Sans",Arial,sans-serif;color:#0B1530;text-align:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}.k{border:2px solid #0B1530;border-radius:18px;padding:8mm 8mm 7mm}h1{font-size:30px;line-height:1.15}h2{font-size:16px;margin-bottom:3mm}p{font-size:15px;margin-top:2mm}svg{width:80mm;height:80mm;display:block;margin:3mm auto}ol{list-style:none;padding:0;text-align:left;width:max-content;max-width:100%;margin:0 auto;font-size:16px;line-height:1.7}small{display:block;margin-top:4mm;font-size:12px}</style></head><body><div class="k"><h2>${esc(B.toko.nama)}</h2><h1>Kirim File di Sini</h1><p>Cetak foto, print, dan foto copy</p>${QR.svg(tautanKirim(qrKini.kode))}<ol><li><b>1.</b> Scan QR dengan kamera HP</li><li><b>2.</b> Isi nama, keperluan, dan pilih file</li><li><b>3.</b> Tunjukkan nomor antrean ke kasir</li></ol><small>JPG, PNG, PDF, atau Word. Maksimal 20 MB per file.</small></div></body></html>`;
Aksi.cetakqr = async () => {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; f.srcdoc = poster();
  await new Promise(ok => { f.onload = ok; document.body.append(f); }); f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000);
};

/* ---------- Kiriman baru diperiksa berkala: tiap 20 detik di halaman ini, tiap 1 menit di halaman lain ---------- */
function catatFile(l) {
  Lencana.filemasuk = l.filter(x => x.status === 'baru').length;
  const baru = fileKenal ? l.filter(x => x.status === 'baru' && !fileKenal.has(x.id)) : []; fileKenal = new Set(l.map(x => x.id));
  if (baru.length) toast(baru.length > 1 ? baru.length + ' kiriman file baru' : `File baru ${baru[0].nomor} dari ${baru[0].nama}`);
}
let detikFile = 0;
setInterval(async () => {
  const di = location.hash === '#/filemasuk'; if (!B || B.gantiPin || document.hidden || !boleh('filemasuk') || ++detikFile < (di ? 2 : 6)) return; detikFile = 0;
  try { const lama = JSON.stringify(fileKini), l = await API.panggil('kirim.list'); if (!B) return; Data.isi('kirim.list', undefined, l); catatFile(l); gambarLencana(); if (di && JSON.stringify(l) !== lama && !sibuk()) tampil(true); } catch (e) { }
}, 10000);
