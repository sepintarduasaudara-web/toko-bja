/* TOKO BJA - Kasir toko, produk dan stok, target, identitas toko */
'use strict';
const KAT = [['Foto Copy', 'Foto Copy', 'content_copy'], ['ATK', 'ATK', 'edit_note'], ['Percetakan', 'Percetakan', 'print']];
const METODE = [['Tunai', 'Tunai (Kas Toko)'], ['QRIS', 'QRIS'], ['Transfer', 'Transfer Bank']];
const metodeAda = () => METODE.filter(m => m[0] === 'Tunai' || B.akunBayar[m[0]]);

/* ---------- Kasir ---------- */
let produkKini = [];
const jualBaru = () => ({ id: uid(), isi: {}, diskon: 0, metode: 'Tunai', terima: 0, tanggal: B.hariIni, kat: (St.jual || {}).kat || 'semua', q: '', rinci: false });
const barisKeranjang = () => Object.entries(St.jual.isi).map(([id, n]) => ({ x: produkKini.find(p => p.id === id), n })).filter(b => b.x);
function hitungJual() { const s = St.jual, l = barisKeranjang(), sub = l.reduce((a, b) => a + b.n * b.x.hargaJual, 0); return { sub, total: Math.max(0, sub - s.diskon), banyak: l.length }; }
const tipisStok = p => p.tipe === 'barang' && (p.stok <= 0 || (p.stokMinimum > 0 && p.stok <= p.stokMinimum));
function kisiProduk() {
  const s = St.jual, q = s.q.trim().toLowerCase(), desk = lebar(), l = produkKini.filter(p => p.tipe !== 'bahan' && (q ? p.nama.toLowerCase().includes(q) : s.kat === 'semua' || p.kategori === s.kat));
  if (!l.length) return `<section class="${KARTU} segera"><p class="font-headline text-title-lg">${q ? 'Produk tidak ditemukan' : 'Belum ada produk ' + (s.kat === 'semua' ? '' : esc(s.kat))}</p>${milik() ? '<a href="#/produk" class="utama toko ringkas mx-auto">Tambah produk</a>' : '<p class="redup">Produk ditambahkan oleh Pemilik.</p>'}</section>`;
  return `<div class="${desk ? 'grid grid-cols-3 gap-gmd' : 'grid grid-cols-2 gap-gsm'} items-stretch">${l.map(p => {
    const n = s.isi[p.id] || 0, barang = p.tipe === 'barang', habis = barang && p.stok <= n, tipis = tipisStok(p), kosongStok = barang && p.stok <= 0, stok = `${jml(p.stok)}${/^(pcs|)$/i.test(p.satuan) ? '' : ' ' + esc(p.satuan)}`, warna = barang ? 'bg-surface-container text-on-surface' : 'bg-tertiary-container text-on-tertiary-container', ket = `${n ? `<span class="text-tertiary">${jml(n)} di keranjang</span> • ` : ''}per ${esc(p.satuan)}`, atr = `data-aksi="tambahitem" data-id="${esc(p.id)}"${habis ? ' disabled' : ''}`;
    return desk ? `<article class="h-full rounded-lg bg-kartu border ${tipis ? 'border-warning' : 'border-outline-variant'} p-gmd flex flex-col justify-between gap-gsm"><div class="flex items-start justify-between gap-gxs"><span class="inline-flex items-center px-gsm py-gxs rounded-full ${warna} font-body text-label-sm">${esc(p.kategori)}</span><span class="font-body text-label-sm tabular-nums ${!barang ? 'text-on-surface-variant' : tipis ? 'text-warning' : 'text-success'}">${!barang ? 'Jasa' : kosongStok ? 'Stok habis' : 'Stok: ' + stok}</span></div><div><h3 class="font-headline text-title-md text-on-surface">${esc(p.nama)}</h3><p class="font-body text-label-md text-on-surface-variant">${ket}</p></div><div class="flex items-center justify-between pt-gxs gap-gxs"><span class="font-headline text-title-lg tabular-nums text-tertiary">${rp(p.hargaJual)}</span><button type="button" ${atr} aria-label="Tambah ${esc(p.nama)}" class="min-h-[44px] px-gmd rounded-md bg-tertiary text-on-tertiary font-headline text-label-lg hover:opacity-90 whitespace-nowrap">+ Tambah</button></div></article>`
      : `<article class="h-full rounded-lg bg-kartu border ${tipis ? 'border-warning' : 'border-outline-variant'} p-gsm flex flex-col justify-between gap-gsm"><div><span class="inline-flex px-2 py-0.5 rounded-full ${tipis ? 'bg-warning-container text-on-warning-container' : warna} text-label-sm">${esc(p.kategori)}${barang ? ' • ' + (kosongStok ? 'habis' : stok) : ''}</span><h2 class="font-headline text-title-md text-on-surface mt-1">${esc(p.nama)}</h2><p class="font-body text-label-sm text-on-surface-variant">${ket}</p></div><div class="flex items-center justify-between"><span class="font-headline text-title-md tabular-nums text-tertiary">${rp(p.hargaJual)}</span><button type="button" ${atr} aria-label="Tambah ${esc(p.nama)}" class="w-10 h-10 rounded-full bg-tertiary text-on-tertiary flex items-center justify-center font-headline text-title-lg">+</button></div></article>`;
  }).join('')}</div>`;
}
const TOMBOL_JML = 'w-8 h-8 rounded-sm border border-outline-variant bg-kartu font-headline text-label-lg text-center';
function kotakKembali() {
  const s = St.jual, k = s.terima - hitungJual().total, kurang = s.terima && k < 0;
  return s.metode !== 'Tunai' ? '' : `<div class="rounded-md ${kurang ? 'bg-error-container text-on-error-container' : 'bg-success-container text-on-success-container'} p-gsm flex items-center justify-between"><span class="font-body text-label-md">${kurang ? 'Kurang' : 'Kembalian'}</span><span class="font-headline text-title-lg tabular-nums">${rp(s.terima ? Math.abs(k) : 0)}</span></div>`;
}
function isiKeranjang() {
  const s = St.jual, h = hitungJual();
  return `<div class="flex items-center justify-between"><h2 class="font-headline text-title-lg text-on-surface">Keranjang (${h.banyak})</h2>${h.banyak ? '<button type="button" data-aksi="kosongkan" class="font-headline text-label-md text-error min-h-[32px]">Kosongkan</button>' : ''}</div>
<div class="flex flex-col gap-gsm border-b border-outline-variant pb-gmd">${barisKeranjang().map(({ x, n }) => `<div class="rounded-md bg-isian p-gsm flex items-center justify-between gap-gsm"><div class="min-w-0"><p class="font-headline text-label-lg text-on-surface">${esc(x.nama)}</p><p class="font-body text-label-sm text-on-surface-variant tabular-nums">${rp(x.hargaJual)} × ${jml(n)} ${esc(x.satuan)} = ${rp(x.hargaJual * n)}</p></div><div class="flex items-center gap-gxs shrink-0"><button type="button" data-aksi="kurangitem" data-id="${esc(x.id)}" aria-label="Kurangi ${esc(x.nama)}" class="${TOMBOL_JML}">−</button><input data-jumlah="${esc(x.id)}" value="${n}" inputmode="numeric" maxlength="6" aria-label="Jumlah ${esc(x.nama)}" class="jml tabular-nums"><button type="button" data-aksi="tambahitem" data-id="${esc(x.id)}" aria-label="Tambah ${esc(x.nama)}" class="${TOMBOL_JML}">+</button></div></div>`).join('') || '<p class="redup">Ketuk produk untuk menambahkannya.</p>'}</div>
<div class="flex flex-col gap-gsm">${barisUang('Subtotal', rp(h.sub))}<div class="flex items-center justify-between"><label for="i-jual-diskon" class="font-body text-body-md text-on-surface-variant">Diskon</label><input id="i-jual-diskon" data-isi="jual.diskon" data-rp inputmode="numeric" placeholder="Rp0" value="${rib(s.diskon)}" autocomplete="off" class="sebaris tabular-nums"></div>
<div class="pt-gxs border-t border-outline-variant flex items-center justify-between"><span class="font-headline text-title-md text-on-surface">Total Tagihan</span><span id="totaljual" class="font-headline text-headline-sm tabular-nums text-tertiary">${rp(h.total)}</span></div>
<div class="pt-gxs">${pilih('jual.metode', 'Metode Bayar', opsi(metodeAda(), s.metode))}</div>
${s.metode === 'Tunai' ? `<div class="flex flex-col gap-gxs"><div class="flex items-center justify-between"><label for="i-jual-terima" class="${LBL}">Uang Diterima (Rp)</label><button type="button" data-aksi="uangpas" class="font-headline text-label-md text-primary">Uang pas</button></div><input id="i-jual-terima" data-isi="jual.terima" data-rp inputmode="numeric" placeholder="0" value="${rib(s.terima)}" autocomplete="off" class="font-headline text-title-md tabular-nums"></div>` : ''}<div id="kembali">${kotakKembali()}</div>
${milik() ? `<details data-lain="jual"${s.lain ? ' open' : ''}><summary>Ubah tanggal</summary>${isian('jual.tanggal', 'Tanggal', { tipe: 'date', atr: `max="${B.hariIni}" required` })}</details>` : ''}</div>`;
}
Halaman.toko = async () => {
  const [l, brd] = await Promise.all([Data.ambil('toko.ambil'), Data.ambil('beranda.data')]); produkKini = l; if (!St.jual) St.jual = jualBaru();
  const s = St.jual, h = hitungJual(), desk = lebar(); Object.keys(s.isi).forEach(id => { if (!produkKini.some(p => p.id === id)) delete s.isi[id]; });
  if (s.metode !== 'Tunai' && !B.akunBayar[s.metode]) s.metode = 'Tunai';
  if (!desk) return hp({
    form: 'jual', kepala: kepalaHp('Kasir Toko', 'Kas Toko: ' + rp(saldoAkun('kas-toko')), 'toko'),
    isi: s.rinci ? `<section class="${KARTU} p-gmd flex flex-col gap-gmd">${isiKeranjang()}</section>` : `${kotakCari('jual.q', 'Cari foto copy, pulpen, map, kertas...')}<div class="flex gap-gxs overflow-x-auto no-scrollbar pb-1 toko" role="group">${[['semua', 'Semua'], ...KAT].map(([v, t]) => `<button type="button" data-set="jual.kat" data-v="${v}" aria-pressed="${v === s.kat}" class="pil besar">${t}</button>`).join('')}</div><section aria-label="Daftar produk toko" id="kisi">${kisiProduk()}</section>`,
    kaki: `<div class="flex items-center justify-between"><div><p class="font-body text-label-sm text-on-surface-variant">Keranjang (${h.banyak} item) • ${esc(s.metode)}</p><p id="totalkaki" class="font-headline text-headline-sm tabular-nums text-tertiary">${rp(h.total)}</p></div><button type="button" data-aksi="rincijual" class="min-h-[44px] px-gsm rounded-md border border-outline-variant font-headline text-label-md">${s.rinci ? 'Tambah Barang' : 'Lihat Rincian'}</button></div><p class="salah" role="alert"></p><button data-cetak class="utama toko">Bayar &amp; Cetak Struk</button>`
  });
  const st1 = brd.stok[0];
  return meja({
    form: 'jual', cari: ['jual.q', 'Cari produk ATK, ukuran foto copy, atau jilid...'],
    isi: `${spanduk('toko', 'storefront', 'Kasir Toko — Foto Copy, ATK & Cetak', 'Ketuk produk atau layanan untuk memasukkan ke keranjang belanja.', `<div class="text-right shrink-0"><p class="font-body text-label-sm opacity-90">Saldo Kas Toko</p><p class="font-headline text-headline-sm tabular-nums">${rp(saldoAkun('kas-toko'))}</p></div>`)}
<section aria-label="Kategori produk toko" class="grid grid-cols-4 gap-gsm">${[['semua', 'Semua Item', 'apps'], ...KAT].map(([v, t, i]) => { const on = v === s.kat; return `<button type="button" data-set="jual.kat" data-v="${v}" aria-pressed="${on}" class="min-h-[52px] px-gmd rounded-md ${on ? 'border-2 border-tertiary bg-tertiary-container text-on-tertiary-container' : 'border border-outline-variant bg-kartu text-on-surface hover:border-tertiary'} flex items-center gap-gsm font-headline text-label-lg">${ms(i, 'text-title-lg' + (on ? '' : ' text-tertiary'))}<span>${t}</span></button>`; }).join('')}</section>
${st1 ? `<div class="rounded-md bg-warning-container text-on-warning-container px-gmd py-gsm flex items-center justify-between gap-gsm"><span class="flex items-center gap-gsm font-body text-body-md">${ms('warning', 'text-title-lg shrink-0')}<span>Stok <strong>${esc(st1.nama)}</strong> tersisa ${jml(st1.stok)} ${esc(st1.satuan)}.${brd.stok.length > 1 ? ` ${brd.stok.length - 1} barang lain juga menipis.` : ''} Layanan Foto Copy tetap dapat dijalankan.</span></span></div>` : ''}
<section aria-label="Daftar produk dan jasa" id="kisi">${kisiProduk()}</section>`,
    kanan: isiKeranjang(), bawah: duaTombol('toko', 'Bayar &amp; Simpan Penjualan')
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
  if (k === 'kat') s.q = ''; if (k === 'q') $('#kisi').innerHTML = kisiProduk(); if (k === 'metode' && x.dataset.isi) return tampil(true);
  if (k === 'diskon' || k === 'terima') { const t = rp(hitungJual().total); $('#totaljual').textContent = t; if ($('#totalkaki')) $('#totalkaki').textContent = t; $('#kembali').innerHTML = kotakKembali(); }
};
Form.jual = async (_, f, cetak) => {
  const s = St.jual, a = document.activeElement; if (a.dataset.jumlah) ubahItem(a.dataset.jumlah, ang(a.value));
  const h = hitungJual(); if (!h.banyak) throw new Error('Keranjang masih kosong.');
  if (s.diskon > h.sub) throw new Error('Diskon melebihi total belanja.');
  if (s.metode === 'Tunai' && s.terima < h.total) {
    if (!lebar() && !s.rinci) { s.rinci = true; await tampil(); $('#i-jual-terima').focus(); return; } // di HP: isi uang diterima dulu
    throw new Error('Isi uang diterima, atau tekan Uang pas.');
  }
  const r = await kirim('jual.simpan', { id: s.id, tanggal: s.tanggal, item: barisKeranjang().map(b => ({ produkId: b.x.id, qty: b.n })), diskon: s.diskon, metodeBayar: s.metode, uangDiterima: s.terima, total: h.total }, 'Penjualan ' + rp(h.total));
  St.jual = jualBaru(); tampil(true); await tersimpan(r, cetak); (r.peringatan || []).forEach(p => toast(p, true));
};

/* ---------- Pengaturan > Produk dan stok (Pemilik) ---------- */
const TIPE = { barang: 'Barang', jasa: 'Jasa', bahan: 'Bahan' };
let daftarKini = [];
const tipis = p => p.tipe !== 'jasa' && p.aktif !== 'tidak' && Number(p.stok) <= Number(p.stokMinimum) && Number(p.stokMinimum) > 0;
Halaman.produk = () => { st('atur', { tab: 'produk' }).tab = 'produk'; history.replaceState(null, '', '#/pengaturan'); return Halaman.pengaturan(); };
Atur.produk = async () => {
  terpilih('produk', daftarKini); const s = St.atur, l = cariAtur(daftarKini).filter(p => !s.tipis || tipis(p)), n = daftarKini.filter(tipis).length, TD = 'py-gmd px-gmd', TH = 'py-gsm px-gmd font-headline text-label-md text-on-surface-variant';
  const stok = p => p.tipe === 'jasa' ? '–' : `${jml(p.stok)} ${esc(p.satuan)}`, lencanaStok = p => tipis(p) || (p.tipe !== 'jasa' && p.stok <= 0) ? `<span class="px-gsm py-0.5 rounded-full bg-warning-container text-on-warning-container font-headline text-label-sm tabular-nums whitespace-nowrap">${stok(p)} (${p.stok <= 0 ? 'Habis' : 'Menipis'})</span>` : `<span class="font-body text-body-md tabular-nums whitespace-nowrap">${stok(p)}</span>`;
  const kat = p => `<span class="px-gsm py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container font-headline text-label-sm whitespace-nowrap">${esc(p.tipe === 'bahan' ? 'Bahan' : p.kategori)}</span>`;
  const daftar = !l.length ? '<p class="redup p-gmd">Tidak ada produk.</p>' : lebar() ? `<table class="w-full text-left border-collapse"><thead><tr class="border-b border-outline-variant bg-isian">${['Produk / Jasa', 'Kategori', 'Harga Modal', 'Harga Jual', 'Stok'].map((h, i) => `<th class="${TH}${i > 1 ? ' text-right' : ''}">${h}</th>`).join('')}</tr></thead><tbody class="divide-y divide-outline-variant">${l.map(p => `<tr data-aksi="editor" data-jenis="produk" data-id="${esc(p.id)}" tabindex="0" class="${s.produk === p.id ? 'bg-primary-container/15 dark:bg-primary-container/20 ' : ''}hover:bg-isian${p.aktif === 'ya' ? '' : ' mati'}"><td class="${TD} font-headline">${esc(p.nama)}${p.aktif === 'ya' ? '' : ' <span class="text-label-sm text-on-surface-variant">Nonaktif</span>'}</td><td class="${TD}">${kat(p)}</td><td class="${TD} text-right font-body text-body-md tabular-nums">${rp(p.hargaModal || 0)}</td><td class="${TD} text-right font-headline tabular-nums">${p.tipe === 'bahan' ? '–' : rp(p.hargaJual)}</td><td class="${TD} text-right">${lencanaStok(p)}</td></tr>`).join('')}</tbody></table>`
    : l.map(p => kartuEditor('produk', p.id, `<span class="flex items-start justify-between gap-gsm w-full"><span class="font-headline text-title-md text-on-surface min-w-0">${esc(p.nama)}</span>${kat(p)}</span><span class="flex items-end justify-between pt-gxs border-t border-outline-variant w-full"><span><span class="block font-body text-label-sm text-on-surface-variant">Modal ${rp(p.hargaModal || 0)}</span><span class="block font-headline text-title-lg text-tertiary tabular-nums">${p.tipe === 'bahan' ? 'Bahan' : rp(p.hargaJual)}</span></span>${lencanaStok(p)}</span>`)).join('');
  return { daftar, editor: 'produk', isi: `${n ? `<button type="button" data-aksi="hanyatipis" aria-pressed="${!!s.tipis}" class="pil self-start">Menipis (${n})</button>` : ''}<section id="daftaratur" class="${lebar() ? KARTU + ' overflow-hidden' : 'flex flex-col gap-gsm'}">${daftar}</section>` };
};
Aksi.hanyatipis = () => { St.atur.tipis = !St.atur.tipis; tampil(true); };
Editor.produk = id => {
  const p = daftarKini.find(x => x.id === id) || { tipe: 'barang', kategori: 'ATK', satuan: 'pcs' }, bahan = daftarKini.filter(x => x.tipe !== 'jasa' && x.aktif === 'ya' && x.id !== p.id);
  return {
    form: 'produk', isi: `${judulEditor('EDITOR PRODUK & STOK', p.id ? p.nama : 'Produk Baru')}${p.id && p.tipe !== 'jasa' ? `<div class="rounded-md bg-isian p-gmd flex flex-col gap-gsm">${barisUang('Stok Sekarang', `${jml(p.stok)} ${esc(p.satuan)}`)}<div class="grid grid-cols-2 gap-gsm"><button type="button" class="tombol bg-kartu" data-aksi="stokmasuk" data-id="${esc(p.id)}">Stok Masuk</button><button type="button" class="tombol bg-kartu" data-aksi="koreksi" data-id="${esc(p.id)}">Koreksi Stok</button></div></div>` : ''}<div class="panel-form"><input type="hidden" name="id" value="${esc(p.id || '')}">${inp('nama', 'Nama', p.nama, 'required maxlength="80"')}
<label for="d-tipe">Tipe</label><select id="d-tipe" name="tipe">${opsi([['barang', 'Barang: dijual, punya stok'], ['jasa', 'Jasa: foto copy, jilid, cetak'], ['bahan', 'Bahan: tidak dijual']], p.tipe)}</select>
<div data-untuk="barang jasa" class="panel-form"><label for="d-kategori">Kategori</label><select id="d-kategori" name="kategori">${opsi(KAT.map(k => [k[0], k[1]]), p.kategori)}</select></div>
<div class="grid grid-cols-2 gap-gsm"><div class="panel-form">${inp('satuan', 'Satuan', p.satuan, 'maxlength="20"')}</div><div data-untuk="barang jasa" class="panel-form">${inpRp('hargaJual', 'Harga Jual', p.hargaJual)}</div></div>
<div data-untuk="barang bahan" class="panel-form">${inpRp('hargaModal', 'Harga Modal per Satuan', Math.round(p.hargaModal || 0))}</div><div data-untuk="jasa" class="panel-form">${inpRp('biayaLain', 'Biaya Lain per Satuan (tinta, listrik)', Math.round(p.hargaModal || 0))}</div>
<div data-untuk="barang bahan" class="grid ${p.id ? '' : 'grid-cols-2'} gap-gsm">${p.id ? '' : `<div class="panel-form">${inp('stokAwal', 'Stok Awal', '', 'inputmode="decimal" placeholder="0"')}</div>`}<div class="panel-form">${inp('stokMinimum', 'Stok Minimum', p.stokMinimum || '', 'inputmode="decimal" placeholder="0"')}</div></div>
<div data-untuk="jasa" class="panel-form"><label for="d-bahanId">Bahan yang Terpakai</label><select id="d-bahanId" name="bahanId">${opsi([['', 'Tidak memakai bahan']].concat(bahan.map(x => [x.id, x.nama])), p.bahanId)}</select>${inp('pemakaianBahan', 'Pemakaian per Satuan', String(p.pemakaianBahan || 1).replace('.', ','), 'inputmode="decimal"')}<small>Contoh: 1 lembar kertas per salinan, atau 0,5 untuk bolak-balik.</small></div>
${p.id ? pilAktif(p.aktif) : ''}</div>`,
    siap(d) { const t = d && $('#d-tipe', d); if (!t) return; const atur = () => d.querySelectorAll('[data-untuk]').forEach(x => { x.hidden = !x.dataset.untuk.split(' ').includes(t.value); }); t.onchange = atur; atur(); }
  };
};
const des = v => { const n = Number(String(v || '0').trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); if (!(n >= 0)) throw new Error('Angka "' + v + '" tidak valid.'); return n; };
function selesaiProduk(r, f, pesan) { setelahSimpan(r); Data.isi('produk.list', undefined, r.daftar); tutupForm(f); tampil(true); toast(pesan); }
Form.produk = async (d, f) => {
  const r = await API.panggil('produk.simpan', { ...d, hargaJual: ang(d.hargaJual), hargaModal: ang(d.tipe === 'jasa' ? d.biayaLain : d.hargaModal), stokAwal: des(d.stokAwal), stokMinimum: des(d.stokMinimum), pemakaianBahan: des(d.pemakaianBahan) });
  if (!d.id) St.atur.produk = (r.daftar.find(x => x.nama === d.nama.trim()) || {}).id; selesaiProduk(r, f, 'Produk tersimpan');
};
Aksi.stokmasuk = b => {
  const p = daftarKini.find(x => x.id === b.dataset.id); tutupForm(b);
  dialog(`<form data-form="stokmasuk"><h2>Stok masuk: ${esc(p.nama)}</h2><p class="redup">Stok sekarang ${jml(p.stok)} ${esc(p.satuan)}.</p><input type="hidden" name="id" value="${uid()}"><input type="hidden" name="produkId" value="${esc(p.id)}">${inp('qty', 'Jumlah (' + esc(p.satuan) + ')', '', 'inputmode="decimal" required')}${inpRp('total', 'Total harga beli', 0, 'required')}<label for="d-akun">Dibayar dari</label><select id="d-akun" name="akunBayar">${opsi(akunOpsi(), 'kas-toko')}</select>${inp('tanggal', 'Tanggal', B.hariIni, `type="date" max="${B.hariIni}" required`)}${inp('keterangan', 'Keterangan', '', 'maxlength="200"')}<small>Pembelian stok tidak dihitung sebagai pengeluaran. Biayanya masuk laporan saat barang terjual.</small>${kakiDialog}</form>`);
};
Form.stokmasuk = async (d, f) => selesaiProduk(await API.panggil('stok.masuk', { ...d, qty: des(d.qty), total: ang(d.total) }), f, 'Stok masuk tersimpan');
Aksi.koreksi = b => {
  const p = daftarKini.find(x => x.id === b.dataset.id); tutupForm(b);
  dialog(`<form data-form="koreksi"><h2>Koreksi stok: ${esc(p.nama)}</h2><p class="redup">Stok di aplikasi ${jml(p.stok)} ${esc(p.satuan)}.</p><input type="hidden" name="id" value="${uid()}"><input type="hidden" name="produkId" value="${esc(p.id)}">${inp('stokFisik', 'Jumlah hasil hitung', '', 'inputmode="decimal" required')}${inp('keterangan', 'Alasan', '', 'maxlength="200" required')}${kakiDialog}</form>`);
};
Form.koreksi = async (d, f) => selesaiProduk(await API.panggil('stok.koreksi', { ...d, stokFisik: des(d.stokFisik) }), f, 'Stok sudah dikoreksi');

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
  return { isi: `<section class="${KARTU} ${lebar() ? 'p-glg' : 'p-gmd'} sempit"><form data-form="aturtoko" class="panel-form"><h3 class="font-headline text-title-md text-on-surface">Identitas Toko &amp; Struk</h3>${inp('NAMA_TOKO', 'Nama Toko', a.NAMA_TOKO, 'required maxlength="60"')}${inp('ALAMAT_TOKO', 'Alamat di Struk', a.ALAMAT_TOKO, 'maxlength="120"')}${inp('TELEPON_TOKO', 'Telepon di Struk', a.TELEPON_TOKO, 'maxlength="30" inputmode="tel"')}${inp('KAKI_STRUK', 'Teks di Bawah Struk', a.KAKI_STRUK, 'maxlength="120"')}
<label for="d-q">Akun Penerima QRIS</label><select id="d-q" name="AKUN_QRIS">${opsi(o, a.AKUN_QRIS)}</select><label for="d-t">Akun Penerima Transfer</label><select id="d-t" name="AKUN_TRANSFER">${opsi(o, a.AKUN_TRANSFER)}</select><small>Pilihan QRIS dan Transfer muncul di kasir setelah akunnya diisi.</small><p class="salah" role="alert"></p><button class="utama">${ms('save', 'text-title-lg')}Simpan Perubahan</button></form></section>` };
};
Form.aturtoko = d => simpanAtur(d, 'Pengaturan tersimpan');
