/* TOKO BJA - Pembuat berkas Excel (.xlsx) dan PDF di perangkat, tanpa pustaka luar */
'use strict';
const Ekspor = {
  unduh(byte, nama, mime) {
    const u = URL.createObjectURL(new Blob([byte], { type: mime })), a = document.createElement('a');
    a.href = u; a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  },
  /* lembar: [{ nama, kolom: [[judul, lebar]], baris: [[...]] }]. Angka tetap angka supaya bisa dijumlahkan; teks tidak pernah menjadi rumus. */
  xlsx(lembar) {
    const x = s => String(s ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const kol = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
    const sel = (v, i, b, judul) => v === '' || v === null || v === undefined ? '' : typeof v === 'number' ? `<c r="${kol(i)}${b}" s="${Number.isInteger(v) ? 2 : 0}"><v>${v}</v></c>` : `<c r="${kol(i)}${b}" t="inlineStr"${judul ? ' s="1"' : ''}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
    const isi = l => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${l.kolom.map((k, i) => `<col min="${i + 1}" max="${i + 1}" width="${k[1]}" customWidth="1"${k[2] === 'teks' ? ' style="3"' : ''}/>`).join('')}</cols><sheetData><row r="1">${l.kolom.map((k, i) => sel(k[0], i, 1, true)).join('')}</row>${l.baris.map((r, j) => `<row r="${j + 2}">${r.map((v, i) => sel(v, i, j + 2)).join('')}</row>`).join('')}</sheetData>${l.baris.length ? `<autoFilter ref="A1:${kol(l.kolom.length - 1)}${l.baris.length + 1}"/>` : ''}</worksheet>`;
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006', h = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return this.zip([
      ['[Content_Types].xml', `${h}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${h}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${h}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${lembar.map((l, i) => `<sheet name="${x(l.nama).slice(0, 31)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${h}<Relationships xmlns="${P}/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${lembar.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${h}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE0E7FF"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/><xf xfId="0" numFmtId="49" applyNumberFormat="1"/></cellXfs></styleSheet>`],
      ...lembar.map((l, i) => [`xl/worksheets/sheet${i + 1}.xml`, isi(l)])
    ]);
  },
  crc(b) { const t = this.tabel = this.tabel || Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; }); let c = -1; for (const x of b) c = t[(c ^ x) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; },
  zip(berkas) {
    const te = new TextEncoder(), bagian = [], pusat = []; let pos = 0;
    const kepala = (sig, ukuran, isi) => { const d = new DataView(new ArrayBuffer(ukuran)); d.setUint32(0, sig, true); isi.forEach(([o, v, n]) => n === 4 ? d.setUint32(o, v, true) : d.setUint16(o, v, true)); return new Uint8Array(d.buffer); };
    berkas.forEach(([nama, teks]) => {
      const n = te.encode(nama), b = typeof teks === 'string' ? te.encode(teks) : teks, c = this.crc(b), umum = o => [[o, 20], [o + 2, 0x800], [o + 8, 0x5A21], [o + 10, c, 4], [o + 14, b.length, 4], [o + 18, b.length, 4], [o + 22, n.length]];
      bagian.push(kepala(0x04034b50, 30, umum(4)), n, b); pusat.push(kepala(0x02014b50, 46, [[4, 20], ...umum(6), [42, pos, 4]]), n); pos += 30 + n.length + b.length;
    });
    const besar = pusat.reduce((a, b) => a + b.length, 0);
    return this.gabung([...bagian, ...pusat, kepala(0x06054b50, 22, [[8, berkas.length], [10, berkas.length], [12, besar, 4], [16, pos, 4]])]);
  },
  gabung(l) { const o = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let p = 0; l.forEach(b => { o.set(b, p); p += b.length; }); return o; }
};

