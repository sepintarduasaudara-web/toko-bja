/* TOKO BJA - Kerangka tampilan sesuai desain Stitch, menu, formulir, dan pengguna */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rp = n => (n < 0 ? '−' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
const rpTanda = n => (n < 0 ? '−' : '+') + rp(Math.abs(n));
let B = null, pesanMasuk = '';
const milik = () => B.me.peran === 'Pemilik', lebar = () => matchMedia('(min-width:1024px)').matches;
const uid = () => crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
const ang = v => Number(String(v ?? '').replace(/\D/g, '')) || 0, rib = n => n ? Number(n).toLocaleString('id-ID') : '';
const jml = n => Number(n || 0).toLocaleString('id-ID');
const sedangMengetik = () => /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
const tglFmt = (s, o) => { const d = new Date(s + 'T00:00:00'); return isNaN(d) ? String(s ?? '') : d.toLocaleDateString('id-ID', o); };
const tgl = s => tglFmt(s, { weekday: 'short', day: 'numeric', month: 'short' }), tglPendek = s => tglFmt(s, { day: 'numeric', month: 'short' }), tglLengkap = s => tglFmt(s, { day: 'numeric', month: 'long', year: 'numeric' }), tglSedang = s => tglFmt(s, { day: 'numeric', month: 'short', year: 'numeric' });
const geser = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/* Isi formulir tiap halaman bertahan saat berpindah menu, dan dibuang saat keluar. */
let St = {};

/* Halaman: ikon dan warna. Izin menu datang dari server. */
const HAL = {
  beranda: { ikon: 'home', nama: 'Beranda' },
  atm: { ikon: 'atm', nama: 'ATM Mini', warna: 'atm', isi: 'Tarik, setor, transfer, PPOB' },
  toko: { ikon: 'storefront', nama: 'Kasir Toko', warna: 'toko', isi: 'Foto copy dan ATK' },
  pesanan: { ikon: 'print', nama: 'Pesanan Cetak', warna: 'toko', isi: 'Pesanan, DP, dan pelunasan' },
  filemasuk: { ikon: 'upload_file', nama: 'File Masuk', warna: 'toko', isi: 'File dari pelanggan lewat QR' },
  riwayat: { ikon: 'receipt_long', nama: 'Riwayat', isi: 'Daftar transaksi' },
  tutup: { ikon: 'point_of_sale', nama: 'Tutup Kasir', isi: 'Hitung uang laci dan selisih' },
  laporan: { ikon: 'monitoring', nama: 'Laporan Laba', isi: 'Grafik, Excel, dan PDF' },
  /* Akun CV adalah ruang tersendiri: menunya tidak bercampur dengan ATM dan Toko. Izinnya mengikuti menu 'cv' dari server. */
  cv: { ikon: 'edit_note', nama: 'Transaksi Manual', pendek: 'Manual', cv: 1 },
  cvsiplah: { ikon: 'school', nama: 'SIPLAH', pendek: 'SIPLAH', cv: 1 },
  cvdokumen: { ikon: 'folder', nama: 'Dokumen Pesanan', pendek: 'Dokumen', cv: 1 },
  cvsekolah: { ikon: 'location_city', nama: 'Data Sekolah', pendek: 'Sekolah', cv: 1 },
  cvgrafik: { ikon: 'monitoring', nama: 'Grafik Pendapatan', pendek: 'Grafik', cv: 1 },
  cvlanding: { ikon: 'storefront', nama: 'Landing Page', pendek: 'Landing', cv: 1 },
  cvprofil: { ikon: 'store', nama: 'Profil CV', pendek: 'Profil', cv: 1 },
  pengaturan: { ikon: 'tune', nama: 'Pengaturan', isi: 'Channel, tarif, dan pengguna' },
  migrasi: { ikon: 'database', nama: 'Backup & Migrasi', isi: 'Salinan data dan Supabase' },
  pindah: { ikon: 'swap_horiz', nama: 'Pindah Saldo', warna: 'atm', isi: 'Antar akun dan kas' },
  keluar: { ikon: 'payments', nama: 'Pengeluaran', isi: 'Listrik, servis, dan lainnya' },
  produk: { ikon: 'inventory_2', nama: 'Produk', warna: 'toko', isi: 'Nama, harga, foto, dan Qty' },
  stok: { ikon: 'inventory_2', nama: 'Stok', warna: 'toko', isi: 'Tambah dan kurangi stok' },
  tambah: { ikon: 'add', nama: 'Tambah Transaksi', bebas: 1 },
  profil: { ikon: 'person', nama: 'Profil', bebas: 1 },
  pin: { ikon: 'key', nama: 'Ganti PIN', bebas: 1 }
};
const MENU_KIRI = ['beranda', 'atm', 'toko', 'pesanan', 'filemasuk', 'riwayat', 'tutup', 'laporan', 'pengaturan', 'migrasi'], MENU_CV = ['cv', 'cvsiplah', 'cvdokumen', 'cvsekolah', 'cvgrafik', 'cvlanding', 'cvprofil'];
const ruangCv = () => !!(HAL[location.hash.slice(2)] || {}).cv;
const labelHal = id => HAL[id].nama;
const boleh = id => !!HAL[id] && (!!HAL[id].bebas || B.menu.some(m => m.id === (HAL[id].cv ? 'cv' : id)));

function toast(m, galat) {
  const t = $('#toast'); t.textContent = m; t.className = 'tampil' + (galat ? ' galat' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 3500);
}

/* ---------- Potongan tampilan bersama ---------- */
const KARTU = 'rounded-lg bg-kartu border border-outline-variant', LBL = 'font-body text-label-md text-on-surface';
const ANGKA = 'font-headline text-title-md tabular-nums text-on-surface';
const LENCANA = { biru: 'bg-secondary-container text-on-secondary-container', toko: 'bg-tertiary-container text-on-tertiary-container', hijau: 'bg-success-container text-on-success-container', oranye: 'bg-warning-container text-on-warning-container', merah: 'bg-error-container text-on-error-container', netral: 'bg-surface-container text-on-surface', ungu: 'bg-primary-container text-on-primary-container' };
const lencana = (teks, warna) => `<span class="inline-flex items-center px-gsm py-gxs rounded-full ${LENCANA[warna]} font-body text-label-sm whitespace-nowrap">${esc(teks)}</span>`;
const barisUang = (label, nilai, kelas = 'text-title-md text-on-surface', id = '') => `<div class="flex items-center justify-between gap-gsm"><span class="font-body text-body-md text-on-surface-variant">${label}</span><span${id ? ` id="${id}"` : ''} class="font-headline tabular-nums text-right ${kelas}">${nilai}</span></div>`;
/* Angka besar mengecil sendiri bila kartunya sempit, supaya tidak terpotong */
const muat = (teks, kelas = '', uk = 24) => `<div class="wadah"><p class="muat font-headline text-headline-md tabular-nums ${kelas}" style="--n:${String(teks).length};--uk:${uk}px">${esc(teks)}</p></div>`;
const inisial = n => esc(String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase());
const foto = (n, uk = 'w-10 h-10') => `<span class="${uk} rounded-full bg-primary-container text-on-primary-container border border-outline-variant flex items-center justify-center shrink-0 font-headline text-label-lg" aria-hidden="true">${inisial(n)}</span>`;
const shift = () => { const j = Number(new Date(Date.now() + 7 * 36e5).toISOString().slice(11, 13)); return j < 15 ? 'Shift Pagi' : 'Shift Sore'; };
const TOMBOL_BULAT = 'inline-flex items-center justify-center w-11 h-11 rounded-full shrink-0';
const tombolTema = (kelas = 'bg-kartu border border-outline-variant text-on-surface') => `<button type="button" data-aksi="gantitema" aria-label="Ganti mode terang atau gelap" class="${TOMBOL_BULAT} ${kelas}">${ms('dark_mode', 'text-title-lg')}</button>`;
const Lencana = { bel: 0, pesanan: 0, riwayat: 0, filemasuk: 0 };
const tombolBel = () => `<button type="button" data-aksi="lonceng" aria-label="Perlu tindakan" class="relative ${TOMBOL_BULAT} bg-kartu border border-outline-variant text-on-surface hover:bg-surface-container transition-colors">${ms('notifications', 'text-title-lg')}<span data-lencana="bel"${Lencana.bel ? '' : ' hidden'} class="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-error text-on-error font-body text-label-sm tabular-nums">${Lencana.bel}</span></button>`;
const kotakCari = (kunci, contoh) => { const [h, k] = kunci.split('.'); return `<label class="flex-1 max-w-md block"><span class="sr">Cari</span><div class="relative flex items-center">${ms('search', 'absolute left-3.5 text-on-surface-variant text-title-lg')}<input type="search" data-isi="${kunci}" value="${esc(st(h, {})[k] || '')}" placeholder="${esc(contoh)}" autocomplete="off" class="w-full ${lebar() ? 'min-h-[44px]' : 'min-h-[48px]'} pl-11 pr-gmd rounded-full bg-kartu border border-outline-variant text-body-md text-on-surface"></div></label>`; };

/* ---------- Susunan layar: komputer (kepala, isi, panel kanan) dan HP (kepala, isi, kaki) ---------- */
/* Keluar selalu di pojok kanan atas, di semua halaman */
const tombolKeluar = (kelas = 'bg-kartu border border-outline-variant text-on-surface') => `<button type="button" data-aksi="keluar" aria-label="Keluar dari akun" title="Keluar" class="tombol-keluar ${lebar() ? 'inline-flex items-center justify-center gap-gxs min-h-[44px] px-gmd rounded-full shrink-0 font-headline text-label-lg' : TOMBOL_BULAT} ${kelas}">${ms('logout', 'text-title-lg')}${lebar() ? '<span>Keluar</span>' : ''}</button>`;
const kepalaMeja = (kunci = 'cari.q', contoh = 'Cari produk ATK, no nota, atau no tujuan...') => `<header class="flex items-center justify-between gap-gmd">${kunci ? kotakCari(kunci, contoh) : `<p class="font-headline text-title-md">${esc(B.toko.nama)} <span class="font-body text-label-md text-on-surface-variant">${esc(tglFmt(B.hariIni, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</span></p>`}
<div class="flex items-center gap-gmd shrink-0"><div class="flex items-center gap-gxs px-gsm py-gxs rounded-full bg-primary-container text-on-primary-container font-body text-label-md">${ms('verified_user', 'text-title-md')}<span>${esc(B.me.peran)}</span></div>${tombolBel()}
<a href="#/profil" class="flex items-center gap-gsm">${foto(B.me.nama)}<div class="leading-tight"><p class="font-headline text-label-lg text-on-surface">${esc(B.me.nama)}</p><p class="font-body text-label-sm text-on-surface-variant">${shift()} • ${esc(tglPendek(B.hariIni))}</p></div></a>${tombolKeluar()}</div></header>`;
const tundaHtml = () => ruangCv() ? '' : Tunda.html(); // transaksi ATM dan Toko yang tertunda tidak tampil di Akun CV
const meja = o => `<${o.form ? `form data-form="${o.form}"` : 'div'} class="meja${o.kanan ? '' : ' satu'}"><div class="kepala-atas">${o.kepala ?? kepalaMeja(...(o.cari || []))}</div><main>${tundaHtml()}${o.isi}</main>${o.kanan ? `<${o.formKanan ? `form data-form="${o.formKanan}"` : 'aside'} class="kanan"><div class="flex flex-col ${o.jarak || 'gap-gmd'}">${o.kanan}</div>${o.bawah ? `<div class="bawah-kanan">${o.bawah}</div>` : ''}</${o.formKanan ? 'form' : 'aside'}>` : ''}</${o.form ? 'form' : 'div'}>`;
const hp = o => `<${o.form ? `form data-form="${o.form}"` : 'div'} class="halaman flex flex-col ${o.kaki ? 'pb-40' : 'pb-24'}">${o.kepala}<main class="px-page-margin ${o.atas || 'pt-gmd'} flex flex-col gap-gmd">${tundaHtml()}${o.isi}</main>${o.kaki ? `<footer class="kaki"><div class="${o.kakiKelas || 'p-gmd'} flex flex-col gap-gsm">${o.kaki}</div></footer>` : ''}</${o.form ? 'form' : 'div'}>`;
const WARNA_HP = { atm: ['bg-secondary text-on-secondary', 'bg-atm-accent text-on-surface'], toko: ['bg-tertiary text-on-tertiary', 'bg-toko-accent text-on-surface'], umum: ['bg-primary text-on-primary', 'bg-surface-container-lowest/20 text-on-primary'] };
const KACA = 'kaca';
const kepalaHp = (judul, ket = '', warna = 'umum') => `<header class="${WARNA_HP[warna][0]} px-page-margin py-gmd flex items-center justify-between gap-gsm"><div class="flex items-center gap-gsm min-w-0"><a href="#/beranda" aria-label="Kembali ke Beranda" class="${TOMBOL_BULAT} ${WARNA_HP[warna][1]}">${ms('arrow_back', 'text-title-lg')}</a><div class="min-w-0"><h1 class="font-headline text-title-lg">${esc(judul)}</h1>${ket ? `<p class="font-body text-label-sm opacity-90 tabular-nums">${esc(ket)}</p>` : ''}</div></div><div class="flex items-center gap-gxs shrink-0">${tombolTema(KACA)}${tombolKeluar(KACA)}</div></header>`;
const judulHp = (judul, ket = '', kanan = '') => `<header class="kepala-atas px-page-margin py-gmd flex items-center justify-between gap-gsm"><div class="min-w-0"><h1 class="font-headline ${kanan ? 'text-headline-sm' : 'text-headline-lg-mobile'} text-on-surface">${esc(judul)}</h1>${ket}</div><div class="flex items-center gap-gxs shrink-0">${kanan || tombolTema()}${tombolKeluar()}</div></header>`;
const judulMeja = (judul, ket, kanan = '') => `<div class="flex flex-wrap items-end justify-between gap-gmd"><div class="flex-1 min-w-0"><h1 class="font-headline text-headline-md text-on-surface">${esc(judul)}</h1>${ket ? `<p class="font-body text-body-md text-on-surface-variant mt-gxs">${esc(ket)}</p>` : ''}</div>${kanan ? `<div class="flex items-center gap-gsm">${kanan}</div>` : ''}</div>`;
const spanduk = (warna, ikon, judul, ket, kanan) => `<section class="rounded-lg ${warna === 'atm' ? 'bg-secondary text-on-secondary' : 'bg-tertiary text-on-tertiary'} p-glg flex items-center justify-between gap-gmd"><div class="flex items-center gap-gmd"><div class="w-14 h-14 rounded-lg ${warna === 'atm' ? 'bg-atm-accent' : 'bg-toko-accent'} text-on-surface flex items-center justify-center shrink-0">${ms(ikon, 'text-[36px]')}</div><div><h1 class="font-headline text-headline-md">${esc(judul)}</h1><p class="font-body text-body-md opacity-90">${esc(ket)}</p></div></div>${kanan}</section>`;
/* Halaman tanpa rancangan khusus memakai susunan yang sama */
const halamanBiasa = (id, ket, isi, o = {}) => lebar() ? meja({ isi: judulMeja(labelHal(id), ket) + isi, ...o }) : hp({ kepala: kepalaHp(labelHal(id), '', HAL[id].warna), isi: isi + (o.kanan || ''), kaki: o.bawah, form: o.form });
const kosong = (judul, ket) => `<section class="${KARTU} segera"><p class="font-headline text-title-lg">${esc(judul)}</p>${ket ? `<p class="redup">${ket}</p>` : ''}</section>`;

/* ---------- Masuk dan keluar ---------- */
function keluar(pesan) {
  Simpan.token = ''; Simpan.boot = null; Data.kosongkan(); B = null; St = {}; Object.keys(Lencana).forEach(k => { Lencana[k] = 0; }); fileKenal = null; pesanMasuk = pesan || '';
  history.replaceState(null, '', location.pathname); layarMasuk();
}
const kotakPin = (nama, label, auto) => `<div class="flex flex-col gap-gxs"><span class="${LBL}">${label}</span><div class="pin-kotak grid grid-cols-6 gap-gxs" data-pin>${[1, 2, 3, 4, 5, 6].map(i => `<input type="password" inputmode="numeric" maxlength="1" placeholder=" " autocomplete="${i === 1 ? auto : 'off'}" aria-label="${label}, angka ${i}" class="min-h-[52px] text-center rounded-md bg-isian border border-outline-variant tabular-nums text-on-surface">`).join('')}<input type="hidden" name="${nama}"></div></div>`;
const merek = (uk = 'w-10 h-10') => `<div class="${uk} rounded-md bg-primary flex items-center justify-center text-on-primary shrink-0">${ms('store', 'text-headline-sm', 1)}</div>`;
function layarMasuk() {
  document.title = 'Masuk | Toko BJA';  scrollTo(0, 0);
  $('#app').innerHTML = `<main class="masuk"><div class="masuk-latar" aria-hidden="true"></div>
<header class="masuk-atas"><div class="flex items-center gap-gsm">${merek('w-11 h-11')}<div><p class="font-headline text-title-lg leading-none">Toko BJA</p><p class="font-body text-label-sm masuk-redup">ATM Mini &amp; Toko</p></div></div><div class="flex items-center gap-gxs">${tombolPasang(`inline-flex items-center gap-gxs min-h-[44px] px-gmd rounded-full shrink-0 font-headline text-label-lg ${KACA}`, `${ms('download', 'text-title-lg')}<span>Pasang</span>`)}${tombolTema(KACA)}</div></header>
<section class="masuk-kiri"><div class="masuk-judul"><p>Satu aplikasi untuk dua usaha</p><h2>ATM Mini, Foto Copy, ATK, dan Percetakan</h2></div>${panggung()}</section>
<section aria-label="Masuk akun Toko BJA" class="masuk-kartu"><div class="flex flex-col gap-gxs"><h1 class="font-headline text-headline-lg-mobile text-on-surface">Masuk Kasir &amp; Pemilik</h1><p class="font-body text-body-md text-on-surface-variant">Gunakan email terdaftar dan PIN 6 digit.</p></div>
${pesanMasuk ? `<p class="catatan">${esc(pesanMasuk)}</p>` : ''}
<form data-form="masuk" class="flex flex-col gap-gmd"><label class="flex flex-col gap-gxs"><span class="${LBL}">Email Pengguna</span><div class="relative flex items-center">${ms('mail', 'absolute left-3.5 text-on-surface-variant text-title-lg')}<input id="email" name="email" type="email" placeholder="nama@tokobja.id" inputmode="email" autocomplete="username" required class="w-full min-h-[52px] pl-11 pr-gmd rounded-md bg-isian border border-outline-variant font-body text-body-md text-on-surface"></div></label>
<div class="flex flex-col gap-gxs">${kotakPin('pin', 'PIN 6 Digit', 'current-password')}<span class="font-body text-label-sm text-on-surface-variant">5 kali salah PIN mengunci akun selama 15 menit.</span></div>
<p class="salah" role="alert"></p><button class="utama">Masuk ke Toko BJA</button></form></section>
<footer class="masuk-kaki font-body text-label-sm masuk-redup">PIN pelanggan &amp; OTP tidak pernah diminta atau disimpan.</footer></main>`;
}
/* Kotak PIN: pindah otomatis, bisa ditempel, dan bisa dihapus mundur */
document.addEventListener('input', e => {
  const g = e.target.closest && e.target.closest('[data-pin]'); if (!g) return;
  const k = [...g.querySelectorAll('[type=password]')], i = k.indexOf(e.target); e.target.value = e.target.value.replace(/\D/g, '').slice(-1);
  if (e.target.value && k[i + 1]) k[i + 1].focus();
});
document.addEventListener('paste', e => {
  const g = e.target.closest && e.target.closest('[data-pin]'); if (!g) return; e.preventDefault();
  const k = [...g.querySelectorAll('[type=password]')], a = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6); k.forEach((x, i) => { x.value = a[i] || ''; }); (k[a.length] || k[5]).focus();
});
document.addEventListener('keydown', e => {
  const x = e.target, g = x.closest && x.closest('[data-pin]');
  if (g && e.key === 'Backspace' && !x.value) { const s = x.previousElementSibling; if (s) { s.value = ''; s.focus(); e.preventDefault(); } }
  if (x.type === 'search' && e.key === 'Enter') { e.preventDefault(); if (x.dataset.isi === 'cari.q') cariUmum(x.value.trim()); }
});
/* Semua kata harus ada, urutannya bebas: "a4 warna" menemukan "Foto copy A4 warna" */
const cocokCari = (teks, q) => { const t = String(teks).toLowerCase(); return q.toLowerCase().split(/\s+/).every(k => t.includes(k)); };
/* Pencarian dari Beranda dan ATM: produk dibuka di kasir, selain itu dicari di riwayat */
async function cariUmum(q) {
  if (!q) return; const hal = location.hash.slice(2) || 'beranda'; St.cari.q = '';
  if (hal !== 'atm') { const l = await Data.ambil('toko.ambil').catch(() => []); if (l.some(p => p.tipe !== 'bahan' && cocokCari(p.nama + ' ' + p.kategori + ' ' + (p.barcode || ''), q))) { if (!St.jual) St.jual = jualBaru(); St.jual.q = q; St.jual.kat = 'semua'; location.hash = '#/toko'; return; } }
  St.riw = { ...riwayatAwal(), rentang: 'minggu', unit: hal === 'atm' ? 'ATM' : 'semua', q }; location.hash = '#/riwayat';
}
function pasangBoot(b) {
  /* Ganti hari: formulir yang masih memakai tanggal kemarin ikut maju, supaya tidak tercatat mundur tanpa sengaja. */
  if (B && B.hariIni !== b.hariIni) Object.values(St).forEach(s => { if (s && s.tanggal === B.hariIni) s.tanggal = b.hariIni; });
  B = b; Simpan.boot = b; if (b.gantiPin && location.hash !== '#/pin') location.hash = '#/pin';
}

/* ---------- Kerangka: menu kiri di komputer, menu bawah di HP ---------- */
const lencanaNav = k => `<span data-lencana="${k}"${Lencana[k] ? '' : ' hidden'} class="lencana-nav inline-flex items-center justify-center min-w-6 h-6 px-gxs rounded-full bg-warning-container text-on-warning-container font-body text-label-sm tabular-nums">${Lencana[k]}</span>`;
const PASANG_SISI = 'flex items-center gap-gsm min-h-[44px] px-gmd rounded-md border border-outline-variant text-on-surface hover:bg-surface-container font-headline text-label-md transition-colors';
function kerangka() {
  kerangka.cv = ruangCv() && !B.gantiPin && boleh('cv'); if (kerangka.cv) return kerangkaCv();
  const bisa = id => !B.gantiPin && boleh(id), bwh = (id, label) => `<a href="#/${id}" data-menu="${id}">${ms(HAL[id].ikon)}<span>${label}</span>${id === 'filemasuk' ? lencanaNav(id) : ''}</a>`, file = !milik() && bisa('filemasuk'); // Kasir paling sering menerima file. Pesanan Cetak ada di tombol + dan di Profil.
  $('#app').innerHTML = `<div class="kerangka${B.gantiPin ? ' polos' : ''}"><aside class="sisi"><div class="flex flex-col gap-glg"><div class="flex items-center gap-gsm py-gxs px-1">${merek()}<div class="lebar"><p class="font-headline text-title-lg text-on-surface leading-none">${esc(B.toko.nama)}</p><p class="font-body text-label-sm text-on-surface-variant">ATM Mini &amp; Toko</p></div></div>
<nav aria-label="Menu utama" class="nav-kiri">${MENU_KIRI.filter(bisa).map(id => `<a href="#/${id}" data-menu="${id}" title="${esc(labelHal(id))}" class="${id === 'pesanan' ? 'pesanan' : HAL[id].warna || ''}"><span>${ms(HAL[id].ikon)}<span class="lebar">${esc(labelHal(id))}</span></span>${id in Lencana ? lencanaNav(id) : ''}</a>`).join('')}</nav></div>
<div class="flex flex-col gap-gsm pt-gmd border-t border-outline-variant">${bisa('cv') ? pindahRuang('cv', 'school', 'Buka Akun CV') : ''}<div id="tersimpan"></div>${tombolPasang(PASANG_SISI, `${ms('download', 'text-title-md')}<span class="lebar">Pasang Aplikasi</span>`)}<button type="button" data-aksi="gantitema" aria-label="Mode Gelap / Terang" class="flex items-center gap-gsm min-h-[44px] px-gmd rounded-md border border-outline-variant text-on-surface hover:bg-surface-container font-headline text-label-md transition-colors">${ms('dark_mode', 'text-title-md')}<span class="lebar">Mode Gelap / Terang</span></button></div></aside>
<div id="isi" tabindex="-1"></div>
<nav class="bawah" aria-label="Navigasi bawah">${bwh('beranda', 'Beranda')}${bwh('riwayat', 'Riwayat')}<a href="#/tambah" aria-label="Tambah transaksi cepat"><span class="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-sm">${ms('add', 'text-headline-sm')}</span></a>${file ? bwh('filemasuk', 'File Masuk') : bwh('pesanan', 'Pesanan')}${bwh('profil', 'Profil')}</nav></div>`;
  statusSimpan();
}
/* Satu-satunya pintu antara ATM & Toko dan Akun CV */
const pindahRuang = (id, ikon, teks) => `<a href="#/${id}" title="${teks}" class="tombol pindah-ruang">${ms(ikon, 'text-title-md')}<span class="lebar">${teks}</span></a>`;
function kerangkaCv() {
  $('#app').innerHTML = `<div class="kerangka"><aside class="sisi"><div class="flex flex-col gap-glg"><div class="flex items-center gap-gsm py-gxs px-1"><div class="w-10 h-10 rounded-md bg-primary flex items-center justify-center text-on-primary shrink-0">${ms('school', 'text-headline-sm', 1)}</div><div class="lebar"><p class="font-headline text-title-lg text-on-surface leading-none">Akun CV</p><p class="font-body text-label-sm text-on-surface-variant">Penjualan ke sekolah</p></div></div>
<nav aria-label="Menu Akun CV" class="nav-kiri">${MENU_CV.map(id => `<a href="#/${id}" data-menu="${id}" title="${esc(labelHal(id))}"><span>${ms(HAL[id].ikon)}<span class="lebar">${esc(labelHal(id))}</span></span></a>`).join('')}</nav></div>
<div class="flex flex-col gap-gsm pt-gmd border-t border-outline-variant">${pindahRuang('beranda', 'storefront', 'Buka ATM & Toko')}${tombolPasang(PASANG_SISI, `${ms('download', 'text-title-md')}<span class="lebar">Pasang Aplikasi</span>`)}<button type="button" data-aksi="gantitema" aria-label="Mode Gelap / Terang" class="flex items-center gap-gsm min-h-[44px] px-gmd rounded-md border border-outline-variant text-on-surface hover:bg-surface-container font-headline text-label-md transition-colors">${ms('dark_mode', 'text-title-md')}<span class="lebar">Mode Gelap / Terang</span></button></div></aside>
<div id="isi" tabindex="-1"></div>
<nav class="bawah tujuh" aria-label="Navigasi bawah Akun CV">${MENU_CV.map(id => `<a href="#/${id}" data-menu="${id}">${ms(HAL[id].ikon)}<span>${HAL[id].pendek}</span></a>`).join('')}</nav></div>`;
}
const belumKirim = () => Tunda.daftar().length;
function statusSimpan() {
  const el = $('#tersimpan'), n = B && !B.gantiPin ? belumKirim() : 0; if (!el) return;
  el.innerHTML = `<div class="flex items-center px-gsm py-gxs rounded-md ${n ? 'bg-warning-container text-on-warning-container' : 'bg-success-container text-on-success-container'}"><span class="flex items-center gap-gxs font-body text-label-md"><span class="titik${n ? ' belum' : ''} w-2.5 h-2.5"></span><span class="lebar">${n ? n + ' belum tersimpan' : 'Tersimpan di ' + namaDb().replace('Google ', '')}</span></span></div>`;
}
/* Angka kecil di menu dan lonceng, diambil bersama data halaman */
function segarLencana() {
  if (!B || B.gantiPin) return;
  if (boleh('filemasuk')) Data.ambil('kirim.list').then(l => { catatFile(l); gambarLencana(); }, () => { });
  Data.ambil('beranda.data').then(d => {
    Lencana.pesanan = d.tenggat.length; Lencana.riwayat = (d.batal || []).length; Lencana.bel = perluTindakan(d).n;
    gambarLencana();
  }, () => { });
}
function gambarLencana() { document.querySelectorAll('[data-lencana]').forEach(x => { const n = Lencana[x.dataset.lencana]; x.textContent = n; x.hidden = !n; }); }

/* ---------- Halaman umum ---------- */
const ubin = id => `<a href="#/${id}" class="min-h-[112px] rounded-lg ${HAL[id].warna === 'atm' ? 'bg-secondary text-on-secondary' : HAL[id].warna === 'toko' ? 'bg-tertiary text-on-tertiary' : 'bg-primary text-on-primary'} p-gmd shadow-sm flex flex-col justify-between gap-gsm"><div class="w-12 h-12 rounded-md ${HAL[id].warna === 'atm' ? 'bg-atm-accent text-on-surface' : HAL[id].warna === 'toko' ? 'bg-toko-accent text-on-surface' : 'bg-primary-container text-on-primary-container'} flex items-center justify-center">${ms(HAL[id].ikon, 'text-[32px]')}</div><div><h2 class="font-headline text-title-lg">${esc(labelHal(id))}</h2><p class="font-body text-label-sm opacity-90">${esc(HAL[id].isi)}</p></div></a>`;
const barisMenu = id => `<a href="#/${id}" class="${KARTU} p-gmd flex items-center justify-between gap-gsm"><span class="flex items-center gap-gsm min-w-0"><span class="w-10 h-10 rounded-md ${HAL[id].warna === 'atm' ? LENCANA.biru : HAL[id].warna === 'toko' ? LENCANA.toko : LENCANA.netral} flex items-center justify-center shrink-0">${ms(HAL[id].ikon, 'text-title-lg')}</span><span class="min-w-0"><span class="block font-headline text-label-lg text-on-surface">${esc(labelHal(id))}</span><span class="block font-body text-label-sm text-on-surface-variant">${esc(HAL[id].isi)}</span></span></span>${ms('chevron_right', 'text-title-lg text-on-surface-variant')}</a>`;
const pil = (kunci, daftar, kini, kelas = '') => `<div class="flex ${lebar() ? 'flex-wrap' : 'overflow-x-auto no-scrollbar pb-1'} items-center gap-gxs ${kelas}" role="group">${daftar.map(([v, l, k]) => `<button type="button" data-set="${kunci}" data-v="${esc(v)}" aria-pressed="${v === kini}" class="pil ${k || ''}">${esc(l)}</button>`).join('')}</div>`;
const pilAksi = (aksi, daftar, kini) => `<div class="flex flex-wrap gap-gxs" role="group">${daftar.map(([v, l]) => `<button type="button" data-aksi="${aksi}" data-v="${v}" aria-pressed="${v === kini}" class="pil">${l}</button>`).join('')}</div>`;
const Atur = {}; // tiap tab Pengaturan mendaftarkan isinya
const Halaman = {
  tambah: () => halamanBiasa('tambah', 'Pilih yang ingin dicatat.', `<div class="grid ${lebar() ? 'grid-cols-3' : 'grid-cols-2'} gap-gsm">${['atm', 'toko', 'pesanan', 'pindah', 'keluar'].filter(boleh).map(ubin).join('')}</div>`),
  profil() {
    let di = 'otomatis'; try { di = localStorage.bja_tema || di; } catch (e) { }
    const isi = `<section class="${KARTU} p-gmd flex items-center justify-between gap-gmd"><div class="flex items-center gap-gmd min-w-0">${foto(B.me.nama, 'w-12 h-12')}<div class="min-w-0"><p class="font-headline text-title-md">${esc(B.me.nama)}</p><p class="font-body text-label-sm text-on-surface-variant break-words">${esc(B.me.email)}</p></div></div>${lencana(B.me.peran, 'ungu')}</section>${lebar() ? '' : tombolPasang('tombol', ik('download') + 'Pasang Aplikasi di HP ini')}
<section class="flex flex-col gap-gsm"><h2 class="font-headline text-title-md text-on-surface">Menu lainnya</h2><div class="grid ${lebar() ? 'grid-cols-2' : ''} gap-gsm">${(lebar() ? ['pindah', 'keluar', 'produk', 'stok'] : [milik() ? 'filemasuk' : 'pesanan', 'atm', 'toko', 'pindah', 'keluar', 'tutup', 'laporan', 'produk', 'stok', 'pengaturan', 'migrasi']).filter(boleh).map(barisMenu).join('')}</div></section>${lebar() || !boleh('cv') ? '' : `
<section class="flex flex-col gap-gsm"><h2 class="font-headline text-title-md text-on-surface">Usaha lain</h2><a href="#/cv" class="${KARTU} p-gmd flex items-center justify-between gap-gsm"><span class="flex items-center gap-gsm min-w-0"><span class="w-10 h-10 rounded-md ${LENCANA.ungu} flex items-center justify-center shrink-0">${ms('school', 'text-title-lg')}</span><span class="min-w-0"><span class="block font-headline text-label-lg text-on-surface">Buka Akun CV</span><span class="block font-body text-label-sm text-on-surface-variant">Penjualan ke sekolah, menunya terpisah</span></span></span>${ms('chevron_right', 'text-title-lg text-on-surface-variant')}</a></section>`}
<section class="${KARTU} p-gmd flex flex-col gap-gsm"><h2 class="font-headline text-title-md text-on-surface">Tampilan</h2>${pilAksi('tema', [['otomatis', 'Otomatis'], ['terang', 'Terang'], ['gelap', 'Gelap']], di)}</section>
<!--printer-->
<section class="flex ${lebar() ? 'flex-wrap' : 'flex-col'} gap-gsm"><a href="#/pin" class="tombol">${ik('key')}Ganti PIN</a>${milik() ? `<button class="tombol" data-aksi="segarkan">${ik('sync')}Segarkan data dari ${namaDb()}</button>` : ''}</section>`;
    return lebar() ? meja({ isi: judulMeja('Profil', 'Akun, menu lain, tampilan, dan printer di perangkat ini.') + isi }) : hp({ kepala: judulHp('Profil'), isi });
  },
  pin() {
    const isi = `<section class="${KARTU} p-glg sempit flex flex-col gap-gmd">${B.gantiPin ? '<p class="catatan">Anda memakai PIN sementara. Buat PIN sendiri untuk melanjutkan.</p>' : ''}
<form data-form="pin" class="flex flex-col gap-gmd">${[['lama', B.gantiPin ? 'PIN sementara' : 'PIN lama', 'current-password'], ['baru', 'PIN baru', 'new-password'], ['ulang', 'Ulangi PIN baru', 'new-password']].map(x => kotakPin(...x)).join('')}<p class="salah" role="alert"></p><button class="utama">Simpan PIN</button></form></section>`;
    if (!B.gantiPin) return halamanBiasa('pin', 'PIN 6 angka, jangan berurutan atau kembar.', isi);
    return `<main class="min-h-[100dvh] px-page-margin py-gxl max-w-md mx-auto flex flex-col gap-glg"><header class="flex items-center justify-between"><div class="flex items-center gap-gsm">${merek('w-11 h-11')}<h1 class="font-headline text-title-lg">Ganti PIN</h1></div><div class="flex items-center gap-gxs">${tombolTema()}${tombolKeluar()}</div></header>${isi}</main>`;
  }
};
const st = (k, awal) => St[k] = St[k] || awal;
/* Isian berlabel. uk: 'besar' nominal utama, 'angka' angka biasa. */
const isian = (kunci, label, o = {}) => { const id = 'i-' + kunci.replace('.', '-'), v = St[kunci.split('.')[0]][kunci.split('.')[1]] ?? ''; return `<label class="isian flex flex-col gap-gxs ${o.kelas || ''}" for="${id}"><span class="${LBL}">${label}</span><input id="${id}" data-isi="${kunci}" ${o.rp ? 'data-rp inputmode="numeric"' : `type="${o.tipe || 'text'}"`} value="${esc(o.rp ? (v === 0 && o.nol ? '0' : rib(v)) : v)}" ${o.atr || ''} autocomplete="off" class="${o.uk === 'besar' ? `min-h-[52px] font-headline ${lebar() ? 'text-headline-sm' : 'text-headline-lg-mobile'} tabular-nums` : o.uk === 'angka' ? 'min-h-[48px] font-headline text-title-md tabular-nums' : o.mono ? 'font-mono text-mono-md' : ''}">${o.ket ? `<span class="font-body text-label-sm text-on-surface-variant">${o.ket}</span>` : ''}</label>`; };
const pilih = (kunci, label, isi, kelas = '') => `<label class="isian flex flex-col gap-gxs"><span class="${LBL}">${label}</span><select data-isi="${kunci}" class="${kelas}">${isi}</select></label>`;
const opsi = (l, kini) => l.map(([v, t]) => `<option value="${esc(v)}"${v === kini ? ' selected' : ''}>${esc(t)}</option>`).join('');
const akunOpsi = () => B.akun.map(a => [a.id, `${a.nama} (${rp(a.saldo)})`]);
/* Sumber dana dikelompokkan: uang Toko dan uang ATM Mini tidak tertukar */
const opsiSumber = (kini, lain = []) => { const k = (t, l) => l.length ? `<optgroup label="${t}">${opsi(l.map(a => [a.id, `${a.nama} (${rp(a.saldo)})`]), kini)}</optgroup>` : ''; return k('Akun Toko', B.akun.filter(a => a.id === 'kas-toko')) + k('Akun Mini ATM', B.akun.filter(a => a.id !== 'kas-toko')) + opsi(lain, kini); };
const namaAkun = id => (B.akun.find(a => a.id === id) || {}).nama || id, saldoAkun = id => (B.akun.find(a => a.id === id) || { saldo: 0 }).saldo;

/* ---------- Router: jawaban lambat dari halaman lama tidak menimpa halaman baru ---------- */
let urut = 0;
const INDUK = { produk: 'pengaturan', stok: 'pengaturan' };
async function tampil(diam) {
  if (!B) return;
  let id = location.hash.slice(2) || 'beranda';
  if (B.gantiPin) id = 'pin'; else if (!boleh(id)) { location.replace('#/beranda'); return; }
  if (kerangka.cv !== (!!HAL[id].cv && !B.gantiPin)) kerangka();
  const no = ++urut, isi = $('#isi'), sederhana = h => lebar() ? meja({ isi: h }) : hp({ kepala: judulHp(labelHal(id)), isi: h });
  document.querySelectorAll('[data-menu]').forEach(a => a.dataset.menu === (INDUK[id] || id) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = labelHal(id) + (HAL[id].cv ? ' | Akun CV' : ' | Toko BJA');
  const tunggu = diam ? 0 : setTimeout(() => { if (no === urut) { document.body.dataset.hal = ''; isi.innerHTML = sederhana(`<div class="daftar" aria-busy="true"><div class="kartu tulang"></div><div class="kartu tulang"></div><div class="kartu tulang"></div></div>`); } }, 90);
  if (id !== 'beranda' && !HAL[id].cv) segarLencana();
  try {
    const h = await Halaman[id]();
    if (no === urut) { document.body.dataset.hal = id; const panel = $('.kanan', isi), y = diam && panel ? panel.scrollTop : 0; isi.innerHTML = h; if (y && $('.kanan', isi)) $('.kanan', isi).scrollTop = y; if (!diam) scrollTo(0, 0); if (id === 'beranda') segarLencana(); statusSimpan(); }
  } catch (e) {
    if (no === urut && B) { if (!e.kode) console.error(e); isi.innerHTML = sederhana(`<section class="kartu segera"><p class="font-headline text-title-lg">${esc(e.message)}</p><button class="utama ringkas mx-auto" data-aksi="ulang">${ik('sync')}Coba lagi</button></section>`); }
  } finally { clearTimeout(tunggu); }
}
const adaDialog = () => !!$('dialog[open]');
/* Layar tidak digambar ulang di latar selagi pengguna mengisi sesuatu */
const sibuk = () => adaDialog() || sedangMengetik() || !!$('#isi [data-kotor]');

/* ---------- Dialog, dan formulir yang di komputer tampil di panel kanan ---------- */
function dialog(html) {
  document.querySelectorAll('dialog:not([open])').forEach(x => x.remove()); const d = document.createElement('dialog'); d.innerHTML = html;
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d;
}
const tutupForm = f => { const d = f && f.closest('dialog'); if (d) d.close(); };
function formOrang(x) {
  const diri = x && x.id === B.me.id;
  return `<input type="hidden" name="id" value="${esc(x ? x.id : '')}">
<label for="o-nama">Nama</label><input id="o-nama" name="nama" maxlength="60" value="${esc(x ? x.nama : '')}" required>
<label for="o-email">Email</label><input id="o-email" name="email" type="email" value="${esc(x ? x.email : '')}" ${x ? 'disabled' : 'required'}>
${diri ? `<input type="hidden" name="peran" value="${esc(x.peran)}"><input type="hidden" name="status" value="aktif">` : `<label for="o-peran">Peran</label><select id="o-peran" name="peran">${['Kasir', 'Pemilik'].map(p => `<option${x && x.peran === p ? ' selected' : ''}>${p}</option>`).join('')}</select>
${x ? `<label for="o-status">Status</label><select id="o-status" name="status"><option value="aktif">Aktif</option><option value="nonaktif"${x.status === 'aktif' ? '' : ' selected'}>Nonaktif</option></select>` : ''}`}`;
}
function dialogPin(nama, pin) {
  dialog(`<div class="pin-baru"><h2>PIN sementara ${esc(nama)}</h2><output>${esc(pin)}</output><p>Berikan langsung kepada ${esc(nama)}. PIN ini hanya tampil sekali dan wajib diganti saat masuk pertama.</p><button class="utama" data-aksi="tutupdialog">Sudah saya catat</button></div>`);
}

/* Nama database yang sedang dipakai server, untuk keterangan di layar */
function namaDb() { return B && B.database || 'Google Sheets'; }

/* ---------- Simpan: transaksi yang gagal terkirim tidak hilang dan tidak dianggap berhasil ---------- */
const Tunda = {
  get kunci() { return 'bja_tunda_' + B.me.id; },
  daftar() { try { return JSON.parse(localStorage[this.kunci] || '[]'); } catch (e) { return []; } },
  simpan(l) { l.length ? localStorage[this.kunci] = JSON.stringify(l) : localStorage.removeItem(this.kunci); },
  html() { const l = B && !B.gantiPin ? this.daftar() : []; return l.length ? `<section class="kartu tunda" role="alert"><b>${l.length} transaksi belum tersimpan di server</b>${l.map(x => `<div class="antar"><span>${esc(x.judul)}${x.pesan ? `<small>${esc(x.pesan)}</small>` : ''}</span><button class="tombol merah" data-aksi="hapustunda" data-id="${esc(x.payload.id)}">Hapus</button></div>`).join('')}<button class="utama" data-aksi="kirimtunda">${ik('sync')}Kirim ulang</button></section>` : ''; },
  async kirimSemua() {
    if (this.jalan) return; this.jalan = true;
    try {
      for (const x of this.daftar()) {
        try { setelahSimpan(await API.panggil(x.action, x.payload)); this.simpan(this.daftar().filter(y => y.payload.id !== x.payload.id)); toast('Tersimpan: ' + x.judul); }
        catch (e) { if (!B) return; this.simpan(this.daftar().map(y => y.payload.id === x.payload.id ? { ...y, pesan: e.message } : y)); if (e.kode === 'JARINGAN') break; }
      }
    } finally { this.jalan = false; }
    statusSimpan(); if (!sibuk()) tampil(true);
  }
};
function setelahSimpan(r) { Data.kosongkan(); if (r && (r.akun || r.kategori)) { if (r.akun) B.akun = r.akun; if (r.kategori) B.kategori = r.kategori; Simpan.boot = B; } return r; }
async function kirim(action, payload, judul) {
  if (!milik()) delete payload.tanggal; // tanggal transaksi Kasir selalu ditentukan server
  try { return setelahSimpan(await API.panggil(action, payload)); }
  catch (e) {
    if (e.kode !== 'JARINGAN') throw e;
    Tunda.simpan(Tunda.daftar().filter(x => x.payload.id !== payload.id).concat({ action, payload, judul }));
    toast('Internet terputus. Transaksi belum tersimpan di server.', true); return { tunda: true };
  }
}

/* ---------- Kejadian ---------- */
document.addEventListener('input', e => {
  const x = e.target;
  if ('rp' in x.dataset) x.value = rib(ang(x.value));
  if (!x.dataset.isi) { const f = x.closest('form'); if (f) f.dataset.kotor = 1; return; }
  const [h, k] = x.dataset.isi.split('.'); St[h][k] = 'rp' in x.dataset ? ang(x.value) : x.value;
  if (Ubah[h]) Ubah[h](k, x);
});
const Ubah = {}; // halaman mendaftarkan apa yang diperbarui saat isian berubah
const Form = {
  async masuk(d) {
    const r = await API.panggil('auth.login', { email: d.email, pin: d.pin });
    pesanMasuk = ''; Data.kosongkan(); Simpan.token = r.token; pasangBoot(r.boot); kerangka(); await tampil();
  },
  async pin(d) {
    if (d.baru !== d.ulang) throw new Error('PIN baru dan ulangannya tidak sama.');
    const r = await API.panggil('auth.gantiPin', { lama: d.lama, baru: d.baru });
    Simpan.token = r.token; pasangBoot(r.boot); kerangka(); toast('PIN berhasil diganti');
    if (location.hash === '#/beranda') tampil(); else location.hash = '#/beranda';
  },
  async orang(d, f) {
    const r = await API.panggil(d.id ? 'pengguna.ubah' : 'pengguna.tambah', d);
    Data.kosongkan(); Data.isi('pengguna.list', undefined, r.daftar); if (!d.id && St.atur) St.atur.orang = (r.daftar.find(x => x.email === d.email.trim().toLowerCase()) || {}).id; tutupForm(f); tampil(true);
    if (r.pinSementara) dialogPin(d.nama, r.pinSementara); else toast('Tersimpan');
    if (d.id === B.me.id) segarkanBoot();
  }
};
document.addEventListener('submit', async e => {
  const f = e.target; if (!f.dataset.form) return;
  e.preventDefault();
  const b = $('.utama', f), salah = $('.salah', f), lain = $('[data-cetak]:not(.utama)', f);
  if (!b || b.disabled) return; // cegah kirim dua kali
  const semula = b.innerHTML, cetak = !!(e.submitter && 'cetak' in e.submitter.dataset);
  b.disabled = true; if (lain) lain.disabled = true; b.textContent = 'Memproses…'; salah.textContent = '';
  try {
    f.querySelectorAll('[data-pin]').forEach(g => { g.lastElementChild.value = [...g.querySelectorAll('[type=password]')].map(x => x.value).join(''); if (g.lastElementChild.value.length !== 6) throw new Error('Isi PIN 6 angka dengan lengkap.'); });
    await Form[f.dataset.form](Object.fromEntries(new FormData(f)), f, cetak);
  } catch (x) { if (!x.kode && x.name !== 'Error') console.error(x); salah.textContent = x.message; if (f.isConnected) salah.scrollIntoView({ block: 'nearest' }); }
  finally { b.disabled = false; if (lain) lain.disabled = false; b.innerHTML = semula; }
});
const Aksi = {
  kirimtunda: () => Tunda.kirimSemua(),
  hapustunda(b) { if (!b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = 'Yakin hapus?'; return; } Tunda.simpan(Tunda.daftar().filter(x => x.payload.id !== b.dataset.id)); tampil(true); },
  /* Tombolnya selalu terlihat, jadi ditanya dulu supaya tidak keluar karena salah tekan */
  keluar() {
    const n = Tunda.daftar().length, isi = St.jual ? Object.keys(St.jual.isi).length : 0;
    dialog(`<div class="flex flex-col gap-gsm"><h2>Keluar dari Toko BJA?</h2><p class="redup">Anda perlu email dan PIN untuk masuk lagi.</p>${n ? `<p class="catatan"><b>${n} transaksi belum terkirim.</b> Sebaiknya kirim dulu sebelum keluar. Bila tetap keluar, transaksi itu tersimpan di perangkat ini dan baru bisa dikirim setelah Anda masuk lagi.</p>` : ''}${isi ? `<p class="catatan">Keranjang berisi ${isi} barang akan dikosongkan.</p>` : ''}<button type="button" class="utama bahaya" data-aksi="keluarya">${ms('logout', 'text-title-lg')}Ya, Keluar</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></div>`);
  },
  keluarya() { document.querySelectorAll('dialog').forEach(d => d.remove()); keluar(); }, ulang: () => tampil(), pasangapp: () => pasangAplikasi(), tutupdialog: b => b.closest('dialog').close(),
  tema(b) {
    const v = b.dataset.v; if (v === 'otomatis') localStorage.removeItem('bja_tema'); else localStorage.bja_tema = v;
    pasangTema(); tampil(true);
  },
  gantitema() { localStorage.bja_tema = document.documentElement.dataset.tema === 'gelap' ? 'terang' : 'gelap'; pasangTema(); if (B && document.body.dataset.hal === 'profil') tampil(true); },
  async segarkan() { const b = await API.panggil('data.segarkan'); Data.kosongkan(); pasangBoot(b); kerangka(); await tampil(true); toast('Data sudah disegarkan'); },
  async resetpin(b) {
    if (!b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = 'PIN lama akan mati. Tekan lagi untuk lanjut'; return; }
    const r = await API.panggil('pengguna.resetPin', { id: b.dataset.id });
    tutupForm(b); dialogPin(b.dataset.nama, r.pinSementara);
  }
};
document.addEventListener('click', async e => {
  const s = e.target.closest('[data-set]');
  if (s) { const [h, k] = s.dataset.set.split('.'); St[h][k] = s.dataset.v; if (Ubah[h]) Ubah[h](k, s); tampil(true); return; }
  const b = e.target.closest('[data-aksi]'); if (!b || b.disabled) return;
  b.disabled = true;
  try { await Aksi[b.dataset.aksi](b); } catch (x) { toast(x.message, true); } finally { b.disabled = false; }
});
addEventListener('hashchange', () => tampil());

