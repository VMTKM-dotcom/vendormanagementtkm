// PDF mengikuti bentuk Formulir Verifikasi Identitas Kendaraan dan Pengemudi (Moda Darat)
async function muatLogo() {
  try {
    const img = new Image(); img.src = 'logo.png'; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    return { data: c.toDataURL('image/png'), rasio: img.width / img.height };
  } catch (e) { return null; }
}

async function buatPDF(R) {
  const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  const L = 18, W = 174;
  let y = 16;

  const huruf = (tebal, ukuran = 10) => { doc.setFont('helvetica', tebal ? 'bold' : 'normal'); doc.setFontSize(ukuran); };
  const cukup = tinggi => { if (y + tinggi > 282) { doc.addPage(); y = 18; } };
  const judul = (t, ruang = 30) => { cukup(ruang); huruf(true); doc.text(t, L, y); y += 2.5; };
  const kotak = (x, yy, centang) => {
    doc.setDrawColor(0); doc.setLineWidth(0.25); doc.rect(x, yy, 3.4, 3.4);
    if (centang) { doc.setLineWidth(0.55); doc.lines([[0.9, 1], [1.7, -2.4]], x + 0.5, yy + 1.8); doc.setLineWidth(0.25); }
  };
  const tabel = opsi => {
    doc.autoTable({
      startY: y, margin: { left: L, right: L }, theme: 'grid', rowPageBreak: 'avoid',
      styles: { font: 'helvetica', fontSize: 9.5, textColor: 0, lineColor: 0, lineWidth: 0.2, cellPadding: 1.2, valign: 'middle' },
      headStyles: { fillColor: false, textColor: 0, fontStyle: 'bold', halign: 'center' },
      ...opsi
    });
    y = doc.lastAutoTable.finalY + 7;
  };
  const gambar = (data, x, yy, maxW, maxH) => {
    const p = doc.getImageProperties(data), k = Math.min(maxW / p.width, maxH / p.height);
    doc.addImage(data, p.fileType, x + (maxW - p.width * k) / 2, yy + (maxH - p.height * k) / 2, p.width * k, p.height * k);
  };
  const tgl = s => s ? s.split('-').reverse().join('/') : '';

  const logo = await muatLogo();
  if (logo) doc.addImage(logo.data, 'PNG', L + W - 32, 11, 32, 32 / logo.rasio);
  huruf(true, 11);
  ['PT TEMPO KERETA MAS', 'FORMULIR VERIFIKASI IDENTITAS KENDARAAN DAN PENGEMUDI', 'MODA DARAT'].forEach(t => { doc.text(t, L, y); y += 5; });
  huruf(false, 8); doc.text(`No. pengajuan: ${R.ID}   Dikirim: ${R.Waktu}`, L, y); y += 7;

  const info = (nama, baris) => {
    judul(nama);
    tabel({ head: [['Keterangan', 'Informasi']], body: baris, columnStyles: { 0: { cellWidth: 55 } } });
  };
  info('A.  INFORMASI VENDOR', [['Nama Perusahaan Vendor', R.vendor], ['No Shipment', R.noShipment], ['Tanggal Pemeriksaan', tgl(R.tgl)]]);
  info('B.  IDENTITAS KENDARAAN', [['Nomor Polisi Kendaraan', R.nopol], ['Jenis / Tipe Kendaraan', R.jenis], ['Kapasitas (kg) / Volume (m³)', R.kapasitas], ['Nama Pemilik pada STNK', R.pemilikStnk], ['Masa Berlaku STNK', tgl(R.stnkExp)]]);
  info('C.  IDENTITAS PENGEMUDI', [['Nama Pengemudi', R.supir], ['Nomor KTP', R.ktp], ['Nomor SIM', R.sim], ['Jenis SIM', R.jenisSim], ['Masa Berlaku SIM', tgl(R.simExp)]]);

  // D
  judul('D.  STATUS KEPEMILIKAN DAN PENGELOLAAN KENDARAAN', 45); y += 2.5;
  huruf(false, 9.5); doc.text('Berikan tanda centang pada kondisi yang sesuai:', L + 5, y); y += 2;
  [
    'Kendaraan milik vendor dan STNK atas nama perusahaan vendor. (Dispatcher)',
    'Kendaraan milik vendor, tetapi STNK belum dilakukan balik nama. (Supervisor)',
    'Kendaraan dalam status leasing, tetapi STNK belum dilakukan balik nama. (Supervisor)',
    'Kendaraan sewa dari pihak ketiga, tetapi operasional dan pengelolaan kendaraan sepenuhnya dilakukan oleh vendor. (Manager)',
    'Kendaraan milik pihak ketiga dan operasional/pengelolaannya dilakukan oleh pihak ketiga tersebut (subkontrak). (ITFOM)'
  ].forEach((t, i) => {
    const baris = doc.splitTextToSize(`${i + 1}. ${t}`, W - 12);
    cukup(baris.length * 4.2 + 2);
    kotak(L + 5, y, R.D === String(i + 1));
    doc.text(baris, L + 10.5, y + 2.9); y += baris.length * 4.2 + 0.8;
  });
  y += 6;

  // E
  judul('E.  PEMERIKSAAN DOKUMEN PENDUKUNG', 45);
  const dok = [['STNK', 'STNK kendaraan'], ['Sewa', 'Perjanjian sewa kendaraan (jika kendaraan sewa pihak ketiga)'], ['Surat', 'Surat Pernyataan Vendor (terlampir)'], ['Asuransi', 'Polis asuransi barang']];
  tabel({
    head: [['No.', 'Dokumen', 'Ada', 'Tidak Ada', 'Keterangan']],
    body: dok.map(([k, t], i) => [i + 1, t, '', '', (R['E_' + k] === 'Tidak Diperlukan' ? 'Tidak diperlukan. ' : '') + (R['E_' + k + '_Ket'] || '')]),
    columnStyles: { 0: { cellWidth: 11 }, 1: { cellWidth: 72 }, 2: { cellWidth: 14 }, 3: { cellWidth: 20 } },
    didDrawCell: c => {
      if (c.section !== 'body' || (c.column.index !== 2 && c.column.index !== 3)) return;
      const nilai = c.column.index === 2 ? 'Ada' : 'Tidak Ada';
      kotak(c.cell.x + c.cell.width / 2 - 1.7, c.cell.y + c.cell.height / 2 - 1.7, R['E_' + dok[c.row.index][0]] === nilai);
    }
  });

  // F
  judul('F.  HASIL VERIFIKASI DAN PERSETUJUAN', 90);
  const pihak = [['Dispatcher', 'Dispatcher'], ['Supervisor', 'Delivery Planning & Operation Spv.'], ['Manager', 'Line haul Planning & Operation Manager']];
  tabel({
    head: [['Pihak yang Memeriksa / Menyetujui', 'Diterima', 'Ditolak', 'Nama & Tanda Tangan']],
    body: pihak.map(p => [p[1], '', '', '']),
    bodyStyles: { minCellHeight: 25 },
    columnStyles: { 0: { cellWidth: 68 }, 1: { cellWidth: 18 }, 2: { cellWidth: 18 } },
    didDrawCell: c => {
      if (c.section !== 'body' || c.column.index === 0) return;
      const lv = pihak[c.row.index][0], { x, y: cy, width: w, height: h } = c.cell;
      if (c.column.index < 3) return kotak(x + w / 2 - 1.7, cy + h / 2 - 1.7, R[lv + '_Keputusan'] === (c.column.index === 1 ? 'Diterima' : 'Ditolak'));
      huruf(false, 8);
      if (R[lv + '_TTD']) {
        gambar(R[lv + '_TTD'], x + 2, cy + 1, w - 4, 15);
        doc.text([R[lv + '_Oleh'], R[lv + '_Waktu']], x + w / 2, cy + 19, { align: 'center' });
      } else if (R.D && !ALUR[R.D].includes(lv)) {
        doc.text('Tidak diperlukan', x + w / 2, cy + h / 2 + 1, { align: 'center' });
      }
    }
  });

  // Keputusan akhir
  cukup(75);
  huruf(true); doc.text('KEPUTUSAN AKHIR', L, y); y += 3;
  [
    ['DITERIMA', 'Kendaraan memenuhi persyaratan untuk digunakan dalam kegiatan pengangkutan.', R.Status === 'DITERIMA'],
    ['DITOLAK', 'Kendaraan tidak memenuhi persyaratan penggunaan untuk kegiatan pengangkutan.', R.Status === 'DITOLAK'],
    ['MEMERLUKAN PERSETUJUAN KHUSUS', 'Penggunaan kendaraan pihak ketiga yang dikelola oleh pihak ketiga, memerlukan persetujuan manajemen berwenang sebelum kendaraan dioperasikan.', R.D === '5']
  ].forEach(([k, t, c]) => {
    huruf(false, 9.5);
    const baris = doc.splitTextToSize(`${k} - ${t}`, W - 7);
    kotak(L, y, c); doc.text(baris, L + 6, y + 2.9); y += baris.length * 4.2 + 1;
  });
  y += 5;
  huruf(false, 9.5); doc.text('Alasan / Catatan Keputusan:', L, y); y += 5;
  const catatan = Object.keys(JABATAN).filter(l => R[l + '_Catatan']).map(l => `${R[l + '_Oleh']}: ${R[l + '_Catatan']}`);
  const isi = catatan.length ? catatan.flatMap(t => doc.splitTextToSize(t, W)) : ['', '', ''];
  doc.setLineDashPattern([0.4, 0.8], 0);
  isi.forEach(t => { cukup(6); doc.text(t, L, y); doc.line(L, y + 1.2, L + W, y + 1.2); y += 6; });
  doc.setLineDashPattern([], 0);
  y += 5;

  // Persetujuan khusus GM
  cukup(45); huruf(false, 9.5);
  doc.text('Nama Pejabat yang Memberikan PERSETUJUAN KHUSUS:', L, y);
  doc.text(R.GM_Oleh || '____________________', L + 100, y); y += 5;
  doc.text('Jabatan: GM Internal Transport & Fleet Operation', L, y); y += 22;
  doc.text('Tanda Tangan:', L, y);
  if (R.GM_TTD) gambar(R.GM_TTD, L + 26, y - 15, 50, 18); else doc.text('____________________', L + 26, y);
  doc.text('Tanggal:', L + 92, y); doc.text(R.GM_Waktu || '____________________', L + 110, y);

  // Lampiran foto
  const foto = [['fotoStnk', 'Foto STNK'], ['fotoSim', 'Foto SIM'], ['fotoKtp', 'Foto KTP Driver']].filter(f => R[f[0]]);
  if (foto.length) {
    doc.addPage(); y = 18;
    huruf(true); doc.text('LAMPIRAN FOTO DOKUMEN', L, y); y += 7;
    foto.forEach(([k, t]) => { huruf(false, 9.5); doc.text(t, L, y); gambar(R[k], L, y + 2, W, 74); y += 84; });
  }

  doc.save(`Verifikasi_${R.ID}_${R.nopol}`.replace(/[^A-Za-z0-9_-]+/g, '_') + '.pdf');
}
