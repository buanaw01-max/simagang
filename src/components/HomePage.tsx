import { useState } from 'react';
import {
  AlertCircle,
  Award,
  BookText,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  Network,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ServerTimeSnapshot } from '../hooks/useServerClock';
import { AttendanceAction, ParticipantTab, ParticipantWithLogs } from '../types/simagang';
import OfflineIndicator from './OfflineIndicator';
import PWAInstallBanner from './PWAInstallBanner';

interface HomePageProps {
  participant: ParticipantWithLogs;
  serverTime: ServerTimeSnapshot;
  serverSynced: boolean;
  isOnline: boolean;
  isAdmin: boolean;
  onStartAttendance: (action: AttendanceAction) => void;
  onNavigateTab: (tab: ParticipantTab) => void;
  onAddActivityClick: () => void;
  onSwitchToAdmin: () => void;
  pwa: {
    showBanner: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    hasNativePrompt: boolean;
    showInstructionsModal: boolean;
    triggerInstall: () => void;
    dismissBanner: () => void;
    closeInstructions: () => void;
  };
}

export default function HomePage({
  participant,
  serverTime,
  serverSynced,
  isOnline,
  isAdmin,
  onStartAttendance,
  onNavigateTab,
  onAddActivityClick,
  onSwitchToAdmin,
  pwa,
}: HomePageProps) {
  const [logoError, setLogoError] = useState(false);

  const todayAbsensi = participant.absensi.find((a) => a.tanggal === serverTime.tanggal);
  const todayKegiatan = participant.kegiatan.filter((k) => k.tanggal === serverTime.tanggal);

  const canCheckIn = isOnline && !todayAbsensi;
  const canCheckOut = isOnline && Boolean(todayAbsensi) && !todayAbsensi?.jamPulang;

  const jenisLabel =
    participant.jenisKegiatan === 'PKL'
      ? 'Peserta PKL'
      : participant.jenisKegiatan === 'Penelitian'
        ? 'Peserta Penelitian'
        : 'Peserta Magang';

  const verificationStatus = participant.statusVerifikasi || 'menunggu';

  return (
    <div className="space-y-5 animate-fadeIn">
      <PWAInstallBanner
        showBanner={pwa.showBanner}
        isInstalled={pwa.isInstalled}
        isIOS={pwa.isIOS}
        hasNativePrompt={pwa.hasNativePrompt}
        showInstructionsModal={pwa.showInstructionsModal}
        onInstallClick={() => void pwa.triggerInstall()}
        onDismiss={pwa.dismissBanner}
        onCloseInstructions={pwa.closeInstructions}
      />

      <OfflineIndicator isOnline={isOnline} />

      {/* Top Logo & Admin Quick Switch (Mobile) */}
      <div className="flex items-center justify-between gap-3">
        {!logoError ? (
          <img
            src="/assets/aistudio/3_d16a0565.png"
            alt="Dishub Provinsi Banten"
            referrerPolicy="no-referrer"
            onError={() => setLogoError(true)}
            className="h-8 w-auto object-contain mix-blend-multiply"
          />
        ) : (
          <span className="font-display font-bold text-base text-[#0C2148]">
            Dishub Banten
          </span>
        )}

        {isAdmin && (
          <button
            type="button"
            onClick={onSwitchToAdmin}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8EEF8] text-[#1E3A6E] text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Panel Admin</span>
          </button>
        )}
      </div>

      {/* Participant Identity & Live Server Clock */}
      <section className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('profil')}
          aria-label="Buka profil peserta"
          className="w-12 h-12 rounded-full bg-[#E8EEF8] flex items-center justify-center shrink-0 text-[#1E3A6E] hover:bg-blue-100 transition-colors cursor-pointer"
        >
          <User className="w-[22px] h-[22px]" />
        </button>

        <div className="flex-1 min-w-0 leading-5">
          <h1 className="font-display text-base font-bold text-[#0F172A] truncate">
            {participant.nama}
          </h1>
          <p className="text-[13px] text-[#475569] truncate">
            {jenisLabel}
            {participant.penempatanBidang ? ` · ${participant.penempatanBidang}` : ''}
          </p>
        </div>

        <div className="text-right leading-5 shrink-0">
          <p className="font-bold text-[13px] text-[#0F172A]">{serverTime.hariTanggalLabel}</p>
          <p className="font-mono tabular-nums text-[13px] text-[#475569]">
            {serverTime.jamLengkap} WIB
          </p>
        </div>
      </section>

      {/* Verification Status Strip */}
      {verificationStatus === 'terverifikasi' ? (
        <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs text-emerald-900">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Data &amp; KTM Terverifikasi Admin</span>
          </span>
          {participant.penempatanBidang && (
            <span className="font-bold text-emerald-800 truncate">
              {participant.penempatanBidang}
            </span>
          )}
        </div>
      ) : verificationStatus === 'ditolak' ? (
        <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-900">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Data / KTM Ditolak Admin</p>
            <p className="text-red-700 mt-0.5">
              {participant.catatanVerifikasi ||
                'Silakan hubungi admin kepegawaian Dishub Banten.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs text-amber-900">
          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Data &amp; KTM Anda sedang menunggu verifikasi Admin Dishub Banten.</span>
        </div>
      )}

      {/* Absensi Masuk / Pulang Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-2xs">
        <div className="flex gap-4">
          <div className="flex-1 text-center">
            <div className="pb-2.5 border-b border-slate-200 text-[13px] text-[#475569]">
              Absen Masuk
            </div>
            <div className="pt-3 font-mono tabular-nums text-lg font-bold text-[#0F172A]">
              {todayAbsensi?.jamMasukDetik || todayAbsensi?.jamMasuk || '--:--:--'}
            </div>
          </div>

          <div className="flex-1 text-center">
            <div className="pb-2.5 border-b border-slate-200 text-[13px] text-[#475569]">
              Absen Pulang
            </div>
            <div className="pt-3 font-mono tabular-nums text-lg font-bold text-[#0F172A]">
              {todayAbsensi?.jamPulangDetik || todayAbsensi?.jamPulang || '--:--:--'}
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            disabled={!canCheckIn}
            onClick={() => onStartAttendance('masuk')}
            className={`flex-1 min-h-[48px] h-12 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
              canCheckIn
                ? 'bg-[#1E3A6E] hover:bg-[#0C2148] text-white cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <LogIn className="w-[18px] h-[18px]" />
            <span>Masuk</span>
          </button>

          <button
            type="button"
            disabled={!canCheckOut}
            onClick={() => onStartAttendance('pulang')}
            className={`flex-1 min-h-[48px] h-12 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
              canCheckOut
                ? 'bg-[#1E3A6E] hover:bg-[#0C2148] text-white cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>Pulang</span>
          </button>
        </div>

        <p className="text-[11px] text-center text-[#475569] flex items-center justify-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-[#1E3A6E] shrink-0" />
          <span>
            {!isOnline
              ? 'Absensi membutuhkan koneksi internet aktif ke server.'
              : todayAbsensi?.jamPulang
                ? 'Absensi masuk dan pulang hari ini sudah selesai tercatat.'
                : todayAbsensi
                  ? 'Absen masuk tercatat. Tekan Pulang saat jam selesai kegiatan.'
                  : serverSynced
                    ? 'Absensi geotag Dishub Banten · Jam diverifikasi server WIB.'
                    : 'Menyinkronkan waktu server WIB...'}
          </span>
        </p>
      </section>

      {/* 4-Menu Shortcuts */}
      <section aria-label="Menu cepat" className="grid grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => onNavigateTab('riwayat')}
          className="flex flex-col items-center gap-2 py-1 text-xs font-medium text-slate-700 hover:text-[#0C2148] cursor-pointer"
        >
          <span className="w-14 h-14 bg-white border border-slate-200 rounded-[14px] flex items-center justify-center shadow-2xs">
            <Clock className="w-[26px] h-[26px] text-[#B45309]" />
          </span>
          <span>Absensi</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('jurnal')}
          className="flex flex-col items-center gap-2 py-1 text-xs font-medium text-slate-700 hover:text-[#0C2148] cursor-pointer"
        >
          <span className="w-14 h-14 bg-white border border-slate-200 rounded-[14px] flex items-center justify-center shadow-2xs">
            <BookText className="w-[26px] h-[26px] text-[#047857]" />
          </span>
          <span>Jurnal</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('organisasi')}
          className="flex flex-col items-center gap-2 py-1 text-xs font-medium text-slate-700 hover:text-[#0C2148] cursor-pointer"
        >
          <span className="w-14 h-14 bg-white border border-slate-200 rounded-[14px] flex items-center justify-center shadow-2xs">
            <Network className="w-[26px] h-[26px] text-[#BE185D]" />
          </span>
          <span>Struktur</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('sertifikat')}
          className="flex flex-col items-center gap-2 py-1 text-xs font-medium text-slate-700 hover:text-[#0C2148] cursor-pointer"
        >
          <span className="w-14 h-14 bg-white border border-slate-200 rounded-[14px] flex items-center justify-center shadow-2xs">
            <Award className="w-[26px] h-[26px] text-[#1E3A6E]" />
          </span>
          <span>Sertifikat</span>
        </button>
      </section>

      {/* Today's Activity Summary */}
      <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#0C2148]">
            Kegiatan hari ini
          </h2>
          {todayKegiatan.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigateTab('jurnal')}
              className="text-xs font-bold text-[#1E3A6E] hover:underline cursor-pointer"
            >
              Lihat semua
            </button>
          )}
        </div>

        {todayKegiatan.length === 0 ? (
          <div className="bg-white p-3.5 border border-slate-200 rounded-xl leading-5 text-[13px]">
            <p className="font-bold text-[#0F172A]">Belum ada catatan</p>
            <p className="text-[#475569] mt-0.5">
              Tulis kegiatan Anda agar bisa direkap pembimbing.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {todayKegiatan.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="bg-white p-3.5 border border-slate-200 rounded-xl text-[13px] leading-5"
              >
                <p className="text-[#0F172A]">{item.uraian}</p>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onAddActivityClick}
          className="w-full min-h-[48px] h-12 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <BookText className="w-[18px] h-[18px]" />
          <span>Tambah kegiatan</span>
        </button>
      </section>
    </div>
  );
}
