/* TOKO BJA - Halaman ATM, pindah saldo, riwayat, pengaturan channel, tarif, dan pengguna */
'use strict';
const JENIS = [['tarik', 'Tarik Tunai', 'payments'], ['transfer', 'Transfer', 'send_money'], ['setor', 'Setor Tunai', 'send_money'], ['topup', 'Top Up E-Wallet', 'account_balance_wallet'], ['ppob', 'PPOB / Tagihan', 'bolt']];
const urutAkun = () => B.akun.filter(a => a.tipe !== 'digital').concat(digital());
const namaJenis = j => JENIS.find(x => x[0] === j)[1];
/* Urutan channel: bank utama, PPOB, lalu yang lain */
const digital = () => { const l = B.akun.filter(a => a.tipe === 'digital'), p = l.filter(a => golongan(a)[1] === 'PPOB'), b = l.filter(a => !p.includes(a)); return [...b.slice(0, 1), ...p, ...b.slice(1)]; };
const kecil = m => rp(m).replace(/\.000$/, ' rb').replace(/\.000 rb$/, ' jt').replace('Rp', '');
const NOMINAL = [50000, 100000, 200000, 500000, 1000000];
const rendah = a => a.minimum > 0 && a.saldo < a.minimum;
/* Ikon dan golongan akun ditebak dari namanya */
function golongan(a) {
  if (a.id === 'kas-toko') return ['point_of_sale', 'Tunai Fisik']; if (a.tipe === 'kas') return ['account_balance_wallet', 'Tunai Fisik'];
  if (/ppob|pulsa|token/i.test(a.nama)) return ['bolt', 'PPOB']; if (/dana|ovo|gopay|linkaja|shopee|wallet/i.test(a.nama)) return ['smartphone', 'E-Wallet'];
  return [/seabank|jago|krom|neo|blu/i.test(a.nama) ? 'savings' : 'account_balance', 'Bank'];
}

/* ---------- Struk setelah simpan ---------- */
function dialogStruk(s, judul = 'Transaksi tersimpan') {
  dialogStruk.isi = s;
  dialog(`<h2>${esc(judul)}</h2>${Cetak.html(s)}<button class="utama" data-aksi="cetak">${ik('print')}Cetak Struk ${Cetak.kertas}mm</button>${['rawbt', 'bluetooth'].includes(Cetak.mode) ? '<button class="tombol" data-aksi="cetakbiasa">Cetak lewat dialog browser</button>' : ''}<button class="tombol" data-aksi="tutupdialog">Selesai</button>`);
}
async function tersimpan(r, cetak) {
  if (r.tunda) return;
  if (!cetak && lebar()) return toast('Transaksi tersimpan');
  dialogStruk(r.struk);
  if (cetak && Cetak.mode !== 'tanpa') try { await Cetak.jalan(r.struk); } catch (e) { toast('Tersimpan, tetapi struk belum tercetak: ' + e.message, true); }
}
Aksi.cetak = () => Cetak.jalan(dialogStruk.isi);
Aksi.cetakbiasa = () => Cetak.jalan(dialogStruk.isi, 'browser');
Aksi.cetakulang = async b => { const s = await API.panggil('struk.ambil', { t: b.dataset.t, id: b.dataset.id }); tutupForm(b); dialogStruk(s, 'Cetak ulang struk'); };
const duaTombol = (kelas, teks, ket = '') => `<p class="salah" role="alert"></p><button class="utama ${kelas}">${teks}</button><button data-cetak class="w-full min-h-[48px] px-gmd rounded-md border border-outline-variant bg-isian text-on-surface font-headline text-label-lg flex items-center justify-center gap-gsm hover:bg-surface-container">${ms('print', 'text-title-lg')}<span>Simpan &amp; Cetak Struk ${Cetak.kertas}mm</span></button>${ket}`;

