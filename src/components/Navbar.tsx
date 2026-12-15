import { useState } from 'react';
import { LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { AppViewMode, ParticipantTab } from '../types/simagang';

interface NavbarProps {
  userName: string;
  isAdmin: boolean;
  viewMode: AppViewMode;
  setViewMode: (mode: AppViewMode) => void;
  activeTab: ParticipantTab;
  setActiveTab: (tab: ParticipantTab) => void;
  onLogout: () => void;
}

const PARTICIPANT_TABS: { id: ParticipantTab; label: string }[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'riwayat', label: 'Riwayat' },
  { id: 'jurnal', label: 'Jurnal' },
  { id: 'organisasi', label: 'Struktur' },
  { id: 'sertifikat', label: 'Sertifikat' },
  { id: 'profil', label: 'Profil' },
];

export default function Navbar({
  userName,
  isAdmin,
  viewMode,
  setViewMode,
  activeTab,
  setActiveTab,
  onLogout,
}: NavbarProps) {
  const [logoError, setLogoError] = useState(false);

  const visibilityClass = viewMode === 'participant' ? 'hidden md:block' : 'block';

  return (
    <header
      className={`${visibilityClass} md:sticky md:top-0 z-40 bg-white border-b border-slate-200 print:hidden`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          {/* Official Logo + Wordmark */}
          <button
            type="button"
            onClick={() => {
              if (viewMode === 'participant') setActiveTab('beranda');
            }}
            className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 rounded-lg cursor-pointer"
          >
            {!logoError ? (
              <img
                src="/assets/aistudio/3_d16a0565.png"
                alt="Logo Pemerintah Provinsi Banten dan Dinas Perhubungan"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-9 w-auto object-contain shrink-0 mix-blend-multiply"
              />
            ) : null}
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0C2148] whitespace-nowrap shrink-0">
              SIMAGANG
            </span>
          </button>

          {/* Navigation */}
          {viewMode === 'participant' ? (
            <nav aria-label="Menu Utama Peserta" className="flex items-center gap-6 h-full">
              {PARTICIPANT_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative h-full inline-flex items-center text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive ? 'text-[#1E3A6E]' : 'text-[#64748B] hover:text-[#0C2148]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E3A6E]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          ) : (
            <div className="text-xs sm:text-sm font-bold text-[#0C2148] whitespace-nowrap truncate">
              Panel Admin Kepegawaian
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'admin' ? 'participant' : 'admin')}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-[#1E3A6E] bg-[#E8EEF8] hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {viewMode === 'admin' ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Mode Peserta</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">Panel Admin</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              title={`Keluar (${userName})`}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white bg-[#1E3A6E] hover:bg-[#0C2148] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-amber-300" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
