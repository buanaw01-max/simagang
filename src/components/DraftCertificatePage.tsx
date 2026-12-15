import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Clock, FileSpreadsheet, Award, Printer, QrCode } from 'lucide-react';
import {
  buildVerificationCode,
  computeTranscriptSummary,
  DEFAULT_CERTIFICATE_SETTINGS,
  formatCertificateNomor,
  formatTanggalIndo,
  terbilangNilai,
} from '../data/initialData';
import { CertificateSettings, ParticipantWithLogs } from '../types/simagang';

interface DraftCertificatePageProps {
  participant: ParticipantWithLogs;
  certificateSettings?: CertificateSettings;
  onSimulateScanQr?: (kodeVerifikasi: string) => void;
}

export default function DraftCertificatePage({
  participant,
  certificateSettings = DEFAULT_CERTIFICATE_SETTINGS,
  onSimulateScanQr,
}: DraftCertificatePageProps) {
  const [docView, setDocView] = useState<'sertifikat' | 'transkip'>('sertifikat');
  const [emblemError, setEmblemError] = useState(false);
  const [stripError, setStripError] = useState(false);

  const isPenelitian = participant.jenisKegiatan === 'Penelitian';
  const isOfficial = participant.sertifikatDisahkan;

  const docCode =
    participant.nomorSuratDisahkan ||
    formatCertificateNomor(
      certificateSettings.nomorSurat,
      participant.uid,
      participant.jenisKegiatan
    );

  const kodeVerifikasi = participant.kodeVerifikasi || buildVerificationCode(participant.uid);
  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://simagang-dishub.bantenprov.go.id';
  const verifyUrl = `${originUrl}/?verify=${encodeURIComponent(kodeVerifikasi)}`;

  const tanggalTetap =
    participant.tanggalPengesahan ||
    certificateSettings.tanggalPengesahan ||
    participant.tanggalSelesai;

  const namaKepala = certificateSettings.namaKepalaDinas || 'TRI NURTOPO, M.T.';
  const pangkatKepala = certificateSettings.pangkatKepalaDinas || 'Pembina Utama Muda';
  const nipKepala = (certificateSettings.nipKepalaDinas || '19660530 199003 1 003').replace(
    /^NIP\.?\s*/i,
    ''
  );

  const summary = computeTranscriptSummary(participant.nilaiTranskip);
  const s = summary.scores;

  const nonTeknisRows = [
    { no: 1, label: 'Disiplin', score: s.disiplin },
    { no: 2, label: 'Kerja Sama', score: s.kerjaSama },
    { no: 3, label: 'Prestasi Kerja', score: s.prestasiKerja },
    { no: 4, label: 'Inisiatip', score: s.inisiatif },
    { no: 5, label: 'Sikap', score: s.sikap },
    { no: 6, label: 'Kerajinan', score: s.kerajinan },
    { no: 7, label: 'Tanggung Jawab', score: s.tanggungJawab },
  ];

  const keahlianRows = [
    { no: 1, label: 'Pengetahuan Tentang Pekerjaan', score: s.pengetahuanPekerjaan },
    { no: 2, label: 'Kualitas Pekerjaan', score: s.kualitasPekerjaan },
    { no: 3, label: 'Kecepatan Kerja', score: s.kecepatanKerja },
    { no: 4, label: 'Kerapihan', score: s.kerapihan },
    { no: 5, label: 'Loyallitas Kerja', score: s.loyalitasKerja },
  ];

  const kehadiranRows = [
    { no: 1, label: 'Sakit', count: s.sakit },
    { no: 2, label: 'Izin', count: s.izin },
    { no: 3, label: 'Alfa', count: s.alfa },
  ];

  const renderDigitalSignatureBox = (compact = false) => {
    return (
      <div className={`text-left text-black ${compact ? 'text-[11px]' : 'text-[11.5px]'} leading-snug`}>
        <p>Serang, {formatTanggalIndo(tanggalTetap)}</p>
        <p className="font-semibold">Kepala Dinas Perhubungan Provinsi Banten</p>

        {isOfficial ? (
          <div className="my-2.5 p-2 rounded-lg border border-[#1E3A6E]/35 bg-white/95 flex items-center gap-2.5 max-w-[330px]">
            <div className="shrink-0 bg-white p-1 rounded border border-slate-200">
              <QRCodeSVG
                value={verifyUrl}
                size={compact ? 58 : 64}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0C2148"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-[9px] leading-tight font-semibold text-[#0C2148]">
                Dokumen ini telah ditandatangani dan disahkan secara elektronik oleh Dinas
                Perhubungan Provinsi Banten
              </p>
              <p className="font-mono text-[9px] font-bold text-[#1E3A6E] break-all">
                ID: {kodeVerifikasi}
              </p>
            </div>
          </div>
        ) : (
          <div className="my-2.5 px-3 py-2.5 rounded-lg border border-dashed border-amber-500 bg-amber-50/90 text-center max-w-[290px]">
            <p className="font-sans text-[10px] font-extrabold tracking-wide uppercase text-amber-900">
              MENUNGGU PENGESAHAN ADMIN
            </p>
            <p className="font-sans text-[9px] text-amber-800 mt-0.5">
              QR Code verifikasi otomatis terbit setelah disahkan Admin
            </p>
          </div>
        )}

        <p className="font-bold underline">{namaKepala}</p>
        {pangkatKepala && <p className="text-[10.5px]">{pangkatKepala}</p>}
        <p className="text-[10.5px]">NIP. {nipKepala}</p>
      </div>
    );
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Control & Status Card (Hidden on Print) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 print:hidden">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {isOfficial ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Resmi · QR Elektronik Aktif</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Draft · Menunggu Pengesahan Admin</span>
              </span>
            )}
            <span className="text-xs font-semibold text-[#1E3A6E]">
              {isPenelitian
                ? 'Surat Keterangan Penelitian'
                : `Sertifikat & Transkip Nilai ${participant.jenisKegiatan}`}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            {isOfficial
              ? `Dokumen ini telah disahkan secara elektronik pada ${formatTanggalIndo(
                  tanggalTetap
                )} dengan kode verifikasi ${kodeVerifikasi}.`
              : 'Pratinjau dokumen otomatis mengikuti template resmi Dishub Provinsi Banten. QR Code verifikasi digital akan muncul otomatis setelah disahkan oleh Admin.'}
          </p>
        </div>

        {/* Document Switcher & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {!isPenelitian ? (
            <div className="inline-flex p-1 bg-slate-100 rounded-full self-start">
              <button
                type="button"
                onClick={() => setDocView('sertifikat')}
                className={`min-h-[38px] px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  docView === 'sertifikat'
                    ? 'bg-[#1E3A6E] text-white'
                    : 'text-[#475569] hover:text-[#0C2148]'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Sertifikat</span>
              </button>
              <button
                type="button"
                onClick={() => setDocView('transkip')}
                className={`min-h-[38px] px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  docView === 'transkip'
                    ? 'bg-[#1E3A6E] text-white'
                    : 'text-[#475569] hover:text-[#0C2148]'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Transkip Nilai</span>
              </button>
            </div>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            {isOfficial && onSimulateScanQr && (
              <button
                type="button"
                onClick={() => onSimulateScanQr(kodeVerifikasi)}
                className="min-h-[44px] px-4 rounded-full border border-[#1E3A6E] bg-[#E8EEF8] hover:bg-blue-100 text-[#0C2148] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#1E3A6E]" />
                <span>Simulasi Scan QR</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-5 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-amber-300" />
              <span>Cetak / Simpan PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* SHEET VIEW */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 overflow-x-auto print:overflow-visible print:border-none print:rounded-none print:p-0">
        {!isPenelitian && docView === 'sertifikat' ? (
          /* =================================================================
             1. SERTIFIKAT (Matching Official Crimson & Gold Dishub Banten Sample)
          ================================================================== */
          <div className="min-w-[820px] max-w-[960px] mx-auto bg-white relative overflow-hidden shadow-xs print:shadow-none aspect-[297/210] font-bookman text-black select-text">
            {/* Vector Frame Matching Reference Certificate */}
            <svg
              viewBox="0 0 1000 707"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="goldFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#E6C35C" />
                  <stop offset="50%" stopColor="#C89B2B" />
                  <stop offset="100%" stopColor="#F0D77B" />
                </linearGradient>
              </defs>
              {/* Outer Gold Line Border */}
              <rect
                x="34"
                y="34"
                width="932"
                height="639"
                fill="none"
                stroke="url(#goldFrameGrad)"
                strokeWidth="5"
              />
              {/* Top-Left Crimson Corner Bracket */}
              <polygon points="18,18 355,18 310,74 72,74 72,380 18,440" fill="#B80000" />
              {/* Top 5 Gold Slanted Stripes */}
              <polygon points="368,18 415,18 370,74 323,74" fill="url(#goldFrameGrad)" />
              <polygon points="428,18 475,18 430,74 383,74" fill="url(#goldFrameGrad)" />
              <polygon points="488,18 535,18 490,74 443,74" fill="url(#goldFrameGrad)" />
              <polygon points="548,18 595,18 550,74 503,74" fill="url(#goldFrameGrad)" />
              {/* Top-Left Inner Gold L-Accent */}
              <polygon points="94,102 308,102 292,120 112,120 112,332 94,352" fill="url(#goldFrameGrad)" />

              {/* Bottom-Right Crimson Corner Bracket */}
              <polygon points="982,689 625,689 670,633 928,633 928,332 982,272" fill="#B80000" />
              {/* Bottom 5 Gold Slanted Stripes */}
              <polygon points="612,689 565,689 610,633 657,633" fill="url(#goldFrameGrad)" />
              <polygon points="552,689 505,689 550,633 597,633" fill="url(#goldFrameGrad)" />
              <polygon points="492,689 445,689 490,633 537,633" fill="url(#goldFrameGrad)" />
              <polygon points="432,689 385,689 430,633 477,633" fill="url(#goldFrameGrad)" />
              {/* Bottom-Right Inner Gold L-Accent */}
              <polygon points="906,605 692,605 708,587 888,587 888,375 906,355" fill="url(#goldFrameGrad)" />
            </svg>

            {/* Faded Center Banten Emblem Watermark */}
            {!emblemError && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <img
                  src="/assets/aistudio/ArtiLambang_5f4f862e.png"
                  alt=""
                  onError={() => setEmblemError(true)}
                  className="w-[340px] h-[340px] object-contain opacity-15"
                />
              </div>
            )}

            {/* Top-Right Official Logos Strip */}
            <div className="relative z-10 flex justify-end pt-9 pr-14">
              {!stripError && (
                <img
                  src="/assets/aistudio/Banten_Logos_and_Campaign_Branding_Strip_d20d7b78.png"
                  alt="Pemprov Banten, Dishub, BerAKHLAK, Bangga Melayani Bangsa"
                  onError={() => setStripError(true)}
                  className="h-9 w-auto object-contain mix-blend-multiply"
                />
              )}
            </div>

            {/* Center Content */}
            <div className="relative z-10 px-16 pt-2 text-center">
              <h3 className="font-blackletter text-[52px] leading-none text-[#E10000] tracking-wide">
                Sertifikat
              </h3>
              <p className="text-[13px] text-black mt-1">Nomor : {docCode}</p>

              <p className="text-[15px] font-semibold text-black mt-3">Diberikan Kepada :</p>

              <p className="text-[32px] font-bold tracking-tight text-black leading-tight mt-2">
                {participant.nama}
              </p>
              <p className="text-[18px] font-bold text-black mt-1">
                {participant.jenjang === 'SMK' ? 'NIS' : 'NIM'}. {participant.nimNisn}
              </p>

              <div className="mt-4 space-y-1 text-[13px] leading-relaxed text-black max-w-2xl mx-auto">
                <p>
                  Sebagai{' '}
                  {participant.jenjang === 'SMK'
                    ? 'Siswa Praktek Kerja Lapangan'
                    : 'Mahasiswa Magang'}{' '}
                  Pada <strong>Dinas Perhubungan Provinsi Banten</strong>
                </p>
                <p>
                  dari Tanggal {formatTanggalIndo(participant.tanggalMulai)} sampai dengan{' '}
                  {formatTanggalIndo(participant.tanggalSelesai)}
                </p>
                <p className="pt-0.5">
                  Dengan Predikat &ldquo; <strong>{summary.predikat}</strong> &rdquo;
                </p>
              </div>
            </div>

            {/* Bottom-Right Digital QR Verification Block (Replacing Manual Wet Signature) */}
            <div className="relative z-10 flex justify-end pr-28 pt-5">
              {renderDigitalSignatureBox(true)}
            </div>
          </div>
        ) : !isPenelitian && docView === 'transkip' ? (
          /* =================================================================
             2. TRANSKIP NILAI PRAKTEK KERJA INSTANSI (Portrait A4 Bookman Serif)
          ================================================================== */
          <div className="min-w-[650px] max-w-[780px] mx-auto bg-white p-4 sm:p-6 font-bookman text-black relative">
            {/* Official Kop Surat matching Image 2 */}
            <div className="border-b-[3px] border-black pb-2 mb-3">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 shrink-0 flex items-center justify-center">
                  {!emblemError ? (
                    <img
                      src="/assets/aistudio/ArtiLambang_5f4f862e.png"
                      alt="Lambang Provinsi Banten"
                      onError={() => setEmblemError(true)}
                      className="w-16 h-16 object-contain mix-blend-multiply"
                    />
                  ) : (
                    <span className="font-bold text-xs">BANTEN</span>
                  )}
                </div>
                <div className="flex-1 text-center leading-tight">
                  <p className="text-[14px] font-bold tracking-wide uppercase">
                    PEMERINTAH PROVINSI BANTEN
                  </p>
                  <h2 className="text-[22px] font-extrabold tracking-wide uppercase text-black">
                    DINAS PERHUBUNGAN
                  </h2>
                  <p className="font-sans text-[10.5px] text-black mt-0.5">
                    Kawasan Pusat Pemerintahan Provinsi Banten (KP3B)
                  </p>
                  <p className="font-sans text-[10.5px] text-black">
                    Jalan Syeh Nawawi Albantani, Curug, Palima, Kota Serang - Banten
                  </p>
                  <p className="font-sans text-[10.5px] text-black">
                    Laman{' '}
                    <span className="text-blue-700 underline">https://dishub.bantenprov.go.id</span>,
                    Pos-el <span className="text-blue-700 underline">dishub@bantenprov.go.id</span>,
                    Kode Pos 42712
                  </p>
                </div>
              </div>
            </div>

            <div className="text-center font-sans font-bold text-[14px] uppercase leading-snug mb-3">
              <p>TRANSKIP NILAI</p>
              <p>
                {participant.jenjang === 'SMK'
                  ? 'PRAKTEK KERJA INSTANSI'
                  : 'KEGIATAN MAGANG MAHASISWA'}
              </p>
            </div>

            {/* Participant Identity Table */}
            <table className="text-[12.5px] leading-snug mb-3">
              <tbody>
                <tr>
                  <td className="pr-4 py-0.5 w-44">Nama</td>
                  <td className="pr-2 py-0.5">:</td>
                  <td className="py-0.5 font-semibold">{participant.nama}</td>
                </tr>
                <tr>
                  <td className="pr-4 py-0.5">Tempat Tanggal lahir</td>
                  <td className="pr-2 py-0.5">:</td>
                  <td className="py-0.5">{participant.tempatTanggalLahir || '-'}</td>
                </tr>
                <tr>
                  <td className="pr-4 py-0.5">
                    {participant.jenjang === 'SMK' ? 'Unit Sekolah' : 'Perguruan Tinggi'}
                  </td>
                  <td className="pr-2 py-0.5">:</td>
                  <td className="py-0.5">{participant.instansi}</td>
                </tr>
                <tr>
                  <td className="pr-4 py-0.5">
                    {participant.jenjang === 'SMK' ? 'Nis' : 'NIM'}
                  </td>
                  <td className="pr-2 py-0.5">:</td>
                  <td className="py-0.5">{participant.nimNisn}</td>
                </tr>
                <tr>
                  <td className="pr-4 py-0.5">Jurusan</td>
                  <td className="pr-2 py-0.5">:</td>
                  <td className="py-0.5">{participant.jurusan}</td>
                </tr>
              </tbody>
            </table>

            {/* Score Table with Subtle Watermark */}
            <div className="relative">
              {!emblemError && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <img
                    src="/assets/aistudio/ArtiLambang_5f4f862e.png"
                    alt=""
                    className="w-72 h-72 object-contain opacity-10"
                  />
                </div>
              )}

              <table className="w-full border-collapse border border-black text-[11.5px] relative z-10">
                <thead>
                  <tr>
                    <th rowSpan={2} className="border border-black px-2 py-1.5 w-10 text-center">
                      No
                    </th>
                    <th rowSpan={2} className="border border-black px-3 py-1.5 text-center">
                      ASPEK YANG DINILAI
                    </th>
                    <th colSpan={2} className="border border-black px-2 py-1 text-center">
                      NILAI
                    </th>
                  </tr>
                  <tr>
                    <th className="border border-black px-2 py-1 w-20 text-center">ANGKA</th>
                    <th className="border border-black px-3 py-1 w-44 text-center">HURUF</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 text-center font-bold">A</td>
                    <td className="border border-black px-2.5 py-1 font-bold uppercase">
                      NON TEKNIS
                    </td>
                    <td className="border border-black px-2 py-1" />
                    <td className="border border-black px-2 py-1" />
                  </tr>
                  {nonTeknisRows.map((row) => (
                    <tr key={row.label}>
                      <td className="border border-black px-2 py-0.5 text-center">{row.no}</td>
                      <td className="border border-black px-2.5 py-0.5">{row.label}</td>
                      <td className="border border-black px-2 py-0.5 text-center">{row.score}</td>
                      <td className="border border-black px-2.5 py-0.5">
                        {terbilangNilai(row.score)}
                      </td>
                    </tr>
                  ))}

                  <tr>
                    <td className="border border-black px-2 py-1 text-center font-bold">B</td>
                    <td className="border border-black px-2.5 py-1 font-bold uppercase">
                      KOMPETENSI KEAHLIAN
                    </td>
                    <td className="border border-black px-2 py-1" />
                    <td className="border border-black px-2 py-1" />
                  </tr>
                  {keahlianRows.map((row) => (
                    <tr key={row.label}>
                      <td className="border border-black px-2 py-0.5 text-center">{row.no}</td>
                      <td className="border border-black px-2.5 py-0.5">{row.label}</td>
                      <td className="border border-black px-2 py-0.5 text-center">{row.score}</td>
                      <td className="border border-black px-2.5 py-0.5">
                        {terbilangNilai(row.score)}
                      </td>
                    </tr>
                  ))}

                  <tr>
                    <td className="border border-black px-2 py-1" />
                    <td className="border border-black px-2.5 py-1" />
                    <td className="border border-black px-2 py-1" />
                    <td className="border border-black px-2 py-1" />
                  </tr>

                  <tr>
                    <td className="border border-black px-2 py-1 text-center font-bold">C</td>
                    <td className="border border-black px-2.5 py-1 font-bold uppercase">
                      KEHADIRAN SELAMA MELAKSANAKAN PRAKTIK
                    </td>
                    <td className="border border-black px-2 py-1" />
                    <td className="border border-black px-2 py-1" />
                  </tr>
                  {kehadiranRows.map((row) => (
                    <tr key={row.label}>
                      <td className="border border-black px-2 py-0.5 text-center">{row.no}</td>
                      <td className="border border-black px-2.5 py-0.5">{row.label}</td>
                      <td className="border border-black px-2 py-0.5 text-center">
                        {row.count > 0 ? row.count : '-'}
                      </td>
                      <td className="border border-black px-2.5 py-0.5">
                        {row.count > 0 ? `${row.count} Hari` : ''}
                      </td>
                    </tr>
                  ))}

                  <tr>
                    <td className="border border-black px-2 py-1" />
                    <td className="border border-black px-2.5 py-1 font-bold uppercase">JUMLAH</td>
                    <td className="border border-black px-2 py-1 text-center font-bold">
                      {summary.jumlah}
                    </td>
                    <td className="border border-black px-2 py-1" />
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1" />
                    <td className="border border-black px-2.5 py-1 font-bold uppercase">
                      JUMLAH NILAI RATA-RATA
                    </td>
                    <td className="border border-black px-2 py-1 text-center font-bold">
                      {summary.rataRataLabel}
                    </td>
                    <td className="border border-black px-2 py-1" />
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bottom Legend + Digital QR Verification Box */}
            <div className="grid grid-cols-12 gap-4 pt-5 items-start">
              <div className="col-span-5 text-[11px] leading-relaxed">
                <p className="font-bold uppercase mb-1">PREDIKAT NILAI</p>
                <p>1. 100 - 85 &nbsp;= Sangat Baik</p>
                <p>2. 84 &nbsp;- 70 &nbsp;= Baik</p>
                <p>3. 69 &nbsp;- 55 &nbsp;= Cukup</p>
                <p>4. 54 &nbsp;- 40 &nbsp;= Kurang</p>
              </div>

              <div className="col-span-7 flex justify-end">{renderDigitalSignatureBox(false)}</div>
            </div>
          </div>
        ) : (
          /* =================================================================
             3. SURAT KETERANGAN TELAH MELAKUKAN PENELITIAN (QR Verified)
          ================================================================== */
          <div className="min-w-[650px] max-w-[780px] mx-auto bg-white p-5 sm:p-7 font-bookman text-black border border-slate-300 print:border-none">
            {/* Official Kop Surat */}
            <div className="border-b-[3px] border-black pb-2.5 mb-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 shrink-0 flex items-center justify-center">
                  {!emblemError ? (
                    <img
                      src="/assets/aistudio/ArtiLambang_5f4f862e.png"
                      alt="Lambang Provinsi Banten"
                      onError={() => setEmblemError(true)}
                      className="w-16 h-16 object-contain mix-blend-multiply"
                    />
                  ) : (
                    <span className="font-bold text-xs">BANTEN</span>
                  )}
                </div>
                <div className="flex-1 text-center leading-tight">
                  <p className="text-[14px] font-bold tracking-wide uppercase">
                    PEMERINTAH PROVINSI BANTEN
                  </p>
                  <h2 className="text-[22px] font-extrabold tracking-wide uppercase text-black">
                    DINAS PERHUBUNGAN
                  </h2>
                  <p className="font-sans text-[10.5px] text-black mt-0.5">
                    Kawasan Pusat Pemerintahan Provinsi Banten (KP3B)
                  </p>
                  <p className="font-sans text-[10.5px] text-black">
                    Jalan Syeh Nawawi Albantani, Curug, Palima, Kota Serang - Banten
                  </p>
                  <p className="font-sans text-[10.5px] text-black">
                    Laman https://dishub.bantenprov.go.id, Pos-el dishub@bantenprov.go.id, Kode Pos
                    42712
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 leading-relaxed text-[13px]">
              <div className="text-center mb-4">
                <h3 className="text-[16px] font-bold uppercase underline tracking-wide">
                  Surat Keterangan Telah Melakukan Penelitian
                </h3>
                <p className="text-[12px] mt-1">Nomor: {docCode}</p>
              </div>

              <p className="text-justify">
                Yang bertanda tangan di bawah ini, Kepala Dinas Perhubungan Provinsi Banten
                menerangkan dengan sesungguhnya bahwa mahasiswa/peneliti di bawah ini:
              </p>

              <table className="w-full text-[13px]">
                <tbody>
                  <tr>
                    <td className="py-1 w-48 font-semibold">Nama Lengkap</td>
                    <td className="py-1 w-4">:</td>
                    <td className="py-1 font-bold">{participant.nama}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">NIM</td>
                    <td className="py-1">:</td>
                    <td className="py-1">{participant.nimNisn}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">Perguruan Tinggi</td>
                    <td className="py-1">:</td>
                    <td className="py-1">{participant.instansi}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">Program Studi / Jurusan</td>
                    <td className="py-1">:</td>
                    <td className="py-1">{participant.jurusan}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">Kategori Kegiatan</td>
                    <td className="py-1">:</td>
                    <td className="py-1">Penelitian / Pengambilan Data</td>
                  </tr>
                  {participant.penempatanBidang && (
                    <tr>
                      <td className="py-1 font-semibold">Penempatan Bidang</td>
                      <td className="py-1">:</td>
                      <td className="py-1">{participant.penempatanBidang}</td>
                    </tr>
                  )}
                  <tr>
                    <td className="py-1 font-semibold">Periode Penelitian</td>
                    <td className="py-1">:</td>
                    <td className="py-1">
                      {formatTanggalIndo(participant.tanggalMulai)} s.d.{' '}
                      {formatTanggalIndo(participant.tanggalSelesai)}
                    </td>
                  </tr>
                  {participant.pembimbing && (
                    <tr>
                      <td className="py-1 font-semibold">Pembimbing</td>
                      <td className="py-1">:</td>
                      <td className="py-1">{participant.pembimbing}</td>
                    </tr>
                  )}
                </tbody>
              </table>

              <p className="text-justify">
                Benar telah melaksanakan kegiatan penelitian, wawancara, dan pengambilan data di
                lingkungan <strong>Dinas Perhubungan Provinsi Banten</strong> dengan judul:
              </p>

              <div className="my-3 p-4 bg-slate-50 border border-slate-400 italic font-semibold text-center">
                &ldquo;{participant.judulPenelitian}&rdquo;
              </div>

              <p className="text-justify">
                Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.
              </p>

              <div className="flex justify-end pt-6">{renderDigitalSignatureBox(false)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
