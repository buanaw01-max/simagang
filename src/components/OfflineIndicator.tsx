import { WifiOff } from 'lucide-react';

interface OfflineIndicatorProps {
  isOnline: boolean;
}

export default function OfflineIndicator({ isOnline }: OfflineIndicatorProps) {
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl px-4 py-3 flex items-center gap-3 text-xs sm:text-sm print:hidden"
    >
      <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
      <span>
        <strong>Mode Offline:</strong> Koneksi internet terputus. Pencatatan absensi membutuhkan koneksi ke server.
      </span>
    </div>
  );
}
