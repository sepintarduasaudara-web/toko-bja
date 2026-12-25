/* TOKO BJA - Kasir toko, produk dan stok, target, identitas toko */
'use strict';
/* Kategori diatur Pemilik di Pengaturan > Produk */
const namaKat = () => B.kategori || ['Foto Copy', 'ATK', 'Percetakan'], daftarKat = () => namaKat().map(k => [k, k, ikonKat(k)]);
const METODE = [['Tunai', 'Tunai (Kas Toko)'], ['QRIS', 'QRIS'], ['Transfer', 'Transfer Bank']];
/* Selain Tunai, QRIS, dan Transfer: semua channel aktif bisa langsung menerima uang */
const metodeAda = () => METODE.filter(m => m[0] === 'Tunai' || B.akunBayar[m[0]]).map(([v, t]) => [v, typeof B.akunBayar[v] === 'string' ? `${t} (masuk ke ${B.akunBayar[v]})` : t]).concat(digital().filter(a => golongan(a)[1] !== 'PPOB').map(a => ['akun:' + a.id, a.nama]));
const namaMetode = v => v.startsWith('akun:') ? namaAkun(v.slice(5)) : v;

/* ---------- Foto produk: diunduh sekali, lalu disimpan di perangkat sampai fotonya diganti ---------- */
const IKON_KAT = { 'foto copy': 'content_copy', atk: 'edit_note', percetakan: 'print', cetak: 'print', buku: 'menu_book', foto: 'photo_camera', tinta: 'water_drop', 'batu batre': 'battery_charging_full', baterai: 'battery_charging_full', gitar: 'music_note', label: 'sell', materai: 'approval', kertas: 'description', pramuka: 'camping', sekolah: 'school', asesoris: 'style', aksesoris: 'style', minyak: 'water_drop', bahan: 'inventory_2' };
const ikonKat = k => IKON_KAT[String(k).trim().toLowerCase()] || 'category';
const Foto = {
  c: {}, jalan: false,
  src(p) { const f = this.c[p.id]; return p.foto && f && f.v === p.foto ? f.data : ''; },
  isi(p) { const s = this.src(p); return s ? `<img src="${esc(s)}" alt="" loading="lazy">` : ms(p.tipe === 'bahan' ? 'inventory_2' : ikonKat(p.kategori)); },
  html(p, kelas = '', atr = '') { return `<span class="foto-produk ${kelas}${p.tipe === 'jasa' ? ' jasa' : ''}" data-foto="${esc(p.id)}"${atr}>${this.isi(p)}</span>`; },
  async muat(l) {
    if (this.jalan) { this.lagi = l; return; } const minta = l.filter(p => p.foto && !this.src(p)); if (!minta.length) return; this.jalan = true;
    const pasang = p => document.querySelectorAll(`[data-foto="${CSS.escape(p.id)}"]`).forEach(x => { x.innerHTML = this.isi(p); }), alamat = p => `/foto-produk/${encodeURIComponent(p.id)}/${p.foto}`;
    try {
      const sim = window.caches ? await caches.open('bja-foto').catch(() => null) : null, kurang = [];
      for (const p of minta) { const r = sim && await sim.match(alamat(p)); if (r) { this.c[p.id] = { v: p.foto, data: await r.text() }; pasang(p); } else kurang.push(p); }
      while (kurang.length) { const q = kurang.splice(0, 30), h = await API.panggil('foto.ambil', { ids: q.map(p => p.id) }); q.forEach(p => { const x = h[p.id]; if (!x) return; this.c[p.id] = x; pasang(p); if (sim) sim.put(alamat({ id: p.id, foto: x.v }), new Response(x.data)).catch(() => { }); }); }
    } catch (e) { /* foto menyusul pada tampilan berikutnya */ } finally { this.jalan = false; if (this.lagi) { const q = this.lagi; this.lagi = null; this.muat(q); } }
  }
};

