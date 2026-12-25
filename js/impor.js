/* TOKO BJA - Membaca berkas Excel (.xlsx) dan CSV di perangkat, memeriksanya, lalu mengunggah isinya. Juga pengecil gambar. */
'use strict';
const Impor = {
  jenis: {}, // halaman mendaftarkan bentuk berkasnya di sini
  async baca(f) {
    if (f.size > 5 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 5 MB.');
    const b = new Uint8Array(await f.arrayBuffer());
    if (b[0] === 0xD0 && b[1] === 0xCF) throw new Error('Berkas ini berformat Excel lama (.xls). Buka di Excel, pilih Simpan Sebagai, lalu pilih "Excel Workbook (.xlsx)".');
    if (b[0] !== 0x50 || b[1] !== 0x4B) { if (!/\.csv$/i.test(f.name)) throw new Error('Berkas harus Excel (.xlsx) atau CSV.'); return this.csv(new TextDecoder().decode(b)); }
    try { return await this.xlsx(b); } catch (e) { if (e.name === 'Error') throw e; console.error(e); throw new Error('Berkas Excel ini rusak atau dikunci kata sandi.'); }
  },
  csv(t) {
    t = t.replace(/^\uFEFF/, ''); const awal = t.split('\n')[0], p = [';', '\t', ','].sort((a, b) => awal.split(b).length - awal.split(a).length)[0], o = []; let r = [], s = '', kutip = false;
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (kutip) { if (c !== '"') s += c; else if (t[i + 1] === '"') { s += '"'; i++; } else kutip = false; } else if (c === '"') kutip = true; else if (c === p) { r.push(s); s = ''; } else if (c === '\n') { r.push(s.replace(/\r$/, '')); o.push(r); r = []; s = ''; } else s += c; }
    if (s || r.length) { r.push(s); o.push(r); } return o.map((sel, i) => ({ no: i + 1, sel }));
  },
  /* Isi zip dibuka seperlunya */
  buka(b) {
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength), teks = new TextDecoder(), peta = {}; let e = b.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Berkas Excel ini tidak lengkap. Unduh atau simpan ulang berkasnya.');
    for (let i = 0, p = d.getUint32(e + 16, true); i < d.getUint16(e + 10, true); i++) { const n = d.getUint16(p + 28, true); peta[teks.decode(b.subarray(p + 46, p + 46 + n))] = { cara: d.getUint16(p + 10, true), besar: d.getUint32(p + 20, true), di: d.getUint32(p + 42, true) }; p += 46 + n + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); }
    return async nama => {
      const x = peta[nama]; if (!x) return null; const mulai = x.di + 30 + d.getUint16(x.di + 26, true) + d.getUint16(x.di + 28, true), isi = b.subarray(mulai, mulai + x.besar);
      const s = x.cara ? await new Response(new Blob([isi]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : teks.decode(isi);
      return new DOMParser().parseFromString(s, 'application/xml');
    };
  },
  async xlsx(b) {
    const ambil = this.buka(b), T = (x, n) => [...x.getElementsByTagNameNS('*', n)], gabung = x => T(x, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
    const wb = await ambil('xl/workbook.xml'), rel = await ambil('xl/_rels/workbook.xml.rels'); if (!wb || !rel) throw new Error('Berkas ini bukan berkas Excel (.xlsx).');
    const id = T(wb, 'sheet')[0].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), ke = T(rel, 'Relationship').find(r => r.getAttribute('Id') === id).getAttribute('Target');
    const ss = await ambil('xl/sharedStrings.xml'), kata = ss ? T(ss, 'si').map(gabung) : [], sh = await ambil(ke[0] === '/' ? ke.slice(1) : 'xl/' + ke), o = [];
    T(sh, 'row').forEach((r, i) => {
      const sel = []; T(r, 'c').forEach((c, j) => {
        const a = (c.getAttribute('r') || '').replace(/\d/g, ''), k = a ? [...a].reduce((n, h) => n * 26 + h.charCodeAt(0) - 64, 0) - 1 : j, t = c.getAttribute('t'), v = T(c, 'v')[0];
        sel[k] = t === 'inlineStr' ? gabung(c) : !v ? '' : t === 's' ? kata[Number(v.textContent)] || '' : t === 'e' ? '' : t === 'str' || t === 'b' || t === 'd' ? v.textContent : Number(v.textContent);
      });
      o.push({ no: Number(r.getAttribute('r')) || i + 1, sel });
    });
    return o;
  },
  /* Kolom dicari dari judulnya, jadi urutannya bebas dan kolom lain boleh ada. kolom: { k, judul, jenis, wajib, nama } */
  petakan(baris, kolom) {
    const rapi = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, ''), cari = r => kolom.map(k => { const n = [k.judul, ...(k.nama || [])].map(rapi); return r.sel.findIndex(s => s !== '' && n.includes(rapi(s))); });
    let i = -1, p = [], n = 0; baris.slice(0, 20).forEach((r, j) => { r.sel = Array.from(r.sel, x => x ?? ''); const q = cari(r), m = q.filter(x => x >= 0).length; if (m > n) { i = j; p = q; n = m; } });
    const kurang = kolom.filter((k, j) => k.wajib && !(p[j] >= 0)).map(k => k.judul); if (kurang.length) throw new Error('Kolom ' + kurang.join(', ') + ' tidak ditemukan. Pakai template dari tombol Unduh Template.');
    return baris.slice(i + 1).map(r => { const o = { no: r.no, galat: [] }; kolom.forEach((k, j) => { const v = p[j] >= 0 ? r.sel[p[j]] ?? '' : ''; try { o[k.k] = this['jadi_' + (k.jenis || 'teks')](v, k); } catch (e) { o[k.k] = ''; o.galat.push(k.judul + ': ' + e.message); } }); o.kosong = kolom.every((k, j) => p[j] < 0 || String(r.sel[p[j]] ?? '').trim() === ''); return o; }).filter(o => !o.kosong);
  },
  jadi_teks(v) { if (typeof v === 'number' && Math.abs(v) >= 1e15) throw new Error('angka terlalu panjang sehingga dipotong Excel. Ubah format selnya menjadi Teks, lalu ketik ulang.'); return String(v).trim(); },
  jadi_angka(v, k) {
    if (typeof v === 'string') {
      if (k.persen) v = v.replace('%', '');
      let s = v.replace(/rp|\s|\u00a0/gi, ''); if (s === '' || s === '-') return ''; const min = /^\(.*\)$|^[-−]/.test(s); s = s.replace(/[()−-]/g, '');
      const titik = s.lastIndexOf('.'), koma = s.lastIndexOf(','), des = Math.max(titik, koma), ekor = s.length - des - 1; // tanda terakhir adalah desimal, kecuali diikuti tepat 3 angka
      const pakai = des >= 0 && (k.persen || titik >= 0 && koma >= 0 || ekor !== 3) && s.split(s[des]).length === 2; s = pakai ? s.slice(0, des).replace(/[.,]/g, '') + '.' + s.slice(des + 1) : s.replace(/[.,]/g, '');
      if (!/^\d+(\.\d*)?$/.test(s)) throw new Error('"' + v + '" bukan angka.'); v = Number(s) * (min ? -1 : 1);
    }
    if (k.potongan) v = Math.abs(v); if (v < 0) throw new Error('tidak boleh minus.'); return k.pecahan ? Math.round(v * 1000) / 1000 : Math.round(v);
  },
  jadi_tanggal(v) {
    if (v === '' || v === '-') return ''; const p = n => String(n).padStart(2, '0'); let m, t = '';
    if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(v)) t = new Date(Math.floor(Number(v) - 25569) * 864e5).toISOString().slice(0, 10);
    else if (m = String(v).trim().match(/^(\d{4})-(\d\d?)-(\d\d?)/)) t = `${m[1]}-${p(m[2])}-${p(m[3])}`;
    else if (m = String(v).trim().match(/^(\d\d?)[\/.\- ](\d\d?)[\/.\- ](\d{4})/)) t = `${m[3]}-${p(m[2])}-${p(m[1])}`;
    else if (m = String(v).trim().match(/^(\d\d?)[ \-]([a-z]{3})[a-z]*[ \-](\d{4})/i)) { const b = 'jan feb mar apr mei jun jul agu sep okt nov des'.split(' ').indexOf(m[2].toLowerCase().replace('may', 'mei').replace('aug', 'agu').replace(/ag[st]/, 'agu').replace('oct', 'okt').replace('dec', 'des').replace('nop', 'nov')); if (b >= 0) t = `${m[3]}-${p(b + 1)}-${p(m[1])}`; }
    const d = new Date(t + 'T00:00:00Z'); if (!t || isNaN(d) || d.toISOString().slice(0, 10) !== t) throw new Error('"' + v + '" bukan tanggal. Contoh yang benar: 25/12/2026.'); return t;
  },
  /* Template: lembar pertama untuk diisi, lembar kedua petunjuk */
  template(nama, kolom, contoh, baris = []) {
    const kol = kolom.map(k => [k.judul, k.lebar || 16, k.jenis ? '' : 'teks']);
    Ekspor.unduh(Ekspor.xlsx([{ nama, kolom: kol, baris }, { nama: 'Petunjuk', kolom: [['Kolom', 28], ['Cara mengisi', 74], ['Contoh', 28]], baris: kolom.map((k, i) => [k.judul, (k.wajib ? 'Wajib diisi. ' : 'Boleh kosong. ') + k.ket, String(contoh[i])]) }]), `Template ${nama} Toko BJA.xlsx`, XLSX);
  },
  kini: null
};
const tombolImpor = (jenis, teks = 'Unggah Excel') => `<label class="tombol">${ms('upload_file', 'text-title-md')}<span>${teks}</span><input type="file" class="sr" data-impor="${jenis}" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"></label>`;
document.addEventListener('change', async e => {
  const x = e.target, j = x.dataset && x.dataset.impor; if (!j || !x.files[0]) return;
  const f = x.files[0], o = Impor.jenis[j]; x.value = ''; toast('Membaca ' + f.name + '…');
  try {
    const l = Impor.petakan(await Impor.baca(f), o.kolom); if (!l.length) throw new Error('Belum ada isi di bawah judul kolom.'); if (l.length > 500) throw new Error(`Berkas berisi ${jml(l.length)} baris. Bagi menjadi beberapa berkas, maksimal 500 baris.`);
    const sudah = {}; l.forEach(b => { const k = String(b[o.kunci] || '').toLowerCase(); o.periksa(b); if (k && sudah[k]) b.galat.push(`sama dengan baris ${sudah[k]}`); else sudah[k] = b.no; });
    Impor.kini = { j, l }; const salah = l.filter(b => b.galat.length), baru = l.filter(b => b.baru).length;
    const d = dialog(`<form data-form="impor"><h2>Periksa sebelum disimpan</h2><p class="redup break-words">${esc(f.name)}</p><div class="flex flex-wrap gap-gxs">${lencana(jml(baru) + ' baru', 'hijau')}${lencana(jml(l.length - baru) + ' diperbarui', 'biru')}${salah.length ? lencana(jml(salah.length) + ' salah', 'merah') : ''}</div>
${salah.length ? `<div class="rounded-md bg-error-container text-on-error-container p-gmd flex flex-col gap-gxs"><p class="font-headline text-label-lg">Perbaiki dulu di Excel, lalu unggah lagi</p>${salah.slice(0, 15).map(b => `<p class="font-body text-label-md break-words">Baris ${b.no}: ${esc(b.galat.join('; '))}</p>`).join('')}${salah.length > 15 ? `<p class="font-body text-label-md">Dan ${salah.length - 15} baris lain.</p>` : ''}</div>` : `<div class="gulir pratinjau"><table><thead><tr><th>Baris</th>${o.lihat.map(k => `<th class="${k[2] || ''}">${k[0]}</th>`).join('')}</tr></thead><tbody>${l.slice(0, 100).map(b => `<tr><td>${b.no}</td>${o.lihat.map(k => `<td class="${k[2] || ''}">${esc(k[1](b))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${l.length > 100 ? `<p class="redup">Menampilkan 100 dari ${jml(l.length)} baris.</p>` : ''}${o.pesan ? `<p class="redup">${o.pesan}</p>` : ''}`}
<p class="salah" role="alert"></p>${salah.length ? '' : `<button class="utama">Simpan ${jml(l.length)} Baris</button>`}<button type="button" class="tombol" data-aksi="tutupdialog">Batal</button></form>`); d.classList.add('lebar-dialog'); $('#toast').className = '';
  } catch (g) { toast(g.message, true); }
});
Form.impor = async (d, f) => { const k = Impor.kini, r = await Impor.jenis[k.j].kirim(k.l.map(({ galat, kosong, baru, ...b }) => b)); tutupForm(f); tampil(true); toast(`${jml(r.baru)} baru, ${jml(r.ubah)} diperbarui`); };

/* ---------- Gambar kecil: dipotong di tengah (foto) atau utuh (logo), lalu dikecilkan sampai muat di database ---------- */
async function gambarKecil(f, lebarnya, tinggi, batas) {
  if (!/^image\//.test(f.type)) throw new Error('Pilih berkas gambar (JPG atau PNG).');
  const g = await createImageBitmap(f).catch(() => { throw new Error('Gambar ini tidak dapat dibaca. Pakai JPG atau PNG.'); }), c = document.createElement('canvas'), x = c.getContext('2d'); let s;
  if (tinggi) { c.width = lebarnya; c.height = tinggi; s = Math.max(lebarnya / g.width, tinggi / g.height); } else { s = Math.min(1, lebarnya / g.width, lebarnya / 2 / g.height); c.width = Math.max(1, Math.round(g.width * s)); c.height = Math.max(1, Math.round(g.height * s)); }
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(g, (c.width - g.width * s) / 2, (c.height - g.height * s) / 2, g.width * s, g.height * s);
  for (let m = .82; m > .2; m -= .1) { const d = c.toDataURL('image/jpeg', m); if (d.length <= batas) return d; } throw new Error('Gambar terlalu rumit. Pilih gambar lain.');
}
/* Kotak pilih gambar: hasilnya masuk ke isian tersembunyi. Kosong = tidak berubah, "hapus" = dihapus. */
const kotakGambar = (nama, jenis, kini, teks, id = '', ada = !!kini) => `<div data-gambar="${jenis}" class="flex items-center gap-gmd"><span class="pratinjau-gambar ${jenis}"${id ? ` data-foto="${esc(id)}"` : ''}>${kini ? `<img src="${esc(kini)}" alt="">` : ms('image', 'text-headline-sm text-on-surface-variant')}</span><div class="flex flex-col gap-gxs flex-1 min-w-0">${jenis === 'produk' ? `<label class="tombol" data-kamera>${ms('photo_camera', 'text-title-md')}<span>Foto Kamera</span><input type="file" class="sr" accept="image/*" capture="environment"></label>` : ''}<label class="tombol">${ms('upload_file', 'text-title-md')}<span>${teks}</span><input type="file" class="sr" accept="image/*"></label><button type="button" class="tombol merah" data-aksi="hapusgambar"${ada ? '' : ' hidden'}>Hapus</button></div><input type="hidden" name="${nama}" value=""></div>`;
const isiGambar = (k, d) => { $('[type=hidden]', k).value = d || 'hapus'; $('.pratinjau-gambar', k).removeAttribute('data-foto'); $('.pratinjau-gambar', k).innerHTML = d ? `<img src="${esc(d)}" alt="">` : ms('image', 'text-headline-sm text-on-surface-variant'); $('[data-aksi=hapusgambar]', k).hidden = !d; const f = k.closest('form'); if (f) f.dataset.kotor = 1; };
/* Di komputer pilihan kamera pada berkas diabaikan browser, jadi dipakai kamera di dalam aplikasi */
document.addEventListener('click', e => { const k = e.target.closest && e.target.closest('[data-kamera]'); if (k && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); if (e.target.tagName !== 'INPUT') Pindai.foto(k.closest('[data-gambar]')); } });
Aksi.hapusgambar = b => isiGambar(b.closest('[data-gambar]'), '');
document.addEventListener('change', async e => {
  const k = e.target.type === 'file' && e.target.closest('[data-gambar]'), f = k && e.target.files[0]; if (!f) return; e.target.value = '';
  try { isiGambar(k, k.dataset.gambar === 'logo' ? await gambarKecil(f, 384, 0, 40000) : await gambarKecil(f, 280, 210, 16000)); } catch (g) { toast(g.message, true); }
});
