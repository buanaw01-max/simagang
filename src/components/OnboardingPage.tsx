import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  FileText,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  AdminRequestRecord,
  JenjangPendidikan,
  JenisKegiatan,
  ParticipantProfile,
} from '../types/simagang';

interface OnboardingPageProps {
  user: User;
  existingAdminRequest: AdminRequestRecord | null;
  onAdminRequestUpdated: (req: AdminRequestRecord) => void;
  onRefreshAdminStatus: () => Promise<void>;
  onCompleted: (profile: ParticipantProfile) => void;
  onLogout: () => void;
}

interface SelectedCardFile {
  name: string;
  size: string;
  mimeType: string;
  dataUrl: string;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const maxWidth = 840;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.72);
        resolve(compressed);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function OnboardingPage({
  user,
  existingAdminRequest,
  onAdminRequestUpdated,
  onRefreshAdminStatus,
  onCompleted,
  onLogout,
}: OnboardingPageProps) {
  const [roleMode, setRoleMode] = useState<'participant' | 'adminRequest'>(
    existingAdminRequest ? 'adminRequest' : 'participant'
  );

  // Participant state
  const [nama, setNama] = useState(user.displayName || '');
  const [nimNisn, setNimNisn] = useState('');
  const [tempatTanggalLahir, setTempatTanggalLahir] = useState('');
  const [instansi, setInstansi] = useState('');
  const [jurusan, setJurusan] = useState('');
  const [jenjang, setJenjang] = useState<JenjangPendidikan>('Mahasiswa');
  const [jenisKegiatan, setJenisKegiatan] = useState<JenisKegiatan>('Magang');
  const [judulPenelitian, setJudulPenelitian] = useState('');
  const [pembimbing, setPembimbing] = useState('');
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalSelesai, setTanggalSelesai] = useState('');
  const [kartuFile, setKartuFile] = useState<SelectedCardFile | null>(null);
  const [processingFile, setProcessingFile] = useState(false);

  // Admin request state
  const [adminNama, setAdminNama] = useState(user.displayName || '');
  const [adminJabatan, setAdminJabatan] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [logoError, setLogoError] = useState(false);

  const handleJenjangChange = (val: JenjangPendidikan) => {
    setJenjang(val);
    if (val === 'SMK') {
      setJenisKegiatan('PKL');
      setJudulPenelitian('');
    } else {
      setJenisKegiatan('Magang');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) {
      setKartuFile(null);
      return;
    }
    const sizeKB = Math.max(1, Math.round(file.size / 1024));
    const sizeText = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

    if (file.type.startsWith('image/')) {
      setProcessingFile(true);
      try {
        const compressedUrl = await compressImageToDataUrl(file);
        if (compressedUrl.length > 440000) {
          setError('Ukuran foto terlalu besar. Gunakan foto kartu yang lebih ringkas.');
          setKartuFile(null);
        } else {
          setKartuFile({
            name: file.name.slice(0, 200),
            size: sizeText,
            mimeType: 'image/jpeg',
            dataUrl: compressedUrl,
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memproses foto kartu identitas.');
        setKartuFile(null);
      } finally {
        setProcessingFile(false);
      }
    } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setKartuFile({
        name: file.name.slice(0, 200),
        size: sizeText,
        mimeType: 'application/pdf',
        dataUrl: '',
      });
    } else {
      setError('Format file harus berupa gambar (JPG/PNG) atau dokumen PDF.');
      setKartuFile(null);
    }
  };

  const handleSubmitParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanNama = nama.trim().slice(0, 120);
    const cleanNim = nimNisn.trim().slice(0, 40);
    const cleanTtl = tempatTanggalLahir.trim().slice(0, 120);
    const cleanInstansi = instansi.trim().slice(0, 160);
    const cleanJurusan = jurusan.trim().slice(0, 120);
    const cleanPembimbing = pembimbing.trim().slice(0, 120);
    const effectiveJenis: JenisKegiatan = jenjang === 'SMK' ? 'PKL' : jenisKegiatan;
    const cleanJudul =
      effectiveJenis === 'Penelitian' ? judulPenelitian.trim().slice(0, 300) : '';

    if (cleanNama.length < 2) {
      setError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (cleanNim.length < 3) {
      setError('NIM atau NISN minimal 3 karakter.');
      return;
    }
    if (cleanInstansi.length < 2) {
      setError('Asal Sekolah atau Kampus wajib diisi.');
      return;
    }
    if (cleanJurusan.length < 2) {
      setError('Jurusan atau Program Studi wajib diisi.');
      return;
    }
    if (!tanggalMulai || !tanggalSelesai) {
      setError('Periode mulai dan selesai wajib diisi.');
      return;
    }
    if (tanggalSelesai < tanggalMulai) {
      setError('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
      return;
    }
    if (effectiveJenis === 'Penelitian' && cleanJudul.length < 3) {
      setError('Untuk kategori Penelitian, wajib mengisi Judul Penelitian minimal 3 karakter.');
      return;
    }
    if (!kartuFile) {
      setError(
        'Wajib mengunggah Kartu Tanda Mahasiswa (KTM) atau Kartu Pelajar sebelum melanjutkan.'
      );
      return;
    }

    setSubmitting(true);
    const uid = user.uid;
    const googleEmail = (user.email || '').slice(0, 160);

    try {
      const batch = writeBatch(db);
      const participantRef = doc(db, 'participants', uid);
      const idCardRef = doc(db, 'participants', uid, 'private', 'idCard');

      batch.set(participantRef, {
        uid,
        googleEmail,
        nama: cleanNama,
        nimNisn: cleanNim,
        tempatTanggalLahir: cleanTtl,
        jenjang,
        jenisKegiatan: effectiveJenis,
        instansi: cleanInstansi,
        jurusan: cleanJurusan,
        tanggalMulai,
        tanggalSelesai,
        judulPenelitian: cleanJudul,
        pembimbing: cleanPembimbing,
        penempatanBidang: '',
        statusVerifikasi: 'menunggu',
        catatanVerifikasi: '',
        kartuNama: kartuFile.name,
        kartuTipe: kartuFile.mimeType,
        kartuUkuran: kartuFile.size,
        sertifikatDisahkan: false,
        tanggalPengesahan: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(idCardRef, {
        uid,
        name: kartuFile.name,
        size: kartuFile.size,
        mimeType: kartuFile.mimeType,
        dataUrl: kartuFile.dataUrl,
        uploadedAt: serverTimestamp(),
      });

      await batch.commit();

      onCompleted({
        uid,
        googleEmail,
        nama: cleanNama,
        nimNisn: cleanNim,
        tempatTanggalLahir: cleanTtl,
        jenjang,
        jenisKegiatan: effectiveJenis,
        instansi: cleanInstansi,
        jurusan: cleanJurusan,
        tanggalMulai,
        tanggalSelesai,
        judulPenelitian: cleanJudul,
        pembimbing: cleanPembimbing,
        penempatanBidang: '',
        statusVerifikasi: 'menunggu',
        catatanVerifikasi: '',
        kartuNama: kartuFile.name,
        kartuTipe: kartuFile.mimeType,
        kartuUkuran: kartuFile.size,
        sertifikatDisahkan: false,
        tanggalPengesahan: null,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `participants/${uid}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAdminRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanNama = adminNama.trim().slice(0, 120);
    const cleanJabatan = adminJabatan.trim().slice(0, 120);

    if (cleanNama.length < 2) {
      setError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (cleanJabatan.length < 2) {
      setError('Jabatan atau unit kerja wajib diisi.');
      return;
    }

    setSubmitting(true);
    const uid = user.uid;
    const email = (user.email || '').slice(0, 160);
    const path = `adminRequests/${uid}`;

    try {
      await setDoc(doc(db, 'adminRequests', uid), {
        uid,
        email,
        nama: cleanNama,
        jabatan: cleanJabatan,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      onAdminRequestUpdated({
        uid,
        email,
        nama: cleanNama,
        jabatan: cleanJabatan,
        status: 'pending',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshCheck = async () => {
    setCheckingStatus(true);
    try {
      await onRefreshAdminStatus();
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {!logoError && (
              <img
                src="/assets/aistudio/3_d16a0565.png"
                alt="Dishub Provinsi Banten"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-8 w-auto object-contain mix-blend-multiply"
              />
            )}
            <span className="font-display font-bold text-[#0C2148] text-base">SIMAGANG</span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-slate-300 text-[#0C2148] hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-6 space-y-4">
        {/* Role Selection Pills */}
        <div className="bg-white p-1.5 rounded-2xl border border-slate-200 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setRoleMode('participant');
              setError('');
            }}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              roleMode === 'participant'
                ? 'bg-[#1E3A6E] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#0C2148]'
            }`}
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>Daftar Peserta</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRoleMode('adminRequest');
              setError('');
            }}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              roleMode === 'adminRequest'
                ? 'bg-[#1E3A6E] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#0C2148]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Ajukan Akses Admin</span>
          </button>
        </div>

        {roleMode === 'adminRequest' ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-5">
            {existingAdminRequest?.status === 'pending' ? (
              <div className="text-center space-y-4 py-4">
                <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
                  <Clock className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h1 className="font-display text-xl font-bold text-[#0C2148]">
                    Menunggu Verifikasi Admin Utama
                  </h1>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed max-w-md mx-auto">
                    Pengajuan akses Admin atas nama <strong>{existingAdminRequest.nama}</strong> (
                    <span className="font-mono">{existingAdminRequest.email}</span>) sudah diterima.
                    Silakan minta Admin Utama ({BOOTSTRAPPED_ADMIN_EMAIL}) untuk memverifikasi akun
                    Anda di Panel Admin.
                  </p>
                </div>
                <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
                  <button
                    type="button"
                    disabled={checkingStatus}
                    onClick={() => void handleRefreshCheck()}
                    className="min-h-[48px] h-12 px-6 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${checkingStatus ? 'animate-spin' : ''}`}
                    />
                    <span>Cek Status Verifikasi</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="pb-4 border-b border-slate-200">
                  <p className="text-xs font-bold text-[#1E3A6E]">
                    Delegasi Admin Dishub Banten · {user.email}
                  </p>
                  <h1 className="font-display text-xl font-bold text-[#0C2148] mt-1">
                    Ajukan Verifikasi Admin Baru
                  </h1>
                  <p className="text-xs sm:text-sm text-[#475569] mt-1 leading-relaxed">
                    Jika Anda ditunjuk sebagai Admin Kepegawaian atau Pembimbing, lengkapi nama
                    dan jabatan di bawah ini agar dapat diverifikasi oleh Admin Utama.
                  </p>
                </div>

                {existingAdminRequest?.status === 'rejected' && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      Pengajuan sebelumnya ditolak. Anda dapat mengirim ulang data di bawah ini.
                    </span>
                  </div>
                )}

                {error && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={(e) => void handleSubmitAdminRequest(e)} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                      Nama Lengkap Pegawai / Admin <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={adminNama}
                      onChange={(e) => setAdminNama(e.target.value)}
                      placeholder="Contoh: H. Tubagus Aan Andriawan, SE., M.Si."
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                      Jabatan / Unit Kerja <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={adminJabatan}
                      onChange={(e) => setAdminJabatan(e.target.value)}
                      placeholder="Contoh: Kasubag Umum dan Kepegawaian"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[48px] h-12 px-6 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-amber-300" />
                    )}
                    <span>Kirim Permintaan Verifikasi Admin</span>
                  </button>
                </form>
              </>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7">
            <div className="pb-4 mb-5 border-b border-slate-200">
              <p className="text-xs font-bold text-[#1E3A6E]">
                Registrasi Peserta Baru · {user.email}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0C2148] mt-1">
                Lengkapi Data Diri &amp; Unggah Kartu Pengenal
              </h1>
              <p className="text-xs sm:text-sm text-[#475569] mt-1 leading-relaxed">
                Lengkapi data diri dan unggah KTM atau Kartu Pelajar sebelum menggunakan aplikasi.
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-start gap-2.5 text-xs sm:text-sm">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmitParticipant(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                    Nama Lengkap <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Nama sesuai KTM / Kartu Pelajar"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                    {jenjang === 'SMK' ? 'NISN' : 'NIM'} <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={nimNisn}
                    onChange={(e) => setNimNisn(e.target.value)}
                    placeholder={jenjang === 'SMK' ? 'Contoh: 0084512390' : 'Contoh: 3331230045'}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                  Tempat, Tanggal Lahir{' '}
                  <span className="font-normal text-[#475569]">(untuk Transkip Nilai)</span>
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={tempatTanggalLahir}
                  onChange={(e) => setTempatTanggalLahir(e.target.value)}
                  placeholder="Contoh: Serang, 14 Mei 2006"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                    Asal Sekolah / Kampus <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={instansi}
                    onChange={(e) => setInstansi(e.target.value)}
                    placeholder={
                      jenjang === 'SMK'
                        ? 'Contoh: SMKN 1 Kota Serang'
                        : 'Contoh: Universitas Sultan Ageng Tirtayasa'
                    }
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                    Jurusan / Program Studi <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={jurusan}
                    onChange={(e) => setJurusan(e.target.value)}
                    placeholder="Contoh: Teknik Informatika"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                      Jenjang Pendidikan <span className="text-red-600">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                      {(['SMK', 'Mahasiswa'] as const).map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => handleJenjangChange(item)}
                          className={`min-h-[40px] rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                            jenjang === item
                              ? 'bg-[#1E3A6E] text-white shadow-xs'
                              : 'text-[#475569] hover:text-[#0C2148]'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                      Kategori Kegiatan <span className="text-red-600">*</span>
                    </label>
                    {jenjang === 'SMK' ? (
                      <div className="min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-sm font-bold">
                        <span>PKL</span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                          <Lock className="w-3.5 h-3.5" /> Otomatis
                        </span>
                      </div>
                    ) : (
                      <select
                        value={jenisKegiatan}
                        onChange={(e) => setJenisKegiatan(e.target.value as JenisKegiatan)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                      >
                        <option value="Magang">Magang</option>
                        <option value="Penelitian">Penelitian</option>
                      </select>
                    )}
                  </div>
                </div>

                {jenjang === 'Mahasiswa' && jenisKegiatan === 'Penelitian' && (
                  <div>
                    <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                      Judul Penelitian / Skripsi <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      value={judulPenelitian}
                      onChange={(e) => setJudulPenelitian(e.target.value)}
                      placeholder="Tuliskan judul penelitian atau skripsi Anda..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                    Periode Mulai <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={tanggalMulai}
                    onChange={(e) => setTanggalMulai(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono tabular-nums text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                    Periode Selesai <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={tanggalSelesai}
                    onChange={(e) => setTanggalSelesai(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono tabular-nums text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                  Nama Pembimbing (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={pembimbing}
                  onChange={(e) => setPembimbing(e.target.value)}
                  placeholder="Nama pembimbing lapangan atau dosen/guru pembimbing"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <label className="block text-xs font-bold text-[#0C2148]">
                  Upload KTM / Kartu Pelajar <span className="text-red-600">*</span>
                </label>
                <label className="min-h-[56px] flex items-center justify-between px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] hover:bg-slate-100 cursor-pointer transition-colors gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {processingFile ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#1E3A6E] shrink-0" />
                    ) : (
                      <Upload className="w-5 h-5 text-[#1E3A6E] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#0C2148] truncate">
                        {processingFile
                          ? 'Memproses foto kartu...'
                          : kartuFile
                            ? `${kartuFile.name} (${kartuFile.size})`
                            : 'Pilih foto (JPG/PNG) atau PDF kartu pengenal'}
                      </p>
                      <p className="text-[11px] text-[#475569]">
                        Otomatis terkompresi agar aman tersimpan
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#1E3A6E] text-white shrink-0">
                    Pilih
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => void handleFileUpload(e)}
                  />
                </label>

                {kartuFile?.dataUrl && (
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                    <img
                      src={kartuFile.dataUrl}
                      alt="Pratinjau KTM atau Kartu Pelajar"
                      className="h-16 w-24 object-cover rounded-lg border border-slate-300"
                    />
                    <div className="text-xs text-[#475569] min-w-0">
                      <p className="font-bold text-[#0C2148] truncate">{kartuFile.name}</p>
                      <p className="mt-0.5">Pratinjau siap disimpan.</p>
                    </div>
                  </div>
                )}

                {kartuFile && !kartuFile.dataUrl && (
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2.5 text-xs text-[#0C2148]">
                    <FileText className="w-5 h-5 text-[#1E3A6E] shrink-0" />
                    <span className="truncate">
                      Dokumen: <strong>{kartuFile.name}</strong> ({kartuFile.size})
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting || processingFile}
                  className="w-full min-h-[48px] h-12 px-6 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                      <span>Menyimpan Data Diri...</span>
                    </>
                  ) : (
                    <>
                      <span>Simpan Data &amp; Masuk Beranda</span>
                      <ArrowRight className="w-4 h-4 text-amber-300" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
