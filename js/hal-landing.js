/* TOKO BJA - Akun CV: mengatur landing page. Isinya tidak mengikuti data kasir; hanya kontak dan logo dari Profil CV. */
'use strict';
const kartuLanding = (judul, ket, isi) => `<section class="${KARTU} p-glg flex flex-col gap-gmd"><div><h2 class="font-headline text-title-lg text-on-surface">${judul}</h2>${ket ? `<p class="font-body text-label-md text-on-surface-variant">${ket}</p>` : ''}</div>${isi}</section>`;
const saklarLanding = (n, nyala, judul, ket) => `<label class="isian rounded-lg bg-isian border border-outline-variant p-gmd flex items-center justify-between gap-gmd"><span class="min-w-0"><span class="block font-headline text-label-lg text-on-surface">${judul}</span><span class="block font-body text-label-sm text-on-surface-variant break-words">${ket}</span></span><input type="checkbox" name="${n}" value="ya"${nyala ? ' checked' : ''}></label>`;
Halaman.cvlanding = async () => {
  const { isi: v, profil: p } = await Data.ambil('landing.atur'), alamat = [p.alamat, p.kota].filter(Boolean).join(', '), m = (k, l, n, atr = '', ket) => medan(k, l, v[k], `maxlength="${n}" ${atr}`, ket), kisi = x => `<div class="kisi-form renggang">${x}</div>`;
  const kosongKet = x => x ? esc(x) : 'Belum diisi di Profil CV';
  return halCv('cvlanding', 'Halaman yang dilihat pengunjung sebelum masuk aplikasi.', `<form data-form="landing" class="flex flex-col gap-gmd">
${kartuLanding('Tampilan', '', `${saklarLanding('tampil', v.tampil, 'Tampilkan landing page', 'Bila dimatikan, pengunjung langsung melihat layar masuk aplikasi.')}<div class="flex flex-wrap gap-gsm">${v.tampil ? `<a href="perusahaan.html?lihat" target="_blank" rel="noopener" class="tombol">${ms('smartphone', 'text-title-md')}Lihat Landing Page</a>` : ''}<button type="button" class="tombol" data-aksi="salinlanding">${ms('content_copy', 'text-title-md')}Salin Alamat</button></div>`)}
${kartuLanding('Judul Utama', '', kisi(m('judul1', 'Judul Baris 1 *', 40, 'required') + m('judul2', 'Judul Baris 2 (berwarna)', 40)) + m('keterangan', 'Keterangan', 220))}
${kartuLanding('Kontak', `Nama, telepon, alamat, email, dan logo mengikuti <a href="#/cvprofil" class="underline">Profil CV</a>.`, kisi(saklarLanding('teleponTampil', v.teleponTampil, 'Tampilkan telepon', kosongKet(p.telepon)) + saklarLanding('alamatTampil', v.alamatTampil, 'Tampilkan alamat', kosongKet(alamat)) + saklarLanding('emailTampil', v.emailTampil, 'Tampilkan email', kosongKet(p.email)))
    + kisi(m('wa', 'Nomor WhatsApp', 20, 'inputmode="tel"', 'Kosongkan bila sama dengan telepon di Profil CV.') + m('jam', 'Jam Buka', 80, 'placeholder="Senin sampai Sabtu, 08.00 - 20.00"', 'Kosongkan bila tidak perlu ditampilkan.')))}
${kartuLanding('Kotak Fakta', 'Ditulis sendiri, tidak mengikuti data kasir. Kosongkan tulisan besarnya untuk menyembunyikan.', [1, 2, 3, 4].map(i => kisi(m('fakta' + i, `Fakta ${i}, tulisan besar`, 14) + m('faktaKet' + i, `Fakta ${i}, keterangan`, 40))).join(''))}
${kartuLanding('Layanan', 'Kosongkan nama layanan untuk menyembunyikannya.', kisi(m('layananJudul1', 'Judul Baris 1', 60) + m('layananJudul2', 'Judul Baris 2 (berwarna)', 60)) + m('layananKet', 'Keterangan', 220) + [1, 2, 3, 4, 5, 6].map(i => kisi(m('layanan' + i, `Layanan ${i}`, 40) + m('isi' + i, `Keterangan Layanan ${i}`, 140))).join(''))}
${kartuLanding('Bagian Bawah', '', saklarLanding('kirimTampil', v.kirimTampil, 'Tampilkan cara kirim file', 'Tiga langkah scan QR di toko.') + kisi(m('ajak1', 'Ajakan Baris 1', 50) + m('ajak2', 'Ajakan Baris 2 (berwarna)', 50)) + m('ajakKet', 'Keterangan Ajakan', 160))}
<p class="salah" role="alert"></p><button class="utama ringkas">${ms('save', 'text-title-md')}Simpan Landing Page</button></form>`);
};
Form.landing = async d => {
  const r = await API.panggil('landing.simpan', d); Data.kosongkan(); Data.isi('landing.atur', undefined, r);
  try { localStorage.removeItem('bja_landing'); localStorage.removeItem('bja_landing_mati'); } catch (e) { }
  await tampil(true); toast('Landing page tersimpan');
};
Aksi.salinlanding = async () => { const a = new URL('perusahaan.html', location.href.split(/[?#]/)[0]).href; try { await navigator.clipboard.writeText(a); toast('Alamat landing page disalin'); } catch (e) { toast(a); } };