/* ---------- Transaksi ATM ---------- */
const atmBaru = (l = {}) => ({ id: uid(), jenis: l.jenis || 'tarik', channel: l.channel || '', nominal: 0, admin: 0, ubahAdmin: false, cara: 'tunai', biaya: 0, tujuan: '', nama: '', ket: '', tanggal: B.hariIni, lain: l.lain });
let tarifKini = [];
/* Biaya admin dari tarif; bila tidak ada tarif yang cocok, memakai admin default channel. */
function tarifAtm(s) { const t = tarifKini.find(t => t.aktif === 'ya' && t.jenis === s.jenis && s.nominal >= t.nominalMin && s.nominal <= t.nominalMaks); if (!s.ubahAdmin) s.admin = t ? Number(t.biayaPelanggan) : s.nominal ? (B.akun.find(a => a.id === s.channel) || {}).adminDefault || 0 : 0; }
function dampakAtm(s) { const a = s.jenis === 'tarik' ? 1 : -1; return { ch: a * s.nominal - s.biaya + (s.cara === 'digital' ? s.admin : 0), kas: -a * s.nominal + (s.cara === 'tunai' ? s.admin : 0) }; }
const kurangSaldo = l => l.filter(([id, d]) => d < 0 && saldoAkun(id) + d < 0).map(([id]) => `<p class="salah">Saldo ${esc(namaAkun(id))} tidak cukup (${rp(saldoAkun(id))}).</p>`).join('');
const warnaUang = d => d < 0 ? 'text-error' : d > 0 ? 'text-success' : 'text-on-surface';
const tandaUang = d => d ? rpTanda(d) : 'Rp0';
function ringkasAtm() {
  const s = St.atm, d = dampakAtm(s);
  return `<div class="rounded-md bg-isian p-gmd flex flex-col gap-gxs">${barisUang('Jenis', namaJenis(s.jenis), 'text-label-lg text-on-surface')}${barisUang('Channel', esc(namaAkun(s.channel)), 'text-label-lg text-secondary')}</div>
<div class="flex flex-col gap-gsm border-b border-outline-variant pb-gmd">${barisUang('Nominal Pokok', rp(s.nominal))}${barisUang('Admin Pelanggan', tandaUang(s.admin), 'text-title-md text-success')}${barisUang('Biaya Bank', rp(s.biaya))}</div>
<div class="flex flex-col gap-gsm"><h3 class="font-headline text-label-lg text-on-surface">Dampak Saldo Akun</h3><div class="rounded-md bg-isian p-gmd flex flex-col gap-gsm">${barisUang('Kas ATM', tandaUang(d.kas), 'text-title-md ' + warnaUang(d.kas))}${barisUang(esc(namaAkun(s.channel)), tandaUang(d.ch), 'text-title-md ' + warnaUang(d.ch))}
${milik() ? `<div class="pt-gxs border-t border-outline-variant flex items-center justify-between"><span class="font-body text-label-md text-on-surface-variant">Laba Transaksi</span><span class="font-headline text-title-lg tabular-nums text-success">${rp(s.admin - s.biaya)}</span></div>` : ''}</div>${kurangSaldo([['kas-atm', d.kas], [s.channel, d.ch]])}</div>`;
}
const angkaKaki = (l, d, kelas = '') => `<div class="${kelas}"><p class="font-body text-label-sm text-on-surface-variant">${l}</p><p class="font-headline text-title-lg tabular-nums ${warnaUang(d)}">${tandaUang(d)}</p></div>`;
function kakiAtm() { const s = St.atm, d = dampakAtm(s); return `<div class="flex items-center justify-between">${angkaKaki('Kas ATM ' + (d.kas > 0 ? 'Masuk' : 'Keluar'), d.kas)}${angkaKaki(esc(namaAkun(s.channel)), d.ch, 'text-right')}</div>${kurangSaldo([['kas-atm', d.kas], [s.channel, d.ch]])}`; }
const tombolJenis = (s, desk) => [['tarik', 'Tarik Tunai', 'payments'], ['transfer', 'Setor / Transfer', 'send_money'], ['topup', desk ? 'Top Up E-Wallet' : 'E-Wallet', 'account_balance_wallet'], ['ppob', desk ? 'PPOB / Tagihan' : 'PPOB', 'bolt']].map(([v, l, i]) => {
  const on = s.jenis === v || (v === 'transfer' && s.jenis === 'setor');
  return `<button type="button" data-set="atm.jenis" data-v="${v}" aria-pressed="${on}" class="p-gsm rounded-md ${desk ? 'min-h-[56px] flex flex-col items-start justify-center gap-gxs text-left' : 'min-h-[52px] flex items-center gap-gxs font-headline text-label-lg'} ${on ? 'border-2 border-secondary bg-secondary-container text-on-secondary-container' : `border border-outline-variant ${desk ? 'bg-isian' : 'bg-kartu'} text-on-surface hover:border-secondary`}">${ms(i, 'text-title-lg' + (on ? '' : ' text-secondary'))}<span class="font-headline text-label-lg">${l}</span></button>`;
}).join('');
const tombolChannel = (s, desk) => digital().map(a => {
  const on = a.id === s.channel, r = rendah(a);
  return `<button type="button" data-set="atm.channel" data-v="${esc(a.id)}" aria-pressed="${on}" class="p-gsm rounded-md text-left flex flex-col ${desk ? 'min-h-[56px] items-start justify-between' : 'min-w-[132px] shrink-0 gap-gxs'} ${on ? 'border-2 border-secondary bg-secondary-container text-on-secondary-container' : r ? 'border border-warning bg-warning-container text-on-warning-container' : `border border-outline-variant ${desk ? 'bg-isian' : 'bg-kartu'} text-on-surface hover:border-secondary`}"><span class="font-headline text-label-lg">${esc(a.nama)}</span><span class="font-body text-label-sm tabular-nums${on || r ? '' : ' text-on-surface-variant'}">${rp(a.saldo)}</span></button>`;
}).join('');
const pilNominal = (kunci, kini, kelas) => `<div class="flex flex-wrap items-center gap-gxs">${NOMINAL.map(n => `<button type="button" data-set="${kunci}" data-v="${n}" aria-pressed="${n === kini}" class="${kelas} rounded-full border ${n === kini ? 'border-secondary bg-secondary-container text-on-secondary-container' : 'border-outline-variant bg-isian hover:border-secondary'} font-headline tabular-nums">${kecil(n)}</button>`).join('')}</div>`;
const JUDUL_BAGIAN = 'font-headline text-title-md text-on-surface';
Halaman.atm = async () => {
  tarifKini = await Data.ambil('tarif.list'); st('cari', { q: '' });
  const s = st('atm', atmBaru()), d = digital(), desk = lebar(); if (!d.some(a => a.id === s.channel)) s.channel = (d.find(a => a.id === 'bri') || d[0] || {}).id || '';
  tarifAtm(s);
  const setor = ['transfer', 'setor'].includes(s.jenis) ? pil('atm.jenis', [['transfer', 'Transfer ke rekening'], ['setor', 'Setor tunai']], s.jenis) : '';
  const labelN = s.jenis === 'ppob' ? 'Harga Modal dari Penyedia (Rp)' : 'Nominal Pokok (Rp)', labelA = s.jenis === 'ppob' ? 'Admin / Selisih Harga' : 'Admin Pelanggan';
  const bukti = `<div class="flex flex-col gap-gxs"><span class="${LBL}">Bukti Transfer (Opsional)</span><label class="min-h-[44px] px-gmd rounded-md border border-dashed border-outline bg-isian text-on-surface-variant flex items-center justify-center gap-gxs font-headline text-label-md hover:border-secondary cursor-pointer min-w-0">${ms('upload_file', 'text-title-md')}<span id="namabukti" class="truncate">JPG / PNG / PDF</span><input id="bukti" type="file" class="sr" accept="image/jpeg,image/png,application/pdf"></label></div>`;
  const lain = `<details data-lain="atm"${s.lain ? ' open' : ''}><summary>${desk ? 'Keterangan' + (milik() ? ' &amp; tanggal' : '') : 'Rincian lain'}</summary><div class="grid ${desk ? 'grid-cols-2' : ''} gap-gmd">${desk ? '' : isian('atm.nama', 'Nama Pelanggan (Opsional)', { atr: 'maxlength="60"' }) + isian('atm.biaya', 'Biaya Bank (Rp)', { rp: 1, uk: 'angka', atr: 'placeholder="0"' }) + bukti}${isian('atm.ket', 'Keterangan', { atr: 'maxlength="200" placeholder="Opsional"' })}${milik() ? isian('atm.tanggal', 'Tanggal', { tipe: 'date', atr: `max="${B.hariIni}" required` }) : ''}</div></details>`;
  if (desk) return meja({
    form: 'atm', cari: ['cari.q', 'Cari transaksi ATM, no tujuan, atau pelanggan...'],
    isi: `${spanduk('atm', 'atm', 'Form Transaksi ATM Mini', 'Pilih jenis, channel digital, dan nominal—biaya admin terisi otomatis dari tarif.', `<div class="text-right shrink-0"><p class="font-body text-label-sm opacity-90">Saldo Kas ATM</p><p class="font-headline text-headline-sm tabular-nums">${rp(saldoAkun('kas-atm'))}</p></div>`)}
<section aria-label="Pilih jenis transaksi ATM" class="${KARTU} p-gmd flex flex-col gap-gsm"><h2 class="${JUDUL_BAGIAN}">1. Jenis Transaksi</h2><div class="grid grid-cols-4 gap-gsm">${tombolJenis(s, 1)}</div>${setor}</section>
<section aria-label="Pilih channel digital" class="${KARTU} p-gmd flex flex-col gap-gsm"><div class="flex items-center justify-between"><h2 class="${JUDUL_BAGIAN}">2. Channel Digital</h2><span class="font-body text-label-md text-on-surface-variant">Menampilkan saldo saat ini</span></div><div class="grid grid-cols-4 gap-gsm">${tombolChannel(s, 1)}</div></section>
<section aria-label="Nominal dan biaya" class="${KARTU} p-gmd flex flex-col gap-gmd"><h2 class="${JUDUL_BAGIAN}">3. Nominal &amp; Biaya</h2><div class="flex flex-col gap-gsm">${isian('atm.nominal', labelN, { rp: 1, uk: 'besar', atr: 'required placeholder="0"' })}${pilNominal('atm.cepat', s.nominal, 'min-h-[44px] px-gmd text-label-lg')}</div>
<div class="grid grid-cols-3 gap-gmd">${isian('atm.admin', labelA + ' (Rp)', { rp: 1, uk: 'angka', atr: 'placeholder="0"', ket: 'Terisi otomatis dari tarif' })}${pilih('atm.cara', 'Cara Bayar Admin', opsi([['tunai', 'Tunai (masuk Kas ATM)'], ['digital', 'Digital (masuk Channel)']], s.cara), 'min-h-[48px]')}${isian('atm.biaya', 'Biaya Bank (Rp)', { rp: 1, uk: 'angka', nol: 1, atr: 'placeholder="0"', ket: 'Mengurangi saldo channel' })}</div>
<div class="grid grid-cols-3 gap-gmd pt-gsm border-t border-outline-variant">${isian('atm.tujuan', 'No Tujuan / Rekening', { mono: 1, atr: 'maxlength="40" placeholder="0341-01-xxxxxx-50-4"' })}${isian('atm.nama', 'Nama Pelanggan', { atr: 'maxlength="60" placeholder="Opsional"' })}${bukti}</div>${lain}</section>`,
    jarak: 'gap-glg', kanan: `<div class="flex items-center justify-between"><h2 class="font-headline text-title-lg text-on-surface">Ringkasan Transaksi</h2>${lencana('ATM Mini', 'biru')}</div><div id="ringkas" class="flex flex-col gap-glg">${ringkasAtm()}</div>`,
    bawah: duaTombol('atm', 'Simpan Transaksi ATM', `<p class="text-center font-body text-label-sm text-on-surface-variant">Siap disimpan ke ${namaDb()}</p>`)
  });
  return hp({
    form: 'atm', kepala: kepalaHp('Transaksi ATM', 'Kas ATM: ' + rp(saldoAkun('kas-atm')), 'atm'),
    isi: `<section aria-label="Jenis transaksi" class="flex flex-col gap-gxs"><h2 class="${JUDUL_BAGIAN}">1. Jenis Transaksi</h2><div class="grid grid-cols-2 gap-gsm">${tombolJenis(s)}</div>${setor}</section>
<section aria-label="Channel digital" class="flex flex-col gap-gxs"><h2 class="${JUDUL_BAGIAN}">2. Channel Digital</h2><div id="gulirch" class="flex gap-gsm overflow-x-auto no-scrollbar pb-1">${tombolChannel(s)}</div></section>
<section aria-label="Nominal dan admin" class="${KARTU} p-gmd flex flex-col gap-gsm">${isian('atm.nominal', labelN, { rp: 1, uk: 'besar', atr: 'required placeholder="0"' })}${pilNominal('atm.cepat', s.nominal, 'min-h-[44px] px-gsm text-label-md')}
<div class="grid grid-cols-2 gap-gsm pt-gxs isian-rapat">${isian('atm.admin', labelA, { rp: 1, uk: 'angka', atr: 'placeholder="0"' })}${pilih('atm.cara', 'Bayar Admin', opsi([['tunai', 'Tunai (Kas)'], ['digital', 'Digital']], s.cara), 'min-h-[48px]')}</div></section>
<section aria-label="Detail opsional" class="${KARTU} p-gmd flex flex-col gap-gsm">${isian('atm.tujuan', 'No Tujuan / Rekening (Opsional)', { mono: 1, atr: 'maxlength="40" placeholder="0341-01-xxxxxx-50-4"' })}${lain}</section>`,
    kaki: `<div id="kakiatm">${kakiAtm()}</div><p class="salah" role="alert"></p><button class="utama atm">Simpan Transaksi ATM</button>`
  });
};
function segarAtm() { if ($('#ringkas')) $('#ringkas').innerHTML = ringkasAtm(); if ($('#kakiatm')) $('#kakiatm').innerHTML = kakiAtm(); }
Ubah.atm = (k, x) => {
  const s = St.atm;
  if (k === 'cepat') { s.nominal = Number(x.dataset.v); s.ubahAdmin = false; return; }
  if (k === 'jenis' || k === 'channel') { s.ubahAdmin = k === 'channel' && s.ubahAdmin; return; }
  if (k === 'admin') s.ubahAdmin = true;
  if (k === 'nominal') { tarifAtm(s); $('#i-atm-admin').value = rib(s.admin); document.querySelectorAll('[data-set="atm.cepat"]').forEach(b => { const on = b.dataset.v === String(s.nominal); b.setAttribute('aria-pressed', on); ['border-secondary', 'bg-secondary-container', 'text-on-secondary-container'].forEach(c => b.classList.toggle(c, on)); ['border-outline-variant', 'bg-isian'].forEach(c => b.classList.toggle(c, !on)); }); }
  segarAtm();
};
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.lain; if (k && St[k]) St[k].lain = e.target.open; }, true);
document.addEventListener('change', e => { if (e.target.id === 'bukti') $('#namabukti').textContent = e.target.files[0] ? e.target.files[0].name : 'JPG / PNG / PDF'; });
const isiAtm = s => ({ id: s.id, tanggal: s.tanggal, jenis: s.jenis, channel: s.channel, nominal: s.nominal, adminPelanggan: s.admin, caraBayarAdmin: s.cara, biayaBank: s.biaya, noTujuan: s.tujuan, namaPelanggan: s.nama, keterangan: s.ket });
Form.atm = async (_, f, cetak) => {
  const s = St.atm, berkas = $('#bukti', f).files[0]; if (!s.nominal) throw new Error('Isi nominal transaksi.');
  const muat = berkas ? await siapkanBerkas(berkas) : null;
  const r = await kirim('atm.simpan', isiAtm(s), `${namaJenis(s.jenis)} ${rp(s.nominal)}`);
  St.atm = atmBaru(s); tampil(true); tersimpan(r, cetak);
  if (muat) r.tunda ? toast('Foto bukti belum terkirim. Unggah lagi setelah transaksi tersimpan.', true) : unggah('atm', s.id, muat);
};
/* Foto dikecilkan di perangkat sebelum dikirim */
async function siapkanBerkas(f) {
  if (!/^(image\/(jpeg|png)|application\/pdf)$/.test(f.type)) throw new Error('Berkas harus JPG, PNG, atau PDF.');
  let b = f, mime = f.type;
  if (mime !== 'application/pdf') {
    const g = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(g.width, g.height)), c = document.createElement('canvas');
    c.width = Math.round(g.width * k); c.height = Math.round(g.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height);
    b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .82)); mime = 'image/jpeg';
  }
  if (b.size > 5 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 5 MB.');
  return { mime, data: await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); }) };
}
async function unggah(t, id, m) { try { await API.panggil('berkas.unggah', { t, id, ...m }); Data.kosongkan(); toast('Berkas terunggah'); } catch (e) { toast('Transaksi tersimpan, tetapi berkas gagal diunggah: ' + e.message, true); } }

