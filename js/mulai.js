/* TOKO BJA - Dijalankan paling akhir, setelah semua halaman terdaftar */
'use strict';
API.saatSesiHabis = m => { document.querySelectorAll('dialog').forEach(d => d.close()); if (B || Simpan.token) keluar(m); };
API.saatGantiPin = () => { if (B && !B.gantiPin) { B.gantiPin = true; pasangBoot(B); kerangka(); tampil(); } };
Data.saatBerubah = () => { if (!sibuk()) tampil(true); };
async function segarkanBoot() {
  const token = Simpan.token, b = await API.panggil('auth.boot');
  if (token !== Simpan.token || JSON.stringify(b) === JSON.stringify(B)) return;
  pasangBoot(b); if (!sibuk()) { kerangka(); tampil(true); }
}
(async function mulai() {
  if (!Simpan.token) return layarMasuk();
  const lama = Simpan.boot;
  if (lama) { pasangBoot(lama); kerangka(); tampil(); segarkanBoot().catch(() => { }); return; }
  $('#app').innerHTML = `<main class="segera"><p class="redup">Memuat data…</p></main>`;
  try { pasangBoot(await API.panggil('auth.boot')); kerangka(); tampil(); }
  catch (e) {
    if (e.kode === 'AUTH') return; // sudah kembali ke layar masuk
    $('#app').innerHTML = `<main class="segera"><p class="font-headline text-title-lg">${esc(e.message)}</p><button class="utama ringkas mx-auto" onclick="location.reload()">Coba lagi</button></main>`;
  }
})();
document.addEventListener('visibilitychange', () => { if (!document.hidden && B && Simpan.token) segarkanBoot().catch(() => { }); });
addEventListener('online', () => { if (B && Tunda.daftar().length) Tunda.kirimSemua(); });
matchMedia('(min-width:1024px)').addEventListener('change', () => { if (B && !adaDialog()) tampil(true); else if (B) document.querySelector('dialog[open]').addEventListener('close', () => tampil(true)); });
setInterval(() => { if (B && B.hariIni && !document.hidden && new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) !== B.hariIni) { Data.kosongkan(); segarkanBoot().catch(() => { }); } }, 60000); // ganti hari
