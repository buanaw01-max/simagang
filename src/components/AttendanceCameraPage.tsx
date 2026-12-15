import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Camera, RefreshCw } from 'lucide-react';
import { AttendanceAction } from '../types/simagang';

interface AttendanceCameraPageProps {
  action: AttendanceAction;
  onBack: () => void;
  onCaptured: (photoDataUrl: string) => void;
}

export default function AttendanceCameraPage({
  action,
  onBack,
  onCaptured,
}: AttendanceCameraPageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [requesting, setRequesting] = useState(true);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError('');
    setRequesting(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setRequesting(false);
      setCameraError(
        'Browser atau perangkat Anda tidak mendukung akses kamera depan. Gunakan browser modern (Chrome atau Safari) melalui HTTPS.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 720 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraReady(true);
    } catch (err: unknown) {
      const name =
        typeof err === 'object' && err !== null && 'name' in err
          ? String((err as { name: string }).name)
          : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'Izin kamera ditolak. Ketuk ikon gembok / pengaturan di bilah alamat browser, izinkan akses Kamera untuk situs ini, lalu tekan tombol Coba Lagi.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(
          'Kamera depan tidak ditemukan pada perangkat ini. Pastikan kamera terpasang dan tidak dinonaktifkan.'
        );
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setCameraError(
          'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi kamera lain lalu coba kembali.'
        );
      } else {
        setCameraError(
          'Gagal membuka kamera depan. Pastikan izin kamera aktif dan koneksi aman (HTTPS).'
        );
      }
    } finally {
      setRequesting(false);
    }
  }, [stopCamera]);

  useEffect(() => {
    void startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !cameraReady) return;

    const srcW = video.videoWidth || 480;
    const srcH = video.videoHeight || 640;
    const targetW = Math.min(480, srcW);
    const targetH = Math.round((srcH / srcW) * targetW);

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Mirror horizontally to match front-camera selfie preview
    ctx.save();
    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, targetW, targetH);
    ctx.restore();

    let dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    if (dataUrl.length > 200000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.48);
    }

    stopCamera();
    onCaptured(dataUrl);
  };

  return (
    <div className="min-h-screen bg-[#0F172A] flex flex-col max-w-md mx-auto w-full shadow-xl">
      {/* Top App Bar */}
      <header className="h-16 flex-none bg-white flex items-center gap-2 px-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onBack();
          }}
          aria-label="Kembali"
          className="w-11 h-11 rounded-full flex items-center justify-center text-[#0C2148] hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-[22px] h-[22px]" />
        </button>
        <div>
          <h1 className="font-display text-[17px] font-bold text-[#0C2148] leading-tight">
            Catat Kehadiran
          </h1>
          <p className="text-xs text-[#475569]">
            {action === 'masuk' ? 'Foto Absen Masuk' : 'Foto Absen Pulang'}
          </p>
        </div>
      </header>

      {/* Camera Viewfinder */}
      <div className="relative flex-1 bg-[#475569] overflow-hidden flex flex-col items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover -scale-x-100 ${
            cameraReady ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {cameraError ? (
          <div className="relative z-10 mx-5 p-5 rounded-2xl bg-white text-[#0F172A] shadow-xl max-w-sm text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display font-bold text-base text-[#0C2148]">
                Izin Kamera Diperlukan
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{cameraError}</p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => void startCamera()}
                className="w-full min-h-[44px] h-11 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Coba Akses Kamera Lagi</span>
              </button>
              <button
                type="button"
                onClick={onBack}
                className="w-full min-h-[44px] h-11 rounded-full border border-slate-300 text-[#0C2148] font-bold text-sm hover:bg-slate-50 cursor-pointer"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center justify-center gap-5 pointer-events-none px-4">
            <div className="w-[230px] h-[300px] border-2 border-dashed border-white/95 rounded-full shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" />
            <span className="px-3.5 py-1.5 rounded-full bg-slate-900/70 text-white text-xs font-medium backdrop-blur-xs">
              {requesting ? 'Menyiapkan kamera depan...' : 'Posisikan wajah di dalam bingkai'}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Shutter Bar */}
      <div className="h-[156px] flex-none bg-[#0F172A] flex flex-col items-center justify-center gap-3 px-4">
        <button
          type="button"
          disabled={!cameraReady}
          onClick={handleCapture}
          aria-label="Ambil foto"
          className={`w-[72px] h-[72px] rounded-full border-4 border-[#0F172A] ring-3 transition-transform flex items-center justify-center ${
            cameraReady
              ? 'bg-white ring-white active:scale-95 cursor-pointer'
              : 'bg-slate-600 ring-slate-500 opacity-50 cursor-not-allowed'
          }`}
        >
          <Camera className="w-6 h-6 text-[#0C2148]" />
        </button>
        <p className="text-xs text-slate-300">
          {cameraReady ? 'Ketuk tombol bulat untuk mengambil foto' : 'Kamera belum aktif'}
        </p>
      </div>
    </div>
  );
}