/* ---------- Kasir ---------- */
let produkKini = [];
const jualBaru = () => ({ id: uid(), isi: {}, diskon: 0, metode: 'Tunai', status: 'lunas', pelanggan: '', noHp: '', terima: 0, tanggal: B.hariIni, kat: (St.jual || {}).kat || 'semua', q: '', rinci: false });
const barisKeranjang = () => Object.entries(St.jual.isi).map(([id, n]) => ({ x: produkKini.find(p => p.id === id), n })).filter(b => b.x);
function hitungJual() { const s = St.jual, l = barisKeranjang(), sub = l.reduce((a, b) => a + b.n * b.x.hargaJual, 0); return { sub, total: Math.max(0, sub - s.diskon), banyak: l.length }; }
const tipisStok = p => p.tipe === 'barang' && (p.stok <= 0 || (p.stokMinimum > 0 && p.stok <= p.stokMinimum));
function kisiProduk() {
  const s = St.jual, q = s.q.trim(), desk = lebar(), l = produkKini.filter(p => p.tipe !== 'bahan' && (q ? cocokCari(p.nama + ' ' + p.kategori + ' ' + (p.barcode || ''), q) : s.kat === 'semua' || p.kategori === s.kat));
  if (!l.length) return `<section class="${KARTU} segera"><p class="font-headline text-title-lg">${q ? `"${esc(q)}" tidak ditemukan` : 'Belum ada produk ' + (s.kat === 'semua' ? '' : esc(s.kat))}</p>${milik() ? '<a href="#/produk" class="utama toko ringkas mx-auto">Tambah produk</a>' : '<p class="redup">Produk ditambahkan oleh Pemilik.</p>'}</section>`;
  setTimeout(() => Foto.muat(l), 0);
  return `${q ? `<p class="font-body text-label-md text-on-surface-variant pb-gsm" role="status">${jml(l.length)} hasil untuk "${esc(q)}"</p>` : ''}<div class="${desk ? 'kisi-produk' : 'grid grid-cols-2 gap-gsm'} items-stretch">${l.map(p => {
    const n = s.isi[p.id] || 0, barang = p.tipe === 'barang', habis = barang && p.stok <= n, tipis = tipisStok(p), kosongStok = barang && p.stok <= 0, stok = `${jml(p.stok)}${/^(pcs|)$/i.test(p.satuan) ? '' : ' ' + esc(p.satuan)}`, warna = barang ? 'bg-surface-container text-on-surface' : 'bg-tertiary-container text-on-tertiary-container', ket = `${n ? `<span class="text-tertiary">${jml(n)} di keranjang</span> • ` : ''}per ${esc(p.satuan)}`, atr = `data-aksi="tambahitem" data-id="${esc(p.id)}"${habis ? ' disabled' : ''}`;
    return desk ? `<article class="h-full rounded-lg bg-kartu border ${tipis ? 'border-warning' : 'border-outline-variant'} p-gmd flex flex-col justify-between gap-gsm">${Foto.html(p, 'besar', ` data-aksi="tambahitem" data-id="${esc(p.id)}"`)}<div class="flex items-start justify-between gap-gxs"><span class="inline-flex items-center px-gsm py-gxs rounded-full ${warna} font-body text-label-sm">${esc(p.kategori)}</span><span class="font-body text-label-sm tabular-nums ${!barang ? 'text-on-surface-variant' : tipis ? 'text-warning' : 'text-success'}">${!barang ? 'Jasa' : kosongStok ? 'Stok habis' : 'Stok: ' + stok}</span></div><div><h3 class="font-headline text-title-md text-on-surface">${esc(p.nama)}</h3><p class="font-body text-label-md text-on-surface-variant">${ket}</p></div><div class="flex items-center justify-between pt-gxs gap-gxs"><span class="font-headline text-title-lg tabular-nums text-tertiary">${rp(p.hargaJual)}</span><button type="button" ${atr} aria-label="Tambah ${esc(p.nama)}" class="min-h-[44px] px-gmd rounded-md bg-tertiary text-on-tertiary font-headline text-label-lg hover:opacity-90 whitespace-nowrap">+ Tambah</button></div></article>`
      : `<article class="h-full rounded-lg bg-kartu border ${tipis ? 'border-warning' : 'border-outline-variant'} p-gsm flex flex-col justify-between gap-gsm"><div>${Foto.html(p, 'besar mb-gsm', ` data-aksi="tambahitem" data-id="${esc(p.id)}"`)}<span class="inline-flex px-2 py-0.5 rounded-full ${tipis ? 'bg-warning-container text-on-warning-container' : warna} text-label-sm">${esc(p.kategori)}${barang ? ' • ' + (kosongStok ? 'habis' : stok) : ''}</span><h2 class="font-headline text-title-md text-on-surface mt-1">${esc(p.nama)}</h2><p class="font-body text-label-sm text-on-surface-variant">${ket}</p></div><div class="flex items-center justify-between"><span class="font-headline text-title-md tabular-nums text-tertiary">${rp(p.hargaJual)}</span><button type="button" ${atr} aria-label="Tambah ${esc(p.nama)}" class="w-10 h-10 rounded-full bg-tertiary text-on-tertiary flex items-center justify-center font-headline text-title-lg">+</button></div></article>`;
  }).join('')}</div>`;
}
const TOMBOL_JML = 'w-8 h-8 rounded-sm border border-outline-variant bg-kartu font-headline text-label-lg text-center';
function kotakKembali() {
  const s = St.jual, k = s.terima - hitungJual().total, kurang = s.terima && k < 0;
  if (s.status === 'belum') return `<div class="rounded-md bg-warning-container text-on-warning-container p-gsm flex items-center justify-between"><span class="font-body text-label-md">Sisa Belum Dibayar</span><span class="font-headline text-title-lg tabular-nums">${rp(Math.max(0, -k))}</span></div>`;
  return s.metode !== 'Tunai' ? '' : `<div class="rounded-md ${kurang ? 'bg-error-container text-on-error-container' : 'bg-success-container text-on-success-container'} p-gsm flex items-center justify-between"><span class="font-body text-label-md">${kurang ? 'Kurang' : 'Kembalian'}</span><span class="font-headline text-title-lg tabular-nums">${rp(s.terima ? Math.abs(k) : 0)}</span></div>`;
}
function isiKeranjang() {
  const s = St.jual, h = hitungJual(), belum = s.status === 'belum';
  return `<div class="flex items-center justify-between"><h2 class="font-headline text-title-lg text-on-surface">Keranjang (${h.banyak})</h2>${h.banyak ? '<button type="button" data-aksi="kosongkan" class="font-headline text-label-md text-error min-h-[32px]">Kosongkan</button>' : ''}</div>
<div class="flex flex-col gap-gsm border-b border-outline-variant pb-gmd">${barisKeranjang().map(({ x, n }) => `<div class="rounded-md bg-isian p-gsm flex items-center justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-label-lg text-on-surface">${esc(x.nama)}</p><p class="font-body text-label-sm text-on-surface-variant tabular-nums">${rp(x.hargaJual)} × ${jml(n)} ${esc(x.satuan)} = ${rp(x.hargaJual * n)}</p></div><div class="flex items-center gap-gxs shrink-0"><button type="button" data-aksi="kurangitem" data-id="${esc(x.id)}" aria-label="Kurangi ${esc(x.nama)}" class="${TOMBOL_JML}">−</button><input data-jumlah="${esc(x.id)}" value="${n}" inputmode="numeric" maxlength="6" aria-label="Jumlah ${esc(x.nama)}" class="jml tabular-nums"><button type="button" data-aksi="tambahitem" data-id="${esc(x.id)}" aria-label="Tambah ${esc(x.nama)}" class="${TOMBOL_JML}">+</button></div></div>`).join('') || '<p class="redup">Ketuk produk atau scan barcode untuk menambahkannya.</p>'}</div>
<div class="flex flex-col gap-gsm">${barisUang('Subtotal', rp(h.sub))}<div class="flex items-center justify-between"><label for="i-jual-diskon" class="font-body text-body-md text-on-surface-variant">Diskon</label><input id="i-jual-diskon" data-isi="jual.diskon" data-rp inputmode="numeric" placeholder="Rp0" value="${rib(s.diskon)}" autocomplete="off" class="sebaris tabular-nums"></div>
<div class="pt-gxs border-t border-outline-variant flex items-center justify-between"><span class="font-headline text-title-md text-on-surface">Total Tagihan</span><span id="totaljual" class="font-headline text-headline-sm tabular-nums text-tertiary">${rp(h.total)}</span></div>
<div class="pt-gxs flex flex-col gap-gxs"><span class="${LBL}">Status Bayar</span><div class="grid grid-cols-2 gap-gsm" role="group">${[['lunas', 'Lunas', 'check_circle'], ['belum', 'Belum Lunas', 'pending_actions']].map(([v, t, i]) => `<button type="button" data-set="jual.status" data-v="${v}" aria-pressed="${v === s.status}" class="min-h-[48px] px-gsm rounded-md flex items-center justify-center gap-gxs font-headline text-label-lg ${v !== s.status ? 'border border-outline-variant bg-kartu text-on-surface' : v === 'lunas' ? 'border-2 border-success bg-success-container text-on-success-container' : 'border-2 border-warning bg-warning-container text-on-warning-container'}">${ms(i, 'text-title-md')}<span>${t}</span></button>`).join('')}</div></div>
${belum ? `${isian('jual.pelanggan', 'Nama Pelanggan (wajib)', { atr: 'maxlength="60"' })}${isian('jual.noHp', 'Nomor HP', { atr: 'maxlength="30" inputmode="tel" placeholder="Boleh kosong"' })}` : ''}
<div class="pt-gxs">${pilih('jual.metode', 'Metode Bayar', opsi(metodeAda(), s.metode))}</div>${milik() && !(B.akunBayar.QRIS && B.akunBayar.Transfer) ? '<p class="font-body text-label-sm text-on-surface-variant">QRIS dan Transfer muncul setelah akun penerimanya diisi di Pengaturan &gt; Identitas Toko.</p>' : ''}
${belum || s.metode === 'Tunai' ? `<div class="flex flex-col gap-gxs"><div class="flex items-center justify-between"><label for="i-jual-terima" class="${LBL}">${belum ? 'Dibayar Sekarang (Rp), boleh 0' : 'Uang Diterima (Rp)'}</label>${belum ? '' : '<button type="button" data-aksi="uangpas" class="font-headline text-label-md text-primary">Uang pas</button>'}</div><input id="i-jual-terima" data-isi="jual.terima" data-rp inputmode="numeric" placeholder="0" value="${rib(s.terima)}" autocomplete="off" class="font-headline text-title-md tabular-nums"></div>` : ''}<div id="kembali">${kotakKembali()}</div>
${milik() ? `<details data-lain="jual"${s.lain ? ' open' : ''}><summary>Ubah tanggal</summary>${isian('jual.tanggal', 'Tanggal', { tipe: 'date', atr: `max="${B.hariIni}" required` })}</details>` : ''}</div>`;
}
/* Sub menu Kasir Toko. Pengeluaran dan Pindah Saldo memakai halaman yang sama dengan menu utamanya. */
let piutangKini = null;
const tabToko = () => {
  const n = piutangKini ? piutangKini.length : 0, l = [['jual', 'Jualan', 'storefront'], ['piutang', 'Belum Lunas' + (n ? ` (${n})` : ''), 'pending_actions'], ['keluar', 'Pengeluaran', 'payments'], ['pindah', 'Pindah Saldo', 'account_balance_wallet'], ['report', 'Report Barang', 'bar_chart']].filter(x => !HAL[x[0]] || boleh(x[0]));
  if (lebar()) return pil('kasir.tab', l.map(([v, t]) => [v, t, 'besar']), St.kasir.tab, 'toko');
  return `<div role="group" aria-label="Sub menu Kasir Toko" class="tab-toko">${l.map(([v, t, i]) => `<button type="button" data-set="kasir.tab" data-v="${v}" aria-pressed="${v === St.kasir.tab}" class="min-h-[44px] px-gxs rounded-md flex items-center justify-center gap-gxs font-headline text-label-sm text-center ${v === St.kasir.tab ? 'bg-tertiary text-on-tertiary' : 'bg-kartu border border-outline-variant text-on-surface'}">${ms(i, 'text-title-md')}<span>${t}</span></button>`).join('')}</div>`;
};
const halamanKasir = (id, ket, isi, o = {}) => lebar() ? meja({ ...o, isi: tabToko() + judulMeja(o.judul || labelHal(id), ket) + isi }) : hp({ kepala: kepalaHp('Kasir Toko', o.judul || labelHal(id), 'toko'), isi: tabToko() + isi + (o.kanan || ''), kaki: o.bawah, form: o.form });
const TabKasir = {
  keluar() { if (!St.kel) St.kel = { ...keluarBaru(), kategori: 'Operasional' }; return isiKeluar(halamanKasir); },
  pindah() { if (!St.pindah) St.pindah = { ...pindahBaru(), dari: 'kas-toko', ke: 'kas-atm' }; return isiPindah(halamanKasir); },
  async piutang() {
    piutangKini = await Data.ambil('jual.piutang'); st('piu', { q: '' }); const n = piutangKini.reduce((a, x) => a + x.sisa, 0);
    return halamanKasir('toko', 'Nota yang belum dibayar penuh. Barangnya sudah keluar, jadi uangnya perlu ditagih.', `${lebar() ? '' : kotakCari('piu.q', 'Cari nama atau nomor nota...')}<section class="rounded-lg bg-warning-container text-on-warning-container p-gmd flex items-center justify-between gap-gmd"><span class="font-body text-body-md">Total belum dibayar (${piutangKini.length} nota)</span><span class="font-headline text-headline-sm tabular-nums">${rp(n)}</span></section><div id="daftarpiutang" class="flex flex-col gap-gsm">${daftarPiutang()}</div>`, { judul: 'Nota Belum Lunas', cari: ['piu.q', 'Cari nama atau nomor nota...'] });
  }
};
function daftarPiutang() {
  const q = St.piu.q.trim().toLowerCase(), l = piutangKini.filter(x => !q || [x.pelanggan, x.noNota, x.noHp].join(' ').toLowerCase().includes(q)), TD = 'py-gsm px-gmd', TH = 'py-gsm px-gmd font-headline text-label-md text-on-surface-variant';
  if (!l.length) return kosong(q ? 'Nota tidak ditemukan' : 'Semua nota sudah lunas', '');
  const tombol = x => x.status === 'aktif' ? `<button type="button" data-aksi="bayarnota" data-id="${esc(x.id)}" class="min-h-[44px] px-gmd rounded-md bg-tertiary text-on-tertiary font-headline text-label-md whitespace-nowrap">Terima Bayar</button>` : lencana('Menunggu Batal', 'oranye');
  return lebar() ? `<section class="${KARTU} overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="border-b border-outline-variant bg-isian">${['Nota', 'Pelanggan', 'Total', 'Sudah Dibayar', 'Sisa', ''].map((h, i) => `<th class="${TH}${i > 1 ? ' text-right' : ''}">${h}</th>`).join('')}</tr></thead><tbody class="divide-y divide-outline-variant">${l.map(x => `<tr><td class="${TD}"><p class="font-mono text-label-md">#${esc(x.noNota)}</p><p class="font-body text-label-sm text-on-surface-variant">${esc(tglSedang(x.tanggal))} • ${esc(x.kasir)}</p></td><td class="${TD}"><p class="font-headline">${esc(x.pelanggan)}</p><p class="font-body text-label-sm text-on-surface-variant">${esc(x.noHp)}</p></td><td class="${TD} text-right tabular-nums">${rp(x.total)}</td><td class="${TD} text-right tabular-nums">${rp(x.terbayar)}</td><td class="${TD} text-right font-headline tabular-nums text-error">${rp(x.sisa)}</td><td class="${TD} text-right">${tombol(x)}</td></tr>`).join('')}</tbody></table></section>`
    : l.map(x => `<article class="${KARTU} p-gmd flex flex-col gap-gsm"><div class="flex items-start justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-title-md break-words">${esc(x.pelanggan)}</p><p class="font-body text-label-sm text-on-surface-variant">#${esc(x.noNota)} • ${esc(tglPendek(x.tanggal))}${x.noHp ? ' • ' + esc(x.noHp) : ''}</p></div><div class="text-right shrink-0"><p class="font-headline text-title-md tabular-nums text-error">${rp(x.sisa)}</p><p class="font-body text-label-sm text-on-surface-variant tabular-nums">dari ${rp(x.total)}</p></div></div>${tombol(x)}</article>`).join('');
}
Ubah.piu = () => { $('#daftarpiutang').innerHTML = daftarPiutang(); };
Aksi.bayarnota = b => {
  const x = piutangKini.find(y => y.id === b.dataset.id);
  dialog(`<form data-form="bayarnota"><h2>Terima pembayaran</h2><p class="redup">${esc(x.noNota)}, ${esc(x.pelanggan)}. Sisa ${rp(x.sisa)}.</p><input type="hidden" name="id" value="${uid()}"><input type="hidden" name="penjualanId" value="${esc(x.id)}">${inpRp('jumlah', 'Jumlah dibayar', x.sisa, 'required')}${pilMetode()}${milik() ? inp('tanggal', 'Tanggal', B.hariIni, `type="date" min="${esc(x.tanggal)}" max="${B.hariIni}" required`) : ''}<p class="salah" role="alert"></p><button class="utama">Simpan Pembayaran</button><button data-cetak class="tombol">${ms('print', 'text-title-md')}Simpan &amp; Cetak Struk</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></form>`);
};
Form.bayarnota = async (d, f, cetak) => {
  const n = ang(d.jumlah), x = piutangKini.find(y => y.id === d.penjualanId); if (!n) throw new Error('Isi jumlah yang dibayar.'); if (x && n > x.sisa) throw new Error('Pembayaran melebihi sisa ' + rp(x.sisa) + '.');
  const r = await kirim('jual.bayar', { ...d, jumlah: n }, 'Pembayaran nota ' + rp(n)); tutupForm(f); await tampil(true); await tersimpan(r, cetak);
};
Halaman.toko = async () => {
  const s0 = st('kasir', { tab: 'jual' }); if (s0.tab !== 'jual') return TabKasir[s0.tab]();
  const [l, brd, piu] = await Promise.all([Data.ambil('toko.ambil'), Data.ambil('beranda.data'), Data.ambil('jual.piutang').catch(() => null)]); produkKini = l; piutangKini = piu; if (!St.jual) St.jual = jualBaru();
  const s = St.jual, h = hitungJual(), desk = lebar(); Object.keys(s.isi).forEach(id => { if (!produkKini.some(p => p.id === id)) delete s.isi[id]; });
  if (!metodeAda().some(m => m[0] === s.metode)) s.metode = 'Tunai'; if (s.kat !== 'semua' && !namaKat().includes(s.kat)) s.kat = 'semua';
  if (!desk) return hp({
    form: 'jual', kepala: kepalaHp('Kasir Toko', 'Kas Toko: ' + rp(saldoAkun('kas-toko')), 'toko'),
    isi: tabToko() + (s.rinci ? `<section class="${KARTU} p-gmd flex flex-col gap-gmd">${isiKeranjang()}</section>` : `<div class="cari-kasir">${kotakCari('jual.q', 'Cari nama barang atau kategori...')}${tombolScan('scanjual')}</div><div class="flex gap-gxs overflow-x-auto no-scrollbar pb-1 toko" role="group">${[['semua', 'Semua'], ...daftarKat()].map(([v, t]) => `<button type="button" data-set="jual.kat" data-v="${esc(v)}" aria-pressed="${v === s.kat}" class="pil besar">${esc(t)}</button>`).join('')}</div><section aria-label="Daftar produk toko" id="kisi">${kisiProduk()}</section>`),
    kaki: `<div class="flex items-center justify-between"><div><p class="font-body text-label-sm text-on-surface-variant">Keranjang (${h.banyak} item) • ${s.status === 'belum' ? 'Belum Lunas' : esc(namaMetode(s.metode))}</p><p id="totalkaki" class="font-headline text-headline-sm tabular-nums text-tertiary">${rp(h.total)}</p></div><button type="button" data-aksi="rincijual" class="min-h-[44px] px-gsm rounded-md border border-outline-variant font-headline text-label-md">${s.rinci ? 'Tambah Barang' : 'Lihat Rincian'}</button></div><p class="salah" role="alert"></p><button data-cetak class="utama toko">${s.status === 'belum' ? 'Simpan Belum Lunas' : 'Bayar'} &amp; Cetak Struk</button>`
  });
  const st1 = brd.stok[0];
  return meja({
    form: 'jual', cari: [''],
    isi: `${tabToko()}${spanduk('toko', 'storefront', 'Kasir Toko — Foto Copy, ATK & Cetak', 'Ketuk produk atau layanan untuk memasukkan ke keranjang belanja.', `<div class="text-right shrink-0"><p class="font-body text-label-sm opacity-90">Saldo Kas Toko</p><p class="font-headline text-headline-sm tabular-nums">${rp(saldoAkun('kas-toko'))}</p></div>`)}
<div class="cari-kasir">${kotakCari('jual.q', 'Cari nama barang, atau scan barcode...')}${tombolScan('scanjual')}</div>
<section aria-label="Kategori produk toko" class="flex flex-wrap gap-gxs">${[['semua', 'Semua Item', 'apps'], ...daftarKat()].map(([v, t, i]) => { const on = v === s.kat; return `<button type="button" data-set="jual.kat" data-v="${esc(v)}" aria-pressed="${on}" class="min-h-[44px] px-gsm rounded-full border ${on ? 'border-tertiary bg-tertiary text-on-tertiary' : 'border-outline-variant bg-kartu text-on-surface hover:border-tertiary'} flex items-center gap-gxs font-headline text-label-md">${ms(i, 'text-title-md' + (on ? '' : ' text-tertiary'))}<span class="min-w-0 break-words text-left">${esc(t)}</span></button>`; }).join('')}</section>
${st1 ? `<div class="rounded-md bg-warning-container text-on-warning-container px-gmd py-gsm flex items-center justify-between gap-gsm"><span class="flex items-center gap-gsm font-body text-body-md">${ms('warning', 'text-title-lg shrink-0')}<span>Stok <strong>${esc(st1.nama)}</strong> tersisa ${jml(st1.stok)} ${esc(st1.satuan)}.${brd.stok.length > 1 ? ` ${brd.stok.length - 1} barang lain juga menipis.` : ''} Layanan Foto Copy tetap dapat dijalankan.</span></span></div>` : ''}
<section aria-label="Daftar produk dan jasa" id="kisi">${kisiProduk()}</section>`,
    kanan: isiKeranjang(), bawah: duaTombol('toko', s.status === 'belum' ? 'Simpan Nota Belum Lunas' : 'Bayar &amp; Simpan Penjualan')
  });
};
function ubahItem(id, n) {
  const p = produkKini.find(x => x.id === id), s = St.jual; n = Math.max(0, n);
  if (p.tipe === 'barang' && n > p.stok) { n = Math.max(0, p.stok); toast(`Stok ${p.nama} tersisa ${jml(p.stok)}`, true); }
  if (n) s.isi[id] = n; else delete s.isi[id];
  s.terima = 0; // total berubah: uang diterima harus diisi ulang
}
Aksi.tambahitem = b => { ubahItem(b.dataset.id, (St.jual.isi[b.dataset.id] || 0) + 1); tampil(true); };
Aksi.kurangitem = b => { ubahItem(b.dataset.id, (St.jual.isi[b.dataset.id] || 0) - 1); tampil(true); };
Aksi.kosongkan = () => { St.jual = jualBaru(); tampil(true); };
Aksi.uangpas = () => { St.jual.terima = hitungJual().total; $('#i-jual-terima').value = rib(St.jual.terima); $('#kembali').innerHTML = kotakKembali(); };
Aksi.rincijual = () => { St.jual.rinci = !St.jual.rinci; return tampil(); };
document.addEventListener('change', e => { const id = e.target.dataset && e.target.dataset.jumlah; if (id) { ubahItem(id, ang(e.target.value)); tampil(true); } });
Ubah.jual = (k, x) => {
  const s = St.jual;
  if (k === 'status') s.terima = 0; if (k === 'kat') s.q = ''; if (k === 'q') $('#kisi').innerHTML = kisiProduk(); if (k === 'metode' && x.dataset.isi) return tampil(true);
  if (k === 'diskon' || k === 'terima') { const t = rp(hitungJual().total); $('#totaljual').textContent = t; if ($('#totalkaki')) $('#totalkaki').textContent = t; $('#kembali').innerHTML = kotakKembali(); }
};
Form.jual = async (_, f, cetak) => {
  const s = St.jual, a = document.activeElement; if (a.dataset.jumlah) ubahItem(a.dataset.jumlah, ang(a.value));
  const h = hitungJual(); if (!h.banyak) throw new Error('Keranjang masih kosong.');
  if (s.diskon > h.sub) throw new Error('Diskon melebihi total belanja.');
  const belum = s.status === 'belum';
  if (belum && (!s.pelanggan.trim() || s.terima >= h.total)) {
    if (!lebar() && !s.rinci) { s.rinci = true; return tampil(); }
    throw new Error(s.pelanggan.trim() ? 'Uang yang dibayar sudah cukup. Pilih Lunas.' : 'Isi nama pelanggan untuk nota yang belum lunas.');
  }
  if (!belum && s.metode === 'Tunai' && s.terima < h.total) {
    if (!lebar() && !s.rinci) { s.rinci = true; await tampil(); $('#i-jual-terima').focus(); return; } // di HP: isi uang diterima dulu
    throw new Error('Isi uang diterima, atau tekan Uang pas.');
  }
  const r = await kirim('jual.simpan', { id: s.id, tanggal: s.tanggal, item: barisKeranjang().map(b => ({ produkId: b.x.id, qty: b.n })), diskon: s.diskon, metodeBayar: s.metode, uangDiterima: s.terima, total: h.total, statusBayar: s.status, ...(belum ? { pelanggan: s.pelanggan, noHp: s.noHp } : {}) }, 'Penjualan ' + rp(h.total));
  St.jual = jualBaru(); tampil(true); await tersimpan(r, cetak); (r.peringatan || []).forEach(p => toast(p, true));
};