/* PDF A4 tegak. Titik (0,0) di kiri atas, satuan poin. */
class Pdf {
  constructor(judul, kaki) { this.judul = judul; this.kaki = kaki; this.hal = []; this.img = []; this.L = 595; this.T = 842; this.m = 40; this.halaman(); }
  halaman() { this.o = []; this.hal.push(this.o); this.y = this.m; }
  ruang(t) { if (this.y + t > this.T - 50) { this.halaman(); return true; } return false; }
  aman(s) { return String(s ?? '').replace(/[−–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7e\xa0-\xff]/g, '?'); }
  lebar(s, uk, tebal) { const c = Pdf.kanvas = Pdf.kanvas || document.createElement('canvas').getContext('2d'); c.font = `${tebal ? 'bold ' : ''}100px Helvetica, Arial, sans-serif`; return c.measureText(this.aman(s)).width * uk / 100; }
  potong(s, uk, maks) { s = this.aman(s); if (this.lebar(s, uk) <= maks) return s; while (s && this.lebar(s + '..', uk) > maks) s = s.slice(0, -1); return s + '..'; }
  warna(h) { return [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' '); }
  teks(x, y, s, { uk = 10, tebal, kanan, tengah, warna = '#1B2440' } = {}) {
    s = this.aman(s); if (kanan) x -= this.lebar(s, uk, tebal); if (tengah) x -= this.lebar(s, uk, tebal) / 2;
    this.o.push(`BT ${this.warna(warna)} rg /F${tebal ? 2 : 1} ${uk} Tf ${x.toFixed(2)} ${(this.T - y).toFixed(2)} Td (${s.replace(/[\\()]/g, '\\$&')}) Tj ET`);
  }
  garis(titik, warna = '#D8DDEC', tebal = 0.7) { this.o.push(`${this.warna(warna)} RG ${tebal} w 1 j 1 J ${titik.map(([x, y], i) => `${x.toFixed(2)} ${(this.T - y).toFixed(2)} ${i ? 'l' : 'm'}`).join(' ')} S`); }
  kotak(x, y, l, t, warna) { this.o.push(`${this.warna(warna)} rg ${x.toFixed(2)} ${(this.T - y - t).toFixed(2)} ${l.toFixed(2)} ${t.toFixed(2)} re f`); }
  /* Kalimat panjang dipecah menjadi beberapa baris selebar l */
  bungkus(s, uk, l, tebal) {
    const o = []; let b = '';
    this.aman(s).split(/\s+/).filter(Boolean).forEach(k => {
      if (this.lebar(b ? b + ' ' + k : k, uk, tebal) <= l) { b = b ? b + ' ' + k : k; return; }
      if (b) o.push(b); while (this.lebar(k, uk, tebal) > l) { let n = k.length - 1; while (n > 1 && this.lebar(k.slice(0, n), uk, tebal) > l) n--; o.push(k.slice(0, n)); k = k.slice(n); } b = k;
    });
    if (b || !o.length) o.push(b); return o;
  }
  /* g: { byte (JPEG), w, h }. Dimuat utuh di dalam kotak l x t, di tengah. */
  gambar(g, x, y, l, t) { const s = Math.min(l / g.w, t / g.h), w = g.w * s, h = g.h * s; let n = this.img.indexOf(g); if (n < 0) n = this.img.push(g) - 1; this.o.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${(x + (l - w) / 2).toFixed(2)} ${(this.T - y - (t + h) / 2).toFixed(2)} cm /G${n} Do Q`); }
  bab(s) { this.ruang(70); this.y += 22; this.teks(this.m, this.y, s, { uk: 13, tebal: true }); this.y += 8; }
  /* kolom: [judul, lebar, 'kanan'?]. Judul tabel diulang di tiap halaman. */
  tabel(kolom, baris, kosong = 'Tidak ada data.') {
    const kepala = () => { this.kotak(this.m, this.y, this.L - 2 * this.m, 18, '#E0E7FF'); isi(kolom.map(k => k[0]), true); };
    const isi = (r, tebal) => { let x = this.m; r.forEach((v, i) => { const [, l, kanan] = kolom[i], s = this.potong(v, 9, l - 8); this.teks(kanan ? x + l - 4 : x + 4, this.y + 12.5, s, { uk: 9, tebal, kanan: !!kanan }); x += l; }); this.y += 18; };
    if (!baris.length) { this.teks(this.m, this.y + 12, kosong, { uk: 9, warna: '#59627D' }); this.y += 18; return; }
    this.ruang(40); kepala();
    baris.forEach(r => { if (this.ruang(18)) kepala(); isi(r); this.garis([[this.m, this.y], [this.L - this.m, this.y]]); });
  }
  byte() {
    if (this.kaki) this.hal.forEach((o, i) => { this.o = o; this.teks(this.m, this.T - 24, this.kaki, { uk: 8, warna: '#59627D' }); this.teks(this.L - this.m, this.T - 24, `Halaman ${i + 1} dari ${this.hal.length}`, { uk: 8, kanan: true, warna: '#59627D' }); });
    const n = this.hal.length, satu = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; }, ob = [`<</Type/Catalog/Pages 2 0 R>>`, `<</Type/Pages/Count ${n}/Kids[${this.hal.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}]>>`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>', `<</Title(${this.aman(this.judul).replace(/[\\()]/g, '\\$&')})>>`];
    this.hal.forEach((o, i) => { const s = o.join('\n'); ob.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${this.L} ${this.T}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>${this.img.length ? `/XObject<<${this.img.map((_, j) => `/G${j} ${6 + n * 2 + j} 0 R`).join(' ')}>>` : ''}>>/Contents ${7 + i * 2} 0 R>>`, `<</Length ${s.length}>>\nstream\n${s}\nendstream`); });
    this.img.forEach(g => ob.push(`<</Type/XObject/Subtype/Image/Width ${g.w}/Height ${g.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${g.byte.length}>>\nstream\n${satu(g.byte)}\nendstream`));
    let s = '%PDF-1.4\n'; const pos = ob.map((x, i) => { const p = s.length; s += `${i + 1} 0 obj\n${x}\nendobj\n`; return p; }), xr = s.length;
    s += `xref\n0 ${ob.length + 1}\n0000000000 65535 f \n${pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${ob.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${xr}\n%%EOF`;
    return Uint8Array.from(s, c => c.charCodeAt(0)); // semua teks sudah satu byte per huruf
  }
}
