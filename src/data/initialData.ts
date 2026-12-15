import { CertificateSettings, JenisKegiatan, TranscriptScores } from '../types/simagang';

// Koordinat Resmi Kantor Dinas Perhubungan Provinsi Banten: 6°10'22.5"S 106°09'19.7"E
export const DISHUB_OFFICE_COORDS = {
  lat: -6.172917,
  lng: 106.155472,
  dms: '6°10\'22.5"S 106°09\'19.7"E',
  radiusMeter: 250,
  nama: 'Dinas Perhubungan Provinsi Banten',
  alamat: 'KP3B Curug, Jl. Syekh Nawawi Al-Bantani, Kota Serang',
};

export const BIDANG_PENEMPATAN_OPTIONS = [
  'Sekretariat Dinas',
  'Bidang Prasarana dan Perlengkapan Jalan',
  'Bidang Lalu Lintas Jalan',
  'Bidang Angkutan dan Pengembangan Transportasi',
  'Bidang Perhubungan Laut, Udara dan Perkeretaapian',
  'UPTD Pengelola Prasarana Perhubungan',
];

export const DEFAULT_CERTIFICATE_SETTINGS: CertificateSettings = {
  nomorSurat: '500.11/{KODE}/Dishub.01/2026',
  tanggalPengesahan: '2026-12-15',
  namaKepalaDinas: 'TRI NURTOPO, M.T.',
  pangkatKepalaDinas: 'Pembina Utama Muda',
  nipKepalaDinas: '19660530 199003 1 003',
};

export const DEFAULT_TRANSCRIPT_SCORES: TranscriptScores = {
  disiplin: 90,
  kerjaSama: 90,
  prestasiKerja: 90,
  inisiatif: 90,
  sikap: 90,
  kerajinan: 90,
  tanggungJawab: 90,
  pengetahuanPekerjaan: 85,
  kualitasPekerjaan: 90,
  kecepatanKerja: 90,
  kerapihan: 90,
  loyalitasKerja: 90,
  sakit: 0,
  izin: 0,
  alfa: 0,
};

export function mergeTranscriptScores(partial?: Partial<TranscriptScores>): TranscriptScores {
  return {
    ...DEFAULT_TRANSCRIPT_SCORES,
    ...(partial || {}),
  };
}

export function computeTranscriptSummary(partial?: Partial<TranscriptScores>) {
  const s = mergeTranscriptScores(partial);
  const items = [
    s.disiplin,
    s.kerjaSama,
    s.prestasiKerja,
    s.inisiatif,
    s.sikap,
    s.kerajinan,
    s.tanggungJawab,
    s.pengetahuanPekerjaan,
    s.kualitasPekerjaan,
    s.kecepatanKerja,
    s.kerapihan,
    s.loyalitasKerja,
  ];
  const jumlah = items.reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0);
  const rataRata = jumlah / items.length;
  const predikat = getPredikatNilai(rataRata);
  return {
    scores: s,
    jumlah,
    rataRata,
    rataRataLabel: rataRata.toFixed(2).replace('.', ','),
    predikat,
  };
}

export function getPredikatNilai(rataRata: number): string {
  if (rataRata >= 85) return 'SANGAT BAIK';
  if (rataRata >= 70) return 'BAIK';
  if (rataRata >= 55) return 'CUKUP';
  return 'KURANG';
}

export function terbilangNilai(n: number): string {
  const val = Math.max(0, Math.min(100, Math.round(n)));
  const satuan = [
    'Nol',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
  ];
  if (val === 100) return 'Seratus';
  if (val < 10) return satuan[val];
  if (val === 10) return 'Sepuluh';
  if (val === 11) return 'Sebelas';
  if (val < 20) return `${satuan[val - 10]} Belas`;
  const puluh = Math.floor(val / 10);
  const sisa = val % 10;
  return sisa === 0 ? `${satuan[puluh]} Puluh` : `${satuan[puluh]} Puluh ${satuan[sisa]}`;
}

export function buildVerificationCode(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || '000000';
  return `VERIF-DISHUB-2026-${clean}`;
}

export function formatCertificateNomor(
  template: string,
  uid: string,
  jenisKegiatan: JenisKegiatan
): string {
  const shortId = uid.slice(0, 6).toUpperCase();
  const base = (template || DEFAULT_CERTIFICATE_SETTINGS.nomorSurat).trim();
  const withCode = base.includes('{KODE}') ? base.replaceAll('{KODE}', shortId) : `${base}/${shortId}`;
  if (jenisKegiatan === 'Penelitian' && withCode.startsWith('500.11/')) {
    return `070/${withCode.slice('500.11/'.length)}`;
  }
  if (jenisKegiatan === 'Penelitian' && withCode.startsWith('800/')) {
    return `070/${withCode.slice(4)}`;
  }
  return withCode;
}

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatDistanceLabel(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || Number.isNaN(meters)) return '-';
  if (meters < 1000) return `${meters} m dari Kantor Dishub Banten`;
  return `${(meters / 1000).toFixed(2).replace('.', ',')} km dari Kantor Dishub Banten`;
}

export function formatTanggalIndo(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const monthIdx = parseInt(m, 10) - 1;
  if (monthIdx < 0 || monthIdx > 11) return dateStr;
  return `${parseInt(d, 10)} ${months[monthIdx]} ${y}`;
}
