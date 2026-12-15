import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import AdminCompactDashboard from './components/AdminCompactDashboard';
import AttendanceCameraPage from './components/AttendanceCameraPage';
import AttendanceConfirmPage from './components/AttendanceConfirmPage';
import AttendanceHistoryPage from './components/AttendanceHistoryPage';
import BottomNav from './components/BottomNav';
import DraftCertificatePage from './components/DraftCertificatePage';
import HomePage from './components/HomePage';
import JournalPage from './components/JournalPage';
import LoginPage from './components/LoginPage';
import Navbar from './components/Navbar';
import OnboardingPage from './components/OnboardingPage';
import OrgStructurePage from './components/OrgStructurePage';
import ProfilePage from './components/ProfilePage';
import PublicVerificationPage from './components/PublicVerificationPage';
import PWAInstallBanner from './components/PWAInstallBanner';
import {
  DEFAULT_CERTIFICATE_SETTINGS,
  DEFAULT_ORGANIZATION_SETTINGS,
  DEFAULT_WORK_AND_GEOTAG_SETTINGS,
} from './data/initialData';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useOnlineStatus, useServerClock } from './hooks/useServerClock';
import {
  AbsensiRecord,
  AdminRequestRecord,
  AppViewMode,
  AttendanceAction,
  CertificateSettings,
  KegiatanRecord,
  OrganizationSettings,
  ParticipantProfile,
  ParticipantTab,
  ParticipantWithLogs,
  WorkAndGeotagSettings,
} from './types/simagang';

function readVerifyCodeFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const queryVerify = params.get('verify');
  if (queryVerify && queryVerify.trim()) return queryVerify.trim();

  const match = window.location.pathname.match(/^\/verifikasi\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) return decodeURIComponent(match[1]);

  return null;
}

