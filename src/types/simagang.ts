export type JenjangPendidikan = 'SMK' | 'Mahasiswa';

export type JenisKegiatan = 'PKL' | 'Magang' | 'Penelitian';

export type VerificationStatus = 'menunggu' | 'terverifikasi' | 'ditolak';

export type ParticipantTab =
  | 'beranda'
  | 'riwayat'
  | 'jurnal'
  | 'organisasi'
  | 'sertifikat'
  | 'profil';

export type AppViewMode = 'participant' | 'admin';

export type AttendanceAction = 'masuk' | 'pulang';

export interface TranscriptScores {
  disiplin: number;
  kerjaSama: number;
  prestasiKerja: number;
  inisiatif: number;
  sikap: number;
  kerajinan: number;
  tanggungJawab: number;
  pengetahuanPekerjaan: number;
  kualitasPekerjaan: number;
  kecepatanKerja: number;
  kerapihan: number;
  loyalitasKerja: number;
  sakit: number;
  izin: number;
  alfa: number;
}

export interface StudentIdCard {
  uid: string;
  name: string;
  size: string;
  mimeType: string;
  dataUrl: string;
}

export interface AbsensiRecord {
  id: string;
  uid: string;
  tanggal: string;
  jamMasuk: string;
  jamPulang: string | null;
  jamMasukDetik?: string;
  jamPulangDetik?: string | null;
  fotoMasuk?: string;
  fotoPulang?: string | null;
  lokasiMasuk?: string;
  lokasiPulang?: string | null;
  latMasuk?: number | null;
  lngMasuk?: number | null;
  jarakMasukMeter?: number | null;
  latPulang?: number | null;
  lngPulang?: number | null;
  jarakPulangMeter?: number | null;
}

export interface KegiatanRecord {
  id: string;
  uid: string;
  tanggal: string;
  uraian: string;
}

export interface ParticipantProfile {
  uid: string;
  googleEmail: string;
  nama: string;
  nimNisn: string;
  tempatTanggalLahir?: string;
  jenjang: JenjangPendidikan;
  jenisKegiatan: JenisKegiatan;
  instansi: string;
  jurusan: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  judulPenelitian: string;
  pembimbing?: string;
  penempatanBidang?: string;
  statusVerifikasi?: VerificationStatus;
  catatanVerifikasi?: string;
  kartuNama: string;
  kartuTipe: string;
  kartuUkuran: string;
  sertifikatDisahkan: boolean;
  tanggalPengesahan: string | null;
  kodeVerifikasi?: string | null;
  nomorSuratDisahkan?: string | null;
  nilaiTranskip?: TranscriptScores;
}

export interface ParticipantWithLogs extends ParticipantProfile {
  absensi: AbsensiRecord[];
  kegiatan: KegiatanRecord[];
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  nama?: string;
  jabatan?: string;
  verifiedBy?: string;
}

export interface AdminRequestRecord {
  uid: string;
  email: string;
  nama: string;
  jabatan: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface CertificateSettings {
  nomorSurat: string;
  tanggalPengesahan: string;
  namaKepalaDinas: string;
  pangkatKepalaDinas?: string;
  nipKepalaDinas: string;
}

export interface CertificateVerificationRecord {
  kodeVerifikasi: string;
  uid: string;
  nomorSurat: string;
  nama: string;
  nimNisn: string;
  jenjang: JenjangPendidikan;
  jenisKegiatan: JenisKegiatan;
  instansi: string;
  jurusan: string;
  penempatanBidang: string;
  judulPenelitian: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  tanggalPengesahan: string;
  predikat: string;
  namaPenandatangan: string;
  pangkatPenandatangan: string;
  nipPenandatangan: string;
  status: 'sah';
}
