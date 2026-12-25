/* TOKO BJA - Pengaturan > Data lama: pindah data APPBJA, pembanding uji coba, mulai pakai penuh */
'use strict';
const tglAman = s => /^\d{4}-\d\d-\d\d$/.test(s || '') ? tglLengkap(s) : '';
const tandaOk = (ok, ya, belum) => `<span class="tanda ${ok ? 'hijau' : 'merah'}">${ok ? ya : belum}</span>`;
Atur.lama = async () => ({ isi: `<div class="flex flex-col gap-gmd">${await isiLama()}</div>` });
async function isiLama() {
  const d = await Data.ambil('peralihan.data');
  if (d.selesai) return `<section class="kartu kolom sempit"><h2>TOKO BJA dipakai penuh</h2><p>Sejak ${tglAman(d.selesai)}. APPBJA tidak dibaca lagi dan tetap utuh sebagai arsip.</p><button class="tombol" data-aksi="bukaperalihan">Buka lagi masa uji coba</button></section>`;
  const p = d.pindah, atur = `<form data-form="peralihan" class="panel-form"><div class="ruas"><label for="l-tautan">Tautan spreadsheet APPBJA</label><input id="l-tautan" name="tautan" type="text" autocomplete="off" placeholder="${d.terhubung ? 'Sudah terhubung. Isi hanya bila ingin mengganti' : 'https://docs.google.com/spreadsheets/d/...'}"${d.terhubung ? '' : ' required'}></div>
<div class="ruas"><label for="l-mulai">Hari pertama mencatat di TOKO BJA</label><input id="l-mulai" name="mulai" type="date" value="${esc(d.mulai || B.hariIni)}" required></div><small>Data APPBJA sebelum tanggal ini dipindahkan. Sejak tanggal ini, catat di kedua aplikasi.</small><p class="salah" role="alert"></p><button class="utama ringkas">${d.terhubung ? 'Simpan' : 'Hubungkan'}</button></form>`;
  if (!p) return `<section class="kartu kolom sempit"><h2>1. Hubungkan APPBJA</h2><p class="redup">Spreadsheet APPBJA hanya dibaca, tidak pernah diubah.</p>${d.galat ? `<p class="catatan">${esc(d.galat)}</p>` : ''}${atur}</section>`;
  const beda = p.berubah || p.hilang, ada = p.kelompok.some(x => x.lama);
  const uang = (x, k) => `<td class="ka">${rp(x.baru[k])}${Math.abs(x.lama[k] - x.baru[k]) < .01 ? '' : `<small class="gawat">APPBJA ${rp(x.lama[k])}</small>`}</td>`;
  const kurang = d.siap.filter(x => !x.ok).length;
  return `<section class="kartu kolom"><div class="antar"><h2>1. Pindah data lama</h2>${tandaOk(p.cocok, 'Sama', p.sudah ? 'Belum sama' : 'Belum pindah')}</div><p class="redup">Data sebelum ${tglAman(d.mulai)}. Data lama hanya menjadi riwayat dan laporan. Saldo dan stok tidak berubah.</p>
<div class="gulir rapat"><table><thead><tr><th>Data</th><th class="ka">Di APPBJA</th><th class="ka">Sudah pindah</th></tr></thead><tbody>${p.kelompok.map(x => `<tr><td>${esc(x.nama)}</td><td class="ka">${rp(x.totalLama)}<small>${jml(x.lama)} data</small></td><td class="ka">${rp(x.totalBaru)}<small>${jml(x.baru)} data</small></td></tr>`).join('')}</tbody></table></div>
${p.jumlahMasalah ? `<details><summary>${jml(p.jumlahMasalah)} baris tidak dapat dipindah</summary><p class="redup">Perbaiki di spreadsheet APPBJA, lalu buka lagi halaman ini.</p>${p.masalah.map(x => `<p>${esc(x)}</p>`).join('')}</details>` : ''}
${beda ? `<p class="catatan">${p.berubah ? jml(p.berubah) + ' data berubah' : ''}${p.berubah && p.hilang ? ' dan ' : ''}${p.hilang ? jml(p.hilang) + ' data dihapus' : ''} di APPBJA setelah dipindah. Hapus hasil pindah, lalu pindahkan ulang.</p>` : ''}
${!ada && !p.sudah ? '<p class="catatan">Tidak ada data sebelum tanggal mulai.</p>' : ''}
<div class="aksi">${ada && !p.cocok && !beda ? `<button class="utama ringkas" data-aksi="pindahlama">${ik('swap')}Pindahkan sekarang</button>` : ''}${p.sudah ? '<button class="tombol merah" data-aksi="hapuslama">Hapus hasil pindah</button>' : ''}</div>
<details><summary>Ganti spreadsheet atau tanggal mulai</summary>${atur}</details></section>
<section class="kartu kolom"><div class="antar"><h2>2. Uji coba berdampingan</h2>${tandaOk(d.runtut >= 3, d.runtut + ' hari cocok', d.runtut + ' dari 3 hari')}</div><p class="redup">Angka TOKO BJA per hari. Yang berbeda diberi angka APPBJA di bawahnya.</p>
${d.banding.length ? `<div class="gulir rapat"><table><thead><tr><th>Tanggal</th><th>Hasil</th><th class="ka">Uang masuk toko</th><th class="ka">Keuntungan ATM</th><th class="ka">Pindah saldo</th><th class="ka">Biaya pindah</th></tr></thead><tbody>${d.banding.map(x => `<tr><td>${esc(tglPendek(x.tanggal))}</td><td>${x.berjalan && !x.cocok ? '<span class="tanda">Berjalan</span>' : tandaOk(x.cocok, 'Cocok', 'Berbeda')}</td>${['toko', 'atm', 'pindah', 'biaya'].map(k => uang(x, k)).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="redup">Belum ada catatan sejak tanggal mulai.</p>'}<button class="tombol" data-aksi="cekbanding">${ik('sync')}Periksa lagi</button></section>
<section class="kartu kolom"><h2>3. Mulai pakai penuh</h2>${d.siap.map(x => `<div class="antar"><span>${esc(x.teks)}</span>${tandaOk(x.ok, 'Sudah', 'Belum')}</div>`).join('')}<button class="utama ringkas" data-aksi="selesailama" data-kurang="${kurang}"${p.cocok ? '' : ' disabled'}>Mulai pakai penuh</button>${p.cocok ? '' : '<small>Tombol aktif setelah data lama pindah dan jumlahnya sama.</small>'}</section>`;
}
const muatLama = () => { Data.kosongkan(); return tampil(true); };
Form.peralihan = async d => { await API.panggil('peralihan.atur', d); await muatLama(); toast('APPBJA terhubung'); };
const yakin = (judul, isi, aksi, tombol, merah) => dialog(`<form data-form="${aksi}"><h2>${judul}</h2><p>${isi}</p><p class="salah" role="alert"></p><button class="utama${merah ? ' bahaya' : ''}">${tombol}</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></form>`);
Aksi.pindahlama = () => yakin('Pindahkan data lama?', 'Data APPBJA disalin ke TOKO BJA. Proses ini aman diulang dan tidak menggandakan data.', 'pindahlama', 'Pindahkan');
Form.pindahlama = async (d, f) => { const r = await API.panggil('peralihan.pindah'); tutupForm(f); await muatLama(); toast(`${jml(r.dipindah)} data dipindahkan${r.pengguna ? `, ${jml(r.pengguna)} pengguna ditambahkan nonaktif` : ''}`); };
Aksi.hapuslama = () => yakin('Hapus hasil pindah?', 'Hanya salinan data lama di TOKO BJA yang dihapus. Data asli di APPBJA dan transaksi baru tidak tersentuh. Anda bisa memindahkannya lagi.', 'hapuslama', 'Hapus hasil pindah', true);
Form.hapuslama = async (d, f) => { const r = await API.panggil('peralihan.hapus'); tutupForm(f); await muatLama(); toast(`${jml(r.dihapus)} data dihapus`); };
Aksi.cekbanding = async () => { await muatLama(); toast('Sudah diperiksa'); };
Aksi.selesailama = b => yakin('Mulai pakai penuh?', (+b.dataset.kurang ? `<b>Masih ada ${b.dataset.kurang} syarat yang belum terpenuhi.</b> ` : '') + 'Setelah ini catat hanya di TOKO BJA. Pembanding berhenti dan hasil pindah data dikunci.', 'selesailama', 'Mulai pakai penuh');
Form.selesailama = async (d, f) => { await API.panggil('peralihan.selesai', { selesai: true }); tutupForm(f); await muatLama(); };
Aksi.bukaperalihan = async () => { await API.panggil('peralihan.selesai', { selesai: false }); await muatLama(); };
