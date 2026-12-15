import { Award, BookText, Home, User } from 'lucide-react';
import { ParticipantTab } from '../types/simagang';

interface BottomNavProps {
  activeTab: ParticipantTab;
  onSelectTab: (tab: ParticipantTab) => void;
}

const ITEMS: { id: ParticipantTab; label: string; icon: typeof Home }[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'jurnal', label: 'Jurnal', icon: BookText },
  { id: 'sertifikat', label: 'Sertifikat', icon: Award },
  { id: 'profil', label: 'Profil', icon: User },
];

export default function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi Bawah"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pt-1.5 pb-safe print:hidden"
    >
      <div className="max-w-md mx-auto grid grid-cols-4 items-center">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id ||
            ((activeTab === 'riwayat' || activeTab === 'organisasi') && item.id === 'beranda');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                isActive ? 'text-[#1E3A6E]' : 'text-[#64748B] hover:text-[#0C2148]'
              }`}
            >
              <Icon className="w-[22px] h-[22px]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
