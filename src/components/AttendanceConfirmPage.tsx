import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  RefreshCw,
} from 'lucide-react';
import {
  calculateDistanceMeters,
  DISHUB_OFFICE_COORDS,
  formatDistanceLabel,
} from '../data/initialData';
import { ServerTimeSnapshot } from '../hooks/useServerClock';
import { AttendanceAction, ParticipantProfile } from '../types/simagang';

interface AttendanceConfirmPageProps {
  participant: ParticipantProfile;
  action: AttendanceAction;
  photoDataUrl: string;
  serverTime: ServerTimeSnapshot;
  isOnline: boolean;
  onRetake: () => void;
  onConfirm: (payload: {
    action: AttendanceAction;
    photoDataUrl: string;
    lokasi: string;
    lat: number;
    lng: number;
    jarakMeter: number;
  }) => Promise<void>;
}

interface GeoSnapshot {
  lat: number;
  lng: number;
  accuracy: number;
  jarakMeter: number;
  lokasiLabel: string;
}

function stampGeotagOnPhoto(
  rawDataUrl: string,
  lines: [string, string, string]
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(rawDataUrl);
    img.onload = () => {
      const w = img.width || 480;
      const h = img.height || 640;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, w, h);

      const stripH = Math.max(76, Math.round(h * 0.16));
      ctx.fillStyle = 'rgba(12, 33, 72, 0.84)';
      ctx.fillRect(0, h - stripH, w, stripH);

      const fontSize = Math.max(11, Math.round(w * 0.027));
      ctx.fillStyle = '#FBBF24';
      ctx.font = `700 ${fontSize}px sans-serif`;
      ctx.fillText(lines[0], 14, h - stripH + fontSize + 10);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 ${Math.max(10, fontSize - 1)}px sans-serif`;
      ctx.fillText(lines[1], 14, h - stripH + fontSize * 2 + 16);
      ctx.fillText(lines[2], 14, h - stripH + fontSize * 3 + 22);

      let result = canvas.toDataURL('image/jpeg', 0.65);
      if (result.length > 210000) {
        result = canvas.toDataURL('image/jpeg', 0.48);
      }
      resolve(result);
    };
    img.src = rawDataUrl;
  });
}

export default function AttendanceConfirmPage({
  participant,
  action,
  photoDataUrl,
  serverTime,
  isOnline,
  onRetake,
  onConfirm,
}: AttendanceConfirmPageProps) {
  const [locLoading, setLocLoading] = useState(true);
  const [locError, setLocError] = useState('');
  const [geo, setGeo] = useState<GeoSnapshot | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const fetchLocation = useCallback(() => {
    setLocLoading(true);
    setLocError('');

    if (!navigator.geolocation) {
      setLocLoading(false);
      setLocError(
        'Browser atau perangkat Anda tidak mendukung layanan lokasi (GPS). Gunakan perangkat atau browser yang mendukung geolokasi.'
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy = Math.round(pos.coords.accuracy || 0);
        const jarakMeter = calculateDistanceMeters(
          lat,
          lng,
          DISHUB_OFFICE_COORDS.lat,
          DISHUB_OFFICE_COORDS.lng
        );

        const latText = lat.toFixed(5);
        const lngText = lng.toFixed(5);
        let readableAddress =
          jarakMeter <= DISHUB_OFFICE_COORDS.radiusMeter
            ? `${DISHUB_OFFICE_COORDS.nama}, ${DISHUB_OFFICE_COORDS.alamat} (${latText}, ${lngText})`
            : `Koordinat ${latText}, ${lngText}`;

        try {
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 5000);
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
              latText
            )}&lon=${encodeURIComponent(lngText)}&accept-language=id`,
            { signal: controller.signal }
          );
          window.clearTimeout(timeoutId);
          if (resp.ok) {
            const data = (await resp.json()) as {
              display_name?: string;
              address?: {
                road?: string;
                suburb?: string;
                village?: string;
                city_district?: string;
                city?: string;
                county?: string;
                state?: string;
              };
            };
            const a = data.address;
            if (a) {
              const parts = [
                a.road,
                a.village || a.suburb || a.city_district,
                a.city || a.county,
                a.state,
              ].filter(Boolean);
              if (parts.length > 0) {
                readableAddress = `${parts.join(', ')} (${latText}, ${lngText})`;
              } else if (data.display_name) {
                readableAddress = `${data.display_name.slice(0, 140)} (${latText}, ${lngText})`;
              }
            }
          }
        } catch {
          // Keep fallback readableAddress
        }

        setGeo({
          lat,
          lng,
          accuracy,
          jarakMeter,
          lokasiLabel: readableAddress.slice(0, 250),
        });
        setLocLoading(false);
      },
      (err) => {
        setLocLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocError(
            'Izin lokasi ditolak. Aktifkan akses Lokasi (GPS) pada pengaturan browser Anda, lalu tekan "Perbarui lokasi".'
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setLocError(
            'Lokasi tidak tersedia saat ini. Pastikan GPS aktif dan sinyal memadai, lalu tekan "Perbarui lokasi".'
          );
        } else if (err.code === err.TIMEOUT) {
          setLocError(
            'Waktu pencarian lokasi habis. Pastikan GPS aktif lalu tekan "Perbarui lokasi".'
          );
        } else {
          setLocError('Gagal mendapatkan lokasi perangkat Anda.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  }, []);

  useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  const handleSubmit = async () => {
    if (!geo || locLoading || locError) return;
    if (!isOnline) {
      setSubmitError('Koneksi internet terputus. Tidak dapat mencatat absensi ke server.');
      return;
    }

    setSubmitError('');
    setSubmitting(true);
    try {
      const areaNote =
        geo.jarakMeter <= DISHUB_OFFICE_COORDS.radiusMeter
          ? 'AREA KANTOR DISHUB BANTEN'
          : formatDistanceLabel(geo.jarakMeter).toUpperCase();

      const stampedPhoto = await stampGeotagOnPhoto(photoDataUrl, [
        `GEOTAG SIMAGANG · ${action.toUpperCase()}`,
        `${serverTime.hariTanggalLabel} · ${serverTime.jamLengkap} WIB`,
        `${geo.lat.toFixed(5)}, ${geo.lng.toFixed(5)} · ${areaNote}`,
      ]);

      await onConfirm({
        action,
        photoDataUrl: stampedPhoto,
        lokasi: geo.lokasiLabel,
        lat: geo.lat,
        lng: geo.lng,
        jarakMeter: geo.jarakMeter,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Gagal mencatat absensi ke server. Silakan coba lagi.'
      );
      setSubmitting(false);
    }
  };

  const inOfficeArea = geo ? geo.jarakMeter <= DISHUB_OFFICE_COORDS.radiusMeter : false;
  const canSubmit = !locLoading && !locError && Boolean(geo) && isOnline && !submitting;

  return (
    <div className="min-h-screen bg-white flex flex-col max-w-md mx-auto w-full shadow-xs">
      {/* Header */}
      <header className="h-16 flex-none flex items-center gap-2 px-2 border-b border-slate-200">
        <button
          type="button"
          onClick={onRetake}
          aria-label="Ambil ulang foto"
          className="w-11 h-11 rounded-full flex items-center justify-center text-[#0C2148] hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-[22px] h-[22px]" />
        </button>
        <h1 className="font-display text-[17px] font-bold text-[#0C2148]">
          Catat Kehadiran
        </h1>
      </header>

      {/* Content */}
      <div className="flex-1 px-5 pt-5 pb-6 flex flex-col items-center gap-4">
        <div className="text-center leading-snug">
          <p className="text-[15px] font-bold text-[#0F172A]">{participant.nama}</p>
          <p className="text-[13px] font-mono tabular-nums text-[#475569] mt-0.5">
            {participant.nimNisn}
          </p>
        </div>

        {/* Captured Selfie with Live Geotag Preview */}
        <div className="relative w-[150px] h-[200px] rounded-[12px] bg-[#E8EEF8] overflow-hidden border border-slate-200 shadow-xs">
          <img
            src={photoDataUrl}
            alt="Foto verifikasi peserta"
            className="w-full h-full object-cover"
          />
          {geo && (
            <div className="absolute bottom-0 inset-x-0 bg-[#0C2148]/85 text-white px-2 py-1.5 text-[9px] leading-tight">
              <p className="font-bold text-amber-300">GEOTAG DISHUB</p>
              <p className="font-mono truncate">
                {geo.lat.toFixed(5)}, {geo.lng.toFixed(5)}
              </p>
            </div>
          )}
        </div>

        {/* Server Time Block */}
        <div className="w-48 text-center">
          <div className="pb-2 border-b border-slate-200 text-[13px] text-[#475569]">
            {action === 'masuk' ? 'Jam Masuk (Server)' : 'Jam Pulang (Server)'}
          </div>
          <div className="pt-2 font-mono tabular-nums text-lg font-bold text-[#0F172A]">
            {serverTime.jamLengkap}
          </div>
          <p className="text-[11px] text-[#475569] mt-0.5">{serverTime.hariTanggalLabel}</p>
        </div>

        {/* Geotag & Location Card */}
        {locError ? (
          <div className="self-stretch p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2.5 leading-relaxed">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{locError}</span>
          </div>
        ) : (
          <div className="self-stretch p-3.5 rounded-xl bg-[#F1F5F9] space-y-2">
            <div className="flex items-start gap-2.5 text-[13px] leading-5 text-[#0F172A]">
              {locLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#1E3A6E] shrink-0 mt-0.5" />
              ) : (
                <MapPin className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
              )}
              <span className="break-words">
                {locLoading ? 'Mengambil titik geotag GPS...' : geo?.lokasiLabel}
              </span>
            </div>

            {geo && (
              <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold ${
                    inOfficeArea
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-blue-100 text-[#1E3A6E]'
                  }`}
                >
                  {inOfficeArea ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <Navigation className="w-3 h-3" />
                  )}
                  <span>
                    {inOfficeArea
                      ? 'Dalam Area Kantor Dishub Banten'
                      : formatDistanceLabel(geo.jarakMeter)}
                  </span>
                </span>
                <span className="font-mono text-[#475569]">Akurasi ±{geo.accuracy} m</span>
              </div>
            )}
          </div>
        )}

        <div className="text-[13px] text-[#475569] flex items-center gap-1.5">
          <span>Lokasi tidak tepat?</span>
          <button
            type="button"
            onClick={fetchLocation}
            disabled={locLoading}
            className="min-h-[36px] inline-flex items-center gap-1 text-[#1E3A6E] font-bold hover:underline disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${locLoading ? 'animate-spin' : ''}`} />
            <span>Perbarui lokasi</span>
          </button>
        </div>

        {submitError && (
          <div className="self-stretch p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Primary Pill Button */}
        <div className="mt-auto self-stretch pt-2">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void handleSubmit()}
            className={`w-full min-h-[48px] h-12 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
              canSubmit
                ? 'bg-[#1E3A6E] hover:bg-[#0C2148] text-white cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mengambil Jam Server...</span>
              </>
            ) : action === 'masuk' ? (
              <>
                <LogIn className="w-[18px] h-[18px]" />
                <span>Catat Jam Masuk</span>
              </>
            ) : (
              <>
                <LogOut className="w-[18px] h-[18px]" />
                <span>Catat Jam Pulang</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
