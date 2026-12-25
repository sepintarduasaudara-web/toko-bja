/* TOKO BJA - Pesanan cetak, pengeluaran, tutup kasir, dan pembatalan */
'use strict';
const PROSES = ['Baru', 'Diproses', 'Selesai', 'Diambil'];
const warnaProses = { Baru: 'netral', Diproses: 'biru', Selesai: 'hijau', Diambil: 'merah' };

/* ---------- Pesanan cetak ---------- */
let pesananKini = [];
const aktifP = p => p.status !== 'batal';
const dekat = p => aktifP(p) && !['Selesai', 'Diambil'].includes(p.statusProses) && p.tenggat <= geser(B.hariIni, 1);
const piutang = p => p.sisa > 0 && p.statusProses === 'Diambil' && aktifP(p);
const teksDekat = p => p.tenggat < B.hariIni ? 'Lewat Tenggat' : p.tenggat === B.hariIni ? 'Tenggat Hari Ini' : 'H-1 Tenggat';
const lencanaPesanan = p => p.status !== 'aktif' ? status(p) : dekat(p) ? lencana(teksDekat(p), 'oranye') : piutang(p) ? lencana('Piutang', 'merah') : '';
const lencanaProses = p => p.status === 'aktif' ? lencana(p.statusProses, p.statusProses === 'Diambil' && !p.sisa ? 'netral' : warnaProses[p.statusProses]) : status(p);
const rincianP = p => [p.spesifikasi, jml(p.qty) + ' pcs'].filter(Boolean).join(' • ');
function saringPesanan() {
  const s = St.pes, q = s.q.trim().toLowerCase();
  /* Yang mendekati tenggat selalu di atas */
  return pesananKini.slice().sort((a, b) => dekat(b) - dekat(a)).filter(p => (s.tab === 'semua' ? true : s.tab === 'piutang' ? piutang(p) : aktifP(p) && p.statusProses === s.tab) && (!q || [p.namaPelanggan, p.jenisCetak, p.noPesanan, p.noHp].join(' ').toLowerCase().includes(q)));
}
function isiPesanan() {
  const l = saringPesanan().slice(0, 100); if (!l.length) return kosong('Tidak ada pesanan', 'Pesanan baru muncul di sini.');
  if (lebar()) return `<section aria-label="Daftar pesanan cetak" class="${KARTU} p-gmd"><div class="overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="border-b border-outline-variant text-on-surface-variant font-body text-label-md"><th class="py-gsm pr-gmd">No Pesanan</th><th class="py-gsm pr-gmd">Pelanggan &amp; Spesifikasi</th><th class="py-gsm pr-gmd">Tenggat</th><th class="py-gsm pr-gmd text-right">Total / Sisa</th><th class="py-gsm text-right">Status</th></tr></thead><tbody class="divide-y divide-outline-variant font-body text-body-md">${l.map(p => `<tr data-aksi="pilihpesanan" data-id="${esc(p.id)}" tabindex="0" class="${p.id === St.pes.pilih ? 'bg-tertiary-container dark:bg-surface-container ' : 'hover:bg-isian '}${aktifP(p) ? '' : 'mati'}"><td class="py-gmd pr-gmd"><p class="font-mono text-mono-md tabular-nums text-on-surface whitespace-nowrap">${esc(p.noPesanan)}</p>${p.status === 'aktif' && (dekat(p) || piutang(p)) ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full ${dekat(p) ? 'bg-warning-container text-on-warning-container' : 'bg-error-container text-on-error-container'} text-label-sm whitespace-nowrap">${dekat(p) ? teksDekat(p) : 'Piutang'}</span>` : ''}</td>
<td class="py-gmd pr-gmd"><p class="font-headline text-label-lg text-on-surface">${esc(p.namaPelanggan)} • ${esc(p.jenisCetak)}</p><p class="text-label-md text-on-surface-variant">${esc((piutang(p) ? 'Diambil sebelum lunas • ' : '') + rincianP(p))}</p></td><td class="py-gmd pr-gmd tabular-nums whitespace-nowrap ${dekat(p) ? 'text-warning font-headline text-label-lg' : p.statusProses === 'Diambil' ? 'text-on-surface-variant' : 'text-on-surface'}">${esc(tglPendek(p.tenggat))}</td>
<td class="py-gmd pr-gmd text-right tabular-nums whitespace-nowrap"><p class="font-headline text-label-lg text-on-surface">${rp(p.total)}</p><p class="text-label-sm ${p.sisa > 0 ? 'text-error' : 'text-success'}">${!aktifP(p) ? '' : p.sisa > 0 ? 'Sisa ' + rp(p.sisa) : 'Lunas'}</p></td><td class="py-gmd text-right">${lencanaProses(p)}</td></tr>`).join('')}</tbody></table></div></section>`;
  const kotak = (l, v, w = '', k = '') => `<div class="${k}"><p class="font-body text-label-sm text-on-surface-variant">${l}</p><p class="font-headline text-label-lg tabular-nums ${w}">${rp(v)}</p></div>`;
  return `<section aria-label="Daftar pesanan cetak" class="flex flex-col gap-gsm">${l.map(p => {
    const i = PROSES.indexOf(p.statusProses), utang = piutang(p), T = 'w-full min-h-[44px] rounded-md font-headline text-label-md text-center', a = `data-id="${esc(p.id)}"`, badge = p.status !== 'aktif' ? STATUS[p.status] : utang ? ['Piutang Diambil', 'merah'] : i === 2 ? ['Siap Diambil', 'hijau'] : i === 3 ? ['Diambil', 'netral'] : dekat(p) ? [p.tenggat < B.hariIni ? 'Lewat Tenggat' : p.tenggat === B.hariIni ? 'Hari Ini' : 'H-1 • Besok', 'oranye'] : [p.statusProses, warnaProses[p.statusProses]];
    const tombol = p.status !== 'aktif' ? '' : i === 0 ? `<button type="button" data-aksi="statuspesanan" ${a} data-v="Diproses" class="${T} bg-primary text-on-primary">Mulai Proses</button>` : i === 1 ? `<button type="button" data-aksi="statuspesanan" ${a} data-v="Selesai" class="${T} bg-primary text-on-primary">Tandai Siap Diambil</button>` : i === 2 ? (p.sisa > 0 ? `<button type="button" data-aksi="bayarpesanan" ${a} data-serah="1" class="${T} bg-tertiary text-on-tertiary">Lunasi &amp; Serahkan ke Pemesan</button>` : `<button type="button" data-aksi="statuspesanan" ${a} data-v="Diambil" class="${T} bg-tertiary text-on-tertiary">Serahkan ke Pemesan</button>`) : utang ? `<button type="button" data-aksi="bayarpesanan" ${a} class="${T} border border-outline-variant text-on-surface">Catat Pelunasan Piutang</button>` : '';
    return `<article class="${KARTU} p-gmd flex flex-col gap-gsm${aktifP(p) ? '' : ' mati'}"><button type="button" data-aksi="bukapesanan" ${a} aria-label="Buka rincian ${esc(p.noPesanan)}" class="flex items-start justify-between gap-gsm text-left w-full"><span class="min-w-0"><span class="block font-mono text-label-sm text-on-surface-variant tabular-nums">#${esc(p.noPesanan)}</span><span class="block font-headline text-title-md text-on-surface">${esc(p.jenisCetak)}${p.qty > 1 ? ` (${jml(p.qty)} pcs)` : ''}</span><span class="block font-body text-on-surface-variant">Pemesan: ${esc(p.namaPelanggan)}${i === 2 ? ' • Selesai Cetak' : i === 3 ? ' • Diambil ' + esc(tglPendek(p.tanggalDiambil)) : ''}</span></span><span class="shrink-0 px-gsm py-1 rounded-full ${LENCANA[badge[1]]} font-headline text-label-sm tabular-nums">${badge[0]}</span></button>
${utang ? `<div class="flex items-center justify-between rounded-md bg-error-container/40 dark:bg-error-container/30 p-gsm"><span class="font-body text-on-error-container">Sisa Belum Dibayar</span><span class="font-headline text-title-md text-error tabular-nums">${rp(p.sisa)}</span></div>` : `<div class="grid grid-cols-3 gap-gxs rounded-md bg-isian p-gsm">${kotak('Total', p.total)}${kotak('DP Masuk', p.terbayar, 'text-success')}${kotak('Sisa', p.sisa, 'text-tertiary', 'text-right')}</div>`}${tombol}</article>`;
  }).join('')}</section>`;
}
function panelPesanan(p) {
  const s = St.pes; if (!s.ubah || s.ubah.id !== p.id) s.ubah = { id: p.id, bayarId: uid(), bayar: 0, metode: 'Tunai', proses: p.statusProses, modal: p.hargaModal === '' || p.hargaModal === undefined ? '' : Number(p.hargaModal) };
  St.pub = s.ubah; const u = St.pub, bisa = p.status === 'aktif', kunci = p.statusProses === 'Diambil' && !milik();
  return `<div class="flex items-center justify-between gap-gsm"><h2 class="font-headline text-title-lg text-on-surface">Detail ${esc(p.noPesanan)}</h2>${lencanaPesanan(p)}</div>
<div class="rounded-md bg-isian p-gmd flex flex-col gap-gxs"><p class="font-headline text-label-lg text-on-surface">${esc(p.namaPelanggan)}${p.noHp ? ` (${esc(p.noHp)})` : ''}</p><p class="font-body text-body-md text-on-surface-variant">${esc(p.jenisCetak)} • ${esc(rincianP(p))}</p></div>
<div class="flex flex-col gap-gsm border-b border-outline-variant pb-gmd">${barisUang('Total Pesanan', rp(p.total))}${barisUang('Sudah Dibayar (DP)', rp(p.terbayar), 'text-title-md text-success')}<div class="flex items-center justify-between"><span class="font-headline text-title-md text-on-surface">Sisa Tagihan</span><span class="font-headline text-headline-sm tabular-nums ${p.sisa > 0 ? 'text-error' : 'text-success'}">${rp(p.sisa)}</span></div></div>
${bisa && milik() ? isian('pub.modal', 'Harga Modal (Khusus Pemilik)', { rp: 1, nol: 1, uk: 'angka', atr: 'placeholder="Belum diisi"' }) : ''}${bisa ? pilih('pub.proses', 'Status Proses', opsi((kunci ? ['Diambil'] : PROSES).map(k => [k, k]), u.proses)) : ''}${bisa && p.sisa > 0 ? isian('pub.bayar', 'Bayar Cicilan / Pelunasan (Rp)', { rp: 1, uk: 'angka', atr: `placeholder="${rib(p.sisa)}"` }) + (metodeAda().length > 1 ? pilih('pub.metode', 'Cara Bayar', opsi(metodeAda(), u.metode)) : '') : ''}`;
}
Halaman.pesanan = async () => {
  pesananKini = await Data.ambil('pesanan.list'); const s = st('pes', { tab: 'semua', q: '', pilih: '' }), hidup = pesananKini.filter(aktifP), n = k => hidup.filter(p => p.statusProses === k).length, u = pesananKini.filter(piutang).length, desk = lebar();
  if (!desk) { const h1 = pesananKini.filter(dekat).length; return hp({ kepala: judulHp('Pesanan Cetak', `<p class="font-body text-label-md ${h1 ? 'text-warning' : 'text-on-surface-variant'} tabular-nums">${h1 ? h1 + ' pesanan jatuh tempo (H-1)' : 'Tidak ada yang jatuh tempo'}</p>`, `<button type="button" data-aksi="pesananbaru" class="min-h-[44px] px-gmd rounded-full bg-tertiary text-on-tertiary font-headline text-label-md inline-flex items-center gap-1">${ms('add', 'text-title-md')}<span>Baru</span></button>`), atas: '', isi: `${adaFile()}${kotakCari('pes.q', 'Cari pemesan, jenis cetak, atau nota...')}${pil('pes.tab', [['semua', `Semua (${pesananKini.length})`], ...(n('Baru') ? [['Baru', `Baru (${n('Baru')})`]] : []), ['Diproses', `Diproses (${n('Diproses')})`], ['Selesai', `Siap Diambil (${n('Selesai')})`], ['piutang', `Piutang Diambil (${u})`]], s.tab)}<div id="hasil">${isiPesanan()}</div>` }); }
  const l = saringPesanan(), p = l.find(x => x.id === s.pilih) || l[0]; s.pilih = p ? p.id : '';
  return meja({
    cari: ['pes.q', 'Cari no pesanan, nama pelanggan, atau no HP...'],
    isi: `${adaFile()}${spanduk('toko', 'print', 'Pesanan Cetak & Piutang', 'Kelola antrean cetak, DP/cicilan, tenggat H-1, dan pesanan belum lunas.', `<button type="button" data-aksi="pesananbaru" class="min-h-[48px] px-glg rounded-md bg-surface-container-lowest text-tertiary font-headline text-label-lg flex items-center gap-gxs shrink-0 hover:opacity-95">${ms('add_circle', 'text-title-lg')}<span>Buat Pesanan Baru</span></button>`)}
${pil('pes.tab', [['semua', `Semua (${pesananKini.length})`, 'besar'], ...PROSES.slice(0, 3).map(k => [k, `${k} (${n(k)})`, 'besar']), ['piutang', `Piutang Diambil (${u})`, 'besar bahaya']], s.tab, 'toko')}<div id="hasil">${isiPesanan()}</div>`,
    formKanan: p ? 'aturpesanan' : '', kanan: p ? panelPesanan(p) : '<h2 class="font-headline text-title-lg">Detail Pesanan</h2><p class="redup">Belum ada pesanan pada pilihan ini.</p>',
    bawah: p ? `${p.status === 'aktif' ? '<p class="salah" role="alert"></p><button class="utama toko">Simpan Pembayaran &amp; Status</button>' : ''}<button type="button" class="tombol" data-aksi="bukapesanan" data-id="${esc(p.id)}">Pembayaran &amp; Tindakan Lain</button>` : ''
  });
};
Ubah.pes = k => { if (k === 'q') $('#hasil').innerHTML = isiPesanan(); };
Ubah.pub = (k, x) => { if (k === 'modal' && !x.value) St.pub.modal = ''; St.pub.yakin = false; };
Aksi.pilihpesanan = b => { St.pes.pilih = b.dataset.id; return tampil(true); };
/* Panel kanan: harga modal, pembayaran, lalu status. Yang tidak berubah tidak dikirim. */
Form.aturpesanan = async (_, f, cetak) => {
  const u = St.pub, p = pesananKini.find(x => x.id === u.id), modalLama = p.hargaModal === '' || p.hargaModal === undefined ? '' : Number(p.hargaModal), ubahModal = milik() && u.modal !== modalLama, sisa = p.sisa - u.bayar;
  if (!ubahModal && !u.bayar && u.proses === p.statusProses) throw new Error('Belum ada yang diubah.');
  if (sisa < 0) throw new Error('Pembayaran melebihi sisa tagihan ' + rp(p.sisa) + '.');
  if (u.proses === 'Diambil' && p.statusProses !== 'Diambil' && sisa > 0 && !u.yakin) { u.yakin = true; throw new Error(`Masih kurang ${rp(sisa)}. Tekan simpan lagi untuk memasukkannya ke Piutang.`); }
  let r = null, struk = null;
  try {
    if (ubahModal) { r = setelahSimpan(await API.panggil('pesanan.simpan', { id: p.id, ubah: true, namaPelanggan: p.namaPelanggan, noHp: String(p.noHp), jenisCetak: p.jenisCetak, spesifikasi: p.spesifikasi, qty: Number(p.qty), total: Number(p.total), tenggat: p.tenggat, hargaModal: u.modal })); }
    if (u.bayar) { r = await kirim('pesanan.bayar', { id: u.bayarId, pesananId: p.id, jumlah: u.bayar, metodeBayar: u.metode }, 'Pembayaran pesanan ' + rp(u.bayar)); if (r.tunda) { St.pes.ubah = null; return tampil(true); } struk = r.struk; }
    if (u.proses !== p.statusProses) r = setelahSimpan(await API.panggil('pesanan.status', { id: p.id, status: u.proses }));
  } catch (e) { if (r) { Data.kosongkan(); St.pes.ubah = null; toast('Sebagian sudah tersimpan. ' + e.message, true); tampil(true); return; } throw e; }
  St.pes.ubah = null; await selesaiPesanan({ daftar: r.daftar, struk }, null, 'Pesanan tersimpan');
};
const pilMetode = () => `<label for="d-metodeBayar">Cara bayar</label><select id="d-metodeBayar" name="metodeBayar">${opsi(metodeAda(), 'Tunai')}</select>`;
/* awal: isian dari kiriman file pelanggan */
function formPesanan(p, awal = {}) {
  dialog(`<form data-form="pesanan"><h2>${p ? 'Ubah pesanan' : 'Pesanan baru'}</h2><input type="hidden" name="id" value="${esc(p ? p.id : uid())}"><input type="hidden" name="ubah" value="${p ? 1 : ''}"><input type="hidden" name="kirimanId" value="${esc(awal.kirimanId)}">${inp('namaPelanggan', 'Nama pelanggan', p ? p.namaPelanggan : awal.namaPelanggan, 'required maxlength="60"')}${inp('noHp', 'Nomor HP', p && p.noHp, 'inputmode="tel" maxlength="20"')}
${inp('jenisCetak', 'Jenis cetak', p ? p.jenisCetak : awal.jenisCetak, 'required maxlength="80" placeholder="Undangan, spanduk, kartu nama"')}<label for="d-spek">Rincian</label><textarea id="d-spek" name="spesifikasi" maxlength="300" placeholder="Ukuran, bahan, warna">${esc(p ? p.spesifikasi : awal.spesifikasi)}</textarea>
<div class="berdua"><div>${inpRp('qty', 'Jumlah', p ? p.qty : 1, 'required')}</div><div>${inpRp('total', 'Total harga', p && p.total, 'required')}</div></div>${inp('tenggat', 'Tanggal selesai', p ? p.tenggat : geser(B.hariIni, 1), 'type="date" required')}
${milik() ? inp('hargaModal', 'Harga modal pesanan (boleh diisi nanti)', p && p.hargaModal !== '' ? rib(p.hargaModal) || '0' : '', 'inputmode="numeric" data-rp') : ''}
${p ? '' : `<div class="berdua"><div>${inpRp('dp', 'DP dibayar sekarang', 0)}</div><div>${pilMetode()}</div></div>`}${kakiDialog}</form>`);
}
Aksi.pesananbaru = () => formPesanan(null);
Aksi.ubahpesanan = b => { tutupForm(b); formPesanan(pesananKini.find(p => p.id === b.dataset.id)); };
async function selesaiPesanan(r, f, pesan) {
  tutupForm(f); if (r.daftar) Data.isi('pesanan.list', undefined, r.daftar); await tampil(true);
  if (r.struk) return tersimpan(r); if (!r.tunda) toast(pesan);
}
Form.pesanan = async (d, f) => {
  const p = { ...d, ubah: !!d.ubah, qty: ang(d.qty), total: ang(d.total), dp: ang(d.dp), hargaModal: d.hargaModal ? ang(d.hargaModal) : '' };
  if (p.dp > p.total) throw new Error('DP melebihi total harga.');
  selesaiPesanan(await kirim('pesanan.simpan', p, (p.ubah ? 'Ubah pesanan ' : 'Pesanan ') + d.namaPelanggan), f, 'Pesanan tersimpan');
};
Aksi.bukapesanan = b => {
  const p = pesananKini.find(x => x.id === b.dataset.id), bisa = p.status === 'aktif', i = PROSES.indexOf(p.statusProses), lanjut = PROSES[i + 1];
  const d = dialog(`<h2>${esc(p.jenisCetak)}</h2><div class="rincian">${[['Nomor', p.noPesanan], ['Pelanggan', p.namaPelanggan], ['HP', p.noHp], ['Rincian', p.spesifikasi], ['Jumlah', jml(p.qty)], ['Selesai', tgl(p.tenggat)], ['Total', rp(p.total)], ['Sudah dibayar', rp(p.terbayar)], ['Sisa', rp(p.sisa)], ['Harga modal', p.hargaModal === undefined ? '' : p.hargaModal === '' ? 'Belum diisi' : rp(p.hargaModal)]].filter(x => x[1] !== '').map(([l, v]) => `<div class="antar"><span>${l}</span><b>${esc(v)}</b></div>`).join('')}<div class="antar"><span>Status</span>${p.status === 'aktif' ? `<span class="tanda ${warnaProses[p.statusProses]}">${esc(p.statusProses)}</span>` : status(p)}</div></div><div id="bayaran" class="kolom"><small>Memuat pembayaran…</small></div>
${bisa && p.sisa > 0 ? `<button class="utama toko" data-aksi="bayarpesanan" data-id="${esc(p.id)}">${ik('cash')}Terima pembayaran</button>` : ''}${bisa && lanjut ? `<button class="tombol" data-aksi="statuspesanan" data-id="${esc(p.id)}" data-v="${lanjut}">Tandai ${lanjut.toLowerCase()}${lanjut === 'Diambil' && p.sisa > 0 ? ', belum lunas' : ''}</button>` : ''}${bisa && i > 0 && (i < 3 || milik()) ? `<button class="tombol" data-aksi="statuspesanan" data-id="${esc(p.id)}" data-v="${PROSES[i - 1]}">Kembalikan ke ${PROSES[i - 1].toLowerCase()}</button>` : ''}
${bisa && (i < 3 || milik()) ? `<button class="tombol" data-aksi="ubahpesanan" data-id="${esc(p.id)}">${ik('pen', 24)}Ubah</button>` : ''}${bisa ? `<label class="tombol">${ik('image')}${p.adaBerkas ? 'Ganti file desain' : 'Unggah file desain'}<input type="file" class="sr" data-berkas="${esc(p.id)}" accept="image/jpeg,image/png,application/pdf"></label>` : ''}${/^https:\/\//.test(p.fileUrl || '') ? `<a class="tombol" href="${esc(p.fileUrl)}" target="_blank" rel="noopener">Lihat file desain</a>` : ''}${tombolBatal('pesanan', p)}<button class="tombol" data-aksi="tutupdialog">Tutup</button>`);
  d.classList.add('tumpuk');
  Data.ambil('pesanan.rinci', { id: p.id }).then(l => { $('#bayaran', d).innerHTML = l.length ? '<b>Pembayaran</b>' + l.map(x => `<div class="antar"><span>${esc(x.jenis === 'DP' ? 'DP' : x.jenis[0].toUpperCase() + x.jenis.slice(1))}, ${esc(x.metodeBayar)}<small>${esc(tgl(x.tanggal))}${x.status === 'aktif' ? '' : ', ' + STATUS[x.status][0].toLowerCase()}</small></span><span><b>${rp(x.jumlah)}</b> ${x.status === 'aktif' ? `<button class="tombol" data-aksi="cetakulang" data-t="bayar" data-id="${esc(x.id)}" aria-label="Cetak struk pembayaran">${ik('print', 22)}</button>` : ''}</span></div>`).join('') : '<small>Belum ada pembayaran.</small>'; }, e => { $('#bayaran', d).innerHTML = `<p class="salah">${esc(e.message)}</p>`; });
};
Aksi.statuspesanan = async b => {
  const p = pesananKini.find(x => x.id === b.dataset.id);
  if (b.dataset.v === 'Diambil' && p.sisa > 0 && !b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = `Masih kurang ${rp(p.sisa)}. Tekan lagi, masuk Piutang`; return; }
  const r = setelahSimpan(await API.panggil('pesanan.status', { id: p.id, status: b.dataset.v })); tutupForm(b); selesaiPesanan(r, null, 'Status: ' + b.dataset.v);
};
Aksi.bayarpesanan = b => {
  const p = pesananKini.find(x => x.id === b.dataset.id); tutupForm(b);
  dialog(`<form data-form="bayarpesanan"><h2>Terima pembayaran</h2><p class="redup">${esc(p.noPesanan)}, ${esc(p.namaPelanggan)}. Sisa ${rp(p.sisa)}.</p><input type="hidden" name="serah" value="${b.dataset.serah || ''}"><input type="hidden" name="id" value="${uid()}"><input type="hidden" name="pesananId" value="${esc(p.id)}">${inpRp('jumlah', 'Jumlah dibayar', p.sisa, 'required')}${pilMetode()}${kakiDialog}</form>`);
};
/* serah: pesanan yang lunas langsung ditandai Diambil */
Form.bayarpesanan = async (d, f) => {
  const n = ang(d.jumlah), p = pesananKini.find(x => x.id === d.pesananId), { serah, ...isi } = d, r = await kirim('pesanan.bayar', { ...isi, jumlah: n }, 'Pembayaran pesanan ' + rp(n));
  if (serah && !r.tunda && n >= p.sisa) try { r.daftar = setelahSimpan(await API.panggil('pesanan.status', { id: p.id, status: 'Diambil' })).daftar; } catch (e) { toast('Pembayaran tersimpan, tetapi status belum berubah: ' + e.message, true); }
  selesaiPesanan(r, f, 'Pembayaran tersimpan');
};
document.addEventListener('change', async e => {
  const id = e.target.dataset && e.target.dataset.berkas; if (!id || !e.target.files[0]) return;
  const d = e.target.closest('dialog');
  try { toast('Mengunggah…'); const m = await siapkanBerkas(e.target.files[0]); await API.panggil('berkas.unggah', { t: 'pesanan', id, ...m }); Data.kosongkan(); d.close(); tampil(true); toast('File desain terunggah'); } catch (x) { toast(x.message, true); }
});

/* ---------- Pengeluaran ---------- */
const KELUAR = ['Listrik', 'Internet dan pulsa', 'Servis mesin', 'Sewa', 'Gaji', 'Transportasi', 'Perlengkapan', 'Operasional', 'Makan karyawan', 'Lainnya'];
const keluarBaru = () => ({ id: uid(), unit: 'Toko', kategori: 'Listrik', akun: 'kas-toko', jumlah: 0, ket: '', tanggal: B.hariIni });
let keluarKini = [];
const SKELUAR = { menunggu: ['Menunggu Pemilik', 'oranye'], aktif: ['Disetujui', 'hijau'], ditolak: ['Ditolak', 'merah'], 'diajukan batal': ['Menunggu Batal', 'oranye'], batal: ['Dibatalkan', 'merah'] };
const tombolBukti = x => x.adaBukti ? `<button type="button" class="tombol" data-aksi="lihatbukti" data-id="${esc(x.id)}">${ms('image', 'text-title-md')}Lihat Bukti</button>` : x.status === 'menunggu' && x.milikku || milik() && ['menunggu', 'aktif'].includes(x.status) ? `<label class="tombol">${ms('upload_file', 'text-title-md')}Unggah Bukti<input type="file" class="sr" data-buktikeluar="${esc(x.id)}" accept="image/jpeg,image/png,application/pdf"></label>` : '';
const kartuKeluar = x => `<article class="${KARTU} p-gmd flex flex-col gap-gsm"><div class="flex items-start justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-title-md text-on-surface">${esc(x.kategori)}</p><p class="font-body text-label-md text-on-surface-variant break-words">${esc([tglPendek(x.tanggal) + ' ' + x.input.slice(11, 16), 'untuk ' + x.unit, x.akun, x.kasir].join(' • '))}</p>${x.keterangan ? `<p class="font-body text-body-md break-words">${esc(x.keterangan)}</p>` : ''}${x.status !== 'menunggu' && x.pemutus && x.pemutus !== x.kasir ? `<p class="font-body text-label-md text-on-surface-variant break-words">${x.status === 'ditolak' ? 'Ditolak' : 'Disetujui'} ${esc(x.pemutus)}${x.catatan ? ': ' + esc(x.catatan) : ''}</p>` : ''}</div><div class="flex flex-col items-end gap-gxs shrink-0"><span class="font-headline text-title-md tabular-nums">${rp(x.jumlah)}</span>${lencana(...SKELUAR[x.status])}</div></div><div class="flex flex-wrap gap-gsm">${tombolBukti(x)}${milik() && x.status === 'menunggu' ? `<button type="button" class="tombol hijau" data-aksi="tinjaukeluar" data-id="${esc(x.id)}">${ms('task_alt', 'text-title-md')}Tinjau</button>` : ''}</div></article>`;
function daftarKeluar() {
  const t = keluarKini.filter(x => x.status === 'menunggu'), l = keluarKini.filter(x => x.status !== 'menunggu').slice(0, 30), blok = (j, d) => `<section class="flex flex-col gap-gsm"><h2 class="font-headline text-title-md text-on-surface">${j}</h2>${d}</section>`;
  return (t.length ? blok(`Menunggu Persetujuan Pemilik (${t.length})`, t.map(kartuKeluar).join('')) : '') + blok('Pengeluaran Terakhir', l.map(kartuKeluar).join('') || `<p class="redup">Belum ada pengeluaran ${milik() ? '30' : '7'} hari terakhir.</p>`);
}
const efekKeluar = () => { const s = St.kel; return kotakDampak([[s.akun, -s.jumlah]], `Pembelian barang untuk dijual atau bahan dicatat ${milik() ? 'di Pengaturan > Stok' : 'Pemilik di menu Stok'}, bukan di sini.${milik() ? '' : ' Saldo berubah setelah Pemilik menyetujui.'}`); };
Halaman.keluar = () => isiKeluar(halamanBiasa);
async function isiKeluar(bungkus) {
  keluarKini = await Data.ambil('keluar.list'); const s = st('kel', keluarBaru()), desk = lebar(), daftar = daftarKeluar();
  return bungkus('keluar', 'Catat biaya operasional karyawan, listrik, servis, dan lainnya.', `<section class="${KARTU} p-gmd flex flex-col gap-gmd"><div class="flex flex-col gap-gxs"><span class="${LBL}">Untuk Usaha</span>${pil('kel.unit', [['ATM', 'ATM Mini'], ['Toko', 'Toko'], ['Umum', 'Umum']], s.unit)}</div>${pilih('kel.kategori', 'Kategori', opsi(KELUAR.map(k => [k, k]), s.kategori), 'min-h-[48px]')}${isian('kel.jumlah', 'Jumlah (Rp)', { rp: 1, uk: 'besar', atr: 'required placeholder="0"' })}<div class="grid ${desk ? 'grid-cols-2' : ''} gap-gmd">${pilih('kel.akun', 'Sumber Dana', opsiSumber(s.akun), 'min-h-[48px]')}${milik() ? isian('kel.tanggal', 'Tanggal', { tipe: 'date', uk: 'angka', atr: `max="${B.hariIni}" required` }) : ''}</div>${isian('kel.ket', 'Keterangan', { atr: 'maxlength="200" placeholder="Wajib untuk kategori Lainnya"' })}<div class="flex flex-col gap-gxs"><span class="${LBL}">Foto Bukti (nota atau kuitansi)</span><label class="min-h-[44px] px-gmd rounded-md border border-dashed border-outline bg-isian text-on-surface-variant flex items-center justify-center gap-gxs font-headline text-label-md hover:border-secondary cursor-pointer min-w-0">${ms('upload_file', 'text-title-md')}<span id="namabukti" class="truncate">JPG / PNG / PDF</span><input id="bukti" type="file" class="sr" accept="image/jpeg,image/png,application/pdf"></label></div></section>${desk ? daftar : ''}`,
    { form: 'keluar', kanan: `<section class="flex flex-col gap-gmd" id="efek">${efekKeluar()}</section>${desk ? '' : daftar}`, bawah: `<p class="salah" role="alert"></p><button class="utama">${milik() ? 'Simpan Pengeluaran' : 'Kirim ke Pemilik'}</button>` });
}
Ubah.kel = (k, x) => { if (x.dataset.isi) $('#efek').innerHTML = efekKeluar(); };
Form.keluar = async (_, f) => {
  const s = St.kel, berkas = $('#bukti', f).files[0]; if (!s.jumlah) throw new Error('Isi jumlah pengeluaran.');
  if (!milik() && !berkas && !s.tanpaBukti) { s.tanpaBukti = true; throw new Error('Foto bukti belum dipilih. Pilih fotonya, atau tekan Kirim sekali lagi untuk mengirim tanpa bukti.'); }
  const muat = berkas ? await siapkanBerkas(berkas) : null;
  const r = await kirim('keluar.simpan', { id: s.id, tanggal: s.tanggal, unit: s.unit, kategori: s.kategori, akunSumber: s.akun, jumlah: s.jumlah, keterangan: s.ket }, `Pengeluaran ${s.kategori} ${rp(s.jumlah)}`);
  St.kel = { ...keluarBaru(), unit: s.unit, akun: s.akun, kategori: s.kategori }; tampil(true); if (!r.tunda) toast(r.menunggu ? 'Terkirim, menunggu persetujuan Pemilik' : 'Pengeluaran tersimpan');
  if (muat) { if (r.tunda) toast('Foto bukti belum terkirim. Unggah lagi setelah pengeluaran tersimpan.', true); else { await unggah('keluar', s.id, muat); tampil(true); } }
};
document.addEventListener('change', async e => {
  const x = e.target, id = x.dataset && x.dataset.buktikeluar; if (!id || !x.files[0]) return;
  try { const m = await siapkanBerkas(x.files[0]); toast('Mengunggah bukti…'); await API.panggil('berkas.unggah', { t: 'keluar', id, ...m }); Data.kosongkan(); toast('Bukti terunggah'); tampil(true); } catch (g) { toast(g.message, true); }
});
async function isiBukti(id) {
  const b = await API.panggil('berkas.lihat', { id }); if (/^image\/(jpeg|png)$/.test(b.mime)) return `<img class="bukti" src="data:${b.mime};base64,${esc(b.data)}" alt="Foto bukti pengeluaran">`;
  isiBukti.pdf = b.data; return `<button type="button" class="tombol" data-aksi="unduhbukti">${ms('picture_as_pdf', 'text-title-md')}Unduh bukti (PDF)</button>`;
}
Aksi.unduhbukti = () => Ekspor.unduh(Uint8Array.from(atob(isiBukti.pdf), c => c.charCodeAt(0)), 'Bukti pengeluaran.pdf', 'application/pdf');
Aksi.lihatbukti = async b => { const h = await isiBukti(b.dataset.id); tutupForm(b); dialog(`<h2>Bukti pengeluaran</h2>${h}<button class="tombol" data-aksi="tutupdialog">Tutup</button>`); };
Aksi.tinjaukeluar = async b => {
  const x = (await Data.ambil('keluar.list')).find(y => y.id === b.dataset.id); tutupForm(b); if (!x || x.status !== 'menunggu') return tampil(true);
  const d = dialog(`<form data-form="putuskeluar"><h2>Setujui pengeluaran?</h2><div class="rounded-lg bg-isian border border-outline-variant p-gmd flex flex-col gap-gsm">${barisRinci('Kategori', x.kategori)}${barisRinci('Untuk', x.unit)}${barisRinci('Dibayar dari', x.akun)}${barisRinci('Dicatat oleh', x.kasir)}${barisRinci('Waktu', tglSedang(x.tanggal) + ' ' + x.input.slice(11, 16))}${barisRinci('Keterangan', x.keterangan)}${barisRinci('Jumlah', rp(x.jumlah), 'font-headline text-title-lg tabular-nums')}</div><div id="buktinya">${x.adaBukti ? '<p class="redup">Memuat foto bukti…</p>' : '<p class="catatan">Kasir belum mengunggah foto bukti.</p>'}</div><input type="hidden" name="id" value="${esc(x.id)}">${inp('catatan', 'Catatan untuk Kasir', '', 'maxlength="200" placeholder="Boleh kosong"')}<p class="salah" role="alert"></p><button class="utama">Setujui</button><button type="button" class="tombol merah" data-aksi="tolakkeluar">Tolak</button><button type="button" class="tombol" data-aksi="tutupdialog">Nanti</button></form>`);
  if (x.adaBukti) isiBukti(x.id).then(h => { $('#buktinya', d).innerHTML = h; }, e => { $('#buktinya', d).innerHTML = `<p class="catatan">${esc(e.message)}</p>`; });
};
async function putusKeluar(f, setuju) { setelahSimpan(await API.panggil('keluar.putus', { id: f.elements.id.value, setuju, catatan: f.elements.catatan.value })); tutupForm(f); tampil(true); toast(setuju ? 'Pengeluaran disetujui, saldo berkurang' : 'Pengeluaran ditolak'); }
Form.putuskeluar = (_, f) => putusKeluar(f, true);
Aksi.tolakkeluar = b => putusKeluar(b.form, false);

/* ---------- Tutup kasir: panel yang sama dipakai di Laporan ---------- */
const PECAHAN = [100000, 50000, 20000, 10000, 5000, 2000, 1000];
const tutupBaru = kas => ({ id: uid(), kas: kas || 'kas-atm', fisik: 0, terisi: false, koin: 0, ket: '' });
let tutupKini = null;
const kasKini = () => tutupKini.kas.find(x => x.id === St.tut.kas);
const STUTUP = { cocok: ['Cocok', 'hijau'], menunggu: ['Menunggu Pemilik', 'oranye'], disetujui: ['Disetujui', 'hijau'], ditolak: ['Ditolak', 'merah'], digantikan: ['Dihitung ulang', 'netral'] };
const hitungLembar = () => `<details data-lain="tut"${St.tut.lain ? ' open' : ''}><summary>Hitung per lembar uang</summary><div class="grid grid-cols-2 gap-gsm">${PECAHAN.map(p => isian('tut.p' + p, rp(p), { rp: 1, atr: 'placeholder="0 lembar"' })).join('')}${isian('tut.koin', 'Uang koin (Rp)', { rp: 1, atr: 'placeholder="0"' })}</div></details>`;
function kotakSelisih() {
  const s = St.tut, d = s.fisik - kasKini().saldo, ada = s.terisi;
  if (lebar()) return `<div class="rounded-md ${!ada ? 'bg-isian text-on-surface-variant' : d ? 'bg-warning-container text-on-warning-container' : 'bg-success-container text-on-success-container'} p-gmd flex items-center justify-between"><span class="font-body text-label-md">Selisih</span><span class="font-headline text-title-lg tabular-nums">${!ada ? 'Isi uang fisik' : d ? rpTanda(d) : 'Rp0 (Cocok)'}</span></div>`;
  return `<section class="rounded-lg ${!ada ? 'bg-surface-container text-on-surface' : d ? 'bg-warning-container text-on-warning-container' : 'bg-success-container text-on-success-container'} p-gmd flex items-center justify-between gap-gmd"><div class="flex items-center gap-gsm">${ms(!ada ? 'info' : d ? 'warning' : 'check_circle', 'text-headline-sm')}<div><p class="font-headline">${!ada ? 'Belum Dihitung' : d ? `Selisih Laci (${d < 0 ? 'Kurang' : 'Lebih'})` : 'Uang Laci Cocok!'}</p><p class="font-body text-label-sm opacity-90">${!ada ? 'Isi uang fisik di laci.' : d ? 'Wajib isi catatan selisih sebelum kirim.' : 'Saldo fisik sama persis dengan catatan aplikasi.'}</p></div></div><p class="font-headline text-title-lg tabular-nums shrink-0">${!ada ? '–' : d ? rpTanda(d) : 'Rp0'}</p></section>`;
}
const ketTutup = () => `<textarea data-isi="tut.ket" id="i-tut-ket" rows="${lebar() ? 2 : 3}" maxlength="200" placeholder="${lebar() ? 'Contoh: Uang pas sesuai hitungan laci...' : 'Tulis alasan selisih atau catatan serah terima shift...'}" class="p-gsm rounded-md text-body-md">${esc(St.tut.ket)}</textarea>`;
const panelTutup = () => { const k = kasKini(); return `<div class="flex items-center justify-between"><h2 class="font-headline text-title-lg text-on-surface">Tutup Kasir Harian</h2>${lencana(shift(), 'ungu')}</div>${pilih('tut.kas', 'Pilih Akun Kas', opsi(tutupKini.kas.map(x => [x.id, `${x.nama} (Sistem: ${rp(x.saldo)})`]), k.id))}
<div class="rounded-md bg-isian p-gmd flex items-center justify-between"><span class="font-body text-body-md text-on-surface-variant">Saldo Sistem</span><span class="font-headline text-title-lg tabular-nums text-on-surface">${rp(k.saldo)}</span></div>
<label class="isian flex flex-col gap-gxs"><span class="${LBL}">Uang Fisik di Laci (Rp)</span><input id="i-tut-fisik" data-isi="tut.fisik" data-rp inputmode="numeric" placeholder="0" value="${St.tut.terisi ? rib(St.tut.fisik) || '0' : ''}" autocomplete="off" class="min-h-[48px] font-headline text-title-lg tabular-nums"></label>${hitungLembar()}<div id="selisih">${kotakSelisih()}</div>
<label class="isian flex flex-col gap-gxs"><span class="${LBL}">Catatan (Wajib bila selisih ≠ 0)</span>${ketTutup()}</label>`; };
const kakiTutup = () => `<p class="salah" role="alert"></p><button class="utama">${milik() ? 'Simpan &amp; Setujui Tutup Kasir' : 'Simpan Tutup Kasir'}</button>`;
const kartuKas = (k, desk) => `<section class="${KARTU} p-gmd shadow-sm flex flex-col gap-gsm"><div class="flex items-center justify-between"><span class="font-body text-label-md text-on-surface-variant">${desk ? 'Saldo ' + esc(k.nama) : 'Saldo Kas Laci (Aplikasi)'}</span><span class="px-gsm py-0.5 rounded-full ${k.sudah ? 'bg-primary-container text-on-primary-container' : 'bg-success-container text-on-success-container'} font-headline text-label-sm">${k.sudah ? 'Sudah ditutup ' + esc(k.terakhir.slice(11, 16)) : 'Otomatis'}</span></div><p class="font-headline text-display-lg-mobile text-on-surface tabular-nums">${rp(k.saldo)}</p><div class="grid grid-cols-3 gap-gxs pt-gsm border-t border-outline-variant"><div><p class="font-body text-label-sm text-on-surface-variant">Saldo Awal</p><p class="font-headline text-label-md tabular-nums">${rp(k.saldo - k.masuk + k.keluar)}</p></div><div><p class="font-body text-label-sm text-on-surface-variant">Masuk Tunai</p><p class="font-headline text-label-md text-success tabular-nums">+${rp(k.masuk)}</p></div><div class="text-right"><p class="font-body text-label-sm text-on-surface-variant">Keluar Tunai</p><p class="font-headline text-label-md text-error tabular-nums">-${rp(k.keluar)}</p></div></div>${k.tunggu ? `<p class="catatan">Sudah dikurangi ${rp(k.tunggu)} pengeluaran yang menunggu persetujuan Pemilik.</p>` : ''}</section>`;
const riwayatTutup = () => `<section class="flex flex-col gap-gsm"><h2 class="font-headline text-title-md text-on-surface">Riwayat Tutup Kasir</h2>${tutupKini.daftar.map(t => `<article class="${KARTU} p-gmd flex flex-col gap-gsm"><div class="flex items-center justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-label-lg text-on-surface">${esc(t.akun)} • ${esc(tgl(t.waktu.slice(0, 10)))}, ${esc(t.waktu.slice(11, 16))}</p><p class="font-body text-label-sm text-on-surface-variant break-words">${esc(t.kasir)}${t.catatan ? ' • ' + esc(t.catatan) : ''}</p></div><div class="flex flex-col items-end gap-gxs shrink-0"><span class="font-headline text-title-md tabular-nums ${t.selisih < 0 ? 'text-error' : ''}">${t.selisih ? 'Selisih ' + rp(t.selisih) : rp(t.uangFisik)}</span>${lencana(...STUTUP[t.status])}</div></div>${milik() && t.status === 'menunggu' ? tombolPutus('putustutup', t.id) : ''}</article>`).join('') || '<p class="redup">Belum ada.</p>'}</section>`;
Halaman.tutup = async () => {
  tutupKini = await Data.ambil('tutup.info'); const s = st('tut', tutupBaru()), k = kasKini(), n = (B.me.nama || '').split(' ').slice(0, 2).join(' ');
  if (lebar()) return meja({ isi: judulMeja('Tutup Kasir Harian', 'Cocokkan saldo aplikasi dengan uang di laci. Boleh diulang saat ganti shift.') + `<div class="grid grid-cols-2 gap-gmd">${tutupKini.kas.map(x => kartuKas(x, 1)).join('')}</div>` + riwayatTutup(), formKanan: 'tutup', kanan: panelTutup(), bawah: kakiTutup() });
  return hp({
    form: 'tutup', atas: '-mt-gmd', kakiKelas: 'px-page-margin py-gsm', kepala: `<header class="bg-primary text-on-primary px-page-margin pt-gmd pb-glg rounded-b-xl flex items-center justify-between gap-gsm"><div class="flex items-center gap-gsm"><a href="#/beranda" aria-label="Kembali ke Beranda" class="${TOMBOL_BULAT} bg-surface-container-lowest/20 text-on-primary">${ms('arrow_back', 'text-title-lg')}</a><div><h1 class="font-headline text-title-lg">Tutup Kasir Harian</h1><p class="font-body text-label-sm opacity-90">${shift()} • ${esc(n)} • ${esc(tglPendek(B.hariIni))}</p></div></div><div class="flex items-center gap-gxs shrink-0">${tombolTema(KACA)}${tombolKeluar(KACA)}</div></header>`,
    isi: `${kartuKas(k)}<div class="grid grid-cols-2 gap-gsm" role="group">${[['kas-atm', 'Kas ATM'], ['kas-toko', 'Kas Toko']].map(([v, l]) => `<button type="button" data-set="tut.kas" data-v="${v}" aria-pressed="${v === s.kas}" class="pil besar text-center">${l}</button>`).join('')}</div>
<section class="${KARTU} p-gmd flex flex-col gap-gsm"><label for="i-tut-fisik" class="font-headline text-title-md text-on-surface">Hitung Uang Fisik di Laci</label><div class="relative flex items-center"><span class="absolute left-gmd font-headline text-title-lg text-on-surface-variant">Rp</span><input id="i-tut-fisik" data-isi="tut.fisik" data-rp inputmode="numeric" placeholder="0" value="${s.terisi ? rib(s.fisik) || '0' : ''}" autocomplete="off" class="w-full min-h-[56px] pl-12 pr-gmd rounded-md font-headline text-headline-lg-mobile tabular-nums"></div><div class="flex flex-wrap gap-gxs"><button type="button" data-aksi="fisikpas" class="min-h-[44px] px-gsm rounded-full bg-surface-container font-headline text-label-md tabular-nums">Pas ${rp(k.saldo)}</button></div>${hitungLembar()}</section>
<div id="selisih">${kotakSelisih()}</div><section class="${KARTU} p-gmd flex flex-col gap-gxs"><label for="i-tut-ket" class="font-headline text-label-lg text-on-surface">Catatan Tutup Kasir</label>${ketTutup()}</section>${riwayatTutup()}`,
    kaki: `<p class="salah" role="alert"></p><button class="utama kecil">${ms('task_alt', 'text-title-lg')}<span>Simpan &amp; Tutup Kasir Hari Ini</span></button>`
  });
};
Ubah.tut = (k, x) => {
  const s = St.tut; if (k === 'kas') { St.tut = tutupBaru(x.dataset.v || x.value); if (x.dataset.isi) tampil(true); return; }
  if (k === 'fisik') s.terisi = x.value !== '';
  if (/^(p\d+|koin)$/.test(k)) { s.fisik = PECAHAN.reduce((a, p) => a + p * (s['p' + p] || 0), 0) + (s.koin || 0); s.terisi = true; $('#i-tut-fisik').value = rib(s.fisik) || '0'; }
  if (k !== 'ket') $('#selisih').innerHTML = kotakSelisih();
};
Aksi.fisikpas = () => { St.tut.fisik = kasKini().saldo; St.tut.terisi = true; return tampil(true); };
Form.tutup = async () => {
  const s = St.tut, k = kasKini(), f = s.fisik; if (!s.terisi) throw new Error('Isi uang fisik di laci.');
  if (f !== k.saldo && !s.ket.trim()) throw new Error('Tulis catatan untuk selisih ' + rp(f - k.saldo) + '.');
  try {
    const r = setelahSimpan(await API.panggil('tutup.simpan', { id: s.id, akunKas: s.kas, saldoSistem: k.saldo, uangFisik: f, catatan: s.ket }));
    Data.isi('tutup.info', undefined, r.info); St.tut = tutupBaru(s.kas); tampil(true); toast(k.nama + ' ditutup');
  } catch (e) { if (e.kode === 'BERUBAH') { Data.kosongkan(); await segarkanBoot(); await tampil(true); } throw e; }
};
const tombolPutus = (aksi, id) => `<span class="putus"><button type="button" class="tombol hijau" data-aksi="${aksi}" data-id="${esc(id)}" data-setuju="1">Setujui</button><button type="button" class="tombol merah" data-aksi="${aksi}" data-id="${esc(id)}">Tolak</button></span>`;
Aksi.putustutup = async b => { setelahSimpan(await API.panggil('tutup.putus', { id: b.dataset.id, setuju: !!b.dataset.setuju })); tutupForm(b); tampil(true); toast(b.dataset.setuju ? 'Selisih disetujui, saldo disesuaikan' : 'Selisih ditolak'); };

/* ---------- Pembatalan ---------- */
const tombolBatal = (t, x) => x.lama || x.status === 'batal' || x.status !== 'aktif' ? '' : `<button type="button" class="tombol merah" data-aksi="batal" data-t="${t}" data-id="${esc(x.id)}">${milik() ? 'Batalkan Transaksi' : 'Ajukan Pembatalan'}</button>`;
Aksi.batal = b => {
  tutupForm(b);
  dialog(`<form data-form="batal"><h2>${milik() ? 'Batalkan transaksi' : 'Ajukan pembatalan'}</h2><p class="redup">${milik() ? 'Saldo dan stok dikembalikan. Data tetap tersimpan di riwayat dengan tanda Dibatalkan.' : 'Pemilik akan memeriksa. Saldo berubah setelah disetujui.'}</p><input type="hidden" name="t" value="${esc(b.dataset.t)}"><input type="hidden" name="id" value="${esc(b.dataset.id)}">${inp('alasan', 'Alasan', '', 'required maxlength="200"')}<p class="salah" role="alert"></p><button class="utama bahaya">${milik() ? 'Batalkan transaksi' : 'Kirim pengajuan'}</button><button type="button" class="tombol" data-aksi="tutupdialog">Kembali</button></form>`);
};
Form.batal = async (d, f) => { const r = setelahSimpan(await API.panggil('batal.ajukan', d)); tutupForm(f); tampil(true); toast(r.batal ? 'Transaksi dibatalkan' : 'Pengajuan terkirim ke Pemilik'); };
Aksi.putusbatal = async b => { setelahSimpan(await API.panggil('batal.putus', { id: b.dataset.id, setuju: !!b.dataset.setuju })); tutupForm(b); await tampil(true); toast(b.dataset.setuju ? 'Transaksi dibatalkan' : 'Pengajuan ditolak'); };

/* ---------- Perlu tindakan: di panel Beranda dan di balik lonceng ---------- */
function perluTindakan(d, tutup) {
  const l = [], merah = (judul, ket, atr) => l.push(`<div class="rounded-md bg-error-container text-on-error-container p-gsm flex items-start justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-label-md">${esc(judul)}</p><p class="font-body text-label-sm break-words">${esc(ket)}</p></div><button type="button" ${atr} class="px-gsm py-1 min-h-[32px] rounded-sm bg-error text-on-error font-headline text-label-sm shrink-0">Tinjau</button></div>`);
  const kuning = (judul, ket, ikon, ke) => l.push(`<${ke ? `a href="#/${ke}"` : 'div'} class="rounded-md bg-warning-container text-on-warning-container p-gsm flex items-start justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-label-md">${esc(judul)}</p><p class="font-body text-label-sm tabular-nums break-words">${esc(ket)}</p></div>${ms(ikon, 'text-title-md shrink-0')}</${ke ? 'a' : 'div'}>`);
  (d.batal || []).forEach(x => merah('Pengajuan Batal • ' + x.judul, `${x.alasan} • Oleh ${x.oleh}`, `data-aksi="tinjaubatal" data-id="${esc(x.id)}"`));
  (d.selisih || []).forEach(x => merah('Selisih ' + x.akun + ' • ' + rp(x.selisih), `${x.catatan} • Oleh ${x.kasir}`, 'data-aksi="tinjauselisih"'));
  (d.keluar || []).forEach(x => merah('Pengeluaran ' + x.kategori + ' • ' + rp(x.jumlah), `${x.keterangan ? x.keterangan + ' • ' : ''}Oleh ${x.kasir}`, `data-aksi="tinjaukeluar" data-id="${esc(x.id)}"`));
  d.stok.slice(0, 3).forEach(x => kuning(`Stok ${x.nama} Menipis`, `Sisa ${jml(x.stok)} ${x.satuan} (Min. ${jml(x.minimum)} ${x.satuan})`, 'inventory_2', milik() ? 'stok' : '')); if (d.stok.length > 3) kuning(`${d.stok.length - 3} barang lain menipis`, 'Lihat di menu Stok', 'inventory_2', milik() ? 'stok' : '');
  d.tenggat.slice(0, 2).forEach(p => kuning(`${teksDekat(p)} • ${p.jenisCetak}`, `${p.namaPelanggan} • ${p.statusProses}`, 'print', 'pesanan')); if (d.tenggat.length > 2) kuning(`${d.tenggat.length - 2} pesanan lain jatuh tempo`, 'Lihat di Pesanan Cetak', 'print', 'pesanan');
  const n = l.length, t = tutup && tutup.daftar[0];
  if (t) { const h = t.waktu.slice(0, 10); l.push(`<a href="#/tutup" class="rounded-md bg-isian border border-outline-variant p-gsm flex items-start justify-between gap-gsm"><div><p class="font-headline text-label-md text-on-surface">Tutup Kasir ${h === B.hariIni ? 'Hari Ini' : h === geser(B.hariIni, -1) ? 'Kemarin' : esc(tglPendek(h))}</p><p class="font-body text-label-sm text-on-surface-variant tabular-nums">Selisih ${esc(t.akun)}: ${rp(t.selisih)}</p></div>${t.status === 'menunggu' ? ms('warning', 'text-warning text-title-md shrink-0') : ms('check_circle', 'text-success text-title-md shrink-0')}</a>`); }
  return { n, html: l.join('') || '<p class="redup">Tidak ada yang perlu ditindaklanjuti.</p>' };
}
Aksi.lonceng = async () => { const [d, t] = await Promise.all([Data.ambil('beranda.data'), Data.ambil('tutup.info')]), p = perluTindakan(d, t); dialog(`<h2>Perlu Tindakan (${p.n})</h2><div class="flex flex-col gap-gsm">${p.html}</div><button class="tombol" data-aksi="tutupdialog">Tutup</button>`); };
addEventListener('hashchange', () => { const d = $('dialog[open]'); if (d) d.close(); });
Aksi.tinjauselisih = b => { tutupForm(b); location.hash = '#/tutup'; };
Aksi.tinjaubatal = async b => {
  const x = (await Data.ambil('beranda.data')).batal.find(y => y.id === b.dataset.id); tutupForm(b); if (!x) return tampil(true);
  if (x.jenis !== 'pesanan') return bukaAntrean(x.refId);
  dialog(`<h2>Pengajuan batal</h2><p><b>${esc(x.judul)}</b>, ${rp(x.nominal)}</p><p class="catatan">“${esc(x.alasan)}”<br>Diajukan oleh ${esc(x.oleh)}</p><p class="redup">Bila disetujui, pembayaran yang sudah masuk dikembalikan dari saldo.</p>${tombolPutus('putusbatal', x.id)}<button class="tombol" data-aksi="tutupdialog">Tutup</button>`);
};