/* ---------- Pindah saldo ---------- */
const pindahBaru = () => ({ id: uid(), dari: 'bri', ke: 'kas-atm', nominal: 0, biaya: 0, ket: '', tanggal: B.hariIni });
Halaman.pindah = () => isiPindah(halamanBiasa);
function isiPindah(bungkus) {
  const s = st('pindah', pindahBaru()), modal = milik() ? [['modal-pemilik', 'Modal Pemilik']] : [];
  return bungkus('pindah', 'Pindahkan saldo antar kas dan channel digital.', `<section class="${KARTU} p-gmd flex flex-col gap-gmd"><div class="grid ${lebar() ? 'grid-cols-2' : ''} gap-gmd">${pilih('pindah.dari', 'Dari Akun', opsiSumber(s.dari, modal), 'min-h-[48px]')}${pilih('pindah.ke', 'Ke Akun', opsiSumber(s.ke, modal), 'min-h-[48px]')}</div>${isian('pindah.nominal', 'Nominal (Rp)', { rp: 1, uk: 'besar', atr: 'required placeholder="0"' })}<div class="grid ${lebar() ? 'grid-cols-2' : ''} gap-gmd">${isian('pindah.biaya', 'Biaya Admin (Rp)', { rp: 1, uk: 'angka', atr: 'placeholder="0"', ket: 'Memotong akun asal' })}${milik() ? isian('pindah.tanggal', 'Tanggal', { tipe: 'date', atr: `max="${B.hariIni}" required`, uk: 'angka' }) : ''}</div>${isian('pindah.ket', 'Keterangan', { atr: 'maxlength="200" placeholder="Opsional"' })}</section>`,
    { form: 'pindah', kanan: `<section class="flex flex-col gap-gmd" id="efek">${efekPindah()}</section>`, bawah: `<p class="salah" role="alert"></p><button class="utama atm">Simpan Pindah Saldo</button>` });
}
const kotakDampak = (l, ket = '') => `<h2 class="font-headline text-title-lg text-on-surface">Dampak Saldo Akun</h2><div class="rounded-md bg-isian border border-outline-variant p-gmd flex flex-col gap-gsm">${l.map(([id, d]) => barisUang(esc(namaAkun(id)), tandaUang(d), 'text-title-md ' + warnaUang(d)) + barisUang('Saldo sesudahnya', rp(saldoAkun(id) + d), 'text-label-lg text-on-surface')).join('')}</div>${kurangSaldo(l)}${ket ? `<p class="font-body text-label-sm text-on-surface-variant">${ket}</p>` : ''}`;
function efekPindah() { const s = St.pindah; return kotakDampak([[s.dari, -(s.nominal + s.biaya)], [s.ke, s.nominal]].filter(x => x[0] !== 'modal-pemilik'), s.dari === 'modal-pemilik' || s.ke === 'modal-pemilik' ? 'Modal pemilik tidak dihitung sebagai pendapatan atau biaya.' : ''); }
Ubah.pindah = () => { $('#efek').innerHTML = efekPindah(); };
Form.pindah = async () => {
  const s = St.pindah; if (!s.nominal) throw new Error('Isi nominal.'); if (s.dari === s.ke) throw new Error('Akun asal dan tujuan harus berbeda.');
  const r = await kirim('pindah.simpan', { id: s.id, tanggal: s.tanggal, dari: s.dari, ke: s.ke, nominal: s.nominal, biayaAdmin: s.biaya, keterangan: s.ket }, 'Pindah saldo ' + rp(s.nominal));
  St.pindah = { ...pindahBaru(), dari: s.dari, ke: s.ke }; tampil(true); if (!r.tunda) toast('Pindah saldo tersimpan');
};

