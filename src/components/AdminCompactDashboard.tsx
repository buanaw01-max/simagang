import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  MapPin,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BIDANG_PENEMPATAN_OPTIONS,
  buildVerificationCode,
  computeTranscriptSummary,
  DEFAULT_CERTIFICATE_SETTINGS,
  formatCertificateNomor,
  formatDistanceLabel,
  formatTanggalIndo,
  mergeTranscriptScores,
} from '../data/initialData';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  AbsensiRecord,
  AdminRequestRecord,
  AdminUserRecord,
  CertificateSettings,
  KegiatanRecord,
  ParticipantProfile,
  StudentIdCard,
  TranscriptScores,
} from '../types/simagang';

interface AdminCompactDashboardProps {
  serverDate: string;
  currentUserEmail: string;
  currentUserUid: string;
  certificateSettings: CertificateSettings;
  onSimulateScanQr?: (kodeVerifikasi: string) => void;
}

type AdminSectionTab = 'peserta' | 'admin' | 'sertifikat';

const SCORE_FIELDS: { key: keyof TranscriptScores; label: string; group: 'A' | 'B' }[] = [
  { key: 'disiplin', label: 'A1. Disiplin', group: 'A' },
  { key: 'kerjaSama', label: 'A2. Kerja Sama', group: 'A' },
  { key: 'prestasiKerja', label: 'A3. Prestasi Kerja', group: 'A' },
  { key: 'inisiatif', label: 'A4. Inisiatip', group: 'A' },
  { key: 'sikap', label: 'A5. Sikap', group: 'A' },
  { key: 'kerajinan', label: 'A6. Kerajinan', group: 'A' },
  { key: 'tanggungJawab', label: 'A7. Tanggung Jawab', group: 'A' },
  { key: 'pengetahuanPekerjaan', label: 'B1. Pengetahuan Pekerjaan', group: 'B' },
  { key: 'kualitasPekerjaan', label: 'B2. Kualitas Pekerjaan', group: 'B' },
  { key: 'kecepatanKerja', label: 'B3. Kecepatan Kerja', group: 'B' },
  { key: 'kerapihan', label: 'B4. Kerapihan', group: 'B' },
  { key: 'loyalitasKerja', label: 'B5. Loyallitas Kerja', group: 'B' },
];