/* ---------- Pengaturan > Produk, dan Pengaturan > Stok (Pemilik) ---------- */
const TIPE = { barang: 'Barang', jasa: 'Jasa', bahan: 'Bahan' };
let daftarKini = [];
const tipis = p => p.tipe !== 'jasa' && p.aktif !== 'tidak' && Number(p.stok) <= Number(p.stokMinimum) && Number(p.stokMinimum) > 0;
const bukaTab = tab => () => { st('atur', { tab }).tab = tab; history.replaceState(null, '', '#/pengaturan'); return Halaman.pengaturan(); };
Halaman.produk = bukaTab('produk'); Halaman.stok = bukaTab('stok');
Atur.produk = async () => {
  setTimeout(() => Foto.muat(daftarKini), 0);
  terpilih('produk', daftarKini); const s = St.atur, l = cariAtur(daftarKini).filter(saringProduk), n = daftarKini.filter(tipis).length, TD = 'py-gmd px-gmd', TH = 'py-gsm px-gmd font-headline text-label-md text-on-surface-variant';
  const stok = p => p.tipe === 'jasa' ? '–' : `${jml(p.stok)} ${esc(p.satuan)}`, lencanaStok = p => tipis(p) || (p.tipe !== 'jasa' && p.stok <= 0) ? `<span class="px-gsm py-0.5 rounded-full bg-warning-container text-on-warning-container font-headline text-label-sm tabular-nums whitespace-nowrap">${stok(p)} (${p.stok <= 0 ? 'Habis' : 'Menipis'})</span>` : `<span class="font-body text-body-md tabular-nums whitespace-nowrap">${stok(p)}</span>`;
  const kat = p => `<span class="px-gsm py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container font-headline text-label-sm whitespace-nowrap">${esc(p.tipe === 'bahan' ? 'Bahan' : p.kategori)}</span>`;
  const daftar = !l.length ? '<p class="redup p-gmd">Tidak ada produk.</p>' : lebar() ? `<table class="w-full text-left border-collapse"><thead><tr class="border-b border-outline-variant bg-isian">${['Produk / Jasa', 'Kategori', 'Harga Modal', 'Harga Jual', 'Qty', 'Aksi'].map((h, i) => `<th class="${TH}${i > 1 ? ' text-right' : ''}">${h}</th>`).join('')}</tr></thead><tbody class="divide-y divide-outline-variant">${l.map(p => `<tr data-aksi="editor" data-jenis="produk" data-id="${esc(p.id)}" tabindex="0" class="${s.produk === p.id ? 'bg-primary-container/15 dark:bg-primary-container/20 ' : ''}hover:bg-isian${p.aktif === 'ya' ? '' : ' mati'}"><td class="${TD} font-headline"><span class="flex items-center gap-gsm">${Foto.html(p)}<span>${esc(p.nama)}${p.aktif === 'ya' ? '' : ' <span class="text-label-sm text-on-surface-variant">Nonaktif</span>'}${kodeKecil(p)}</span></span></td><td class="${TD}">${kat(p)}</td><td class="${TD} text-right font-body text-body-md tabular-nums">${rp(p.hargaModal || 0)}</td><td class="${TD} text-right font-headline tabular-nums">${p.tipe === 'bahan' ? '–' : rp(p.hargaJual)}</td><td class="${TD} text-right">${lencanaStok(p)}</td><td class="py-gsm pr-gsm aksi-baris"><span class="flex justify-end gap-gxs">${tombolProduk(p)}</span></td></tr>`).join('')}</tbody></table>`
    : l.map(p => `<article class="flex flex-col gap-gxs">` + kartuEditor('produk', p.id, `<span class="flex items-start justify-between gap-gsm w-full"><span class="flex items-center gap-gsm min-w-0">${Foto.html(p)}<span class="font-headline text-title-md text-on-surface min-w-0">${esc(p.nama)}${p.aktif === 'ya' ? '' : ' <span class="text-label-sm text-on-surface-variant">Nonaktif</span>'}${kodeKecil(p)}</span></span>${kat(p)}</span><span class="flex items-end justify-between pt-gxs border-t border-outline-variant w-full"><span><span class="block font-body text-label-sm text-on-surface-variant">Modal ${rp(p.hargaModal || 0)}</span><span class="block font-headline text-title-lg text-tertiary tabular-nums">${p.tipe === 'bahan' ? 'Bahan' : rp(p.hargaJual)}</span></span>${lencanaStok(p)}</span>`) + `<span class="grid grid-cols-2 gap-gxs">${tombolProduk(p)}</span></article>`).join('');
  return { daftar, editor: 'produk', isi: `${alatProduk()}${lebar() ? '' : kotakCari('atur.q', 'Cari nama atau kategori produk...')}${saringanProduk(l.length, n)}<section id="daftaratur" class="${lebar() ? KARTU + ' overflow-hidden' : 'flex flex-col gap-gsm'}">${daftar}</section>` };
};
const kodeKecil = p => p.barcode ? `<span class="block font-mono text-label-sm text-on-surface-variant break-words">${esc(p.barcode)}</span>` : '';
/* ---------- Saringan, hapus, dan kategori produk ---------- */
const SARING = ['prdKat', 'prdTipe', 'prdStatus'];
const saringProduk = p => { const s = St.atur; return (!s.prdKat || (p.tipe === 'bahan' ? 'Bahan' : p.kategori) === s.prdKat) && (!s.prdTipe || p.tipe === s.prdTipe) && (!s.prdStatus || (p.aktif === 'ya' ? 'ya' : 'tidak') === s.prdStatus) && (!s.tipis || tipis(p)); };
function saringanProduk(jumlah, n) {
  const s = St.atur, sel = (k, t, o) => `<select data-isi="atur.${k}" aria-label="Saring ${t}" class="pil">${opsi([['', 'Semua ' + t]].concat(o), s[k] || '')}</select>`, ada = s.tipis || SARING.some(k => s[k]);
  return `<div class="flex flex-wrap items-center gap-gsm">${sel('prdKat', 'kategori', namaKat().concat('Bahan').map(k => [k, k]))}${sel('prdTipe', 'tipe', Object.entries(TIPE))}${sel('prdStatus', 'status', [['ya', 'Aktif'], ['tidak', 'Nonaktif']])}${n || s.tipis ? `<button type="button" data-aksi="hanyatipis" aria-pressed="${!!s.tipis}" class="pil">Menipis (${n})</button>` : ''}${ada ? `<button type="button" data-aksi="bersihsaring" class="pil">${ms('close', 'text-title-md')} Hapus filter</button><span class="font-body text-label-md text-on-surface-variant" role="status">${jml(jumlah)} dari ${jml(daftarKini.length)} produk</span>` : ''}</div>`;
}
Aksi.bersihsaring = () => { SARING.forEach(k => { St.atur[k] = ''; }); St.atur.tipis = false; tampil(true); };
const tombolProduk = p => `<button type="button" class="tombol" data-aksi="editor" data-jenis="produk" data-id="${esc(p.id)}" title="Edit" aria-label="Edit ${esc(p.nama)}">${ms('edit', 'text-title-md')}${lebar() ? '' : 'Edit'}</button><button type="button" class="tombol merah" data-aksi="mintahapusproduk" data-id="${esc(p.id)}" title="Hapus" aria-label="Hapus ${esc(p.nama)}">${ms('delete', 'text-title-md')}${lebar() ? '' : 'Hapus'}</button>`;
Aksi.mintahapusproduk = b => {
  const p = daftarKini.find(x => x.id === b.dataset.id); tutupForm(b); if (!p) return tampil(true);
  dialog(`<form data-form="hapusproduk"><h2>Hapus ${esc(p.nama)}?</h2><p>Produk hilang dari Kasir Toko, Produk, dan Stok. Nota dan laporan yang sudah ada tidak berubah.</p>${p.tipe !== 'jasa' && p.stok > 0 ? `<p class="catatan">Masih ada stok ${jml(p.stok)} ${esc(p.satuan)}. Bila hanya berhenti dijual sementara, pilih Edit lalu ubah Status menjadi Nonaktif.</p>` : ''}<input type="hidden" name="id" value="${esc(p.id)}"><p class="salah" role="alert"></p><button class="utama bahaya">Hapus Produk</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></form>`);
};
Form.hapusproduk = async (d, f) => selesaiProduk(await API.panggil('produk.hapus', d), f, 'Produk dihapus');
const isiKategori = (ubah, hapus) => {
  const n = k => daftarKini.filter(p => p.kategori === k && p.tipe !== 'bahan').length, lain = namaKat().filter(k => k !== hapus);
  if (hapus) return `<form data-form="hapuskategori"><h2>Hapus kategori ${esc(hapus)}?</h2><input type="hidden" name="nama" value="${esc(hapus)}">${n(hapus) ? `<p>Ada ${jml(n(hapus))} produk di kategori ini. Produknya tidak ikut dihapus.</p><label for="d-pindah">Pindahkan produknya ke</label><select id="d-pindah" name="pindah">${opsi(lain.map(k => [k, k]))}</select>` : '<p>Kategori ini kosong.</p>'}<p class="salah" role="alert"></p><button class="utama bahaya">Hapus Kategori</button><button type="button" class="tombol" data-aksi="kategori">Batal</button></form>`;
  if (ubah) return `<form data-form="simpankategori"><h2>Ubah nama kategori</h2><input type="hidden" name="lama" value="${esc(ubah)}">${inp('nama', 'Nama Kategori', ubah, 'required maxlength="30"')}<p class="redup">${jml(n(ubah))} produk ikut memakai nama baru. Nota lama tetap memakai nama lama.</p><p class="salah" role="alert"></p><button class="utama">Simpan</button><button type="button" class="tombol" data-aksi="kategori">Batal</button></form>`;
  return `<form data-form="simpankategori"><h2>Kategori produk</h2><div class="flex flex-col gap-gxs">${namaKat().map(k => `<div class="rounded-md bg-isian border border-outline-variant p-gsm flex items-center justify-between gap-gsm"><span class="min-w-0"><span class="block font-headline text-label-lg break-words">${esc(k)}</span><span class="block font-body text-label-sm text-on-surface-variant">${jml(n(k))} produk</span></span><span class="flex gap-gxs shrink-0"><button type="button" class="tombol" data-aksi="kategori" data-ubah="${esc(k)}" aria-label="Edit kategori ${esc(k)}">${ms('edit', 'text-title-md')}</button><button type="button" class="tombol merah" data-aksi="kategori" data-hapus="${esc(k)}" aria-label="Hapus kategori ${esc(k)}"${lain.length < 2 ? ' disabled' : ''}>${ms('delete', 'text-title-md')}</button></span></div>`).join('')}</div>${inp('nama', 'Tambah Kategori Baru', '', 'required maxlength="30" placeholder="Misalnya: Aksesoris HP"')}<p class="salah" role="alert"></p><button class="utama">Tambah Kategori</button><button type="button" class="tombol" data-aksi="tutupdialog">Tutup</button></form>`;
};
/* Satu dialog untuk daftar, ubah, dan hapus. Isinya diganti, jadi tidak menumpuk. */
function bukaKategori(b, ubah, hapus) { const d = b && b.closest('dialog'); if (d) d.innerHTML = isiKategori(ubah, hapus); else dialog(isiKategori(ubah, hapus)); }
Aksi.kategori = b => bukaKategori(b, b.dataset.ubah, b.dataset.hapus);
function selesaiKategori(r, f, pesan) {
  setelahSimpan(r); Data.isi('produk.list', undefined, r.daftar); daftarKini = r.daftar.slice().sort((a, b) => a.nama.localeCompare(b.nama));
  if (St.atur.prdKat && St.atur.prdKat !== 'Bahan' && !namaKat().includes(St.atur.prdKat)) St.atur.prdKat = ''; bukaKategori(f); tampil(true); toast(pesan);
}
Form.simpankategori = async (d, f) => selesaiKategori(await API.panggil('kategori.simpan', d), f, d.lama ? 'Nama kategori diubah' : 'Kategori ditambahkan');
Form.hapuskategori = async (d, f) => selesaiKategori(await API.panggil('kategori.hapus', d), f, 'Kategori dihapus');
Aksi.hanyatipis = () => { St.atur.tipis = !St.atur.tipis; tampil(true); };
Editor.produk = id => {
  const p = daftarKini.find(x => x.id === id) || { tipe: 'barang', kategori: namaKat().includes(St.atur.prdKat) ? St.atur.prdKat : namaKat().includes('ATK') ? 'ATK' : namaKat()[0], satuan: 'pcs' }, bahan = daftarKini.filter(x => x.tipe !== 'jasa' && x.aktif === 'ya' && x.id !== p.id);
  return {
    form: 'produk', isi: `${judulEditor('EDIT BARANG', p.id ? p.nama : 'Produk Baru')}<div class="panel-form"><input type="hidden" name="id" value="${esc(p.id || '')}"><label>Foto Produk</label>${kotakGambar('foto', 'produk', Foto.src(p), p.foto ? 'Ganti Foto' : 'Pilih Foto', p.id, !!p.foto)}${inp('nama', 'Nama', p.nama, 'required maxlength="80"')}
<label for="d-barcode">Barcode</label><div class="flex gap-gxs kolom-kode"><input id="d-barcode" name="barcode" data-barcode value="${esc(St.atur.kodeBaru || p.barcode || '')}" maxlength="48" autocomplete="off" placeholder="Scan atau ketik, boleh kosong">${tombolScan('scankolom')}</div>
<label for="d-tipe">Tipe</label><select id="d-tipe" name="tipe">${opsi([['barang', 'Barang: dijual, punya stok'], ['jasa', 'Jasa: foto copy, jilid, cetak'], ['bahan', 'Bahan: tidak dijual']], p.tipe)}</select>
<div data-untuk="barang jasa" class="panel-form"><label for="d-kategori">Kategori</label><select id="d-kategori" name="kategori">${opsi(namaKat().map(k => [k, k]), p.kategori)}</select></div>
<div class="grid grid-cols-2 gap-gsm"><div class="panel-form">${inp('satuan', 'Satuan', p.satuan, 'maxlength="20"')}</div><div data-untuk="barang jasa" class="panel-form">${inpRp('hargaJual', 'Harga Jual', p.hargaJual)}</div></div>
<div data-untuk="barang bahan" class="panel-form">${inpRp('hargaModal', 'Harga Modal per Satuan', Math.round(p.hargaModal || 0))}</div><div data-untuk="jasa" class="panel-form">${inpRp('biayaLain', 'Biaya Lain per Satuan (tinta, listrik)', Math.round(p.hargaModal || 0))}</div>
<div data-untuk="barang bahan" class="grid grid-cols-2 gap-gsm"><div class="panel-form">${inp('stok', 'Qty', p.id ? String(Number(p.stok) || 0).replace('.', ',') : '', 'inputmode="decimal" placeholder="0"')}<input type="hidden" name="stokLama" value="${p.id ? Number(p.stok) || 0 : ''}"></div><div class="panel-form">${inp('stokMinimum', 'Stok Minimum', p.stokMinimum || '', 'inputmode="decimal" placeholder="0"')}</div></div>
<div data-untuk="jasa" class="panel-form"><label for="d-bahanId">Bahan yang Terpakai</label><select id="d-bahanId" name="bahanId">${opsi([['', 'Tidak memakai bahan']].concat(bahan.map(x => [x.id, x.nama])), p.bahanId)}</select>${inp('pemakaianBahan', 'Pemakaian per Satuan', String(p.pemakaianBahan || 1).replace('.', ','), 'inputmode="decimal"')}<small>Contoh: 1 lembar kertas per salinan, atau 0,5 untuk bolak-balik.</small></div>
${p.id ? pilAktif(p.aktif) : ''}</div>`,
    bawah: p.id ? `<button type="button" class="tombol merah" data-aksi="mintahapusproduk" data-id="${esc(p.id)}">${ms('delete', 'text-title-md')}Hapus Produk</button>` : '',
    siap(d) { const t = d && $('#d-tipe', d); if (!t) return; const atur = () => d.querySelectorAll('[data-untuk]').forEach(x => { x.hidden = !x.dataset.untuk.split(' ').includes(t.value); }); t.onchange = atur; atur(); }
  };
};
const des = v => { const n = Number(String(v || '0').trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); if (!(n >= 0)) throw new Error('Angka "' + v + '" tidak valid.'); return n; };
/* Stok bahan bisa minus karena layanan tidak dihentikan. Angka minus yang tidak disentuh dibiarkan. */
const ambilQty = v => /^-/.test(String(v).trim()) ? Number(String(v).replace(',', '.')) : des(v);
function selesaiProduk(r, f, pesan) { setelahSimpan(r); Data.isi('produk.list', undefined, r.daftar); tutupForm(f); tampil(true); toast(pesan); }
Form.produk = async (x, f) => {
  const { stok, stokLama, ...d } = x, qty = d.tipe === 'jasa' ? 0 : ambilQty(stok), lama = Number(stokLama), ubah = d.id && d.tipe !== 'jasa' && qty !== lama;
  const r = await API.panggil('produk.simpan', { ...d, ...(ubah ? { stok: qty, stokLama: lama } : {}), hargaJual: ang(d.hargaJual), hargaModal: ang(d.tipe === 'jasa' ? d.biayaLain : d.hargaModal), stokAwal: d.id ? 0 : qty, stokMinimum: des(d.stokMinimum), pemakaianBahan: des(d.pemakaianBahan) }).catch(e => { if (e.kode === 'BERUBAH') Data.kosongkan(); throw e; });
  St.atur.kodeBaru = ''; if (!d.id) St.atur.produk = (r.daftar.find(x => x.nama === d.nama.trim()) || {}).id; selesaiProduk(r, f, 'Produk tersimpan');
};
/* Satu formulir untuk semua cara menambah dan mengurangi stok */
const CARA_STOK = [['beli', 'Beli barang, dibayar dari kas'], ['tambah', 'Tanpa bayar (bonus, titipan, hitung ulang)']];
Aksi.ubahstok = b => {
  const l = daftarKini.filter(x => x.tipe !== 'jasa' && x.aktif === 'ya'), id = b.dataset.id || '', kurang = b.dataset.arah === 'kurang'; tutupForm(b); if (!l.length) throw new Error('Belum ada barang. Tambahkan produk dulu.');
  const d = dialog(`<form data-form="ubahstok"><h2>${kurang ? 'Kurangi' : 'Tambah'} stok</h2><input type="hidden" name="id" value="${uid()}"><label for="d-produkId">Barang</label><select id="d-produkId" name="produkId" required>${opsi([['', 'Pilih barang']].concat(l.map(x => [x.id, `${x.nama} (stok ${jml(x.stok)} ${x.satuan})`])), id)}</select>${kurang ? '<input type="hidden" id="d-cara" name="cara" value="kurang">' : `<label for="d-cara">Asal barang</label><select id="d-cara" name="cara">${opsi(CARA_STOK, 'beli')}</select>`}${inp('qty', kurang ? 'Jumlah yang dikurangi' : 'Jumlah yang ditambah', '', 'inputmode="decimal" required')}<p id="stokjadi" class="redup" aria-live="polite"></p>
<div data-cara="beli" class="panel-form">${inpRp('total', 'Total Harga Beli', 0)}<label for="d-akun">Dibayar dari</label><select id="d-akun" name="akunBayar">${opsi(akunOpsi(), 'kas-toko')}</select><small>Pembelian stok tidak dihitung sebagai pengeluaran. Biayanya masuk laporan saat barang terjual.</small></div>${inp('tanggal', 'Tanggal', B.hariIni, `type="date" max="${B.hariIni}" required`)}${inp('keterangan', 'Keterangan', '', kurang ? 'maxlength="200" required placeholder="Rusak, hilang, dipakai sendiri"' : 'maxlength="200" placeholder="Wajib bila tidak membeli"')}${kakiDialog}</form>`);
  const atur = () => { const c = $('#d-cara', d).value, x = l.find(y => y.id === $('#d-produkId', d).value); $('[data-cara]', d).hidden = c !== 'beli'; let q = 0; try { q = des($('#d-qty', d).value); } catch (e) { } $('#stokjadi', d).textContent = x ? `Stok ${jml(x.stok)} menjadi ${jml(Math.round((x.stok + (c === 'kurang' ? -q : q)) * 1000) / 1000)} ${x.satuan}` : ''; };
  d.addEventListener('input', atur); atur(); if (id) $('#d-qty', d).focus();
};
Form.ubahstok = async (d, f) => {
  const { cara, total, akunBayar, ...x } = d; x.qty = des(d.qty); if (!x.qty) throw new Error('Isi jumlahnya.'); if (cara === 'beli' && !ang(total)) throw new Error('Isi total harga beli. Bila tidak membayar, pilih cara "tanpa bayar".');
  selesaiProduk(await (cara === 'beli' ? API.panggil('stok.masuk', { ...x, total: ang(total), akunBayar }) : API.panggil('stok.ubah', { ...x, arah: cara })), f, cara === 'kurang' ? 'Stok dikurangi' : 'Stok ditambah');
};

