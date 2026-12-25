/* TOKO BJA - Edit dan hapus transaksi dari Riwayat (Pemilik) */
'use strict';
const bolehUbah = x => milik() && !x.lama && ['aktif', 'menunggu'].includes(x.status);
const tombolUbahTrx = x => {
  if (!milik() || x.status === 'diajukan batal') return ''; const atr = `data-t="${x.t}" data-id="${esc(x.id)}"`;
  return `<div class="grid ${bolehUbah(x) ? 'grid-cols-2' : ''} gap-gsm">${bolehUbah(x) ? `<button type="button" class="tombol" data-aksi="ubahtrx" ${atr}>${ms('edit', 'text-title-md')}Edit</button>` : ''}<button type="button" class="tombol merah" data-aksi="mintahapustrx" ${atr}>${ms('delete', 'text-title-md')}Hapus</button></div>`;
};
/* Akun yang sekarang nonaktif tetap ada di pilihan, supaya tidak terganti tanpa sengaja */
const denganKini = (l, v) => l.some(x => x[0] === v) || !v ? l : [[v, 'Tidak diubah']].concat(l);
const pilihUbah = (n, label, l, v) => `<label for="d-${n}">${label}</label><select id="d-${n}" name="${n}">${opsi(denganKini(l, v), v)}</select>`;
const akunSemua = () => akunOpsi().concat([['modal-pemilik', 'Modal Pemilik']]);
const ISI_UBAH = {
  atm: d => pilihUbah('jenis', 'Jenis transaksi', JENIS.map(j => [j[0], j[1]]), d.jenis) + pilihUbah('channel', 'Channel', digital().map(a => [a.id, a.nama]), d.channel) + inpRp('nominal', 'Nominal', d.nominal, 'required') + `<div class="grid grid-cols-2 gap-gsm"><div class="panel-form">${inpRp('adminPelanggan', 'Biaya admin', d.adminPelanggan)}</div><div class="panel-form">${inpRp('biayaBank', 'Biaya bank', d.biayaBank)}</div></div>` + pilihUbah('caraBayarAdmin', 'Admin dibayar', [['tunai', 'Tunai'], ['digital', 'Digital']], d.caraBayarAdmin) + inp('noTujuan', 'No tujuan / rekening', d.noTujuan, 'maxlength="40"') + inp('namaPelanggan', 'Nama pelanggan', d.namaPelanggan, 'maxlength="60"') + inp('keterangan', 'Keterangan', d.keterangan, 'maxlength="200"'),
  pindah: d => pilihUbah('dari', 'Dari akun', akunSemua(), d.dari) + pilihUbah('ke', 'Ke akun', akunSemua(), d.ke) + inpRp('nominal', 'Nominal', d.nominal, 'required') + inpRp('biayaAdmin', 'Biaya admin', d.biayaAdmin) + inp('keterangan', 'Keterangan', d.keterangan, 'maxlength="200"'),
  keluar: d => pilihUbah('unit', 'Untuk', [['ATM', 'ATM Mini'], ['Toko', 'Toko'], ['Umum', 'Umum']], d.unit) + pilihUbah('kategori', 'Kategori', KELUAR.map(k => [k, k]), d.kategori) + pilihUbah('akunSumber', 'Dibayar dari', akunOpsi(), d.akunSumber) + inpRp('jumlah', 'Jumlah', d.jumlah, 'required') + inp('keterangan', 'Keterangan', d.keterangan, 'maxlength="200"'),
  jual: d => `<div class="flex flex-col gap-gxs">${d.item.map(i => `<div class="rounded-md bg-isian p-gsm flex items-center justify-between gap-gsm"><span class="min-w-0"><span class="block font-headline text-label-lg break-words">${esc(i.nama)}</span><span class="block font-body text-label-sm text-on-surface-variant tabular-nums">${rp(i.harga)} / ${esc(i.satuan || 'pcs')}</span></span><input data-qty="${esc(i.id)}" data-harga="${i.harga}" value="${i.qty}" inputmode="numeric" maxlength="6" aria-label="Jumlah ${esc(i.nama)}" class="jml tabular-nums"></div>`).join('')}</div><small>Isi 0 untuk mengeluarkan barang dari nota. Untuk menambah barang lain, hapus nota ini lalu catat lagi.</small>` + inpRp('diskon', 'Diskon', d.diskon) + `<p class="flex items-center justify-between font-headline text-title-md">Total <span id="totalubah" class="tabular-nums"></span></p>` + (d.metodeBayar ? pilihUbah('metodeBayar', d.sekaligus ? 'Metode bayar' : 'Metode pembayaran pertama', metodeAda(), d.metodeBayar) : '') + inp('pelanggan', 'Nama pelanggan', d.pelanggan, 'maxlength="60"' + (d.sekaligus ? '' : ' required')) + inp('noHp', 'Nomor HP', d.noHp, 'maxlength="30" inputmode="tel"'),
  bayar: d => inpRp('jumlah', 'Jumlah dibayar', d.jumlah, 'required') + pilihUbah('metodeBayar', 'Cara bayar', metodeAda(), d.metodeBayar),
  stok: d => `<p class="redup">${esc(d.nama)}</p>` + inp('qty', `Jumlah dibeli (${esc(d.satuan || 'pcs')})`, String(d.qty).replace('.', ','), 'inputmode="decimal" required') + inpRp('total', 'Total harga beli', d.total, 'required') + pilihUbah('akunBayar', 'Dibayar dari', akunOpsi(), d.akunBayar) + inp('keterangan', 'Keterangan', d.keterangan, 'maxlength="200"')
};
ISI_UBAH.cicil = ISI_UBAH.bayar;
Aksi.ubahtrx = async b => {
  const { t, id } = b.dataset, d = await API.panggil('riwayat.ambil', { t, id }); tutupForm(b);
  const w = dialog(`<form data-form="ubahtrx"><h2>Edit ${esc({ atm: 'transaksi ATM', pindah: 'pindah saldo', jual: 'penjualan ' + (d.noNota || ''), bayar: 'pembayaran pesanan', cicil: 'pembayaran nota', keluar: 'pengeluaran', stok: 'pembelian stok' }[t])}</h2><input type="hidden" name="t" value="${t}"><input type="hidden" name="id" value="${esc(id)}">${inp('tanggal', 'Tanggal', d.tanggal, `type="date" max="${esc(d.maks)}" required`)}${ISI_UBAH[t](d)}<p class="catatan">${t === 'jual' || t === 'stok' ? 'Saldo dan stok' : 'Saldo'} ikut disesuaikan sebesar selisihnya. Perubahan tercatat di log.</p><p class="salah" role="alert"></p><button class="utama">Simpan Perubahan</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></form>`);
  if (t === 'jual') { const hitung = () => { const n = [...w.querySelectorAll('[data-qty]')].reduce((a, x) => a + ang(x.value) * Number(x.dataset.harga), 0) - ang($('#d-diskon', w).value); $('#totalubah', w).textContent = rp(n); }; w.addEventListener('input', hitung); hitung(); }
};
Form.ubahtrx = async (d, f) => {
  ['nominal', 'adminPelanggan', 'biayaBank', 'biayaAdmin', 'jumlah', 'diskon', 'total'].forEach(k => { if (k in d) d[k] = ang(d[k]); }); if ('qty' in d) d.qty = des(d.qty);
  if (d.t === 'jual') d.item = [...f.querySelectorAll('[data-qty]')].map(x => ({ id: x.dataset.qty, qty: ang(x.value) }));
  setelahSimpan(await API.panggil('riwayat.ubah', d)); tutupForm(f); await tampil(true); toast('Transaksi diperbarui');
};
Aksi.mintahapustrx = b => {
  const x = riwayatKini.find(y => y.id === b.dataset.id); tutupForm(b); if (!x) return tampil(true);
  const sudah = x.status === 'batal' || x.lama || x.status === 'menunggu' || x.status === 'ditolak';
  dialog(`<form data-form="hapustrx"><h2>Hapus transaksi ini?</h2><p><b>#${esc(nota(x))}</b> • ${esc(x.judul)} • ${rp(x.nominal)}</p><p>Transaksi hilang dari Riwayat${x.status === 'batal' ? '.' : ' dan tidak dihitung lagi di laporan.'}${sudah ? '' : ` ${x.t === 'jual' || x.t === 'stok' ? 'Saldo dan stok' : 'Saldo'} dikembalikan.`}${x.t === 'jual' && x.status !== 'batal' ? ' Semua pembayaran nota ini ikut dikembalikan.' : ''} Tidak bisa dimunculkan lagi.</p><input type="hidden" name="t" value="${esc(x.t)}"><input type="hidden" name="id" value="${esc(x.id)}">${inp('alasan', 'Alasan (boleh kosong)', '', 'maxlength="200" placeholder="Salah input"')}<p class="salah" role="alert"></p><button class="utama bahaya">Hapus Transaksi</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></form>`);
};
Form.hapustrx = async (d, f) => { setelahSimpan(await API.panggil('riwayat.hapus', d)); tutupForm(f); await tampil(true); toast('Transaksi dihapus'); };