export default function App() {
  const [verifyCode, setVerifyCode] = useState<string | null>(() => readVerifyCodeFromLocation());

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [viewMode, setViewMode] = useState<AppViewMode>('participant');
  const [activeTab, setActiveTab] = useState<ParticipantTab>('beranda');

  const [adminRequest, setAdminRequest] = useState<AdminRequestRecord | null>(null);
  const [certificateSettings, setCertificateSettings] = useState<CertificateSettings>(
    DEFAULT_CERTIFICATE_SETTINGS
  );
  const [workConfig, setWorkConfig] = useState<WorkAndGeotagSettings>(
    DEFAULT_WORK_AND_GEOTAG_SETTINGS
  );
  const [organization, setOrganization] = useState<OrganizationSettings>(
    DEFAULT_ORGANIZATION_SETTINGS
  );

  // Camera -> Confirm flow state for attendance
  const [attendanceStep, setAttendanceStep] = useState<{
    action: AttendanceAction;
    photoDataUrl: string | null;
  } | null>(null);

  const [profileLoading, setProfileLoading] = useState(false);
  const [profile, setProfile] = useState<ParticipantProfile | null>(null);
  const [absensiList, setAbsensiList] = useState<AbsensiRecord[]>([]);
  const [kegiatanList, setKegiatanList] = useState<KegiatanRecord[]>([]);
  const [stripError, setStripError] = useState(false);

  const pwa = usePWAInstall();
  const isOnline = useOnlineStatus();
  const { serverTime, serverSynced, fetchFreshServerTime } = useServerClock();

  // Keep browser history synced for public ?verify= / /verifikasi/ navigation
  useEffect(() => {
    const onPopState = () => {
      setVerifyCode(readVerifyCodeFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openVerificationPage = useCallback((code: string) => {
    const clean = code.trim();
    if (!clean) return;
    if (typeof window !== 'undefined') {
      const nextUrl = `/?verify=${encodeURIComponent(clean)}`;
      window.history.pushState({}, '', nextUrl);
    }
    setVerifyCode(clean);
  }, []);

  const closeVerificationPage = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
    setVerifyCode(null);
  }, []);

  const checkAdminRole = useCallback(async (firebaseUser: User): Promise<boolean> => {
    let adminFlag =
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

    if (!adminFlag && firebaseUser.emailVerified) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        if (adminSnap.exists()) {
          adminFlag = true;
        }
      } catch {
        // Non-admin users will not have an admin doc
      }
    }
    return adminFlag;
  }, []);

  // 1. Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsAdmin(false);
        setAdminRequest(null);
        setProfile(null);
        setAbsensiList([]);
        setKegiatanList([]);
        setAttendanceStep(null);
        setViewMode('participant');
        setAuthReady(true);
        return;
      }

      const adminFlag = await checkAdminRole(firebaseUser);
      setIsAdmin(adminFlag);
      setViewMode(adminFlag ? 'admin' : 'participant');
      setAuthReady(true);
    });

    return unsubscribe;
  }, [checkAdminRole]);

  const uid = user?.uid ?? null;

  // 2. Subscribe to own participant profile, adminRequest & certificate settings
  useEffect(() => {
    if (!authReady || !uid) return;
    setProfileLoading(true);

    const profileRef = doc(db, 'participants', uid);
    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as ParticipantProfile);
        } else {
          setProfile(null);
        }
        setProfileLoading(false);
      },
      (error) => {
        setProfileLoading(false);
        handleFirestoreError(error, OperationType.GET, `participants/${uid}`);
      }
    );

    const reqRef = doc(db, 'adminRequests', uid);
    const unsubReq = onSnapshot(
      reqRef,
      (snap) => {
        if (snap.exists()) {
          setAdminRequest(snap.data() as AdminRequestRecord);
        } else {
          setAdminRequest(null);
        }
      },
      () => {
        // Non-critical if user has no admin request
      }
    );

    const certRef = doc(db, 'settings', 'certificate');
    const unsubCert = onSnapshot(
      certRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<CertificateSettings>;
          setCertificateSettings({
            nomorSurat: data.nomorSurat || DEFAULT_CERTIFICATE_SETTINGS.nomorSurat,
            tanggalPengesahan:
              data.tanggalPengesahan || DEFAULT_CERTIFICATE_SETTINGS.tanggalPengesahan,
            namaKepalaDinas:
              data.namaKepalaDinas || DEFAULT_CERTIFICATE_SETTINGS.namaKepalaDinas,
            pangkatKepalaDinas:
              data.pangkatKepalaDinas ?? DEFAULT_CERTIFICATE_SETTINGS.pangkatKepalaDinas,
            nipKepalaDinas: data.nipKepalaDinas || DEFAULT_CERTIFICATE_SETTINGS.nipKepalaDinas,
            penandatanganRole:
              data.penandatanganRole || DEFAULT_CERTIFICATE_SETTINGS.penandatanganRole,
          });
        } else {
          setCertificateSettings(DEFAULT_CERTIFICATE_SETTINGS);
        }
      },
      () => {
        setCertificateSettings(DEFAULT_CERTIFICATE_SETTINGS);
      }
    );

    const workRef = doc(db, 'settings', 'workConfig');
    const unsubWork = onSnapshot(
      workRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<WorkAndGeotagSettings>;
          setWorkConfig({
            ...DEFAULT_WORK_AND_GEOTAG_SETTINGS,
            ...data,
          });
        } else {
          setWorkConfig(DEFAULT_WORK_AND_GEOTAG_SETTINGS);
        }
      },
      () => {
        setWorkConfig(DEFAULT_WORK_AND_GEOTAG_SETTINGS);
      }
    );

    const orgRef = doc(db, 'settings', 'organization');
    const unsubOrg = onSnapshot(
      orgRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<OrganizationSettings>;
          setOrganization({
            tahun: data.tahun || DEFAULT_ORGANIZATION_SETTINGS.tahun,
            units:
              Array.isArray(data.units) && data.units.length > 0
                ? data.units
                : DEFAULT_ORGANIZATION_SETTINGS.units,
          });
        } else {
          setOrganization(DEFAULT_ORGANIZATION_SETTINGS);
        }
      },
      () => {
        setOrganization(DEFAULT_ORGANIZATION_SETTINGS);
      }
    );

    return () => {
      unsubProfile();
      unsubReq();
      unsubCert();
      unsubWork();
      unsubOrg();
    };
  }, [authReady, uid]);

  // 3. Subscribe to attendance & journal subcollections when participant exists
  useEffect(() => {
    if (!authReady || !uid || !profile) {
      setAbsensiList([]);
      setKegiatanList([]);
      return;
    }

    const absensiQuery = query(collection(db, 'participants', uid, 'absensi'), limit(60));
    const kegiatanQuery = query(collection(db, 'participants', uid, 'kegiatan'), limit(100));

    const unsubAbsensi = onSnapshot(
      absensiQuery,
      (snap) => {
        setAbsensiList(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AbsensiRecord, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `participants/${uid}/absensi`);
      }
    );

    const unsubKegiatan = onSnapshot(
      kegiatanQuery,
      (snap) => {
        setKegiatanList(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<KegiatanRecord, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `participants/${uid}/kegiatan`);
      }
    );

    return () => {
      unsubAbsensi();
      unsubKegiatan();
    };
  }, [authReady, uid, profile]);

  const handleRefreshAdminStatus = async () => {
    if (!user) return;
    const adminFlag = await checkAdminRole(user);
    setIsAdmin(adminFlag);
    if (adminFlag) {
      setViewMode('admin');
    }
  };

  const handleLogout = async () => {
    setAttendanceStep(null);
    await signOut(auth);
  };

  const handleConfirmAttendance = async ({
    action,
    photoDataUrl,
    lokasi,
    lat,
    lng,
    jarakMeter,
  }: {
    action: AttendanceAction;
    photoDataUrl: string;
    lokasi: string;
    lat: number;
    lng: number;
    jarakMeter: number;
  }) => {
    if (!uid) return;

    const authoritative = await fetchFreshServerTime();
    const todayStr = authoritative.tanggal;
    const jamPendek = authoritative.jamPendek;
    const jamLengkap = authoritative.jamLengkap;

    const existingToday = absensiList.find((a) => a.tanggal === todayStr);

    if (action === 'masuk') {
      if (existingToday) {
        throw new Error('Anda sudah mencatat Absen Masuk hari ini.');
      }
      const path = `participants/${uid}/absensi/${todayStr}`;
      try {
        await setDoc(doc(db, 'participants', uid, 'absensi', todayStr), {
          uid,
          tanggal: todayStr,
          jamMasuk: jamPendek,
          jamPulang: null,
          jamMasukDetik: jamLengkap,
          jamPulangDetik: null,
          fotoMasuk: photoDataUrl,
          fotoPulang: null,
          lokasiMasuk: lokasi.slice(0, 250),
          lokasiPulang: null,
          latMasuk: lat,
          lngMasuk: lng,
          jarakMasukMeter: jarakMeter,
          latPulang: null,
          lngPulang: null,
          jarakPulangMeter: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      if (!existingToday) {
        throw new Error('Absen Pulang hanya dapat dilakukan setelah Absen Masuk hari ini.');
      }
      if (existingToday.jamPulang) {
        throw new Error('Anda sudah mencatat Absen Pulang hari ini.');
      }
      const path = `participants/${uid}/absensi/${existingToday.id}`;
      try {
        await updateDoc(doc(db, 'participants', uid, 'absensi', existingToday.id), {
          jamPulang: jamPendek,
          jamPulangDetik: jamLengkap,
          fotoPulang: photoDataUrl,
          lokasiPulang: lokasi.slice(0, 250),
          latPulang: lat,
          lngPulang: lng,
          jarakPulangMeter: jarakMeter,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }

    setAttendanceStep(null);
    setActiveTab('beranda');
  };

  const handleAddKegiatan = async (tanggal: string, uraian: string) => {
    if (!uid) return;
    const path = `participants/${uid}/kegiatan`;
    try {
      await addDoc(collection(db, 'participants', uid, 'kegiatan'), {
        uid,
        tanggal,
        uraian: uraian.slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleUpdateKegiatan = async (kegiatanId: string, tanggal: string, uraian: string) => {
    if (!uid) return;
    const path = `participants/${uid}/kegiatan/${kegiatanId}`;
    try {
      await updateDoc(doc(db, 'participants', uid, 'kegiatan', kegiatanId), {
        tanggal,
        uraian: uraian.slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteKegiatan = async (kegiatanId: string) => {
    if (!uid) return;
    const path = `participants/${uid}/kegiatan/${kegiatanId}`;
    try {
      await deleteDoc(doc(db, 'participants', uid, 'kegiatan', kegiatanId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleUpdatePembimbing = async (pembimbing: string) => {
    if (!uid) return;
    const path = `participants/${uid}`;
    try {
      await updateDoc(doc(db, 'participants', uid), {
        pembimbing: pembimbing.slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // PUBLIC QR VERIFICATION ROUTE (Accessible without Google Login!)
  if (verifyCode) {
    return (
      <PublicVerificationPage
        kodeVerifikasi={verifyCode}
        onBackToApp={closeVerificationPage}
      />
    );
  }

  // Loading Screen while Firebase Auth initializes
  if (!authReady || (user && profileLoading)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-sm font-bold text-[#0C2148]">
          <Loader2 className="w-5 h-5 animate-spin text-[#1E3A6E]" />
          <span>Memuat akun SIMAGANG...</span>
        </div>
      </div>
    );
  }

  // 1. Masuk (Login)
  if (!user) {
    return <LoginPage pwa={pwa} />;
  }

  // Mandatory first-time Google user onboarding (Participant OR Admin Access Request)
  if (viewMode === 'participant' && !profile) {
    return (
      <OnboardingPage
        user={user}
        existingAdminRequest={adminRequest}
        onAdminRequestUpdated={setAdminRequest}
        onRefreshAdminStatus={handleRefreshAdminStatus}
        onCompleted={(createdProfile) => {
          setProfile(createdProfile);
          setActiveTab('beranda');
        }}
        onLogout={() => void handleLogout()}
      />
    );
  }

  const participantWithLogs: ParticipantWithLogs | null = profile
    ? {
        ...profile,
        absensi: absensiList,
        kegiatan: kegiatanList,
      }
    : null;

  // 3 & 4. Full-screen Camera / Attendance Confirmation flow
  if (viewMode === 'participant' && participantWithLogs && attendanceStep) {
    if (!attendanceStep.photoDataUrl) {
      return (
        <div className="min-h-screen bg-slate-950">
          <AttendanceCameraPage
            action={attendanceStep.action}
            onBack={() => setAttendanceStep(null)}
            onCaptured={(photoDataUrl) =>
              setAttendanceStep({
                action: attendanceStep.action,
                photoDataUrl,
              })
            }
          />
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <AttendanceConfirmPage
          participant={participantWithLogs}
          action={attendanceStep.action}
          photoDataUrl={attendanceStep.photoDataUrl}
          serverTime={serverTime}
          isOnline={isOnline}
          workConfig={workConfig}
          onRetake={() =>
            setAttendanceStep({
              action: attendanceStep.action,
              photoDataUrl: null,
            })
          }
          onConfirm={handleConfirmAttendance}
        />
      </div>
    );
  }

  const isWideDesktopTab =
    viewMode === 'admin' || activeTab === 'organisasi' || activeTab === 'sertifikat';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] print:bg-white">
      <Navbar
        userName={profile?.nama || user.displayName || user.email || 'Pengguna'}
        isAdmin={isAdmin}
        viewMode={viewMode}
        setViewMode={setViewMode}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={() => void handleLogout()}
      />

      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10 print:p-0 print:max-w-none ${
          isWideDesktopTab ? 'max-w-6xl' : 'max-w-md md:max-w-2xl'
        }`}
      >
        {viewMode === 'admin' && isAdmin ? (
          <AdminCompactDashboard
            serverDate={serverTime.tanggal}
            currentUserEmail={user.email || ''}
            currentUserUid={user.uid}
            certificateSettings={certificateSettings}
            workConfig={workConfig}
            organization={organization}
            onSimulateScanQr={openVerificationPage}
          />
        ) : participantWithLogs ? (
          <>
            {activeTab === 'beranda' && (
              <HomePage
                participant={participantWithLogs}
                serverTime={serverTime}
                serverSynced={serverSynced}
                isOnline={isOnline}
                isAdmin={isAdmin}
                workConfig={workConfig}
                onStartAttendance={(action) =>
                  setAttendanceStep({ action, photoDataUrl: null })
                }
                onNavigateTab={setActiveTab}
                onAddActivityClick={() => setActiveTab('jurnal')}
                onSwitchToAdmin={() => setViewMode('admin')}
                pwa={{ ...pwa, showInstructionsModal: false }}
              />
            )}

            {activeTab === 'riwayat' && (
              <AttendanceHistoryPage
                absensiList={participantWithLogs.absensi}
                onBack={() => setActiveTab('beranda')}
              />
            )}

            {activeTab === 'jurnal' && (
              <JournalPage
                kegiatanList={participantWithLogs.kegiatan}
                defaultDate={serverTime.tanggal}
                onAddKegiatan={handleAddKegiatan}
                onUpdateKegiatan={handleUpdateKegiatan}
                onDeleteKegiatan={handleDeleteKegiatan}
              />
            )}

            {activeTab === 'organisasi' && (
              <OrgStructurePage
                organization={organization}
                onBack={() => setActiveTab('beranda')}
              />
            )}

            {activeTab === 'sertifikat' && (
              <DraftCertificatePage
                participant={participantWithLogs}
                serverDate={serverTime.tanggal}
                certificateSettings={certificateSettings}
                organization={organization}
                onSimulateScanQr={openVerificationPage}
              />
            )}

            {activeTab === 'profil' && (
              <ProfilePage
                participant={participantWithLogs}
                isAdmin={isAdmin}
                isPWAInstalled={pwa.isInstalled}
                onUpdatePembimbing={handleUpdatePembimbing}
                onOpenInstallPrompt={() => void pwa.triggerInstall()}
                onSwitchToAdmin={() => setViewMode('admin')}
                onLogout={() => void handleLogout()}
              />
            )}
          </>
        ) : null}
      </main>

      <PWAInstallBanner
        showBanner={false}
        isInstalled={pwa.isInstalled}
        isIOS={pwa.isIOS}
        hasNativePrompt={pwa.hasNativePrompt}
        showInstructionsModal={pwa.showInstructionsModal}
        onInstallClick={() => void pwa.triggerInstall()}
        onDismiss={pwa.dismissBanner}
        onCloseInstructions={pwa.closeInstructions}
      />

      {viewMode === 'participant' && participantWithLogs && (
        <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
      )}

      {/* Desktop Footer */}
      <footer className="hidden md:block bg-white border-t border-slate-200 py-5 print:hidden">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between gap-4">
          <div className="text-xs text-[#475569]">
            <p className="font-bold text-[#0C2148]">© 2026 Dinas Perhubungan Provinsi Banten</p>
            <p className="mt-0.5">
              SIMAGANG — Aplikasi Absensi &amp; Kegiatan Harian Peserta PKL, Magang, dan
              Penelitian
            </p>
          </div>
          {!stripError && (
            <img
              src="/assets/aistudio/Banten_Logos_and_Campaign_Branding_Strip_d20d7b78.png"
              alt="Identitas Resmi Pemerintah Provinsi Banten dan Dinas Perhubungan"
              referrerPolicy="no-referrer"
              onError={() => setStripError(true)}
              className="h-8 w-auto object-contain mix-blend-multiply"
            />
          )}
        </div>
      </footer>
    </div>
  );
}