/* ---------- Riwayat dan pembatalan ---------- */
const STATUS = { aktif: ['Selesai', 'hijau'], 'diajukan batal': ['Menunggu Batal', 'oranye'], batal: ['Dibatalkan', 'merah'], menunggu: ['Menunggu Pemilik', 'oranye'], ditolak: ['Ditolak', 'merah'] };
const UNIT = { ATM: ['ATM Mini', 'biru', 'atm'], Toko: ['Kasir Toko', 'toko', 'storefront'], Pindah: ['Pindah Saldo', 'netral', 'swap_horiz'], Pengeluaran: ['Pengeluaran', 'netral', 'payments'] };
const ikonTrx = x => x.t === 'cicil' ? 'payments' : x.t === 'bayar' ? 'print' : x.t === 'stok' ? 'inventory_2' : UNIT[x.unit][2];
const status = x => lencana(...STATUS[x.status]);
const nota = x => x.nomor || { atm: 'ATM', pindah: 'PINDAH', keluar: 'BIAYA', stok: 'STOK', jual: 'TK', bayar: 'PS', cicil: 'TK' }[x.t] + '-' + (x.lama ? 'LAMA' : x.id.slice(0, 6).toUpperCase());
const jenisTrx = x => x.t === 'jual' ? x.kategori.split(', ').join(' & ') : x.t === 'bayar' ? 'Pesanan Cetak' : x.t === 'atm' ? x.judul : x.kategori;
const tujuanTrx = x => x.t === 'atm' ? [x.akun, x.tujuan].filter(Boolean).join(' ') : x.t === 'jual' ? (x.item || []).join(', ') || x.judul : ['bayar', 'cicil', 'stok'].includes(x.t) ? x.judul : x.t === 'pindah' ? x.akun.replace(' ke ', ' → ') : x.akun;
const menungguBatal = x => x.status === 'diajukan batal' && x.batal && x.batal.status === 'menunggu';
function ketTrx(x) {
  if (x.status === 'batal' && x.batal) return `<p class="font-body text-label-sm text-error">Disetujui ${esc(x.batal.pemutus)}${x.batal.putus ? ` (${esc(x.batal.putus.slice(11, 16))})` : ''}: ${esc(x.batal.alasan)}</p>`;
  const t = menungguBatal(x) ? 'Alasan: ' + x.batal.alasan : x.t === 'atm' ? [x.pelanggan && 'a.n. ' + x.pelanggan, 'Channel: ' + x.akun].filter(Boolean).join(' • ') : x.t === 'jual' ? [x.pelanggan && 'a.n. ' + x.pelanggan, 'Pembayaran ' + x.info].filter(Boolean).join(' • ') : x.t === 'cicil' ? 'a.n. ' + x.pelanggan + ' • ' + x.info : x.t === 'bayar' ? 'Pemesan: ' + x.pelanggan : x.keterangan || x.info;
  return `<p class="font-body text-label-sm text-on-surface-variant">${esc(t)}</p>`;
}
let riwayatKini = [];
const riwayatAwal = () => ({ unit: 'semua', rentang: milik() ? 'hari' : 'minggu', dari: B.hariIni, sampai: B.hariIni, q: '', akun: '', kategori: '', kasir: '', batas: 50, pilih: '', filter: false });
const rentangRiwayat = s => { const h = B.hariIni; return s.rentang === 'hari' ? [h, h] : s.rentang === 'bulan' ? [h.slice(0, 8) + '01', h] : s.rentang === 'kustom' ? [s.dari, s.sampai] : [geser(h, -6), h]; };
const cocokUnit = (x, u) => u === 'semua' || (u === 'menunggu' ? x.status === 'diajukan batal' : u === 'dibatalkan' ? x.status === 'batal' : x.unit === u);
function saringRiwayat() {
  const s = St.riw, q = s.q.trim().toLowerCase();
  return riwayatKini.filter(x => cocokUnit(x, s.unit) && (!s.akun || x.akun === s.akun) && (!s.kategori || x.kategori.split(', ').includes(s.kategori)) && (!s.kasir || x.kasir === s.kasir)
    && (!q || [x.judul, x.akun, x.info, x.kasir, x.keterangan, x.pelanggan, x.nomor, x.tujuan, (x.item || []).join(' '), x.nominal, x.waktu].join(' ').toLowerCase().includes(q)));
}
const hariTrx = x => St.riw.rentang === 'hari' ? '' : tglPendek(x.tanggal) + (x.waktu ? ' • ' : '');
const kartuTrx = (x, hari = '') => `<button type="button" data-aksi="rinci" data-id="${esc(x.id)}" class="${KARTU} p-gmd flex items-center justify-between gap-gsm text-left w-full"><span class="flex items-center gap-gsm min-w-0"><span class="w-10 h-10 rounded-md ${LENCANA[UNIT[x.unit][1]]} flex items-center justify-center shrink-0">${ms(ikonTrx(x), 'text-title-lg')}</span><span class="min-w-0"><span class="block font-headline text-label-lg text-on-surface${x.status === 'batal' ? ' line-through' : ''}">${esc(x.t === 'atm' ? x.judul + ' ' + x.akun.replace('Bank ', '') : x.judul)}</span><span class="block font-body text-label-sm text-on-surface-variant tabular-nums">${esc(hari + [x.waktu, x.info].filter(Boolean).join(' • '))}</span>${x.status === 'aktif' ? '' : `<span class="block mt-1">${status(x)}</span>`}</span></span><span class="font-headline text-title-md tabular-nums text-on-surface shrink-0">${rp(x.nominal)}</span></button>`;
function isiRiwayat() {
  const s = St.riw, l = saringRiwayat(), p = l.slice(0, s.batas), sisa = l.length - p.length, TD = 'py-gmd px-gmd align-top', TH = 'py-gsm px-gmd font-headline text-label-md text-on-surface-variant';
  if (!l.length) return kosong('Tidak ada transaksi', 'Coba ganti rentang waktu atau filter.');
  const isi = lebar() ? `<section class="${KARTU} overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="border-b border-outline-variant bg-isian">${['Waktu & Nota', 'Unit & Jenis', 'Rincian / Tujuan', 'Kasir', 'Nominal', 'Status'].map(h => `<th class="${TH}${h === 'Nominal' ? ' text-right' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody class="divide-y divide-outline-variant">${p.map(x => { const m = x.status === 'batal', w = m ? 'text-on-surface-variant' : 'text-on-surface', c = m ? ' line-through' : ''; return `<tr data-aksi="rinci" data-id="${esc(x.id)}" tabindex="0" class="${x.id === s.pilih ? 'bg-primary-container/15 dark:bg-primary-container/20 ' : ''}hover:bg-isian transition-colors"><td class="${TD}"><p class="font-mono text-label-md ${w} tabular-nums whitespace-nowrap">#${esc(nota(x))}</p><p class="font-body text-label-sm text-on-surface-variant tabular-nums whitespace-nowrap">${esc(hariTrx(x))}${x.waktu ? esc(x.waktu) + ' WIB' : ''}</p></td>
<td class="${TD}"><span class="inline-flex items-center gap-1 px-gsm py-0.5 rounded-full ${m ? 'bg-surface-container text-on-surface-variant' : LENCANA[UNIT[x.unit][1]]} font-headline text-label-sm whitespace-nowrap">${UNIT[x.unit][0]}</span><p class="font-body ${w} mt-1">${esc(jenisTrx(x))}</p></td>
<td class="${TD}"><p class="font-body text-body-md ${w} font-semibold tabular-nums break-words${c}">${esc(tujuanTrx(x))}</p>${ketTrx(x)}</td><td class="${TD} font-body text-body-md ${w}">${esc(String(x.kasir).split(' ')[0])}</td>
<td class="${TD} text-right"><p class="font-headline ${w} tabular-nums whitespace-nowrap${c}">${rp(x.nominal)}</p><p class="font-body text-label-sm text-on-surface-variant tabular-nums">${m ? 'Saldo dikembalikan' : x.t === 'jual' ? (x.item || []).length + ' item' : esc(x.t === 'atm' ? x.info : '')}</p></td><td class="${TD}">${status(x)}</td></tr>`; }).join('')}</tbody></table></div></section>`
    : `<div class="flex flex-col gap-gsm">${p.map(x => kartuTrx(x, hariTrx(x))).join('')}</div>`;
  return `${isi}<div class="flex items-center justify-between gap-gsm"><span class="font-body text-label-sm text-on-surface-variant">Menampilkan ${p.length} dari ${l.length} transaksi</span>${sisa ? '<button type="button" class="tombol" data-aksi="lagi">Muat lebih banyak</button>' : ''}</div>`;
}
const barisRinci = (l, v, kelas = 'font-body text-on-surface') => v ? `<div class="flex items-start justify-between gap-gmd"><span class="font-body text-on-surface-variant shrink-0">${l}</span><span class="${kelas} text-right break-words min-w-0">${esc(v)}</span></div>` : '';
const waktuPanjang = w => w.length > 10 ? `${tglSedang(w.slice(0, 10))} • ${w.slice(11)} WIB` : tglSedang(w);
function rinciTrx(x) {
  const b = x.batal, jejak = [['Transaksi dicatat oleh', x.kasir, x.lama ? x.tanggal : x.input]];
  if (b) { jejak.push(['Pengajuan batal dikirim oleh', b.oleh, b.waktu]); if (b.status !== 'menunggu') jejak.push([(b.status === 'disetujui' ? 'Pembatalan disetujui' : 'Pembatalan ditolak') + ' oleh', b.pemutus, b.putus || b.waktu]); }
  return `<div class="flex items-center justify-between gap-gsm"><div class="min-w-0"><p class="font-body text-label-sm text-on-surface-variant">DETAIL TRANSAKSI</p><h2 class="font-mono text-title-lg text-on-surface tabular-nums break-words">#${esc(nota(x))}</h2></div>${status(x)}</div>
<div class="rounded-lg bg-isian p-gmd flex flex-col gap-gsm border border-outline-variant">${barisRinci('Unit &amp; Jenis', UNIT[x.unit][0] + ' • ' + jenisTrx(x), 'font-headline text-label-md text-on-surface')}${barisRinci(x.t === 'atm' ? 'Channel Sumber' : 'Akun', x.akun)}${barisRinci('Tujuan / Item', x.t === 'atm' ? x.tujuan : (x.item || []).join(', ') || (x.t === 'bayar' || x.t === 'cicil' ? x.judul : ''), 'font-mono text-label-md text-on-surface tabular-nums')}${barisRinci('Pelanggan', x.pelanggan)}${barisRinci('Kasir Bertugas', x.kasir)}${barisRinci('Rincian', x.info)}${barisRinci('Keterangan', x.keterangan)}${x.laba == null ? '' : barisRinci('Laba', rp(x.laba), 'font-headline text-label-md ' + (x.laba < 0 ? 'text-error' : 'text-success'))}
<div class="pt-gsm border-t border-outline-variant flex items-center justify-between"><span class="font-headline text-label-lg text-on-surface">Total Nominal</span><span class="font-headline text-title-lg text-primary tabular-nums">${rp(x.nominal)}</span></div></div>
${b ? `<div class="rounded-lg bg-warning-container/60 dark:bg-warning-container/40 border border-warning/30 p-gmd flex flex-col gap-gxs"><div class="flex items-center gap-gxs text-on-warning-container">${ms('info', 'text-title-md')}<p class="font-headline text-label-lg">Alasan Pengajuan Pembatalan</p></div><p class="font-body text-on-warning-container break-words">“${esc(b.alasan)}”</p><p class="font-body text-label-sm text-on-warning-container/80 tabular-nums">Diajukan oleh ${esc(b.oleh)} • ${esc(b.waktu.slice(11, 16))} WIB</p></div>` : ''}
<div class="flex flex-col gap-gsm"><p class="font-headline text-label-lg text-on-surface">Jejak Audit</p><div class="flex flex-col gap-gsm pl-gsm border-l-2 border-outline-variant">${jejak.map(([a, n, w]) => `<div><p class="font-body text-label-sm text-on-surface">${a} <span class="font-semibold">${esc(n)}</span></p><p class="font-mono text-label-sm text-on-surface-variant tabular-nums">${esc(waktuPanjang(String(w)))}</p></div>`).join('')}</div></div>`;
}
const TOMBOL_KECIL = 'w-full min-h-[44px] px-gmd rounded-md font-headline text-label-md flex items-center justify-center gap-gxs transition-colors';
function aksiTrx(x) {
  const id = x.batal && esc(x.batal.id);
  return `${milik() && menungguBatal(x) ? `<button type="button" data-aksi="putusbatal" data-id="${id}" data-setuju="1" class="w-full min-h-[56px] px-gmd rounded-md bg-error text-on-error font-headline text-label-lg flex items-center justify-center gap-gsm hover:opacity-95">${ms('check_circle', 'text-title-lg')}<span>Setujui Pembatalan</span></button><button type="button" data-aksi="putusbatal" data-id="${id}" class="${TOMBOL_KECIL} border border-outline-variant text-on-surface hover:bg-surface-container">Tolak (Transaksi Tetap Sah)</button>` : tombolUbahTrx(x) + tombolBatal(x.t, x)}
${/^https:\/\//.test(x.bukti || '') ? `<a class="${TOMBOL_KECIL} border border-outline-variant text-on-surface" href="${esc(x.bukti)}" target="_blank" rel="noopener">${ms('image', 'text-title-md')}Lihat Bukti Transfer</a>` : ''}${x.t === 'keluar' && x.adaBukti ? `<button type="button" data-aksi="lihatbukti" data-id="${esc(x.id)}" class="${TOMBOL_KECIL} border border-outline-variant text-on-surface">${ms('image', 'text-title-md')}Lihat Foto Bukti</button>` : ''}${x.t === 'keluar' && x.status === 'menunggu' && milik() ? `<button type="button" data-aksi="tinjaukeluar" data-id="${esc(x.id)}" class="${TOMBOL_KECIL} bg-surface-container text-on-surface">${ms('task_alt', 'text-title-md')}Tinjau Pengeluaran</button>` : ''}${!x.lama && ['atm', 'jual', 'bayar', 'cicil'].includes(x.t) ? `<button type="button" data-aksi="cetakulang" data-t="${x.t}" data-id="${esc(x.id)}" class="${TOMBOL_KECIL} bg-surface-container text-on-surface hover:opacity-90">${ms('receipt', 'text-title-md')}<span>Cetak Ulang Struk ${Cetak.kertas}mm</span></button>` : ''}`;
}
Halaman.riwayat = async () => {
  const s = st('riw', riwayatAwal()), [dari, sampai] = rentangRiwayat(s), desk = lebar();
  const [r, brd] = await Promise.all([Data.ambil('riwayat.list', { dari, sampai }), Data.ambil('beranda.data')]); riwayatKini = r.daftar;
  const n = u => riwayatKini.filter(x => cocokUnit(x, u)).length, unik = k => [...new Set(riwayatKini.flatMap(x => k === 'kategori' ? x.kategori.split(', ') : x[k]))].filter(Boolean).sort().map(v => [v, v]);
  if (s.unit === 'menunggu' && !n('menunggu')) s.unit = 'semua'; // antrean sudah habis
  const antre = milik() ? brd.batal.length : n('menunggu'), h = B.hariIni;
  const rentang = `<select data-isi="riw.rentang" aria-label="Rentang waktu" class="min-h-[44px] px-gmd rounded-md bg-kartu border border-outline-variant font-headline text-label-md text-on-surface">${opsi([['hari', 'Hari Ini • ' + tglSedang(h)], ['minggu', '7 Hari Terakhir']].concat(milik() ? [['bulan', 'Bulan ' + tglFmt(h, { month: 'long', year: 'numeric' })], ['kustom', 'Pilih Tanggal']] : []), s.rentang)}</select>`;
  const saring = s.filter || s.rentang === 'kustom' ? `<section class="${KARTU} p-gmd grid ${desk ? 'grid-cols-3' : 'grid-cols-2'} gap-gsm">${s.rentang === 'kustom' ? isian('riw.dari', 'Dari', { tipe: 'date' }) + isian('riw.sampai', 'Sampai', { tipe: 'date', atr: `max="${h}"` }) : ''}${s.filter ? [['akun', 'Akun', 'Semua akun'], ['kategori', 'Kategori', 'Semua kategori'], ['kasir', 'Kasir', 'Semua kasir']].map(([k, l, a]) => pilih('riw.' + k, l, opsi([['', a]].concat(unik(k)), s[k]))).join('') : ''}${milik() && s.filter ? `<div class="flex items-end gap-gsm"><button type="button" class="tombol flex-1" data-aksi="excelriwayat">${ms('table_view', 'text-title-md')}Excel</button><button type="button" class="tombol flex-1" data-aksi="pdfriwayat">${ms('picture_as_pdf', 'text-title-md')}PDF</button></div>` : ''}</section>` : '';
  const tombolFilter = `<button type="button" data-aksi="filterriwayat" aria-expanded="${s.filter}" aria-label="Filter${milik() ? ' dan unduh' : ''}" class="${TOMBOL_BULAT} bg-kartu border border-outline-variant text-on-surface hover:bg-surface-container">${ms('filter_list', 'text-title-lg')}</button>`;
  const pilUnit = pil('riw.unit', [['semua', `Semua (${n('semua')})`], ['ATM', `ATM Mini (${n('ATM')})`], ['Toko', `Kasir Toko (${n('Toko')})`], ['menunggu', `Menunggu Batal (${n('menunggu')})`], ['dibatalkan', `Dibatalkan (${n('dibatalkan')})`], ...['Pindah', 'Pengeluaran'].filter(u => n(u) || s.unit === u).map(u => [u, `${UNIT[u][0]} (${n(u)})`])], s.unit, desk ? 'gap-gsm' : '');
  const spandukBatal = antre ? `<div class="rounded-lg bg-warning-container text-on-warning-container p-gmd flex ${desk ? 'items-center' : 'flex-col'} justify-between gap-gmd"><div class="flex items-center gap-gmd"><div class="w-11 h-11 rounded-md bg-tujuan flex items-center justify-center text-warning shrink-0">${ms('pending_actions', 'text-title-lg', 1)}</div><div><p class="font-headline">${antre} Pengajuan Pembatalan Menunggu Persetujuan Pemilik</p><p class="font-body opacity-90">${milik() ? `Kasir tidak dapat menghapus transaksi secara langsung. Tinjau alasan dan setujui atau tolak${desk ? ' di panel kanan' : ''}.` : 'Saldo berubah setelah Pemilik menyetujui.'}</p></div></div><button type="button" data-aksi="antrean" class="min-h-[44px] px-gmd rounded-md bg-tujuan text-on-surface font-headline text-label-md shrink-0 hover:opacity-90">Lihat Antrean</button></div>` : '';
  if (!desk) return hp({ kepala: judulHp('Riwayat', `<p class="font-body text-label-md text-on-surface-variant">${milik() ? esc(tglSedang(h)) : '7 hari terakhir'}</p>`, tombolFilter), atas: '', isi: `${spandukBatal}${kotakCari('riw.q', 'Cari no nota, no rekening, atau kasir...')}${rentang}${saring}${pilUnit}<div id="hasil" class="flex flex-col gap-gmd">${isiRiwayat()}</div>` });
  const l = saringRiwayat(), x = l.find(y => y.id === s.pilih) || l.find(menungguBatal) || l[0]; s.pilih = x ? x.id : '';
  return meja({
    cari: ['riw.q', 'Cari no nota, no rekening, atau kasir...'],
    isi: `${judulMeja('Riwayat Transaksi & Pembatalan', milik() ? 'Pilih transaksi, lalu tekan Edit atau Hapus di panel kanan. Setiap perubahan tercatat di log.' : 'Semua transaksi dan pembatalan, lengkap dengan siapa, kapan, dan alasannya.', rentang + tombolFilter)}${spandukBatal}${pilUnit}${saring}<div id="hasil" class="flex flex-col gap-gmd">${isiRiwayat()}</div>`,
    kanan: x ? rinciTrx(x) : '<h2 class="font-headline text-title-lg">Detail Transaksi</h2><p class="redup">Pilih transaksi di tabel untuk melihat rinciannya.</p>',
    bawah: x ? `<div class="flex flex-col gap-gsm pt-gmd border-t border-outline-variant">${aksiTrx(x)}</div>` : ''
  });
};
Ubah.riw = k => {
  const s = St.riw; s.batas = 50;
  if (['rentang', 'dari', 'sampai'].includes(k)) { if (/^\d{4}-\d\d-\d\d$/.test(s.dari) && /^\d{4}-\d\d-\d\d$/.test(s.sampai) && s.dari <= s.sampai) tampil(true); } else if ($('#hasil')) $('#hasil').innerHTML = isiRiwayat();
};
Aksi.lagi = () => { St.riw.batas += 50; $('#hasil').innerHTML = isiRiwayat(); };
Aksi.filterriwayat = () => { St.riw.filter = !St.riw.filter; tampil(true); };
/* Transaksi yang diajukan batal bisa lebih lama dari rentang yang sedang dibuka */
async function bukaAntrean(id) {
  const s = St.riw = { ...riwayatAwal(), unit: 'menunggu', rentang: 'minggu', pilih: id || '' };
  if (milik()) { const l = (await Data.ambil('beranda.data')).batal, awal = l.map(x => x.tanggal || x.waktu.slice(0, 10)).sort()[0]; if (awal && awal < geser(B.hariIni, -6)) Object.assign(s, { rentang: 'kustom', dari: awal }); }
  if (location.hash === '#/riwayat') await tampil(); else location.hash = '#/riwayat';
}
Aksi.antrean = () => bukaAntrean();
Aksi.rinci = b => {
  const x = riwayatKini.find(r => r.id === b.dataset.id); if (!x) return;
  if (lebar() && document.body.dataset.hal === 'riwayat') { St.riw.pilih = x.id; return tampil(true); }
  dialog(`${rinciTrx(x)}<div class="flex flex-col gap-gsm pt-gmd border-t border-outline-variant">${aksiTrx(x)}<button type="button" class="tombol" data-aksi="tutupdialog">Tutup</button></div>`);
};
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-aksi]')) e.target.click(); });