export default function AdminCompactDashboard({
  serverDate,
  currentUserEmail,
  currentUserUid,
  certificateSettings,
  onSimulateScanQr,
}: AdminCompactDashboardProps) {
  const [adminTab, setAdminTab] = useState<AdminSectionTab>('peserta');

  // Participants state
  const [participants, setParticipants] = useState<ParticipantProfile[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterJenis, setFilterJenis] = useState('Semua');

  // KTM & Verification modal
  const [ktmTarget, setKtmTarget] = useState<ParticipantProfile | null>(null);
  const [ktmData, setKtmData] = useState<StudentIdCard | null>(null);
  const [loadingKtm, setLoadingKtm] = useState(false);
  const [ktmZoomed, setKtmZoomed] = useState(false);
  const [catatanTolak, setCatatanTolak] = useState('');
  const [busyVerify, setBusyVerify] = useState(false);
  const [confirmDeleteParticipant, setConfirmDeleteParticipant] = useState(false);
  const [deletingParticipant, setDeletingParticipant] = useState(false);

  // Rekap, Penempatan Bidang, Pembimbing & Transkip Nilai modal
  const [rekapTarget, setRekapTarget] = useState<ParticipantProfile | null>(null);
  const [rekapAbsensi, setRekapAbsensi] = useState<AbsensiRecord[]>([]);
  const [rekapKegiatan, setRekapKegiatan] = useState<KegiatanRecord[]>([]);
  const [loadingRekap, setLoadingRekap] = useState(false);
  const [bidangInput, setBidangInput] = useState('');
  const [pembimbingInput, setPembimbingInput] = useState('');
  const [savingPlacement, setSavingPlacement] = useState(false);
  const [placementSavedMsg, setPlacementSavedMsg] = useState<string | null>(null);
  const [scoresInput, setScoresInput] = useState<TranscriptScores>(mergeTranscriptScores());
  const [savingScores, setSavingScores] = useState(false);
  const [scoresSavedMsg, setScoresSavedMsg] = useState<string | null>(null);
  const [zoomedSelfie, setZoomedSelfie] = useState<{ src: string; label: string } | null>(null);

  const [busyRatifyId, setBusyRatifyId] = useState<string | null>(null);

  // Admin Delegation & Requests state
  const [adminRequests, setAdminRequests] = useState<AdminRequestRecord[]>([]);
  const [activeAdmins, setActiveAdmins] = useState<AdminUserRecord[]>([]);
  const [busyAdminId, setBusyAdminId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  // Certificate Settings state
  const [nomorSuratInput, setNomorSuratInput] = useState(certificateSettings.nomorSurat);
  const [tglPengesahanInput, setTglPengesahanInput] = useState(
    certificateSettings.tanggalPengesahan
  );
  const [namaKadisInput, setNamaKadisInput] = useState(certificateSettings.namaKepalaDinas);
  const [pangkatKadisInput, setPangkatKadisInput] = useState(
    certificateSettings.pangkatKepalaDinas || DEFAULT_CERTIFICATE_SETTINGS.pangkatKepalaDinas || ''
  );
  const [nipKadisInput, setNipKadisInput] = useState(certificateSettings.nipKepalaDinas);
  const [savingCertSettings, setSavingCertSettings] = useState(false);
  const [certSettingsMsg, setCertSettingsMsg] = useState<string | null>(null);
  const [certSettingsErr, setCertSettingsErr] = useState<string | null>(null);

  useEffect(() => {
    setNomorSuratInput(certificateSettings.nomorSurat);
    setTglPengesahanInput(certificateSettings.tanggalPengesahan);
    setNamaKadisInput(certificateSettings.namaKepalaDinas);
    setPangkatKadisInput(
      certificateSettings.pangkatKepalaDinas ||
        DEFAULT_CERTIFICATE_SETTINGS.pangkatKepalaDinas ||
        ''
    );
    setNipKadisInput(certificateSettings.nipKepalaDinas);
  }, [certificateSettings]);

  // Subscribe participants
  useEffect(() => {
    const participantsQuery = query(collection(db, 'participants'), limit(150));
    const unsubscribe = onSnapshot(
      participantsQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as ParticipantProfile);
        setParticipants(list);
        setLoadingList(false);
      },
      (error) => {
        setLoadingList(false);
        handleFirestoreError(error, OperationType.LIST, 'participants');
      }
    );
    return unsubscribe;
  }, []);

  // Subscribe admin requests & active admins
  useEffect(() => {
    const reqQuery = query(collection(db, 'adminRequests'), limit(100));
    const unsubReq = onSnapshot(
      reqQuery,
      (snapshot) => {
        setAdminRequests(snapshot.docs.map((d) => d.data() as AdminRequestRecord));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'adminRequests');
      }
    );

    const adminsQuery = query(collection(db, 'admins'), limit(100));
    const unsubAdmins = onSnapshot(
      adminsQuery,
      (snapshot) => {
        setActiveAdmins(snapshot.docs.map((d) => d.data() as AdminUserRecord));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'admins');
      }
    );

    return () => {
      unsubReq();
      unsubAdmins();
    };
  }, []);

  const stats = useMemo(() => {
    const total = participants.length;
    const disahkan = participants.filter((p) => p.sertifikatDisahkan).length;
    const menungguVerifikasi = participants.filter(
      (p) => !p.statusVerifikasi || p.statusVerifikasi === 'menunggu'
    ).length;
    return { total, disahkan, menungguVerifikasi };
  }, [participants]);

  const pendingAdminRequests = useMemo(
    () => adminRequests.filter((r) => r.status === 'pending'),
    [adminRequests]
  );

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participants.filter((p) => {
      const matchJenis = filterJenis === 'Semua' || p.jenisKegiatan === filterJenis;
      const matchSearch =
        !q ||
        p.nama.toLowerCase().includes(q) ||
        p.nimNisn.toLowerCase().includes(q) ||
        p.instansi.toLowerCase().includes(q) ||
        p.googleEmail.toLowerCase().includes(q) ||
        (p.penempatanBidang || '').toLowerCase().includes(q);
      return matchJenis && matchSearch;
    });
  }, [participants, filterJenis, searchQuery]);

  // KTM & Verification Handlers
  const handleOpenKtm = async (p: ParticipantProfile) => {
    setKtmTarget(p);
    setKtmData(null);
    setKtmZoomed(false);
    setCatatanTolak(p.catatanVerifikasi || '');
    setConfirmDeleteParticipant(false);
    setLoadingKtm(true);
    const path = `participants/${p.uid}/private/idCard`;
    try {
      const snap = await getDoc(doc(db, 'participants', p.uid, 'private', 'idCard'));
      if (snap.exists()) {
        setKtmData(snap.data() as StudentIdCard);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    } finally {
      setLoadingKtm(false);
    }
  };

  const handleVerifyParticipant = async (status: 'terverifikasi' | 'ditolak') => {
    if (!ktmTarget) return;
    setBusyVerify(true);
    const path = `participants/${ktmTarget.uid}`;
    const cleanNote = status === 'ditolak' ? catatanTolak.trim().slice(0, 300) : '';
    try {
      await updateDoc(doc(db, 'participants', ktmTarget.uid), {
        statusVerifikasi: status,
        catatanVerifikasi: cleanNote,
        updatedAt: serverTimestamp(),
      });
      setKtmTarget({
        ...ktmTarget,
        statusVerifikasi: status,
        catatanVerifikasi: cleanNote,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setBusyVerify(false);
    }
  };

  const handleDeleteParticipant = async () => {
    if (!ktmTarget) return;
    const targetUid = ktmTarget.uid;
    const kodeVerif = ktmTarget.kodeVerifikasi || buildVerificationCode(targetUid);
    setDeletingParticipant(true);
    try {
      const [absSnap, kegSnap] = await Promise.all([
        getDocs(query(collection(db, 'participants', targetUid, 'absensi'), limit(200))),
        getDocs(query(collection(db, 'participants', targetUid, 'kegiatan'), limit(200))),
      ]);

      const batch = writeBatch(db);
      batch.delete(doc(db, 'participants', targetUid, 'private', 'idCard'));
      batch.delete(doc(db, 'verifications', kodeVerif));
      absSnap.docs.forEach((d) => batch.delete(d.ref));
      kegSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'participants', targetUid));
      await batch.commit();

      setKtmTarget(null);
      if (rekapTarget?.uid === targetUid) {
        setRekapTarget(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `participants/${targetUid}`);
    } finally {
      setDeletingParticipant(false);
    }
  };

  // Rekap, Bidang, Pembimbing & Transkip Handlers
  const handleOpenRekap = async (p: ParticipantProfile) => {
    setRekapTarget(p);
    setBidangInput(p.penempatanBidang || '');
    setPembimbingInput(p.pembimbing || '');
    setScoresInput(mergeTranscriptScores(p.nilaiTranskip));
    setPlacementSavedMsg(null);
    setScoresSavedMsg(null);
    setRekapAbsensi([]);
    setRekapKegiatan([]);
    setLoadingRekap(true);
    try {
      const [absSnap, kegSnap] = await Promise.all([
        getDocs(query(collection(db, 'participants', p.uid, 'absensi'), limit(60))),
        getDocs(query(collection(db, 'participants', p.uid, 'kegiatan'), limit(60))),
      ]);
      setRekapAbsensi(
        absSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AbsensiRecord, 'id'>) }))
      );
      setRekapKegiatan(
        kegSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<KegiatanRecord, 'id'>) }))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `participants/${p.uid}/absensi`);
    } finally {
      setLoadingRekap(false);
    }
  };

  const handleSavePlacementAdmin = async () => {
    if (!rekapTarget) return;
    setSavingPlacement(true);
    setPlacementSavedMsg(null);
    const path = `participants/${rekapTarget.uid}`;
    const cleanBidang = bidangInput.trim().slice(0, 120);
    const cleanPembimbing = pembimbingInput.trim().slice(0, 120);
    try {
      await updateDoc(doc(db, 'participants', rekapTarget.uid), {
        penempatanBidang: cleanBidang,
        pembimbing: cleanPembimbing,
        updatedAt: serverTimestamp(),
      });
      setRekapTarget({
        ...rekapTarget,
        penempatanBidang: cleanBidang,
        pembimbing: cleanPembimbing,
      });
      setPlacementSavedMsg('Penempatan bidang dan pembimbing lapangan berhasil disimpan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setSavingPlacement(false);
    }
  };

  const handleScoreChange = (key: keyof TranscriptScores, rawVal: string, maxVal = 100) => {
    const parsed = parseInt(rawVal, 10);
    const safe = Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(maxVal, parsed));
    setScoresInput((prev) => ({ ...prev, [key]: safe }));
  };

  const handleSaveTranscriptScores = async () => {
    if (!rekapTarget) return;
    setSavingScores(true);
    setScoresSavedMsg(null);
    const path = `participants/${rekapTarget.uid}`;
    try {
      const sanitized: TranscriptScores = {
        disiplin: Math.round(scoresInput.disiplin),
        kerjaSama: Math.round(scoresInput.kerjaSama),
        prestasiKerja: Math.round(scoresInput.prestasiKerja),
        inisiatif: Math.round(scoresInput.inisiatif),
        sikap: Math.round(scoresInput.sikap),
        kerajinan: Math.round(scoresInput.kerajinan),
        tanggungJawab: Math.round(scoresInput.tanggungJawab),
        pengetahuanPekerjaan: Math.round(scoresInput.pengetahuanPekerjaan),
        kualitasPekerjaan: Math.round(scoresInput.kualitasPekerjaan),
        kecepatanKerja: Math.round(scoresInput.kecepatanKerja),
        kerapihan: Math.round(scoresInput.kerapihan),
        loyalitasKerja: Math.round(scoresInput.loyalitasKerja),
        sakit: Math.round(scoresInput.sakit),
        izin: Math.round(scoresInput.izin),
        alfa: Math.round(scoresInput.alfa),
      };
      await updateDoc(doc(db, 'participants', rekapTarget.uid), {
        nilaiTranskip: sanitized,
        updatedAt: serverTimestamp(),
      });
      setRekapTarget({ ...rekapTarget, nilaiTranskip: sanitized });
      const sumInfo = computeTranscriptSummary(sanitized);
      setScoresSavedMsg(
        `Nilai transkip disimpan (Rata-rata ${sumInfo.rataRataLabel} · ${sumInfo.predikat}).`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setSavingScores(false);
    }
  };

  const handleToggleRatify = async (p: ParticipantProfile, ratify: boolean) => {
    setBusyRatifyId(p.uid);
    const path = `participants/${p.uid}`;
    const ratifyDate = certificateSettings.tanggalPengesahan || serverDate;
    const kodeVerifikasi = p.kodeVerifikasi || buildVerificationCode(p.uid);
    const nomorSurat = formatCertificateNomor(
      certificateSettings.nomorSurat,
      p.uid,
      p.jenisKegiatan
    );
    const predikat =
      p.jenisKegiatan === 'Penelitian'
        ? 'TELAH SELESAI'
        : computeTranscriptSummary(p.nilaiTranskip).predikat;

    try {
      const batch = writeBatch(db);
      const participantRef = doc(db, 'participants', p.uid);
      const verifRef = doc(db, 'verifications', kodeVerifikasi);

      if (ratify) {
        batch.update(participantRef, {
          sertifikatDisahkan: true,
          tanggalPengesahan: ratifyDate,
          kodeVerifikasi,
          nomorSuratDisahkan: nomorSurat.slice(0, 120),
          updatedAt: serverTimestamp(),
        });

        batch.set(verifRef, {
          kodeVerifikasi,
          uid: p.uid,
          nomorSurat: nomorSurat.slice(0, 120),
          nama: p.nama,
          nimNisn: p.nimNisn,
          jenjang: p.jenjang,
          jenisKegiatan: p.jenisKegiatan,
          instansi: p.instansi,
          jurusan: p.jurusan,
          penempatanBidang: (p.penempatanBidang || '').slice(0, 120),
          judulPenelitian: (p.judulPenelitian || '').slice(0, 300),
          tanggalMulai: p.tanggalMulai,
          tanggalSelesai: p.tanggalSelesai,
          tanggalPengesahan: ratifyDate,
          predikat,
          namaPenandatangan: certificateSettings.namaKepalaDinas.slice(0, 120),
          pangkatPenandatangan: (
            certificateSettings.pangkatKepalaDinas ||
            DEFAULT_CERTIFICATE_SETTINGS.pangkatKepalaDinas ||
            ''
          ).slice(0, 80),
          nipPenandatangan: certificateSettings.nipKepalaDinas.slice(0, 60),
          status: 'sah',
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(participantRef, {
          sertifikatDisahkan: false,
          tanggalPengesahan: null,
          kodeVerifikasi: null,
          nomorSuratDisahkan: null,
          updatedAt: serverTimestamp(),
        });
        batch.delete(verifRef);
      }

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setBusyRatifyId(null);
    }
  };

  // Admin Delegation Handlers
  const handleApproveAdminRequest = async (req: AdminRequestRecord) => {
    setBusyAdminId(req.uid);
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'admins', req.uid), {
        uid: req.uid,
        email: req.email,
        nama: req.nama,
        jabatan: req.jabatan,
        verifiedBy: currentUserEmail,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'adminRequests', req.uid), {
        status: 'approved',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${req.uid}`);
    } finally {
      setBusyAdminId(null);
    }
  };

  const handleRejectAdminRequest = async (req: AdminRequestRecord) => {
    setBusyAdminId(req.uid);
    try {
      await updateDoc(doc(db, 'adminRequests', req.uid), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `adminRequests/${req.uid}`);
    } finally {
      setBusyAdminId(null);
    }
  };

  const handleRevokeAdmin = async (admin: AdminUserRecord) => {
    setBusyAdminId(admin.uid);
    try {
      await deleteDoc(doc(db, 'admins', admin.uid));
      setConfirmRevokeId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admins/${admin.uid}`);
    } finally {
      setBusyAdminId(null);
    }
  };

  // Certificate Template Settings Handler
  const handleSaveCertificateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setCertSettingsMsg(null);
    setCertSettingsErr(null);

    const nomorSurat = nomorSuratInput.trim();
    const tanggalPengesahan = tglPengesahanInput.trim();
    const namaKepalaDinas = namaKadisInput.trim();
    const pangkatKepalaDinas = pangkatKadisInput.trim();
    const nipKepalaDinas = nipKadisInput.trim();

    if (nomorSurat.length < 3 || namaKepalaDinas.length < 3 || nipKepalaDinas.length < 5) {
      setCertSettingsErr('Lengkapi nomor surat, nama kepala dinas, dan NIP dengan benar.');
      return;
    }
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(tanggalPengesahan)) {
      setCertSettingsErr('Format tanggal pengesahan tidak valid.');
      return;
    }

    setSavingCertSettings(true);
    try {
      await setDoc(doc(db, 'settings', 'certificate'), {
        nomorSurat: nomorSurat.slice(0, 120),
        tanggalPengesahan,
        namaKepalaDinas: namaKepalaDinas.slice(0, 120),
        pangkatKepalaDinas: pangkatKepalaDinas.slice(0, 80),
        nipKepalaDinas: nipKepalaDinas.slice(0, 60),
        updatedAt: serverTimestamp(),
      });
      setCertSettingsMsg('Pengaturan template sertifikat berhasil disimpan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/certificate');
    } finally {
      setSavingCertSettings(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'UID',
      'Nama Lengkap',
      'NIM/NISN',
      'Email Google',
      'Jenjang',
      'Kategori',
      'Asal Sekolah/Kampus',
      'Jurusan',
      'Status Verifikasi',
      'Penempatan Bidang',
      'Pembimbing Lapangan',
      'Periode Mulai',
      'Periode Selesai',
      'Kartu Pengenal',
      'Status Sertifikat',
      'Kode Verifikasi QR',
      'Nomor Surat',
      'Tanggal Pengesahan',
    ];
    const escapeCsv = (val: string | number | null | undefined) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = filteredList.map((p) =>
      [
        p.uid,
        p.nama,
        p.nimNisn,
        p.googleEmail,
        p.jenjang,
        p.jenisKegiatan,
        p.instansi,
        p.jurusan,
        p.statusVerifikasi || 'menunggu',
        p.penempatanBidang || '-',
        p.pembimbing || '-',
        p.tanggalMulai,
        p.tanggalSelesai,
        p.kartuNama,
        p.sertifikatDisahkan ? 'Resmi Disahkan' : 'Draft',
        p.kodeVerifikasi || '-',
        p.nomorSuratDisahkan || '-',
        p.tanggalPengesahan || '-',
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rekap_SIMAGANG_Dishub_Banten_${serverDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderVerificationBadge = (p: ParticipantProfile) => {
    const st = p.statusVerifikasi || 'menunggu';
    if (st === 'terverifikasi') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
          <CheckCircle2 className="w-3 h-3" />
          <span>Terverifikasi</span>
        </span>
      );
    }
    if (st === 'ditolak') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 text-[11px] font-bold">
          <XCircle className="w-3 h-3" />
          <span>Ditolak</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold">
        <Clock className="w-3 h-3" />
        <span>Menunggu</span>
      </span>
    );
  };

  const currentTranscriptSummary = computeTranscriptSummary(scoresInput);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0C2148]">
            Panel Admin Kepegawaian Dishub Banten
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-1">
            Verifikasi peserta &amp; KTM, atur penempatan bidang, nilai transkip, rekap geotag,
            delegasi admin baru, serta pengesahan QR Code sertifikat.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Download className="w-4 h-4 text-amber-300" />
          <span>Export Rekap CSV</span>
        </button>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setAdminTab('peserta')}
          className={`min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            adminTab === 'peserta'
              ? 'bg-[#1E3A6E] text-white'
              : 'bg-white border border-slate-200 text-[#475569] hover:text-[#0C2148]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Peserta &amp; Rekap ({stats.total})</span>
        </button>

        <button
          type="button"
          onClick={() => setAdminTab('admin')}
          className={`min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            adminTab === 'admin'
              ? 'bg-[#1E3A6E] text-white'
              : 'bg-white border border-slate-200 text-[#475569] hover:text-[#0C2148]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Kelola Admin</span>
          {pendingAdminRequests.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#0C2148] text-[11px] font-extrabold">
              {pendingAdminRequests.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setAdminTab('sertifikat')}
          className={`min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            adminTab === 'sertifikat'
              ? 'bg-[#1E3A6E] text-white'
              : 'bg-white border border-slate-200 text-[#475569] hover:text-[#0C2148]'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Template Sertifikat</span>
        </button>
      </div>

      {/* SECTION 1: PESERTA & REKAP */}
      {adminTab === 'peserta' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#475569]">Peserta Terdaftar</p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#0C2148] mt-1">
                  {stats.total}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[#E8EEF8] text-[#1E3A6E] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#475569]">Menunggu Verifikasi Data</p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-amber-700 mt-1">
                  {stats.menungguVerifikasi}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#475569]">Sertifikat Disahkan (QR)</p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-emerald-700 mt-1">
                  {stats.disahkan}
                  <span className="text-sm font-normal text-slate-400"> / {stats.total}</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
            </div>
          </div>

          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-[#0C2148] text-base">
                  Daftar Peserta PKL, Magang &amp; Penelitian
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Menampilkan <span className="font-mono font-semibold">{filteredList.length}</span>{' '}
                  peserta
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama, NIM, kampus, bidang..."
                    className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                  />
                </div>

                <div className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-[#F8FAFC] text-xs sm:text-sm">
                  <Filter className="w-3.5 h-3.5 text-[#475569]" />
                  <select
                    aria-label="Filter Kategori"
                    value={filterJenis}
                    onChange={(e) => setFilterJenis(e.target.value)}
                    className="bg-transparent outline-none font-semibold text-[#0C2148] w-full"
                  >
                    <option value="Semua">Semua Kategori</option>
                    <option value="PKL">PKL</option>
                    <option value="Magang">Magang</option>
                    <option value="Penelitian">Penelitian</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-slate-200">
              {loadingList ? (
                <div className="p-8 text-center text-xs text-[#475569]">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#1E3A6E]" />
                  Memuat data peserta...
                </div>
              ) : filteredList.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#475569]">
                  Belum ada peserta terdaftar atau tidak cocok dengan pencarian.
                </div>
              ) : (
                filteredList.map((p) => (
                  <div key={p.uid} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#0F172A] truncate">{p.nama}</p>
                        <p className="font-mono text-xs text-[#475569]">
                          {p.nimNisn} · {p.jenisKegiatan}
                        </p>
                        <p className="text-xs text-[#475569] mt-0.5 truncate">{p.instansi}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {renderVerificationBadge(p)}
                        {p.sertifikatDisahkan && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E8EEF8] text-[#1E3A6E] text-[10px] font-bold">
                            QR Aktif
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-[#475569] space-y-0.5">
                      <p>
                        Bidang:{' '}
                        <strong className="text-[#0C2148]">
                          {p.penempatanBidang || 'Belum ditentukan'}
                        </strong>
                      </p>
                      <p>Pembimbing: {p.pembimbing || 'Belum ditentukan'}</p>
                      <p>
                        Periode: {formatTanggalIndo(p.tanggalMulai)} –{' '}
                        {formatTanggalIndo(p.tanggalSelesai)}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleOpenKtm(p)}
                        className="min-h-[40px] rounded-full bg-[#F1F5F9] text-[#0C2148] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>KTM</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleOpenRekap(p)}
                        className="min-h-[40px] rounded-full bg-[#F1F5F9] text-[#0C2148] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Rekap</span>
                      </button>
                      {!p.sertifikatDisahkan ? (
                        <button
                          type="button"
                          disabled={busyRatifyId === p.uid}
                          onClick={() => void handleToggleRatify(p, true)}
                          className="min-h-[40px] rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Sahkan</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyRatifyId === p.uid}
                          onClick={() => void handleToggleRatify(p, false)}
                          className="min-h-[40px] rounded-full border border-slate-300 text-[#475569] text-xs font-bold flex items-center justify-center cursor-pointer"
                        >
                          Batalkan
                        </button>
                      )}
                    </div>

                    {p.sertifikatDisahkan && onSimulateScanQr && (
                      <button
                        type="button"
                        onClick={() =>
                          onSimulateScanQr(p.kodeVerifikasi || buildVerificationCode(p.uid))
                        }
                        className="w-full min-h-[38px] rounded-full bg-[#E8EEF8] text-[#1E3A6E] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Simulasi Scan QR</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-[#475569] text-xs font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3.5">Peserta</th>
                    <th className="px-5 py-3.5">Instansi, Bidang &amp; Pembimbing</th>
                    <th className="px-5 py-3.5">Periode</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Aksi Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loadingList ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-[#475569]">
                        <span className="inline-flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Memuat data peserta...</span>
                        </span>
                      </td>
                    </tr>
                  ) : filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-[#475569]">
                        Belum ada peserta terdaftar atau tidak cocok dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredList.map((p) => (
                      <tr key={p.uid} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-4">
                          <p className="font-bold text-[#0F172A]">{p.nama}</p>
                          <p className="font-mono tabular-nums text-xs text-[#475569]">
                            {p.nimNisn} · {p.googleEmail}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#0F172A]">{p.instansi}</p>
                          <p className="text-xs text-[#475569]">
                            <span className="font-bold text-[#1E3A6E]">{p.jenisKegiatan}</span> ·{' '}
                            {p.jurusan}
                          </p>
                          <p className="text-xs text-[#0C2148] mt-1 font-medium">
                            Bidang: {p.penempatanBidang || 'Belum ditetapkan'}
                          </p>
                          <p className="text-xs text-[#475569]">
                            Pembimbing: {p.pembimbing || 'Belum ditentukan'}
                          </p>
                        </td>
                        <td className="px-5 py-4 font-mono tabular-nums text-xs text-[#475569] whitespace-nowrap">
                          {formatTanggalIndo(p.tanggalMulai)}
                          <br />
                          s.d. {formatTanggalIndo(p.tanggalSelesai)}
                        </td>
                        <td className="px-5 py-4 space-y-1.5">
                          <div>{renderVerificationBadge(p)}</div>
                          {p.sertifikatDisahkan ? (
                            (() => {
                              const isMasaSelesai = Boolean(
                                serverDate && p.tanggalSelesai && serverDate >= p.tanggalSelesai
                              );
                              const isNilaiTerisi =
                                p.jenisKegiatan === 'Penelitian' || Boolean(p.nilaiTranskip);
                              const qrReady = isMasaSelesai && isNilaiTerisi;
                              return (
                                <div className="space-y-0.5">
                                  <span
                                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                                      qrReady ? 'text-emerald-700' : 'text-amber-700'
                                    }`}
                                  >
                                    <QrCode className="w-3.5 h-3.5 shrink-0" />
                                    <span>
                                      {qrReady
                                        ? 'QR Sah Terbit'
                                        : !isNilaiTerisi
                                        ? 'Disahkan (Tunggu Nilai)'
                                        : 'Disahkan (Tunggu Selesai)'}
                                    </span>
                                  </span>
                                  {qrReady && onSimulateScanQr && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onSimulateScanQr(
                                          p.kodeVerifikasi || buildVerificationCode(p.uid)
                                        )
                                      }
                                      className="block text-[11px] font-bold text-[#1E3A6E] hover:underline cursor-pointer"
                                    >
                                      Simulasi Scan QR
                                    </button>
                                  )}
                                </div>
                              );
                            })()
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569]">
                              <span>Sertifikat Draft</span>
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleOpenKtm(p)}
                              className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0C2148] text-xs font-bold transition-colors cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>KTM &amp; Verifikasi</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleOpenRekap(p)}
                              className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0C2148] text-xs font-bold transition-colors cursor-pointer"
                            >
                              <ClipboardList className="w-3.5 h-3.5" />
                              <span>Rekap &amp; Nilai</span>
                            </button>

                            {!p.sertifikatDisahkan ? (
                              <button
                                type="button"
                                disabled={busyRatifyId === p.uid}
                                onClick={() => void handleToggleRatify(p, true)}
                                className="min-h-[38px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Sahkan Sertifikat</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyRatifyId === p.uid}
                                onClick={() => void handleToggleRatify(p, false)}
                                className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-300 hover:bg-slate-100 disabled:opacity-60 text-[#475569] text-xs font-bold transition-colors cursor-pointer"
                              >
                                Batalkan Sah
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* SECTION 2: KELOLA ADMIN (DELEGASI & VERIFIKASI ADMIN BARU) */}
      {adminTab === 'admin' && (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-[#E8EEF8] border border-blue-200 flex items-start gap-3">
            <UserPlus className="w-5 h-5 text-[#1E3A6E] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#0C2148] space-y-1">
              <p className="font-bold">Cara Menunjuk / Memverifikasi Admin Baru</p>
              <p className="text-[#475569]">
                Pegawai Dishub yang ditunjuk sebagai admin baru cukup masuk menggunakan{' '}
                <strong>Masuk dengan Google</strong>, pilih tab{' '}
                <strong>Ajukan Akses Admin</strong>, lalu kirim permintaannya. Setelah itu, klik{' '}
                <strong>Verifikasi &amp; Jadikan Admin</strong> pada daftar di bawah.
              </p>
            </div>
          </div>

          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 sm:px-6 border-b border-slate-200">
              <h2 className="font-display font-bold text-[#0C2148] text-base">
                Permintaan Akses Admin ({pendingAdminRequests.length} menunggu)
              </h2>
            </div>

            {adminRequests.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#475569]">
                Belum ada permintaan akses admin dari akun Google lain.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {[...adminRequests]
                  .sort((a, b) => (a.status === 'pending' ? -1 : b.status === 'pending' ? 1 : 0))
                  .map((req) => (
                    <div
                      key={req.uid}
                      className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-sm text-[#0F172A]">{req.nama}</p>
                          {req.status === 'pending' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold">
                              Menunggu Verifikasi
                            </span>
                          )}
                          {req.status === 'approved' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                              Diverifikasi
                            </span>
                          )}
                          {req.status === 'rejected' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 text-[11px] font-bold">
                              Ditolak
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-[#1E3A6E]">{req.jabatan}</p>
                        <p className="font-mono text-xs text-[#475569]">{req.email}</p>
                      </div>

                      {req.status === 'pending' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busyAdminId === req.uid}
                            onClick={() => void handleApproveAdminRequest(req)}
                            className="min-h-[40px] px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {busyAdminId === req.uid ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Verifikasi &amp; Jadikan Admin</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyAdminId === req.uid}
                            onClick={() => void handleRejectAdminRequest(req)}
                            className="min-h-[40px] px-4 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                          >
                            Tolak
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 sm:px-6 border-b border-slate-200">
              <h2 className="font-display font-bold text-[#0C2148] text-base">
                Daftar Admin Terverifikasi
              </h2>
            </div>
            <div className="divide-y divide-slate-200">
              <div className="p-4 sm:px-6 flex items-center justify-between gap-3 bg-slate-50/70">
                <div>
                  <p className="font-bold text-sm text-[#0C2148]">Admin Utama Dishub Banten</p>
                  <p className="font-mono text-xs text-[#475569]">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#1E3A6E] text-white text-xs font-bold">
                  Super Admin
                </span>
              </div>

              {activeAdmins
                .filter((a) => a.email.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL)
                .map((admin) => (
                  <div
                    key={admin.uid}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-sm text-[#0F172A]">
                        {admin.nama || admin.email}
                      </p>
                      {admin.jabatan && (
                        <p className="text-xs text-[#1E3A6E] font-medium">{admin.jabatan}</p>
                      )}
                      <p className="font-mono text-xs text-[#475569]">{admin.email}</p>
                      {admin.verifiedBy && (
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Diverifikasi oleh: {admin.verifiedBy}
                        </p>
                      )}
                    </div>

                    {admin.uid !== currentUserUid && (
                      <div className="flex items-center gap-2 shrink-0">
                        {confirmRevokeId === admin.uid ? (
                          <>
                            <button
                              type="button"
                              disabled={busyAdminId === admin.uid}
                              onClick={() => void handleRevokeAdmin(admin)}
                              className="min-h-[38px] px-3.5 rounded-full bg-red-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Konfirmasi Cabut
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRevokeId(null)}
                              className="min-h-[38px] px-3 rounded-full border border-slate-300 text-xs font-bold text-[#475569] cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeId(admin.uid)}
                            className="min-h-[38px] px-3.5 rounded-full border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold cursor-pointer"
                          >
                            Cabut Akses
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </section>
        </div>
      )}

      {/* SECTION 3: PENGATURAN TEMPLATE SERTIFIKAT */}
      {adminTab === 'sertifikat' && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-2xl">
          <div className="mb-5">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0C2148]">
              Pengaturan Template Sertifikat, Transkip &amp; Verifikasi QR
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-1">
              Nilai di bawah ini akan otomatis diterapkan pada Sertifikat, Transkip Nilai, Surat
              Keterangan Penelitian, dan hasil pindai QR Code.
            </p>
          </div>

          <form onSubmit={(e) => void handleSaveCertificateSettings(e)} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                Format Nomor Surat (gunakan <code className="font-mono">{'{KODE}'}</code> untuk
                kode unik peserta)
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={nomorSuratInput}
                onChange={(e) => setNomorSuratInput(e.target.value)}
                placeholder={DEFAULT_CERTIFICATE_SETTINGS.nomorSurat}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                Tanggal Pengesahan Default
              </label>
              <input
                type="date"
                required
                value={tglPengesahanInput}
                onChange={(e) => setTglPengesahanInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                Nama Kepala Dinas Penandatangan Elektronik
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={namaKadisInput}
                onChange={(e) => setNamaKadisInput(e.target.value)}
                placeholder="TRI NURTOPO, M.T."
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                  Pangkat / Golongan
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={pangkatKadisInput}
                  onChange={(e) => setPangkatKadisInput(e.target.value)}
                  placeholder="Pembina Utama Muda"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
                  NIP Kepala Dinas
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={nipKadisInput}
                  onChange={(e) => setNipKadisInput(e.target.value)}
                  placeholder="19660530 199003 1 003"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
                />
              </div>
            </div>

            {certSettingsErr && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{certSettingsErr}</span>
              </div>
            )}

            {certSettingsMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{certSettingsMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingCertSettings}
              className="w-full sm:w-auto min-h-[46px] px-6 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {savingCertSettings && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Simpan Template Sertifikat</span>
            </button>
          </form>
        </section>
      )}

      {/* MODAL: PREVIEW KTM / KARTU PELAJAR FULL-SIZE ZOOM + VERIFIKASI / HAPUS */}
      {ktmTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`bg-white rounded-2xl border border-slate-200 shadow-2xl w-full overflow-hidden animate-fadeIn transition-all ${
              ktmZoomed ? 'max-w-4xl' : 'max-w-lg'
            }`}
          >
            <div className="px-5 py-4 bg-[#1E3A6E] text-white flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-sm text-white">
                  Pratinjau KTM / Kartu Pelajar &amp; Verifikasi Peserta
                </h3>
                <p className="text-xs text-slate-200">{ktmTarget.nama}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {ktmData?.dataUrl && (
                  <button
                    type="button"
                    onClick={() => setKtmZoomed((z) => !z)}
                    className="min-h-[34px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {ktmZoomed ? (
                      <>
                        <ZoomOut className="w-3.5 h-3.5" />
                        <span>Normal</span>
                      </>
                    ) : (
                      <>
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>Perbesar</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setKtmTarget(null)}
                  aria-label="Tutup modal KTM"
                  className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
              <div className="pb-3 border-b border-slate-200 flex items-start justify-between gap-3 text-sm">
                <div>
                  <p className="font-bold text-[#0C2148]">{ktmTarget.nama}</p>
                  <p className="text-xs text-[#475569] mt-0.5">
                    {ktmTarget.nimNisn} · {ktmTarget.instansi} ({ktmTarget.jurusan})
                  </p>
                </div>
                {renderVerificationBadge(ktmTarget)}
              </div>

              {loadingKtm ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#475569]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memuat kartu identitas...</span>
                </div>
              ) : ktmData?.dataUrl ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setKtmZoomed((z) => !z)}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-900/5 overflow-hidden cursor-zoom-in"
                  >
                    <img
                      src={ktmData.dataUrl}
                      alt={`Kartu Identitas ${ktmTarget.nama}`}
                      className={`w-full object-contain mx-auto transition-all ${
                        ktmZoomed ? 'max-h-[70vh]' : 'max-h-72'
                      }`}
                    />
                  </button>
                  <p className="text-xs text-[#475569] text-center">
                    {ktmData.name} ({ktmData.size}) · Ketuk gambar untuk zoom
                  </p>
                </div>
              ) : (
                <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
                  <FileText className="w-10 h-10 text-[#1E3A6E] mx-auto" />
                  <p className="text-sm font-bold text-[#0F172A]">
                    {ktmData?.name || ktmTarget.kartuNama}
                  </p>
                  <p className="text-xs text-[#475569]">
                    {ktmData?.mimeType || ktmTarget.kartuTipe} ·{' '}
                    {ktmData?.size || ktmTarget.kartuUkuran}
                  </p>
                </div>
              )}

              {/* Verification Actions */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-[#0C2148]">
                  Catatan Verifikasi (opsional jika menolak data)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={catatanTolak}
                  onChange={(e) => setCatatanTolak(e.target.value)}
                  placeholder="Contoh: Foto KTM buram / tidak sesuai identitas"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-[#0F172A] outline-none focus:ring-2 focus:ring-[#1E3A6E]"
                />
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    disabled={busyVerify}
                    onClick={() => void handleVerifyParticipant('terverifikasi')}
                    className="flex-1 min-h-[42px] rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verifikasi Data</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyVerify}
                    onClick={() => void handleVerifyParticipant('ditolak')}
                    className="flex-1 min-h-[42px] rounded-full bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Tolak Data</span>
                  </button>
                </div>
              </div>

              {/* Delete Participant */}
              <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                {!confirmDeleteParticipant ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteParticipant(true)}
                    className="min-h-[40px] px-4 rounded-full border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Tolak &amp; Hapus Peserta</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deletingParticipant}
                      onClick={() => void handleDeleteParticipant()}
                      className="min-h-[40px] px-4 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {deletingParticipant && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Ya, Hapus Permanen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteParticipant(false)}
                      className="min-h-[40px] px-3 rounded-full border border-slate-300 text-xs font-bold text-[#475569] cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setKtmTarget(null)}
                  className="min-h-[40px] px-5 rounded-full bg-[#1E3A6E] text-white text-xs font-bold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REKAP ABSENSI GEOTAG, JURNAL, PENEMPATAN BIDANG & NILAI TRANSKIP */}
      {rekapTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden animate-fadeIn">
            <div className="px-5 py-4 bg-[#1E3A6E] text-white flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-sm text-white">
                  Penempatan Bidang, Penilaian &amp; Rekap Peserta
                </h3>
                <p className="text-xs text-slate-200">
                  {rekapTarget.nama} · {rekapTarget.instansi}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRekapTarget(null)}
                aria-label="Tutup modal rekap"
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-6 max-h-[80vh] overflow-y-auto">
              {/* Form Edit Penempatan Bidang & Pembimbing */}
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-3">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#0C2148]">
                    <Briefcase className="w-4 h-4 text-[#1E3A6E]" />
                    <span>Penempatan Bidang di Dishub Banten</span>
                  </label>
                  <select
                    value={bidangInput}
                    onChange={(e) => setBidangInput(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#0F172A] outline-none focus:ring-2 focus:ring-[#1E3A6E]"
                  >
                    <option value="">-- Pilih Bidang Penempatan --</option>
                    {BIDANG_PENEMPATAN_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#0C2148]">
                    <UserCheck className="w-4 h-4 text-[#1E3A6E]" />
                    <span>Nama Pembimbing Lapangan</span>
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={pembimbingInput}
                    onChange={(e) => setPembimbingInput(e.target.value)}
                    placeholder="Contoh: Nanang R. Hidayat"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#0F172A] outline-none focus:ring-2 focus:ring-[#1E3A6E]"
                  />
                </div>

                {placementSavedMsg && (
                  <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{placementSavedMsg}</span>
                  </p>
                )}

                <button
                  type="button"
                  disabled={savingPlacement}
                  onClick={() => void handleSavePlacementAdmin()}
                  className="min-h-[42px] px-5 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {savingPlacement && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Penempatan &amp; Pembimbing</span>
                </button>
              </div>

              {/* Input Nilai Transkip (for PKL / Magang) */}
              {rekapTarget.jenisKegiatan !== 'Penelitian' && (
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0C2148]">
                      <FileSpreadsheet className="w-4 h-4 text-[#1E3A6E]" />
                      <span>Nilai Transkip ({rekapTarget.jenisKegiatan})</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#1E3A6E]">
                      Rata-rata {currentTranscriptSummary.rataRataLabel} (
                      {currentTranscriptSummary.predikat})
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {SCORE_FIELDS.map((field) => (
                      <div key={field.key}>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1 truncate">
                          {field.label}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={scoresInput[field.key]}
                          onChange={(e) => handleScoreChange(field.key, e.target.value, 100)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-[#0F172A] outline-none focus:ring-2 focus:ring-[#1E3A6E]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                        C1. Sakit (Hari)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={365}
                        value={scoresInput.sakit}
                        onChange={(e) => handleScoreChange('sakit', e.target.value, 365)}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-[#0F172A] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                        C2. Izin (Hari)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={365}
                        value={scoresInput.izin}
                        onChange={(e) => handleScoreChange('izin', e.target.value, 365)}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-[#0F172A] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                        C3. Alfa (Hari)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={365}
                        value={scoresInput.alfa}
                        onChange={(e) => handleScoreChange('alfa', e.target.value, 365)}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-[#0F172A] outline-none"
                      />
                    </div>
                  </div>

                  {scoresSavedMsg && (
                    <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{scoresSavedMsg}</span>
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={savingScores}
                    onClick={() => void handleSaveTranscriptScores()}
                    className="min-h-[42px] px-5 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {savingScores && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Simpan Nilai Transkip</span>
                  </button>
                </div>
              )}

              {loadingRekap ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#475569]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memuat rekap absensi dan kegiatan...</span>
                </div>
              ) : (
                <>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#475569] mb-3">
                      Rekap Absensi Geotag ({rekapAbsensi.length} hari)
                    </h4>
                    {rekapAbsensi.length === 0 ? (
                      <p className="text-xs text-[#475569] italic">Belum ada catatan absensi.</p>
                    ) : (
                      <div className="space-y-3">
                        {[...rekapAbsensi]
                          .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
                          .map((a) => (
                            <div
                              key={a.id}
                              className="p-3.5 rounded-xl border border-slate-200 space-y-2.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[#0F172A]">
                                  {formatTanggalIndo(a.tanggal)}
                                </span>
                                <span className="font-mono tabular-nums text-[#475569]">
                                  Masuk{' '}
                                  <strong className="text-emerald-700">
                                    {a.jamMasukDetik || a.jamMasuk}
                                  </strong>{' '}
                                  · Pulang{' '}
                                  <strong className="text-[#1E3A6E]">
                                    {a.jamPulangDetik || a.jamPulang || '-'}
                                  </strong>
                                </span>
                              </div>

                              {(a.lokasiMasuk || a.lokasiPulang) && (
                                <div className="space-y-1 text-[11px] text-[#475569]">
                                  {a.lokasiMasuk && (
                                    <p className="flex items-start gap-1">
                                      <MapPin className="w-3.5 h-3.5 text-[#1E3A6E] shrink-0 mt-0.5" />
                                      <span>
                                        Masuk: {a.lokasiMasuk}
                                        {a.jarakMasukMeter !== null &&
                                        a.jarakMasukMeter !== undefined
                                          ? ` (${formatDistanceLabel(
                                              a.jarakMasukMeter,
                                              workConfig.geoNamaLokasi
                                            )})`
                                          : ''}
                                      </span>
                                    </p>
                                  )}
                                  {a.lokasiPulang && (
                                    <p className="flex items-start gap-1">
                                      <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                                      <span>
                                        Pulang: {a.lokasiPulang}
                                        {a.jarakPulangMeter !== null &&
                                        a.jarakPulangMeter !== undefined
                                          ? ` (${formatDistanceLabel(
                                              a.jarakPulangMeter,
                                              workConfig.geoNamaLokasi
                                            )})`
                                          : ''}
                                      </span>
                                    </p>
                                  )}
                                </div>
                              )}

                              {(a.fotoMasuk || a.fotoPulang) && (
                                <div className="grid grid-cols-2 gap-2 pt-1">
                                  {a.fotoMasuk && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setZoomedSelfie({
                                          src: a.fotoMasuk!,
                                          label: `Foto Masuk · ${formatTanggalIndo(a.tanggal)} (${
                                            a.jamMasukDetik || a.jamMasuk
                                          })`,
                                        })
                                      }
                                      className="relative group rounded-lg overflow-hidden border border-slate-200 cursor-zoom-in"
                                    >
                                      <img
                                        src={a.fotoMasuk}
                                        alt={`Foto masuk ${a.tanggal}`}
                                        className="h-28 w-full object-cover"
                                      />
                                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-semibold">
                                        Masuk
                                      </span>
                                    </button>
                                  )}
                                  {a.fotoPulang && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setZoomedSelfie({
                                          src: a.fotoPulang!,
                                          label: `Foto Pulang · ${formatTanggalIndo(a.tanggal)} (${
                                            a.jamPulangDetik || a.jamPulang
                                          })`,
                                        })
                                      }
                                      className="relative group rounded-lg overflow-hidden border border-slate-200 cursor-zoom-in"
                                    >
                                      <img
                                        src={a.fotoPulang}
                                        alt={`Foto pulang ${a.tanggal}`}
                                        className="h-28 w-full object-cover"
                                      />
                                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-semibold">
                                        Pulang
                                      </span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#475569] mb-3">
                      Jurnal Kegiatan Harian ({rekapKegiatan.length} entri)
                    </h4>
                    {rekapKegiatan.length === 0 ? (
                      <p className="text-xs text-[#475569] italic">
                        Belum ada catatan kegiatan harian.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                        {[...rekapKegiatan]
                          .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
                          .map((k) => (
                            <div key={k.id} className="px-4 py-3 text-xs space-y-1">
                              <p className="font-mono font-bold text-[#1E3A6E]">
                                {formatTanggalIndo(k.tanggal)}
                              </p>
                              <p className="text-sm text-[#0F172A]">{k.uraian}</p>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: FULL-SIZE SELFIE ZOOM */}
      {zoomedSelfie && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-xs flex flex-col p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between text-white pb-3 max-w-xl mx-auto w-full">
            <p className="text-xs sm:text-sm font-bold">{zoomedSelfie.label}</p>
            <button
              type="button"
              onClick={() => setZoomedSelfie(null)}
              aria-label="Tutup foto absen"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center overflow-auto">
            <img
              src={zoomedSelfie.src}
              alt={zoomedSelfie.label}
              className="max-w-full max-h-[82vh] rounded-2xl object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
