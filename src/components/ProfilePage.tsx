import { useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  Loader2,
  LogOut,
  Pencil,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { formatTanggalIndo } from '../data/initialData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ParticipantProfile, StudentIdCard } from '../types/simagang';

interface ProfilePageProps {
  participant: ParticipantProfile;
  isAdmin: boolean;
  isPWAInstalled: boolean;
  onUpdatePembimbing: (pembimbing: string) => Promise<void>;
  onOpenInstallPrompt: () => void;
  onSwitchToAdmin: () => void;
  onLogout: () => void;
}

export default function ProfilePage({
  participant,
  isAdmin,
  isPWAInstalled,
  onUpdatePembimbing,
  onOpenInstallPrompt,
  onSwitchToAdmin,
  onLogout,
}: ProfilePageProps) {
  const [editingPembimbing, setEditingPembimbing] = useState(false);
  const [pembimbingInput, setPembimbingInput] = useState(participant.pembimbing || '');
  const [savingPembimbing, setSavingPembimbing] = useState(false);

  const [idModalOpen, setIdModalOpen] = useState(false);
  const [loadingIdCard, setLoadingIdCard] = useState(false);
  const [idCardData, setIdCardData] = useState<StudentIdCard | null>(null);

  const verificationStatus = participant.statusVerifikasi || 'menunggu';

  const handleOpenMyIdCard = async () => {
    setIdModalOpen(true);
    if (idCardData) return;
    setLoadingIdCard(true);
    const path = `participants/${participant.uid}/private/idCard`;
    try {
      const snap = await getDoc(doc(db, 'participants', participant.uid, 'private', 'idCard'));
      if (snap.exists()) {
        setIdCardData(snap.data() as StudentIdCard);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    } finally {
      setLoadingIdCard(false);
    }
  };

  const handleSavePembimbing = async () => {
    setSavingPembimbing(true);
    try {
      await onUpdatePembimbing(pembimbingInput.trim().slice(0, 120));
      setEditingPembimbing(false);
    } finally {
      setSavingPembimbing(false);
    }
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      <h1 className="font-display text-xl font-bold text-[#0C2148]">Profil Peserta</h1>

      {/* Identity Header Card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#E8EEF8] text-[#1E3A6E] flex items-center justify-center shrink-0">
            <User className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold text-[#0F172A] truncate">
              {participant.nama}
            </h2>
            <p className="text-xs font-mono tabular-nums text-[#1E3A6E] font-semibold mt-0.5">
              {participant.jenjang === 'SMK' ? 'NISN' : 'NIM'}: {participant.nimNisn}
            </p>
            <p className="text-xs text-[#475569] truncate mt-0.5">{participant.googleEmail}</p>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
          {verificationStatus === 'terverifikasi' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Terverifikasi Admin</span>
            </span>
          ) : verificationStatus === 'ditolak' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-bold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Data Ditolak</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
              <Clock className="w-3.5 h-3.5" />
              <span>Menunggu Verifikasi Admin</span>
            </span>
          )}
        </div>
        {verificationStatus === 'ditolak' && participant.catatanVerifikasi && (
          <p className="text-xs text-red-700 bg-red-50 p-2.5 rounded-xl border border-red-200">
            Catatan Admin: {participant.catatanVerifikasi}
          </p>
        )}
      </section>

      {/* Academic & Period Info */}
      <section className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        <div className="p-4 flex items-start gap-3">
          <GraduationCap className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#475569]">Jenjang &amp; Kategori</p>
            <p className="text-sm font-bold text-[#0F172A] mt-0.5">
              {participant.jenjang} · {participant.jenisKegiatan}
            </p>
            {participant.judulPenelitian && (
              <p className="text-xs text-[#475569] italic mt-1">
                &ldquo;{participant.judulPenelitian}&rdquo;
              </p>
            )}
          </div>
        </div>

        <div className="p-4 flex items-start gap-3">
          <Building2 className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#475569]">Asal Sekolah / Kampus</p>
            <p className="text-sm font-bold text-[#0F172A] mt-0.5">{participant.instansi}</p>
            <p className="text-xs text-[#475569] mt-0.5">{participant.jurusan}</p>
          </div>
        </div>

        <div className="p-4 flex items-start gap-3">
          <Briefcase className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#475569]">Penempatan Bidang (Ditentukan Admin)</p>
            <p className="text-sm font-bold text-[#0F172A] mt-0.5">
              {participant.penempatanBidang || 'Belum ditentukan oleh Admin'}
            </p>
          </div>
        </div>

        <div className="p-4 flex items-start gap-3">
          <Calendar className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#475569]">Periode Kegiatan</p>
            <p className="text-sm font-bold text-[#0F172A] mt-0.5">
              {formatTanggalIndo(participant.tanggalMulai)} s.d.{' '}
              {formatTanggalIndo(participant.tanggalSelesai)}
            </p>
          </div>
        </div>

        {/* Pembimbing */}
        <div className="p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <UserCheck className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs text-[#475569]">Pembimbing Lapangan</p>
                <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                  {participant.pembimbing || 'Belum ditentukan'}
                </p>
              </div>
            </div>
            {!editingPembimbing && (
              <button
                type="button"
                onClick={() => {
                  setPembimbingInput(participant.pembimbing || '');
                  setEditingPembimbing(true);
                }}
                className="min-h-[36px] px-3 py-1 rounded-full bg-[#F1F5F9] hover:bg-slate-200 text-[#1E3A6E] text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Ubah</span>
              </button>
            )}
          </div>

          {editingPembimbing && (
            <div className="pt-2 space-y-2">
              <input
                type="text"
                maxLength={120}
                value={pembimbingInput}
                onChange={(e) => setPembimbingInput(e.target.value)}
                placeholder="Nama pembimbing lapangan atau instansi"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={savingPembimbing}
                  onClick={() => void handleSavePembimbing()}
                  className="flex-1 min-h-[40px] rounded-full bg-[#1E3A6E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {savingPembimbing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPembimbing(false)}
                  className="min-h-[40px] px-4 rounded-full border border-slate-300 text-[#475569] text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Actions */}
      <section className="space-y-2.5">
        <button
          type="button"
          onClick={() => void handleOpenMyIdCard()}
          className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 flex items-center justify-between text-sm font-bold text-[#0C2148] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5 truncate">
            <CreditCard className="w-5 h-5 text-[#1E3A6E] shrink-0" />
            <span className="truncate">Lihat KTM / Kartu Pelajar ({participant.kartuNama})</span>
          </span>
        </button>

        {!isPWAInstalled && (
          <button
            type="button"
            onClick={onOpenInstallPrompt}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#E8EEF8] border border-blue-200 hover:bg-blue-100 flex items-center justify-between text-sm font-bold text-[#1E3A6E] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              <Download className="w-5 h-5 shrink-0" />
              <span>Instal Aplikasi SIMAGANG di HP</span>
            </span>
          </button>
        )}

        {isAdmin && (
          <button
            type="button"
            onClick={onSwitchToAdmin}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 hover:bg-amber-100 flex items-center justify-between text-sm font-bold text-amber-950 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0" />
              <span>Buka Panel Admin Kepegawaian</span>
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[48px] h-12 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </section>

      {/* Modal Preview ID Card */}
      {idModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden animate-fadeIn">
            <div className="px-5 py-4 bg-[#1E3A6E] text-white flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white">
                Kartu Pengenal Mahasiswa / Siswa
              </h3>
              <button
                type="button"
                onClick={() => setIdModalOpen(false)}
                aria-label="Tutup pratinjau kartu"
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {loadingIdCard ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#475569]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memuat kartu pengenal...</span>
                </div>
              ) : idCardData?.dataUrl ? (
                <div className="space-y-2">
                  <img
                    src={idCardData.dataUrl}
                    alt={`Kartu pengenal ${participant.nama}`}
                    className="w-full max-h-72 object-contain rounded-xl border border-slate-200 bg-slate-50"
                  />
                  <p className="text-xs text-[#475569] text-center">
                    {idCardData.name} ({idCardData.size})
                  </p>
                </div>
              ) : (
                <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
                  <FileText className="w-10 h-10 text-[#1E3A6E] mx-auto" />
                  <p className="text-sm font-bold text-[#0F172A]">{participant.kartuNama}</p>
                  <p className="text-xs text-[#475569]">
                    {participant.kartuTipe} · {participant.kartuUkuran}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIdModalOpen(false)}
                className="w-full min-h-[44px] h-11 rounded-full bg-[#1E3A6E] text-white text-sm font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