/* ---------- Pengaturan: daftar di tengah, editor di panel kanan (di HP: dialog) ---------- */
const inp = (n, l, v, a = '') => `<label for="d-${n}">${l}</label><input id="d-${n}" name="${n}" value="${esc(v ?? '')}" ${a} autocomplete="off">`;
const inpRp = (n, l, v, a = '') => inp(n, l, rib(v), 'data-rp inputmode="numeric" placeholder="0" ' + a);
const pilAktif = v => `<label for="d-aktif">Status</label><select id="d-aktif" name="aktif">${opsi([['ya', 'Aktif'], ['tidak', 'Nonaktif']], v)}</select>`;
const kakiDialog = `<p class="salah" role="alert"></p><button class="utama">Simpan</button><button type="button" class="tombol" data-aksi="tutupdialog">Batal</button>`;
const SIMPAN = () => `<p class="salah" role="alert"></p><button class="utama">${ms('save', 'text-title-lg')}<span>Simpan Perubahan</span></button><p class="font-body text-label-sm text-center text-on-surface-variant">Perubahan langsung tercatat di ${namaDb()}.</p>`;
const judulEditor = (atas, judul) => `<div><p class="font-body text-label-sm text-on-surface-variant">${atas}</p><h2 class="font-headline text-title-lg text-on-surface">${esc(judul)}</h2></div>`;
/* Editor: {form, isi, bawah}. Satu isi dipakai untuk panel kanan dan dialog. */
const Editor = {};
function bukaEditor(jenis, id, kode = '') {
  if (jenis === 'produk') St.atur.kodeBaru = kode;
  St.atur[jenis] = id || 'baru';
  if (lebar()) return tampil(true);
  const e = Editor[jenis](id || 'baru'); dialog(`<form data-form="${e.form}"><div class="flex flex-col gap-gmd">${e.isi}</div><div class="flex flex-col gap-gsm pt-gmd border-t border-outline-variant">${SIMPAN()}${e.bawah || ''}<button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></div></form>`);
  if (e.siap) e.siap($('dialog[open]'));
}
Aksi.editor = b => bukaEditor(b.dataset.jenis, b.dataset.id);
const terpilih = (jenis, l) => { const s = St.atur; if (s[jenis] !== 'baru' && !l.some(x => x.id === s[jenis])) s[jenis] = l.length ? l[0].id : 'baru'; return s[jenis]; };
let aturKini = {};
Halaman.pengaturan = async () => {
  const s = st('atur', { tab: 'akun' }), desk = lebar(), [akun, produk, orang, tarif] = await Promise.all(['akun.list', 'produk.list', 'pengguna.list', 'tarif.list'].map(a => Data.ambil(a)));
  aturKini = { akun, produk, orang, tarif }; daftarKini = produk.slice().sort((a, b) => a.nama.localeCompare(b.nama));
  const t = await Atur[s.tab](), tambah = { akun: 'Tambah Baru', produk: 'Tambah Baru', pengguna: 'Tambah Baru', tarif: 'Tambah Baru', target: 'Catat Pengeluaran' }[s.tab];
  const tombol = tambah ? `<button type="button" data-aksi="tambahatur" class="min-h-[44px] px-gmd rounded-md bg-primary text-on-primary font-headline text-label-md inline-flex items-center gap-gxs shrink-0 hover:opacity-95">${ms('add', 'text-title-md')}<span>${tambah}</span></button>` : '';
  const tab = pil('atur.tab', [['akun', `Channel ATM (${akun.length})`], ['produk', `Produk (${produk.length})`], ['stok', `Stok (${produk.filter(p => p.tipe !== 'jasa' && p.aktif === 'ya').length})`], ['target', 'Target & Pengeluaran'], ['pengguna', `Pengguna & PIN (${orang.length})`], ['tarif', 'Tarif Admin'], ['toko', 'Identitas Toko'], ['struk', 'Cetak Struk'], ['lama', 'Data Lama']], s.tab, desk ? 'gap-gsm' : '');
  if (!desk) return hp({ kepala: judulHp('Pengaturan', '', tombol), atas: '', isi: tab + t.isi });
  const e = t.editor ? Editor[t.editor](St.atur[t.editor]) : t; if (e.siap) setTimeout(() => e.siap($('.kanan')));
  return meja({ cari: s.tab === 'stok' ? [''] : ['atur.q', 'Cari channel ATM, produk ATK, atau pengguna...'], isi: `<div class="flex flex-col gap-gmd">${judulMeja('Pengaturan Toko & Channel', 'Kelola daftar channel ATM, harga & stok produk toko, target harian, serta hak akses kasir.', tombol)}${tab}</div>${t.isi}`, formKanan: e.form, jarak: 'gap-gmd', kanan: t.editor || t.kanan ? e.isi || t.kanan : '', bawah: e.form ? `<div class="flex flex-col gap-gsm pt-gmd border-t border-outline-variant">${SIMPAN()}${e.bawah || ''}</div>` : '' });
};
Aksi.tambahatur = () => { const t = St.atur.tab; if (t === 'target') location.hash = '#/keluar'; else bukaEditor(t === 'pengguna' ? 'orang' : t); };
Ubah.atur = async k => {
  if (/^prd/.test(k)) return tampil(true); // saringan produk
  if (k !== 'q') { St.atur.q = ''; return; }
  const q = St.atur.q.trim().toLowerCase(), t = St.atur.tab, ada = l => l.some(x => cocokCari(x.nama + ' ' + (x.email || '') + ' ' + (x.kategori || '') + ' ' + (x.barcode || ''), q));
  if (q && ['akun', 'produk', 'pengguna'].includes(t) && !ada(aturKini[t === 'pengguna' ? 'orang' : t])) { const lain = [['akun', 'akun'], ['produk', 'produk'], ['pengguna', 'orang']].find(x => ada(aturKini[x[1]])); if (lain) { St.atur.tab = lain[0]; await tampil(true); const c = $('[data-isi="atur.q"]'); if (c) { c.focus(); c.setSelectionRange(99, 99); } return; } }
  const h = $('#daftaratur'); if (h) h.innerHTML = (await Atur[St.atur.tab]()).daftar;
};
const cariAtur = l => { const q = (St.atur.q || '').trim(); return q ? l.filter(x => cocokCari(x.nama + ' ' + (x.email || '') + ' ' + (x.kategori || '') + ' ' + (x.barcode || ''), q)) : l; };
const KISI2 = () => lebar() ? 'grid grid-cols-2 gap-gmd' : 'flex flex-col gap-gsm';
const wadahDaftar = d => ({ daftar: d, isi: `<section id="daftaratur" class="${KISI2()}">${d}</section>` });
const TANDA_AKTIF = v => `<span class="px-gsm py-0.5 rounded-full ${v ? 'bg-success-container text-on-success-container' : 'bg-surface-container text-on-surface-variant'} font-headline text-label-sm shrink-0">${v ? 'Aktif' : 'Nonaktif'}</span>`;
const kartuEditor = (jenis, id, isi) => `<button type="button" data-aksi="editor" data-jenis="${jenis}" data-id="${esc(id)}" class="text-left rounded-lg bg-kartu ${lebar() && St.atur[jenis] === id ? 'border-2 border-primary' : 'border border-outline-variant'} p-gmd flex flex-col gap-gsm hover:border-primary transition-colors w-full">${isi}</button>`;
const singkatan = n => { if (/mandiri/i.test(n)) return 'MDR'; const k = n.replace(/^Bank /, '').split(' ')[0]; return esc((k.length <= 4 ? k : k.slice(0, 3)).toUpperCase()); };

