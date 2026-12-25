/* TOKO BJA - Landing page perusahaan. Isinya dari menu Akun CV > Landing Page, kontaknya dari Profil CV. Tidak membaca data kasir. */
'use strict';
{
  const semua = s => [...document.querySelectorAll(s)], simpanan = 'bja_landing';
  const tautan = (el, href, baru) => { if (href) el.href = href; else el.removeAttribute('href'); if (href && baru) { el.target = '_blank'; el.rel = 'noopener'; } };
  const angkaTelp = t => t.replace(/[^\d+]/g, ''), rapiTelp = t => t.replace(/^(\d{4})(\d{4})(\d{2,5})$/, '$1-$2-$3');
  function pasang(d) {
    const v = d.isi, nama = (d.nama || 'CV. Sepintar Dua Saudara').replace(/^cv\b[.\s]*/i, 'CV. '), kata = nama.split(' '), potong = kata[0] === 'CV.' ? 2 : 1;
    document.title = nama; document.querySelector('#namacv').textContent = nama;
    document.querySelector('#merek1').textContent = kata.slice(0, potong).join(' '); document.querySelector('#merek2').textContent = kata.slice(potong).join(' ');
    const lambang = document.querySelector('.merek svg, .merek img');
    if (d.logo && /^data:image\/(png|jpeg);base64,/.test(d.logo)) { const g = new Image(); g.alt = ''; g.src = d.logo; lambang.replaceWith(g); }
    semua('[data-i]').forEach(e => { e.textContent = v[e.dataset.i] || ''; e.hidden = !v[e.dataset.i]; });
    semua('[data-bagian]').forEach(e => { e.hidden = !v[e.dataset.bagian]; });
    const fakta = semua('.fakta > div'); fakta.forEach((e, i) => { e.hidden = !v['fakta' + (i + 1)]; });
    const n = fakta.filter(e => !e.hidden).length, kotak = document.querySelector('.fakta'); kotak.hidden = !n; kotak.style.setProperty('--n', n || 1);
    const wa = t => d.wa ? 'https://wa.me/' + d.wa + '?text=' + encodeURIComponent('Halo ' + nama + ', saya ingin bertanya' + (t ? ' tentang ' + t : '') + '.') : '';
    semua('[data-layanan]').forEach(e => { const t = v['layanan' + e.dataset.layanan]; e.hidden = !t; tautan(e, wa(t), 1); e.querySelector('.panah').hidden = !d.wa; });
    document.querySelector('#layanan').hidden = !semua('[data-layanan]').some(e => !e.hidden);
    const chat = document.querySelector('#chat'); chat.hidden = !d.wa; tautan(chat, wa(''), 1);
    const kontak = { telepon: d.telepon, alamat: d.alamat, email: d.email, jam: v.jam }, telp = document.querySelector('[data-telepon]');
    telp.hidden = !d.telepon; if (d.telepon) { tautan(telp, 'tel:' + angkaTelp(d.telepon)); telp.querySelector('span').textContent = rapiTelp(d.telepon); }
    semua('[data-kontak]').forEach(e => { const k = e.dataset.kontak, t = kontak[k]; e.hidden = !t; if (!t) return; e.querySelector('b').textContent = k === 'telepon' ? rapiTelp(t) : t; if (k === 'telepon') tautan(e.firstElementChild, 'tel:' + angkaTelp(t)); if (k === 'email') tautan(e.firstElementChild, 'mailto:' + encodeURIComponent(t).replace('%40', '@')); });
  }
  let lama = ''; try { lama = localStorage.getItem(simpanan) || ''; if (lama) pasang(JSON.parse(lama)); } catch (e) { lama = ''; }
  (async () => {
    const r = await fetch(window.CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'landing.info' }) }), h = await r.json();
    if (!h.ok) return;
    if (!h.data.tampil) { try { localStorage.removeItem(simpanan); localStorage.bja_landing_mati = Date.now(); } catch (e) { } location.replace('./?masuk'); return; }
    const baru = JSON.stringify(h.data); if (baru !== lama) pasang(h.data);
    try { localStorage.removeItem('bja_landing_mati'); localStorage.setItem(simpanan, baru); } catch (e) { }
  })().catch(() => { }); // tanpa internet: teks bawaan tetap terbaca
  /* Pasang aplikasi. Tawaran browser ditahan supaya pelanggan tidak ikut ditawari aplikasi kasir. */
  let ajakan = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ajakan = e; });
  document.querySelector('#pasang').addEventListener('click', e => { if (!ajakan) return; e.preventDefault(); const a = ajakan; ajakan = null; a.prompt(); });
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { }));
  const menu = semua('nav a[href^="#"]');
  const tandai = () => { let k = menu[0]; menu.forEach(a => { if (!a.hidden && document.querySelector(a.hash).getBoundingClientRect().top < innerHeight * .4) k = a; }); menu.forEach(a => a.classList.toggle('kini', a === k)); };
  addEventListener('scroll', tandai, { passive: true }); tandai();
}
