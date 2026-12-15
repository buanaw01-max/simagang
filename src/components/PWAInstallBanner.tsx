import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';

interface PWAInstallBannerProps {
  showBanner: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  hasNativePrompt: boolean;
  showInstructionsModal: boolean;
  onInstallClick: () => void;
  onDismiss: () => void;
  onCloseInstructions: () => void;
}

export default function PWAInstallBanner({
  showBanner,
  isInstalled,
  isIOS,
  hasNativePrompt,
  showInstructionsModal,
  onInstallClick,
  onDismiss,
  onCloseInstructions,
}: PWAInstallBannerProps) {
  if (isInstalled && !showInstructionsModal) return null;

  return (
    <>
      {showBanner && (
        <div
          role="region"
          aria-label="Notifikasi instal aplikasi"
          className="bg-[#1E3A6E] text-white rounded-2xl p-3.5 shadow-sm border border-[#0C2148]/20 flex items-center gap-3 print:hidden"
        >
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-amber-300" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-display font-bold text-xs sm:text-sm text-white leading-tight">
              Instal Aplikasi SIMAGANG
            </p>
            <p className="text-[11px] sm:text-xs text-slate-200 leading-snug mt-0.5">
              {isIOS
                ? 'Pasang di Layar Utama iPhone/iPad agar lebih cepat diakses.'
                : hasNativePrompt
                  ? 'Pasang di HP atau perangkat Anda untuk akses instan layar penuh.'
                  : 'Tambahkan ke layar utama perangkat agar siap dipakai kapan saja.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onInstallClick}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#0C2148] font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Instal</span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup notifikasi instal"
              className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {showInstructionsModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-fadeIn">
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E8EEF8] flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-[#1E3A6E]" />
                </div>
                <div>
                  <h2
                    id="pwa-guide-title"
                    className="font-display font-bold text-base text-[#0C2148]"
                  >
                    Cara Instal SIMAGANG di HP
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Berjalan di Android, iPhone/iPad, &amp; Desktop
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseInstructions}
                aria-label="Tutup panduan instal"
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-[#475569]">
              {isIOS ? (
                <ol className="space-y-3 list-decimal pl-5 leading-relaxed">
                  <li>
                    Pastikan Anda membuka halaman ini melalui browser <strong>Safari</strong> di
                    iPhone atau iPad.
                  </li>
                  <li>
                    Ketuk ikon <strong className="inline-flex items-center gap-1 text-[#0C2148]"><Share className="w-4 h-4 inline" /> Bagikan (Share)</strong> di bilah bawah atau atas Safari.
                  </li>
                  <li>
                    Gulir ke bawah lalu pilih{' '}
                    <strong className="text-[#0C2148]">Tambah ke Layar Utama (Add to Home Screen)</strong>.
                  </li>
                  <li>
                    Ketuk <strong className="text-[#0C2148]">Tambah (Add)</strong> di pojok kanan
                    atas. Ikon SIMAGANG akan muncul seperti aplikasi HP.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-3 list-decimal pl-5 leading-relaxed">
                  <li>
                    Buka menu browser Anda (ikon{' '}
                    <strong className="inline-flex items-center gap-0.5 text-[#0C2148]">
                      <MoreVertical className="w-4 h-4 inline" /> titik tiga
                    </strong>{' '}
                    di Chrome Android / Edge / Samsung Internet).
                  </li>
                  <li>
                    Pilih menu <strong className="text-[#0C2148]">Instal aplikasi</strong> atau{' '}
                    <strong className="text-[#0C2148]">Tambahkan ke layar utama</strong>.
                  </li>
                  <li>
                    Konfirmasi dengan menekan <strong className="text-[#0C2148]">Instal</strong>.
                    Aplikasi akan terbuka dalam mode layar penuh tanpa bilah alamat.
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={onCloseInstructions}
                className="w-full h-12 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Saya Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