Atur.akun = async () => {
  const g = a => a.tipe === 'kas' ? 1 : golongan(a)[1] === 'PPOB' ? 3 : 2, urut = aturKini.akun.slice().sort((a, b) => g(a) - g(b)), i = urut.findIndex(a => golongan(a)[1] === 'Bank');
  if (i > 0) urut.unshift(urut.splice(i, 1)[0]); terpilih('akun', urut);
  const d = cariAtur(urut).map(a => {
    const [ikon, jenis] = golongan(a), kas = a.tipe === 'kas', bank = jenis === 'Bank';
    return kartuEditor('akun', a.id, `<span class="flex items-start justify-between gap-gsm w-full"><span class="flex items-center gap-gsm min-w-0"><span class="w-11 h-11 rounded-md ${kas ? LENCANA.hijau : jenis === 'PPOB' ? LENCANA.oranye : bank ? LENCANA.biru : LENCANA.ungu} flex items-center justify-center shrink-0 font-headline ${bank && a.nama.replace(/^Bank /, '').split(' ')[0].length !== 4 ? '' : 'text-label-md'}">${kas ? ms('payments', 'text-title-lg') : jenis === 'PPOB' ? ms(ikon, 'text-title-lg') : singkatan(a.nama)}</span><span class="min-w-0"><span class="block font-headline text-title-md text-on-surface">${esc(a.nama)}${kas ? ' (Tunai)' : ''}</span><span class="block font-body text-label-sm text-on-surface-variant">${kas ? 'Tunai Fisik • Pusat Tutup Kasir' : `${jenis === 'PPOB' ? 'Pulsa, Token, Tagihan' : jenis} • Admin default <span class="tabular-nums">${rp(a.adminDefault || 0)}</span>`}</span></span></span>${TANDA_AKTIF(a.aktif === 'ya')}</span>
<span class="flex items-end justify-between pt-gxs border-t border-outline-variant w-full"><span><span class="block font-body text-label-sm text-on-surface-variant">Saldo Terhitung</span><span class="block font-headline text-title-lg ${kas ? 'text-on-surface' : 'text-secondary'} tabular-nums">${rp(a.saldoSaatIni || 0)}</span></span><span class="font-headline text-label-md text-primary">Edit →</span></span>`);
  }).join(''), w = wadahDaftar(d);
  return { daftar: d, editor: 'akun', isi: w.isi + `<section class="${KARTU} p-gmd flex items-center justify-between gap-gmd"><div><h3 class="font-headline text-title-md">Cocokkan Saldo &amp; Stok</h3><p class="font-body text-label-sm text-on-surface-variant">Hitung ulang dari buku mutasi bila angkanya diragukan.</p></div><button type="button" class="tombol shrink-0" data-aksi="hitungulang">${ik('sync')}Periksa</button></section>` };
};
const LBL_E = 'font-headline text-label-md text-on-surface';
const isiE = (n, l, v, a = '', uang) => `<label class="isian flex flex-col gap-gxs"><span class="${LBL_E}">${l}</span><input name="${n}" value="${esc(uang ? rib(v) || '0' : v ?? '')}" ${uang ? 'data-rp inputmode="numeric" placeholder="0"' : ''} ${a} autocomplete="off" class="${uang ? 'font-headline text-title-md tabular-nums' : ''}"></label>`;
Editor.akun = id => {
  const a = aturKini.akun.find(x => x.id === id) || { nama: '', aktif: 'ya', tipe: 'digital' }, kas = a.tipe === 'kas';
  return {
    form: 'akun', isi: `${judulEditor('EDITOR CHANNEL ATM', a.id ? a.nama : 'Channel Baru')}<input type="hidden" name="id" value="${esc(a.id || '')}">${isiE('nama', 'Nama Channel', a.nama, 'required maxlength="60"')}${isiE('saldo', a.id ? 'Penyesuaian Saldo Awal / Koreksi' : 'Saldo Awal', a.saldoSaatIni || 0, '', 1)}${kas ? '' : isiE('adminDefault', 'Biaya Admin Default', a.adminDefault || 0, '', 1)}${isiE('saldoMinimum', 'Peringatkan Bila Saldo di Bawah', a.saldoMinimum || 0, '', 1)}
${kas || !a.id ? '' : `<label class="isian rounded-lg bg-isian border border-outline-variant p-gmd flex items-center justify-between"><span><span class="block font-headline text-label-lg text-on-surface">Status Channel</span><span class="block font-body text-label-sm text-on-surface-variant">Tampilkan di form kasir</span></span><input type="checkbox" name="aktif" value="ya"${a.aktif === 'ya' ? ' checked' : ''} aria-label="Status channel aktif"></label>`}`
  };
};
Form.akun = async (d, f) => {
  const a = aturKini.akun.find(x => x.id === d.id), saldo = ang(d.saldo);
  const r = setelahSimpan(await API.panggil('akun.simpan', { id: d.id, nama: d.nama, aktif: !a || a.tipe === 'kas' ? 'ya' : d.aktif || 'tidak', saldoAwal: a ? (Number(a.saldoAwal) || 0) + saldo - (Number(a.saldoSaatIni) || 0) : saldo, saldoMinimum: ang(d.saldoMinimum), adminDefault: ang(d.adminDefault) }));
  if (!a) St.atur.akun = (r.daftar.find(x => x.nama === d.nama.trim()) || {}).id;
  tutupForm(f); Data.isi('akun.list', undefined, r.daftar); tampil(true); toast('Channel tersimpan');
};
Aksi.hitungulang = async () => { const r = setelahSimpan(await API.panggil('data.hitungUlang')); tampil(true); dialog(`<h2>${r.perbaikan.length ? r.perbaikan.length + ' angka diperbaiki' : 'Semua cocok'}</h2>${r.perbaikan.map(x => `<p>${esc(x)}</p>`).join('')}<button class="utama" data-aksi="tutupdialog">Selesai</button>`); };