/* ---------- Riwayat stok ---------- */
const JENIS_STOK = { masuk: ['Beli stok', 'hijau'], tambah: ['Ditambah', 'hijau'], kurang: ['Dikurangi', 'merah'], koreksi: ['Koreksi', 'oranye'], terjual: ['Terjual', 'biru'], batal: ['Dibatalkan', 'netral'] };
const alatProduk = () => `<div class="flex flex-wrap gap-gsm alat">${tombolScan('scanproduk', 'Scan Barang')}<button type="button" class="tombol" data-aksi="kategori">${ms('edit', 'text-title-md')}Kelola Kategori</button><button type="button" class="tombol" data-aksi="templateproduk">${ms('table_view', 'text-title-md')}Unduh Template</button>${tombolImpor('produk')}<button type="button" class="tombol" data-aksi="excelproduk">${ms('table_view', 'text-title-md')}Unduh Produk</button></div>`;
const alatStok = () => { const r = St.atur.lihat === 'riwayat'; return `<div class="flex flex-wrap items-center justify-between gap-gsm">${pil('atur.lihat', [['daftar', 'Daftar Stok'], ['riwayat', 'Riwayat Stok']], r ? 'riwayat' : 'daftar')}${r ? `<button type="button" class="tombol" data-aksi="excelstok">${ms('table_view', 'text-title-md')}Unduh Excel</button>` : ''}</div>`; };
/* Di sini stok hanya bisa ditambah atau dikurangi. Data barangnya diubah di tab Produk. */
Atur.stok = async () => {
  if (St.atur.lihat === 'riwayat') return riwayatStok();
  const s = St.atur, semua = daftarKini.filter(p => p.tipe !== 'jasa' && p.aktif === 'ya'), n = semua.filter(tipis).length, l = cariAtur(semua).filter(p => !s.tipis || tipis(p)), TD = 'py-gsm px-gmd', TH = 'py-gsm px-gmd font-headline text-label-md text-on-surface-variant'; setTimeout(() => Foto.muat(l), 0);
  const angka = p => `<span class="font-headline text-title-lg tabular-nums whitespace-nowrap ${p.stok <= 0 ? 'text-error' : tipis(p) ? 'text-warning' : 'text-on-surface'}">${jml(p.stok)}</span> <span class="font-body text-label-sm text-on-surface-variant">${esc(p.satuan)}${p.stok <= 0 ? ' • habis' : tipis(p) ? ' • menipis' : ''}</span>`;
  const tombol = p => `<button type="button" data-aksi="ubahstok" data-arah="kurang" data-id="${esc(p.id)}" aria-label="Kurangi stok ${esc(p.nama)}" class="min-h-[44px] px-gmd rounded-md border border-error text-error font-headline text-label-md whitespace-nowrap">− Kurangi</button><button type="button" data-aksi="ubahstok" data-id="${esc(p.id)}" aria-label="Tambah stok ${esc(p.nama)}" class="min-h-[44px] px-gmd rounded-md bg-success text-on-success font-headline text-label-md whitespace-nowrap">+ Tambah</button>`;
  const daftar = !l.length ? `<p class="redup p-gmd">${(s.q || '').trim() ? `"${esc(s.q.trim())}" tidak ditemukan.` : 'Tidak ada barang.'}</p>` : lebar() ? `<table class="w-full text-left border-collapse"><thead><tr class="border-b border-outline-variant bg-isian">${['Barang', 'Stok Sekarang', 'Stok Minimum', 'Ubah Stok'].map((h, i) => `<th class="${TH}${i ? ' text-right' : ''}">${h}</th>`).join('')}</tr></thead><tbody class="divide-y divide-outline-variant">${l.map(p => `<tr><td class="${TD} font-headline"><span class="flex items-center gap-gsm">${Foto.html(p)}<span>${esc(p.nama)}${kodeKecil(p)}</span></span></td><td class="${TD} text-right">${angka(p)}</td><td class="${TD} text-right font-body tabular-nums">${jml(p.stokMinimum || 0)}</td><td class="${TD}"><span class="flex justify-end gap-gsm">${tombol(p)}</span></td></tr>`).join('')}</tbody></table>`
    : l.map(p => `<article class="${KARTU} p-gmd flex flex-col gap-gsm"><div class="flex items-center gap-gsm">${Foto.html(p)}<div class="min-w-0"><p class="font-headline text-title-md break-words">${esc(p.nama)}${kodeKecil(p)}</p><p>${angka(p)}</p></div></div><div class="grid grid-cols-2 gap-gsm">${tombol(p)}</div></article>`).join('');
  return { daftar, isi: `${alatStok()}<div class="cari-stok">${kotakCari('atur.q', 'Cari nama barang, kategori, atau barcode...')}${tombolScan('scanstok')}</div>${n ? `<button type="button" data-aksi="hanyatipis" aria-pressed="${!!s.tipis}" class="pil self-start">Menipis (${n})</button>` : ''}<section id="daftaratur" class="${lebar() ? KARTU + ' overflow-x-auto' : 'flex flex-col gap-gsm'}">${daftar}</section>` };
};
let stokKini = [];
async function riwayatStok() {
  const s = St.atur, hari = Number(s.stokHari || 30), r = await Data.ambil('stok.riwayat', { dari: geser(B.hariIni, 1 - hari) }), q = (s.q || '').trim().toLowerCase(), arah = s.stokArah || '';
  stokKini = r.daftar.filter(x => (!s.stokProduk || x.produkId === s.stokProduk) && (!q || (x.produk + ' ' + x.keterangan + ' ' + x.oleh).toLowerCase().includes(q)) && (!arah || (arah === 'manual' ? !['terjual', 'batal'].includes(x.jenis) : arah === 'masuk' ? x.qty > 0 : x.qty < 0)));
  const batas = s.stokBatas || 50, l = stokKini.slice(0, batas), ubah = x => `<span class="font-headline tabular-nums whitespace-nowrap ${x.qty < 0 ? 'text-error' : 'text-success'}">${x.qty < 0 ? '−' : '+'}${jml(Math.abs(x.qty))}</span>`, ket = x => [x.keterangan, x.dibayar && 'Dibayar dari ' + x.dibayar].filter(Boolean).join(' • ');
  const TD = 'py-gsm px-gmd', TH = 'py-gsm px-gmd font-headline text-label-md text-on-surface-variant';
  const daftar = (!l.length ? '<p class="redup p-gmd">Belum ada perubahan stok pada pilihan ini.</p>' : lebar() ? `<table class="w-full text-left border-collapse"><thead><tr class="border-b border-outline-variant bg-isian">${['Waktu', 'Barang', 'Jenis', 'Perubahan', 'Stok Jadi', 'Oleh', 'Keterangan'].map((h, i) => `<th class="${TH}${i === 3 || i === 4 ? ' text-right' : ''}">${h}</th>`).join('')}</tr></thead><tbody class="divide-y divide-outline-variant font-body text-body-md">${l.map(x => `<tr><td class="${TD} tabular-nums whitespace-nowrap">${esc(tglPendek(x.tanggal))} ${esc(x.waktu)}</td><td class="${TD} font-headline">${esc(x.produk)}</td><td class="${TD}">${lencana(...(JENIS_STOK[x.jenis] || [x.jenis, 'netral']))}</td><td class="${TD} text-right">${ubah(x)}</td><td class="${TD} text-right tabular-nums whitespace-nowrap">${jml(x.sisa)} ${esc(x.satuan)}</td><td class="${TD}">${esc(x.oleh)}</td><td class="${TD}">${esc(ket(x))}</td></tr>`).join('')}</tbody></table>`
    : l.map(x => `<article class="${KARTU} p-gmd flex flex-col gap-gxs"><div class="flex items-start justify-between gap-gsm"><span class="font-headline text-title-md min-w-0">${esc(x.produk)}</span>${ubah(x)}</div><div class="flex items-center justify-between gap-gsm">${lencana(...(JENIS_STOK[x.jenis] || [x.jenis, 'netral']))}<span class="font-body text-label-md tabular-nums">Stok jadi ${jml(x.sisa)} ${esc(x.satuan)}</span></div><p class="font-body text-label-sm text-on-surface-variant break-words">${esc([tglPendek(x.tanggal) + ' ' + x.waktu, x.oleh, ket(x)].filter(Boolean).join(' • '))}</p></article>`).join('')) + (stokKini.length > l.length ? `<div class="p-gmd flex justify-center"><button type="button" class="tombol" data-aksi="stoklagi">Tampilkan lebih banyak (${jml(stokKini.length - l.length)})</button></div>` : '');
  const sel = (k, t, o) => `<select data-isi="atur.${k}" aria-label="${t}" class="pil">${opsi(o, String(s[k] || o[0][0]))}</select>`;
  return { daftar, isi: `${alatStok()}<div class="cari-stok">${kotakCari('atur.q', 'Cari barang, keterangan, atau nama...')}</div><div class="flex flex-wrap gap-gsm">${sel('stokProduk', 'Barang', [['', 'Semua barang']].concat(daftarKini.filter(x => x.tipe !== 'jasa').map(x => [x.id, x.nama])))}${sel('stokArah', 'Jenis perubahan', [['', 'Semua perubahan'], ['manual', 'Tanpa penjualan'], ['masuk', 'Hanya bertambah'], ['keluar', 'Hanya berkurang']])}${sel('stokHari', 'Rentang waktu', [['30', '30 hari terakhir'], ['7', '7 hari terakhir'], ['90', '90 hari terakhir'], ['365', '1 tahun terakhir']])}</div><section id="daftaratur" class="${lebar() ? KARTU + ' overflow-x-auto' : 'flex flex-col gap-gsm'}">${daftar}</section>` };
}
Aksi.stoklagi = () => { St.atur.stokBatas = (St.atur.stokBatas || 50) + 100; tampil(true); };
Aksi.excelstok = () => Ekspor.unduh(Ekspor.xlsx([{ nama: 'Riwayat Stok', kolom: [['Tanggal', 13], ['Jam', 8], ['Barang', 30], ['Jenis', 14], ['Perubahan', 12], ['Stok Jadi', 12], ['Satuan', 10], ['Oleh', 18], ['Keterangan', 36]], baris: stokKini.map(x => [x.tanggal, x.waktu, x.produk, (JENIS_STOK[x.jenis] || [x.jenis])[0], x.qty, x.sisa, x.satuan, x.oleh, x.keterangan]) }]), `Riwayat Stok ${B.hariIni}.xlsx`, XLSX);

