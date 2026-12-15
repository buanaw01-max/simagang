import { useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  MapPin,
  Navigation,
} from 'lucide-react';
import {
  DISHUB_OFFICE_COORDS,
  formatDistanceLabel,
  formatTanggalIndo,
} from '../data/initialData';
import { AbsensiRecord } from '../types/simagang';

interface AttendanceHistoryPageProps {
  absensiList: AbsensiRecord[];
  onBack: () => void;
}

export default function AttendanceHistoryPage({
  absensiList,
  onBack,
}: AttendanceHistoryPageProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sorted = [...absensiList].sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke Beranda"
            className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0C2148] hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-[#0C2148]">
              Riwayat Absensi
            </h1>
            <p className="text-xs text-[#475569]">
              Daftar kehadiran per tanggal (Jam Server &amp; Geotag)
            </p>
          </div>
        </div>

        <span className="px-3 py-1.5 rounded-full bg-[#E8EEF8] text-[#1E3A6E] font-mono tabular-nums text-xs font-bold">
          {sorted.length} hari
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
          <CalendarCheck className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-display font-bold text-sm text-[#0C2148]">
            Belum Ada Riwayat Absensi
          </p>
          <p className="text-xs text-[#475569]">
            Ketuk tombol Masuk pada halaman Beranda untuk mencatat kehadiran pertama Anda.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((row) => {
            const isExpanded = expandedId === row.id;
            const hasDetails = Boolean(
              row.lokasiMasuk || row.lokasiPulang || row.fotoMasuk || row.fotoPulang
            );
            return (
              <div
                key={row.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-display font-bold text-sm text-[#0C2148]">
                      {formatTanggalIndo(row.tanggal)}
                    </p>
                    <p className="text-[11px] font-mono text-[#475569]">{row.tanggal}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      row.jamPulang
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {row.jamPulang ? 'Lengkap' : 'Belum Pulang'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div className="p-2.5 rounded-xl bg-[#F8FAFC]">
                    <p className="text-[11px] text-[#475569]">Jam Masuk</p>
                    <p className="font-mono tabular-nums font-bold text-sm text-emerald-700 mt-0.5">
                      {row.jamMasukDetik || row.jamMasuk}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F8FAFC]">
                    <p className="text-[11px] text-[#475569]">Jam Pulang</p>
                    <p className="font-mono tabular-nums font-bold text-sm text-[#1E3A6E] mt-0.5">
                      {row.jamPulangDetik || row.jamPulang || '--:--'}
                    </p>
                  </div>
                </div>

                {hasDetails && (
                  <>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : row.id)}
                      className="w-full min-h-[36px] flex items-center justify-between text-xs font-bold text-[#1E3A6E] pt-1 cursor-pointer"
                    >
                      <span>
                        {isExpanded
                          ? 'Sembunyikan foto & geotag'
                          : 'Lihat foto selfie & titik geotag'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="pt-2 border-t border-slate-100 space-y-3 text-xs text-[#475569]">
                        <div className="grid grid-cols-2 gap-3">
                          {row.fotoMasuk && (
                            <div className="space-y-1">
                              <p className="font-bold text-[#0C2148]">Foto Masuk</p>
                              <img
                                src={row.fotoMasuk}
                                alt={`Foto masuk ${row.tanggal}`}
                                className="w-full h-36 object-cover rounded-xl border border-slate-200"
                              />
                            </div>
                          )}
                          {row.fotoPulang && (
                            <div className="space-y-1">
                              <p className="font-bold text-[#0C2148]">Foto Pulang</p>
                              <img
                                src={row.fotoPulang}
                                alt={`Foto pulang ${row.tanggal}`}
                                className="w-full h-36 object-cover rounded-xl border border-slate-200"
                              />
                            </div>
                          )}
                        </div>
                        {row.lokasiMasuk && (
                          <div className="space-y-1">
                            <p className="flex items-start gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#1E3A6E] shrink-0 mt-0.5" />
                              <span>
                                <strong>Masuk:</strong> {row.lokasiMasuk}
                              </span>
                            </p>
                            {typeof row.jarakMasukMeter === 'number' && (
                              <p className="flex items-center gap-1.5 pl-5 text-[11px] font-semibold text-[#1E3A6E]">
                                <Navigation className="w-3 h-3" />
                                <span>
                                  {row.jarakMasukMeter <= DISHUB_OFFICE_COORDS.radiusMeter
                                    ? `Dalam area Dishub Banten (${row.jarakMasukMeter} m)`
                                    : formatDistanceLabel(row.jarakMasukMeter)}
                                </span>
                              </p>
                            )}
                          </div>
                        )}
                        {row.lokasiPulang && (
                          <div className="space-y-1">
                            <p className="flex items-start gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                              <span>
                                <strong>Pulang:</strong> {row.lokasiPulang}
                              </span>
                            </p>
                            {typeof row.jarakPulangMeter === 'number' && (
                              <p className="flex items-center gap-1.5 pl-5 text-[11px] font-semibold text-emerald-700">
                                <Navigation className="w-3 h-3" />
                                <span>
                                  {row.jarakPulangMeter <= DISHUB_OFFICE_COORDS.radiusMeter
                                    ? `Dalam area Dishub Banten (${row.jarakPulangMeter} m)`
                                    : formatDistanceLabel(row.jarakPulangMeter)}
                                </span>
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