Atur.tarif = async () => {
  const l = aturKini.tarif.slice().sort((a, b) => JENIS.findIndex(j => j[0] === a.jenis) - JENIS.findIndex(j => j[0] === b.jenis) || a.nominalMin - b.nominalMin); terpilih('tarif', l);
  return { editor: 'tarif', isi: `<p class="catatan">Tarif awal hanya contoh. Sesuaikan dengan tarif toko Anda. Nominal di luar tarif memakai admin default channel.</p>` + wadahDaftar(l.map(t => { const j = JENIS.find(x => x[0] === t.jenis); return kartuEditor('tarif', t.id, `<span class="flex items-center justify-between gap-gsm w-full"><span class="flex items-center gap-gsm min-w-0"><span class="w-11 h-11 rounded-md ${LENCANA.biru} flex items-center justify-center shrink-0">${ms(j[2], 'text-title-lg')}</span><span class="min-w-0"><span class="block font-headline text-title-md text-on-surface">${j[1]}</span><span class="block font-body text-label-sm text-on-surface-variant tabular-nums">${rp(t.nominalMin)} – ${rp(t.nominalMaks)}</span></span></span>${t.aktif === 'ya' ? `<span class="font-headline text-title-lg text-secondary tabular-nums">${rp(t.biayaPelanggan)}</span>` : TANDA_AKTIF(false)}</span>`); }).join('')).isi };
};
Editor.tarif = id => { const t = aturKini.tarif.find(x => x.id === id) || {}; return { form: 'tarif', isi: `${judulEditor('EDITOR TARIF ADMIN', t.id ? namaJenis(t.jenis) : 'Tarif Baru')}<div class="panel-form"><input type="hidden" name="id" value="${esc(t.id || '')}"><label for="d-jenis">Jenis Transaksi</label><select id="d-jenis" name="jenis">${opsi(JENIS.map(j => [j[0], j[1]]), t.jenis)}</select>${inpRp('nominalMin', 'Dari Nominal', t.nominalMin || 1, 'required')}${inpRp('nominalMaks', 'Sampai Nominal', t.nominalMaks, 'required')}${inpRp('biayaPelanggan', 'Biaya Admin Pelanggan', t.biayaPelanggan)}${t.id ? pilAktif(t.aktif) : ''}</div>` }; };
Form.tarif = async (d, f) => {
  const r = await API.panggil('tarif.simpan', { ...d, nominalMin: ang(d.nominalMin), nominalMaks: ang(d.nominalMaks), biayaPelanggan: ang(d.biayaPelanggan) });
  Data.kosongkan(); Data.isi('tarif.list', undefined, r.daftar); tutupForm(f); tampil(true); toast('Tarif tersimpan');
};