/* ---------- Produk lewat Excel ---------- */
const KOLOM_PRODUK = [
  { k: 'nama', judul: 'Nama Produk', lebar: 34, wajib: 1, nama: ['Nama', 'Nama Barang', 'Produk', 'Barang'], ket: 'Nama yang sama dengan di aplikasi akan diperbarui, nama baru akan ditambahkan.' },
  { k: 'kategori', judul: 'Kategori', lebar: 14, ket: 'Harus sama dengan kategori di aplikasi, misalnya ATK. Kosong berarti ATK.' },
  { k: 'tipe', judul: 'Tipe', lebar: 10, ket: 'Barang, Jasa, atau Bahan. Kosong berarti Barang. Jasa tidak punya stok.' },
  { k: 'satuan', judul: 'Satuan', lebar: 10, ket: 'pcs, lembar, pak, dan seterusnya. Kosong berarti pcs.' },
  { k: 'hargaModal', judul: 'Harga Modal', lebar: 14, jenis: 'angka', nama: ['Modal', 'Harga Beli'], ket: 'Harga beli per satuan, angka saja.' },
  { k: 'hargaJual', judul: 'Harga Jual', lebar: 14, jenis: 'angka', nama: ['Harga'], ket: 'Harga jual per satuan, angka saja.' },
  { k: 'stok', judul: 'Stok', lebar: 10, jenis: 'angka', pecahan: 1, nama: ['Stok Sekarang', 'Jumlah Stok', 'Stok Awal'], ket: 'Jumlah barang yang ada sekarang, bukan tambahannya. Kosong berarti stok tidak diubah.' },
  { k: 'stokMinimum', judul: 'Stok Minimum', lebar: 14, jenis: 'angka', pecahan: 1, nama: ['Minimum', 'Stok Min'], ket: 'Aplikasi memberi peringatan bila stok sampai angka ini.' },
  { k: 'barcode', judul: 'Barcode', lebar: 18, nama: ['Kode', 'Kode Barang'], ket: 'Angka di bawah garis barcode kemasan. Kosong berarti tidak diubah.' }
];
const samaNama = n => daftarKini.find(x => x.nama.toLowerCase() === String(n).toLowerCase());
Impor.jenis.produk = {
  kolom: KOLOM_PRODUK, kunci: 'nama', pesan: 'Kolom Stok mengganti jumlah stok, dan selisihnya masuk Riwayat Stok.',
  periksa(b) {
    const p = samaNama(b.nama), t = (v, l) => l.find(x => x.toLowerCase() === v.toLowerCase()); b.baru = !p; if (!b.nama) b.galat.push('Nama Produk kosong');
    if (/^bahan$/i.test(b.kategori)) { b.kategori = ''; b.tipe = b.tipe || 'bahan'; }
    if (b.kategori) { const k = t(b.kategori.replace(/^foto ?copy$|^fotokopi$/i, 'Foto Copy'), namaKat()); if (k) b.kategori = k; else b.galat.push('Kategori belum ada di aplikasi. Pilihannya: ' + namaKat().join(', ')); }
    if (b.tipe) { const k = t(b.tipe, Object.keys(TIPE)); if (k) b.tipe = k; else b.galat.push('Tipe harus Barang, Jasa, atau Bahan'); }
    if ((b.tipe || (p || {}).tipe) !== 'bahan' && (b.hargaJual === 0 || !p && b.hargaJual === '')) b.galat.push('Harga Jual kosong');
    if (p && b.tipe && b.tipe !== p.tipe) b.galat.push(`Tipe di aplikasi ${TIPE[p.tipe]}, tidak dapat diganti`);
  },
  lihat: [['Produk', b => b.nama], ['Harga jual', b => { const p = samaNama(b.nama); return b.hargaJual === '' ? 'tetap' : p && p.hargaJual !== b.hargaJual ? rp(p.hargaJual) + ' → ' + rp(b.hargaJual) : rp(b.hargaJual); }, 'ka'], ['Stok', b => { const p = samaNama(b.nama); return (b.tipe || (p || {}).tipe) === 'jasa' ? '–' : b.stok === '' ? (p ? 'tetap' : '0') : p && p.stok !== b.stok ? jml(p.stok) + ' → ' + jml(b.stok) : jml(b.stok); }, 'ka']],
  async kirim(baris) { const r = setelahSimpan(await API.panggil('produk.impor', { baris })); Data.isi('produk.list', undefined, r.daftar); return r; }
};
Aksi.templateproduk = () => Impor.template('Produk', KOLOM_PRODUK, ['Pulpen hitam', 'ATK', 'Barang', 'pcs', '1800', '3000', '48', '10', '8991234567891']);
Aksi.excelproduk = () => Ekspor.unduh(Ekspor.xlsx([{ nama: 'Produk', kolom: KOLOM_PRODUK.map(k => [k.judul, k.lebar]), baris: daftarKini.map(p => [p.nama, p.kategori, TIPE[p.tipe], p.satuan, Math.round(p.hargaModal || 0), p.hargaJual || 0, p.tipe === 'jasa' ? '' : p.stok, p.tipe === 'jasa' ? '' : p.stokMinimum, p.barcode || '']) }]), `Produk ${B.hariIni}.xlsx`, XLSX);

