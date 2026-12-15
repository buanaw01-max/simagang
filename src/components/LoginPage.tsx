import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import PWAInstallBanner from './PWAInstallBanner';

function GoogleLogoBadge() {
  return (
    <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 shadow-xs">
      <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
    </span>
  );
}

interface LoginPageProps {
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

export default function LoginPage({ pwa }: LoginPageProps) {
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [logoError, setLogoError] = useState(false);
  const [stripError, setStripError] = useState(false);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Jendela masuk Google ditutup sebelum selesai. Silakan coba lagi.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Pop-up masuk diblokir oleh browser Anda. Mohon izinkan pop-up lalu coba kembali.'
        );
      } else {
        setAuthError(
          'Gagal masuk menggunakan akun Google. Pastikan koneksi internet stabil dan coba lagi.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-6 pb-8 flex flex-col justify-between gap-6">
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

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto">
          {/* Brand & Feature Intro */}
          <div className="lg:col-span-7 flex flex-col">
            <div>
              {!logoError ? (
                <img
                  src="/assets/aistudio/3_d16a0565.png"
                  alt="Dinas Perhubungan Provinsi Banten"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="h-10 sm:h-12 w-auto object-contain mix-blend-multiply"
                />
              ) : (
                <p className="font-display font-bold text-lg text-[#0C2148]">
                  Dishub Provinsi Banten
                </p>
              )}
            </div>

            <p className="mt-6 mb-2 text-xs leading-5 font-bold text-[#1E3A6E]">
              Dinas Perhubungan Provinsi Banten
              <br />
              KP3B Curug, Kota Serang
            </p>

            <h1 className="font-display text-[28px] leading-[34px] sm:text-4xl sm:leading-tight font-extrabold tracking-tight text-[#0C2148]">
              SIMAGANG — Absensi &amp; Kegiatan Harian Peserta
            </h1>

            <p className="mt-3 text-sm sm:text-base leading-[22px] text-[#475569] max-w-xl">
              Portal praktis untuk pencatatan absensi masuk dan pulang dengan verifikasi foto &amp;
              lokasi, jurnal kegiatan harian, pengenalan struktur organisasi dinas, serta pengesahan
              draft sertifikat bagi peserta PKL, Magang, dan Penelitian.
            </p>

            <ul className="mt-5 space-y-2.5 text-[13px] sm:text-sm leading-5 text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 text-emerald-600 font-bold shrink-0" aria-hidden="true">
                  <Check className="w-4 h-4 stroke-[2.75]" />
                </span>
                <span>Absen Masuk &amp; Pulang otomatis dengan foto kamera dan jam server WIB</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 text-emerald-600 font-bold shrink-0" aria-hidden="true">
                  <Check className="w-4 h-4 stroke-[2.75]" />
                </span>
                <span>Catatan kegiatan harian tersusun rapi untuk rekap pembimbing</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 text-emerald-600 font-bold shrink-0" aria-hidden="true">
                  <Check className="w-4 h-4 stroke-[2.75]" />
                </span>
                <span>Pratinjau &amp; cetak Draft Sertifikat atau Surat Keterangan Penelitian</span>
              </li>
            </ul>
          </div>

          {/* Login Card */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <div>
                <h2 className="font-display text-[19px] font-bold text-[#0C2148]">
                  Masuk ke Portal
                </h2>
                <p className="mt-1.5 text-[13px] leading-5 text-[#5B6B82]">
                  Gunakan akun Google Anda untuk memulai absensi harian, melengkapi data peserta
                  baru, atau mengelola data sebagai Admin Dishub.
                </p>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={() => void handleGoogleSignIn()}
                className="w-full min-h-[48px] h-12 px-5 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] disabled:opacity-60 text-white font-bold text-[15px] flex items-center justify-center gap-3 transition-colors shadow-sm cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-white" />
                ) : (
                  <GoogleLogoBadge />
                )}
                <span>{loading ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
              </button>

              <p className="text-[12px] leading-5 text-[#475569] pt-2 border-t border-slate-100">
                Pengguna baru wajib melengkapi data diri serta mengunggah foto/PDF KTM atau Kartu
                Pelajar pada langkah berikutnya.
              </p>
            </div>
          </div>
        </div>

        <footer className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-[#475569]">
            © 2026 Dinas Perhubungan Provinsi Banten · SIMAGANG PWA
          </p>
          {!stripError && (
            <img
              src="/assets/aistudio/Banten_Logos_and_Campaign_Branding_Strip_d20d7b78.png"
              alt="Logo Resmi Provinsi Banten dan Dishub Banten"
              referrerPolicy="no-referrer"
              onError={() => setStripError(true)}
              className="h-7 w-auto object-contain mix-blend-multiply"
            />
          )}
        </footer>
      </main>
    </div>
  );
}
