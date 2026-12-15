import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import { formatTanggalIndo } from '../data/initialData';
import { db } from '../firebase';
import { CertificateVerificationRecord } from '../types/simagang';

interface PublicVerificationPageProps {
  kodeVerifikasi: string;
  onBackToApp: () => void;
}

export default function PublicVerificationPage({
  kodeVerifikasi,
  onBackToApp,
}: PublicVerificationPageProps) {
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<CertificateVerificationRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    let active = true;
    const cleanCode = kodeVerifikasi.trim();

    async function loadVerification() {
      setLoading(true);
      setNotFound(false);
      setRecord(null);

      if (!cleanCode || !/^[a-zA-Z0-9_-]{6,64}$/.test(cleanCode)) {
        if (active) {
          setNotFound(true);
          setLoading(false);
        }
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'verifications', cleanCode));
        if (!active) return;
        if (snap.exists()) {
          setRecord(snap.data() as CertificateVerificationRecord);
        } else {
          setNotFound(true);
        }
      } catch {
        if (active) {
          setNotFound(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadVerification();
    return () => {
      active = false;
    };
  }, [kodeVerifikasi]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between p-4 sm:p-6">
      <div className="w-full max-w-lg mx-auto space-y-5 pt-2">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[42px] px-4 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#0C2148] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke SIMAGANG</span>
          </button>

          {!logoError && (
            <img
              src="/assets/aistudio/3_d16a0565.png"
              alt="Dishub Provinsi Banten"
              onError={() => setLogoError(true)}
              className="h-8 w-auto object-contain mix-blend-multiply"
            />
          )}
        </div>

        {/* Title Header */}
        <div className="bg-[#1E3A6E] text-white rounded-2xl p-5 space-y-2 shadow-sm">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Sistem Verifikasi Digital QR</span>
          </div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-white">
            Verifikasi Keaslian Sertifikat Dishub Banten
          </h1>
          <p className="text-xs text-slate-200">
            Pemeriksaan keabsahan sertifikat PKL/Magang dan Surat Keterangan Penelitian Dinas
            Perhubungan Provinsi Banten.
          </p>
        </div>

        {/* Main Result Card */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <Loader2 className="w-7 h-7 animate-spin text-[#1E3A6E] mx-auto" />
            <p className="text-sm font-bold text-[#0C2148]">Memeriksa keaslian dokumen...</p>
            <p className="font-mono text-xs text-[#475569]">{kodeVerifikasi}</p>
          </div>
        ) : notFound || !record ? (
          <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-red-100 text-red-800 text-xs font-extrabold tracking-wide uppercase">
                DOKUMEN TIDAK TERDAFTAR / BELUM DISAHKAN
              </span>
              <h2 className="font-display text-base font-bold text-[#0C2148] mt-3">
                Kode Verifikasi Tidak Ditemukan
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] mt-1 leading-relaxed">
                Kode <span className="font-mono font-bold text-[#0F172A]">{kodeVerifikasi}</span>{' '}
                tidak terdaftar pada arsip resmi SIMAGANG Dinas Perhubungan Provinsi Banten atau
                pengesahannya telah dibatalkan oleh Admin.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-emerald-200 overflow-hidden shadow-xs">
            {/* Valid Banner */}
            <div className="p-5 bg-emerald-50 border-b border-emerald-200 flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="min-w-0">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-[11px] font-extrabold tracking-wide uppercase">
                  DOKUMEN ASLI &amp; TERDAFTAR
                </span>
                <p className="text-xs text-emerald-950 font-semibold mt-1.5">
                  Tanda Tangan Elektronik Terverifikasi · Dishub Provinsi Banten
                </p>
                <p className="font-mono text-xs font-bold text-emerald-800 mt-0.5 break-all">
                  {record.kodeVerifikasi}
                </p>
              </div>
            </div>

            {/* Verified Metadata */}
            <div className="divide-y divide-slate-100 text-sm">
              <div className="p-4 flex items-start gap-3">
                <FileCheck2 className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[#475569]">Nomor Surat Resmi</p>
                  <p className="font-mono font-bold text-[#0C2148] mt-0.5">{record.nomorSurat}</p>
                </div>
              </div>

              <div className="p-4 flex items-start gap-3">
                <User className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[#475569]">Nama Peserta</p>
                  <p className="font-bold text-[#0F172A] mt-0.5">{record.nama}</p>
                  <p className="font-mono text-xs text-[#475569] mt-0.5">
                    {record.jenjang === 'SMK' ? 'NISN/NIS' : 'NIM'}: {record.nimNisn}
                  </p>
                </div>
              </div>

              <div className="p-4 flex items-start gap-3">
                <Building2 className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[#475569]">Asal Sekolah / Kampus</p>
                  <p className="font-bold text-[#0F172A] mt-0.5">{record.instansi}</p>
                  <p className="text-xs text-[#475569] mt-0.5">{record.jurusan}</p>
                </div>
              </div>

              <div className="p-4 flex items-start gap-3">
                <GraduationCap className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[#475569]">Kategori &amp; Penempatan</p>
                  <p className="font-bold text-[#0F172A] mt-0.5">
                    {record.jenisKegiatan} ({record.jenjang})
                    {record.penempatanBidang ? ` · ${record.penempatanBidang}` : ''}
                  </p>
                  {record.judulPenelitian ? (
                    <p className="text-xs italic text-[#475569] mt-1">
                      &ldquo;{record.judulPenelitian}&rdquo;
                    </p>
                  ) : (
                    <p className="text-xs font-bold text-emerald-700 mt-0.5">
                      Predikat: {record.predikat}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[#475569]">Periode &amp; Tanggal Pengesahan</p>
                  <p className="font-bold text-[#0F172A] mt-0.5">
                    {formatTanggalIndo(record.tanggalMulai)} s.d.{' '}
                    {formatTanggalIndo(record.tanggalSelesai)}
                  </p>
                  <p className="text-xs text-emerald-700 font-semibold mt-0.5">
                    Disahkan pada {formatTanggalIndo(record.tanggalPengesahan)}
                  </p>
                </div>
              </div>

              <div className="p-4 flex items-start gap-3 bg-[#F8FAFC]">
                <Award className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[#475569]">Pejabat Penandatangan Elektronik</p>
                  <p className="font-bold text-[#0C2148] mt-0.5">{record.namaPenandatangan}</p>
                  <p className="text-xs text-[#475569]">
                    {record.pangkatPenandatangan
                      ? `${record.pangkatPenandatangan} · `
                      : ''}
                    NIP. {record.nipPenandatangan.replace(/^NIP\.?\s*/i, '')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="text-center text-xs text-[#475569] py-6">
        © 2026 Dinas Perhubungan Provinsi Banten · SIMAGANG Verifikasi Dokumen Digital
      </footer>
    </div>
  );
}