/* ---------- Pengaturan > Target dan Pengeluaran ---------- */
Atur.target = async () => {
  const h = B.hariIni, [a, l] = await Promise.all([Data.ambil('atur.ambil'), Data.ambil('laporan.data', { dari: h.slice(0, 8) + '01', sampai: h })]), pisah = a.TARGET_ATM !== '' || a.TARGET_TOKO !== '';
  const f = (n, t, v) => `<label class="isian flex flex-col gap-gxs"><span class="font-headline text-label-md text-on-surface-variant">${t}</span><input name="${n}" value="${rib(v)}" data-rp inputmode="numeric" placeholder="0" class="font-headline text-title-md tabular-nums"></label>`, P20 = lebar() ? 'p-glg' : 'p-gmd';
  return { isi: `<section class="${KISI2()}"><form data-form="target" class="${KARTU} ${P20} flex flex-col gap-gmd"><h3 class="font-headline text-title-md text-on-surface">Target Pendapatan Harian</h3>${f('TARGET_ATM', 'Target ATM Mini (admin)', pisah ? a.TARGET_ATM : '')}${f('TARGET_TOKO', 'Target Toko (jual &amp; cetak)', pisah ? a.TARGET_TOKO : a.TARGET_HARIAN)}<p class="font-body text-label-sm text-on-surface-variant">Target harian di Beranda adalah jumlah keduanya, sekarang ${rp(Number(a.TARGET_HARIAN))}.</p><p class="salah" role="alert"></p><button class="utama">${ms('save', 'text-title-lg')}Simpan Target</button></form>
<div class="${KARTU} ${P20} flex flex-col gap-gsm"><h3 class="font-headline text-title-md text-on-surface">Pengeluaran Bulan Ini</h3>${l.pengeluaran.map((x, i) => `<div class="flex items-center justify-between py-gxs${i < l.pengeluaran.length - 1 ? ' border-b border-outline-variant' : ''}"><span class="font-body text-body-md">${esc(x.kategori)}</span><span class="font-headline tabular-nums">${rp(x.jumlah)}</span></div>`).join('') || '<p class="redup">Belum ada pengeluaran bulan ini.</p>'}</div></section>` };
};
async function simpanAtur(d, pesan) { const a = await Data.ambil('atur.ambil'), r = await API.panggil('atur.simpan', { ...a, TARGET_HARIAN: Number(a.TARGET_HARIAN) || 0, ...d }); Data.kosongkan(); Data.isi('atur.ambil', undefined, r.atur); pasangBoot(r.boot); kerangka(); tampil(true); toast(pesan); }
Form.target = d => simpanAtur({ TARGET_ATM: ang(d.TARGET_ATM), TARGET_TOKO: ang(d.TARGET_TOKO) }, 'Target tersimpan');

