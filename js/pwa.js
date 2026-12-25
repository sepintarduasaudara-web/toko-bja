/* TOKO BJA - Aplikasi terpasang (PWA): service worker dan tombol Pasang Aplikasi */
'use strict';
let ajakan = null; // tawaran pasang dari browser, dipakai saat tombol ditekan
const terpasang = () => navigator.standalone === true || ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode:${m})`).matches) && !document.fullscreenElement;
const iniIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const iniHp = () => iniIos() || /Android/.test(navigator.userAgent);
const pernahPasang = () => { try { return localStorage.bja_pasang === '1'; } catch (e) { return false; } };
/* Di komputer tombol muncul hanya bila browser memang bisa memasang; di HP selalu muncul karena ada petunjuk manualnya */
const bisaPasang = () => !terpasang() && (!!ajakan || (iniHp() && !pernahPasang()));
const tombolPasang = (kelas, isi) => `<button type="button" data-aksi="pasangapp" aria-label="Pasang Aplikasi" class="pasang-app ${kelas}"${bisaPasang() ? '' : ' hidden'}>${isi}</button>`;
const segarkanPasang = () => document.querySelectorAll('.pasang-app').forEach(b => { b.hidden = !bisaPasang(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ajakan = e; try { delete localStorage.bja_pasang; } catch (x) { } segarkanPasang(); });
addEventListener('appinstalled', () => { ajakan = null; try { localStorage.bja_pasang = '1'; } catch (e) { } segarkanPasang(); toast('Aplikasi terpasang. Buka lewat ikon Toko BJA.'); });
async function pasangAplikasi() {
  if (ajakan) { const a = ajakan; ajakan = null; await a.prompt(); await a.userChoice; segarkanPasang(); return; }
  const langkah = iniIos()
    ? ['Buka alamat ini di <b>Safari</b>.', 'Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).', 'Pilih <b>Tambahkan ke Layar Utama</b>, lalu ketuk <b>Tambah</b>.']
    : ['Buka alamat ini di <b>Chrome</b>.', 'Ketuk menu <b>titik tiga</b> di kanan atas.', 'Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.'];
  dialog(`<div class="flex flex-col gap-gmd"><div class="flex items-center gap-gmd"><img src="ikon/ikon-192.png" alt="" width="64" height="64"><h2>Pasang Toko BJA</h2></div><ol class="langkah-pasang">${langkah.map(x => `<li>${x}</li>`).join('')}</ol><button type="button" class="utama" data-aksi="tutupdialog">Mengerti</button></div>`);
}
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { }));
/* Dari tautan "Pasang aplikasi" di landing page: langsung tampilkan petunjuknya */
if (location.search === '?pasang') addEventListener('load', () => { history.replaceState(null, '', './?masuk'); if (!terpasang()) pasangAplikasi(); });