Atur.pengguna = async () => {
  terpilih('orang', aturKini.orang);
  const d = cariAtur(aturKini.orang).map(x => `<div class="rounded-lg bg-kartu ${lebar() && St.atur.orang === x.id ? 'border-2 border-primary' : 'border border-outline-variant'} ${lebar() ? 'p-glg' : 'p-gmd'} flex items-center justify-between gap-gmd${x.status === 'aktif' ? '' : ' mati'}"><button type="button" data-aksi="editor" data-jenis="orang" data-id="${esc(x.id)}" class="flex items-center gap-gmd min-w-0 text-left">${foto(x.nama, 'w-12 h-12')}<span class="min-w-0"><span class="block font-headline text-title-md">${esc(x.nama)}</span><span class="block font-body text-label-sm text-on-surface-variant break-words">${esc(x.email)} • ${x.peran === 'Pemilik' ? 'Pemilik (Akses Penuh)' : 'Kasir (Tanpa Laba)'}${x.status === 'aktif' ? '' : ' • Nonaktif'}</span></span></button>${x.id === B.me.id ? '<a href="#/pin" class="min-h-[44px] px-gmd rounded-md border border-outline-variant font-headline text-label-md flex items-center shrink-0">Ubah PIN</a>' : `<button type="button" data-aksi="resetpin" data-id="${esc(x.id)}" data-nama="${esc(x.nama)}" class="min-h-[44px] px-gmd rounded-md border border-outline-variant font-headline text-label-md shrink-0">Reset PIN</button>`}</div>`).join('');
  return { ...wadahDaftar(d), editor: 'orang' };
};
Editor.orang = id => { const x = aturKini.orang.find(y => y.id === id); return { form: 'orang', isi: `${judulEditor('EDITOR PENGGUNA', x ? x.nama : 'Pengguna Baru')}<div class="panel-form">${formOrang(x)}</div>` }; };

/* ---------- Printer: cara cetak disimpan per perangkat; logo dan lebar kertas berlaku untuk semua ---------- */
const strukContoh = () => ({ toko: { nama: B.toko.nama, alamat: strukContoh.alamat || '', telepon: strukContoh.telepon || '', kaki: strukContoh.kaki || '' }, nomor: 'CONTOH-001', waktu: B.hariIni + ' 09:30', kasir: B.me.nama, judul: 'CONTOH STRUK', baris: [['Foto copy A4'], ['  10 x Rp500', 'Rp5.000'], ['Pulpen hitam'], ['  2 x Rp3.000', 'Rp6.000']], total: ['TOTAL', 'Rp11.000'], sesudah: [['Tunai', 'Rp20.000'], ['Kembali', 'Rp9.000']] });
const KET_CETAK = { browser: 'Struk dicetak lewat printer yang sudah terpasang di komputer atau HP ini.', rawbt: 'Untuk Android. Pasang aplikasi RawBT dari Play Store, lalu pilih printernya di sana. Pakai ini bila printer tidak muncul di pilihan Bluetooth.', bluetooth: 'Untuk Chrome atau Edge di Android dan komputer. Nyalakan printer, lalu tekan Cari Printer Terdekat.', tanpa: 'Struk hanya tampil di layar. Tombol cetak memakai dialog browser.' };
const bagianPrinter = () => `<section class="${KARTU} ${lebar() ? 'p-glg' : 'p-gmd'} flex flex-col gap-gmd"><div><h3 class="font-headline text-title-md text-on-surface">Printer di Perangkat Ini</h3><p class="font-body text-label-md text-on-surface-variant">Diatur sendiri-sendiri di tiap HP atau komputer kasir.</p></div>${pilAksi('modecetak', Cetak.MODE, Cetak.mode)}<p class="redup">${KET_CETAK[Cetak.mode]}</p>
${Cetak.mode === 'bluetooth' ? `<div class="rounded-md bg-isian p-gmd flex items-center justify-between gap-gsm"><span class="min-w-0"><span class="block font-body text-label-md text-on-surface-variant">Printer</span><span class="block font-headline text-title-md break-words">${esc(Cetak.namaPrinter || 'Belum dipilih')}</span></span>${Cetak.kanal ? lencana('Tersambung', 'hijau') : lencana('Belum tersambung', 'netral')}</div><button type="button" class="tombol" data-aksi="sambung">${ms('search', 'text-title-md')}Cari Printer Terdekat</button>` : ''}<button type="button" class="tombol" data-aksi="tescetak">${ms('print', 'text-title-md')}Tes Cetak</button></section>`;
Atur.struk = async () => {
  const a = await Data.ambil('atur.ambil'); Object.assign(strukContoh, { alamat: a.ALAMAT_TOKO, telepon: a.TELEPON_TOKO, kaki: a.KAKI_STRUK });
  return { isi: `<section class="${lebar() ? 'grid grid-cols-2 gap-gmd items-start' : 'flex flex-col gap-gmd'}"><div class="flex flex-col gap-gmd">${bagianPrinter()}<form data-form="aturstruk" class="${KARTU} ${lebar() ? 'p-glg' : 'p-gmd'} flex flex-col gap-gmd"><div><h3 class="font-headline text-title-md text-on-surface">Logo dan Kertas</h3><p class="font-body text-label-md text-on-surface-variant">Berlaku untuk semua kasir. Logo dicetak hitam putih, jadi pilih gambar yang tegas dan berlatar putih.</p></div>${kotakGambar('LOGO_STRUK', 'logo', a.LOGO_STRUK, a.LOGO_STRUK ? 'Ganti Logo' : 'Unggah Logo')}<label class="isian flex flex-col gap-gxs"><span class="${LBL}">Lebar Kertas</span><select name="KERTAS_STRUK">${opsi([['58', '58 mm (printer kecil)'], ['80', '80 mm (printer besar)']], String(a.KERTAS_STRUK || '58'))}</select></label><p class="salah" role="alert"></p><button class="utama">${ms('save', 'text-title-lg')}Simpan Pengaturan Struk</button></form></div>
<div class="flex flex-col gap-gsm"><h3 class="font-headline text-title-md text-on-surface">Contoh Struk ${Cetak.kertas} mm</h3>${Cetak.html(strukContoh())}<p class="font-body text-label-sm text-on-surface-variant">Nama, alamat, telepon, dan teks bawah diubah di tab Identitas Toko.</p></div></section>` };
};
Form.aturstruk = d => simpanAtur({ KERTAS_STRUK: d.KERTAS_STRUK, ...(d.LOGO_STRUK ? { LOGO_STRUK: d.LOGO_STRUK === 'hapus' ? '' : d.LOGO_STRUK } : {}) }, 'Pengaturan struk tersimpan');
const profilLama = Halaman.profil;
Halaman.profil = () => profilLama().replace('<!--printer-->', bagianPrinter);
Aksi.modecetak = b => { localStorage.bja_cetak = b.dataset.v; tampil(true); };
Aksi.sambung = async () => { const n = await Cetak.sambung(true); toast('Tersambung ke ' + n); tampil(true); };
Aksi.tescetak = async () => { await Cetak.jalan(strukContoh()); if (Cetak.mode === 'bluetooth') { toast('Contoh struk terkirim ke printer'); tampil(true); } };