/* ---------- Pengaturan > Identitas toko ---------- */
Atur.toko = async () => {
  const a = await Data.ambil('atur.ambil'), o = [['', 'Belum dipakai']].concat(digital().map(x => [x.id, x.nama]));
  return { isi: `<section class="${KARTU} ${lebar() ? 'p-glg' : 'p-gmd'} sempit"><form data-form="aturtoko" class="panel-form"><h3 class="font-headline text-title-md text-on-surface">Identitas Toko &amp; Struk</h3><div class="ruas">${inp('NAMA_TOKO', 'Nama Toko', a.NAMA_TOKO, 'required maxlength="60"')}</div><div class="ruas">${inp('ALAMAT_TOKO', 'Alamat di Struk', a.ALAMAT_TOKO, 'maxlength="120"')}</div><div class="ruas">${inp('TELEPON_TOKO', 'Telepon di Struk', a.TELEPON_TOKO, 'maxlength="30" inputmode="tel"')}</div><div class="ruas">${inp('KAKI_STRUK', 'Teks di Bawah Struk', a.KAKI_STRUK, 'maxlength="120"')}</div>
<div class="ruas"><label for="d-q">Akun Penerima QRIS</label><select id="d-q" name="AKUN_QRIS">${opsi(o, a.AKUN_QRIS)}</select></div><div class="ruas"><label for="d-t">Akun Penerima Transfer</label><select id="d-t" name="AKUN_TRANSFER">${opsi(o, a.AKUN_TRANSFER)}</select></div><small>Pilihan QRIS dan Transfer muncul di kasir setelah akunnya diisi.</small><p class="salah" role="alert"></p><button class="utama">${ms('save', 'text-title-lg')}Simpan Perubahan</button></form></section>` };
};
Form.aturtoko = d => simpanAtur(d, 'Pengaturan tersimpan');
