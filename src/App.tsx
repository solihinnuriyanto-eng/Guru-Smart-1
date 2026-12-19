import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from 'firebase/auth';
import { AlertTriangle, Database, Loader2, LogOut, RotateCcw, Upload } from 'lucide-react';
import {
  AcademicEvent,
  ActivityCategory,
  AppState,
  AtpItem,
  AttendanceStatus,
  CpItem,
  GradeEntry,
  NavSection,
  RpmDocument,
  Student,
  TeacherProfile,
  TeachingSession,
} from './types';
import { TODAY_ISO, formatShortDate, generateId } from './utils/helpers';
import { auth } from './lib/firebase';
import {
  clearAllUserDataDocs,
  createStarterDatasetForProfile,
  deleteAtpDoc,
  deleteCpCascadeDocs,
  deleteEventDoc,
  deleteGradeDoc,
  deleteRpmDoc,
  deleteSessionDoc,
  deleteStudentCascadeDocs,
  importStudentsBatchDocs,
  loadOrCreateUserWorkspace,
  logActivityDoc,
  saveAttendanceBatchDocs,
  saveAtpDoc,
  saveCpDoc,
  saveGradeDoc,
  saveRpmDoc,
  saveSessionDoc,
  saveStudentDoc,
  saveEventDoc,
  seedStateBatchToFirestore,
  updateReadEventIdsDoc,
  updateUserProfileDoc,
} from './services/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { DashboardView } from './components/DashboardView';
import { StudentsView } from './components/StudentsView';
import { AttendanceView } from './components/AttendanceView';
import { GradesView } from './components/GradesView';
import { ScheduleView } from './components/ScheduleView';
import { CpAtpView } from './components/CpAtpView';
import { RpmWorkspace } from './components/RpmWorkspace';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import {
  EventModal,
  GradeModal,
  SessionModal,
  StudentModal,
  ToastBanner,
} from './components/Modals';

const LEGACY_STORAGE_KEY = 'guru-smart-dashboard-state-v1';

function getEmptyState(): AppState {
  return {
    profile: {
      name: 'Guru Hebat',
      nip: '-',
      subject: 'Matematika',
      school: 'SMA Negeri',
      semester: 'Ganjil 2026/2027',
      email: '',
      avatarUrl: '',
    },
    students: [],
    attendance: [],
    grades: [],
    schedule: [],
    events: [],
    activities: [],
    readEventIds: [],
    cps: [],
    atps: [],
    rpms: [],
  };
}

function readLegacyLocalState(): AppState | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.students) || parsed.students.length === 0) {
      return null;
    }
    const cleanArray = <T,>(arr: unknown): T[] =>
      Array.isArray(arr) ? arr.filter((x): x is T => Boolean(x) && typeof x === 'object') : [];
    return {
      ...getEmptyState(),
      ...parsed,
      profile: {
        ...getEmptyState().profile,
        ...(parsed.profile ?? {}),
        avatarUrl:
          parsed.profile?.avatarUrl?.startsWith('https://') ? parsed.profile.avatarUrl : '',
      },
      students: cleanArray(parsed.students),
      cps: cleanArray(parsed.cps),
      atps: cleanArray(parsed.atps),
      rpms: cleanArray(parsed.rpms),
      attendance: cleanArray(parsed.attendance),
      grades: cleanArray(parsed.grades),
      schedule: cleanArray(parsed.schedule),
      events: cleanArray(parsed.events),
      activities: cleanArray(parsed.activities),
      readEventIds: Array.isArray(parsed.readEventIds)
        ? parsed.readEventIds.filter((x): x is string => typeof x === 'string').slice(0, 100)
        : [],
    };
  } catch {
    return null;
  }
}

function getLocalAvatarKey(uid: string): string {
  return `guru-smart-avatar-${uid}`;
}

function GuruSmartShell() {
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<{ message: string; detail: string } | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [verificationMsg, setVerificationMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [state, setState] = useState<AppState>(getEmptyState);
  const [seeded, setSeeded] = useState(false);
  const [localAvatar, setLocalAvatar] = useState<string | null>(null);
  const [legacyDataAvailable, setLegacyDataAvailable] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Contextual navigation helpers
  const [attendanceClassTarget, setAttendanceClassTarget] = useState<string | undefined>(undefined);
  const [studentSearchTarget, setStudentSearchTarget] = useState<string>('');
  const [wizardCpTarget, setWizardCpTarget] = useState<string | null>(null);

  // Modals state
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState<GradeEntry | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventDefaultDate, setEventDefaultDate] = useState(TODAY_ISO);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);

  // Debounce timers and per-doc serialization queues for RPM saves
  const rpmSaveTimersRef = useRef<Record<string, number>>({});
  const rpmWriteQueueRef = useRef<Record<string, Promise<void>>>({});
  const knownRpmIdsRef = useRef<Set<string>>(new Set());
  const stateRef = useRef(state);
  stateRef.current = state;

  // Escalate async Firestore errors to ErrorBoundary
  if (asyncError) {
    throw asyncError;
  }

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  const reportError = useCallback((err: unknown) => {
    setAsyncError(err instanceof Error ? err : new Error(String(err)));
  }, []);

  // Cleanup pending RPM save timers on unmount
  useEffect(() => {
    return () => {
      for (const timer of Object.values(rpmSaveTimersRef.current)) {
        window.clearTimeout(timer);
      }
      rpmSaveTimersRef.current = {};
    };
  }, []);

  // Auth listener: strictly isolates workspace state per signed-in user
  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 4000);

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      window.clearTimeout(fallbackTimer);
      // Cancel any pending debounced writes from previous user session
      for (const timer of Object.values(rpmSaveTimersRef.current)) {
        window.clearTimeout(timer);
      }
      rpmSaveTimersRef.current = {};

      // Immediately clear previous user's in-memory data to prevent cross-account leakage
      knownRpmIdsRef.current.clear();
      rpmWriteQueueRef.current = {};
      setState(getEmptyState());
      setSeeded(false);
      setLocalAvatar(null);
      setWorkspaceError(null);
      setVerificationMsg(null);
      setAsyncError(null);
      setActiveSection('dashboard');
      setStudentSearchTarget('');
      setAttendanceClassTarget(undefined);
      setWizardCpTarget(null);
      setStudentModalOpen(false);
      setGradeModalOpen(false);
      setEventModalOpen(false);
      setSessionModalOpen(false);
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  // Load Firestore workspace when authenticated user changes
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setWorkspaceLoading(false);
      return;
    }
    let cancelled = false;
    setWorkspaceLoading(true);
    setWorkspaceError(null);

    try {
      const savedAvatar = localStorage.getItem(getLocalAvatarKey(user.uid));
      setLocalAvatar(savedAvatar && savedAvatar.startsWith('data:image/') ? savedAvatar : null);
    } catch {
      setLocalAvatar(null);
    }
    setLegacyDataAvailable(Boolean(readLegacyLocalState()));

    loadOrCreateUserWorkspace(user)
      .then((loaded) => {
        if (cancelled) return;
        knownRpmIdsRef.current = new Set(loaded.state.rpms.map((r) => r.id));
        setState(loaded.state);
        setSeeded(loaded.seeded);
        setWorkspaceError(null);
        setWorkspaceLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setWorkspaceLoading(false);
        let message = 'Gagal memuat data dari database cloud. Anda dapat mencoba lagi atau masuk ulang dengan akun Google.';
        let detail = '';
        const raw = err instanceof Error ? err.message : String(err);
        try {
          const parsed = JSON.parse(raw) as {
            error?: string;
            operationType?: string;
            path?: string | null;
          };
          if (parsed && parsed.error && parsed.operationType) {
            detail = `${parsed.operationType.toUpperCase()}${parsed.path ? ` · ${parsed.path}` : ''}`;
            if (parsed.error.includes('Missing or insufficient permissions')) {
              message =
                'Izin akses database belum sesuai untuk sesi ini. Coba muat ulang atau keluar lalu masuk kembali dengan akun Google Anda.';
            } else if (parsed.error.toLowerCase().includes('quota exceeded')) {
              message =
                'Kuota harian database sementara tercapai. Silakan coba kembali setelah kuota direset.';
            } else {
              message = `Gagal sinkronisasi data: ${parsed.error}`;
            }
          }
        } catch {
          if (raw) message = raw;
        }
        setWorkspaceError({ message, detail });
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, retryToken]);

  const effectiveProfile: TeacherProfile = useMemo(
    () => ({
      ...state.profile,
      avatarUrl: localAvatar || state.profile.avatarUrl,
    }),
    [state.profile, localAvatar]
  );

  const appendActivity = useCallback(
    (uid: string, category: ActivityCategory, title: string, detail: string) => {
      const entry = {
        id: generateId('act'),
        timestamp: new Date().toISOString(),
        category,
        title,
        detail,
      };
      void logActivityDoc(uid, entry).catch(reportError);
      return entry;
    },
    [reportError]
  );

  const handleSignOut = async (notice?: string) => {
    for (const timer of Object.values(rpmSaveTimersRef.current)) {
      window.clearTimeout(timer);
    }
    rpmSaveTimersRef.current = {};
    setAuthNotice(notice ?? null);
    setWorkspaceError(null);
    await signOut(auth);
  };

  const handleRecheckVerification = async () => {
    if (!user || verificationBusy) return;
    setVerificationBusy(true);
    setVerificationMsg(null);
    try {
      await user.reload();
      await user.getIdToken(true);
      if (auth.currentUser?.emailVerified) {
        setUser(auth.currentUser);
        setRetryToken((n) => n + 1);
      } else {
        setVerificationMsg('Email belum terverifikasi. Cek kotak masuk Anda lalu coba lagi.');
      }
    } catch {
      setVerificationMsg('Gagal memeriksa status verifikasi. Silakan coba lagi.');
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user || verificationBusy) return;
    setVerificationBusy(true);
    setVerificationMsg(null);
    try {
      await sendEmailVerification(user);
      setVerificationMsg('Tautan verifikasi baru telah dikirim ke email Anda.');
    } catch {
      setVerificationMsg('Gagal mengirim ulang email verifikasi. Tunggu sebentar lalu coba lagi.');
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleLocalAvatarChange = (dataUrl: string | null) => {
    if (!user) return;
    try {
      if (dataUrl && dataUrl.startsWith('data:image/')) {
        localStorage.setItem(getLocalAvatarKey(user.uid), dataUrl);
        setLocalAvatar(dataUrl);
      } else {
        localStorage.removeItem(getLocalAvatarKey(user.uid));
        setLocalAvatar(null);
      }
    } catch {
      showToast('Gagal menyimpan foto lokal di peramban.');
    }
  };

  const getExistingIdsMap = () => ({
    students: new Set(stateRef.current.students.map((s) => s.id)),
    attendance: new Set(stateRef.current.attendance.map((a) => a.id)),
    grades: new Set(stateRef.current.grades.map((g) => g.id)),
    schedule: new Set(stateRef.current.schedule.map((s) => s.id)),
    events: new Set(stateRef.current.events.map((e) => e.id)),
    activities: new Set(stateRef.current.activities.map((a) => a.id)),
    cps: new Set(stateRef.current.cps.map((c) => c.id)),
    atps: new Set(stateRef.current.atps.map((a) => a.id)),
    rpms: new Set(stateRef.current.rpms.map((r) => r.id)),
  });

  const mergeById = <T extends { id: string }>(existing: T[], incoming: T[]): T[] => {
    const seen = new Set(existing.map((item) => item.id));
    return [...existing, ...incoming.filter((item) => !seen.has(item.id))];
  };

  const mergeAppStates = (current: AppState, incoming: AppState): AppState => ({
    profile: current.profile,
    students: mergeById(current.students, incoming.students),
    attendance: mergeById(current.attendance, incoming.attendance),
    grades: mergeById(current.grades, incoming.grades),
    schedule: mergeById(current.schedule, incoming.schedule),
    events: mergeById(current.events, incoming.events),
    activities: mergeById(current.activities, incoming.activities),
    cps: mergeById(current.cps, incoming.cps),
    atps: mergeById(current.atps, incoming.atps),
    rpms: mergeById(current.rpms, incoming.rpms),
    readEventIds: Array.from(new Set([...current.readEventIds, ...incoming.readEventIds])).slice(0, 100),
  });

  const handleLoadStarterData = async () => {
    if (!user || busyAction) return;
    setBusyAction(true);
    try {
      const starter = createStarterDatasetForProfile(stateRef.current.profile);
      await seedStateBatchToFirestore(user.uid, starter, true, getExistingIdsMap());
      const nextState = mergeAppStates(stateRef.current, starter);
      for (const r of nextState.rpms) knownRpmIdsRef.current.add(r.id);
      setState(nextState);
      setSeeded(true);
      showToast('Data contoh berhasil dimuat ke akun cloud Anda.');
    } catch (err) {
      console.error('Gagal memuat data contoh:', err);
      showToast('Gagal memuat data contoh ke cloud. Silakan coba lagi.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleMigrateLegacyLocalData = async () => {
    if (!user || busyAction) return;
    const legacy = readLegacyLocalState();
    if (!legacy) {
      setLegacyDataAvailable(false);
      return;
    }
    setBusyAction(true);
    try {
      const merged = mergeAppStates(stateRef.current, {
        ...legacy,
        profile: stateRef.current.profile,
      });
      await seedStateBatchToFirestore(user.uid, merged, true, getExistingIdsMap());
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      for (const r of merged.rpms) knownRpmIdsRef.current.add(r.id);
      setLegacyDataAvailable(false);
      setState(merged);
      setSeeded(true);
      showToast('Data lokal berhasil dimigrasikan ke akun cloud Anda.');
    } catch (err) {
      console.error('Gagal migrasi data lokal:', err);
      showToast('Sebagian atau seluruh data lokal gagal dimigrasikan. Coba muat ulang halaman.');
    } finally {
      setBusyAction(false);
    }
  };

  // Navigation handlers
  const handleSelectSection = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'students') setStudentSearchTarget('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartAttendanceForClass = (className: string) => {
    setAttendanceClassTarget(className);
    setActiveSection('attendance');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchJumpStudent = (studentName: string) => {
    setStudentSearchTarget(studentName);
    setActiveSection('students');
  };

  // CRUD: Students
  const handleSaveStudent = (payload: Omit<Student, 'id'>, existingId?: string) => {
    if (!user) return;
    const student: Student = existingId
      ? { ...payload, id: existingId }
      : { ...payload, id: generateId('s') };
    const isUpdate = Boolean(existingId);

    void saveStudentDoc(user.uid, student, isUpdate).catch(reportError);
    const act = appendActivity(
      user.uid,
      'siswa',
      isUpdate ? `Data siswa diperbarui: ${payload.name}` : `Siswa baru ditambahkan: ${payload.name}`,
      isUpdate ? `${payload.className} · NISN ${payload.nisn}` : `Terdaftar di kelas ${payload.className}`
    );

    setState((prev) => ({
      ...prev,
      students: isUpdate
        ? prev.students.map((s) => (s.id === student.id ? student : s))
        : [...prev.students, student],
      activities: [act, ...prev.activities],
    }));
    showToast(isUpdate ? 'Data siswa berhasil diperbarui.' : 'Siswa baru berhasil ditambahkan.');
  };

  const handleDeleteStudent = (id: string) => {
    if (!user) return;
    const target = stateRef.current.students.find((s) => s.id === id);
    const attIds = stateRef.current.attendance.filter((a) => a.studentId === id).map((a) => a.id);
    const gIds = stateRef.current.grades.filter((g) => g.studentId === id).map((g) => g.id);

    void deleteStudentCascadeDocs(user.uid, id, attIds, gIds).catch(reportError);
    const act = target
      ? appendActivity(user.uid, 'siswa', `Data siswa dihapus: ${target.name}`, `Kelas ${target.className}`)
      : null;

    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      attendance: prev.attendance.filter((a) => a.studentId !== id),
      grades: prev.grades.filter((g) => g.studentId !== id),
      activities: act ? [act, ...prev.activities] : prev.activities,
    }));
    showToast('Data siswa telah dihapus.');
  };

  const handleImportStudents = (rows: Omit<Student, 'id'>[]) => {
    if (!user || rows.length === 0) return;
    const existingNisns = new Set(state.students.map((s) => s.nisn.trim()).filter(Boolean));
    const newStudents: Student[] = [];
    let skippedCount = 0;
    for (const row of rows) {
      const cleanNisn = row.nisn.trim();
      if (cleanNisn && existingNisns.has(cleanNisn)) {
        skippedCount += 1;
        continue;
      }
      if (cleanNisn) existingNisns.add(cleanNisn);
      newStudents.push({ ...row, id: generateId('s') });
    }
    const addedCount = newStudents.length;
    if (addedCount === 0) {
      showToast('Semua baris CSV memiliki NISN yang sudah terdaftar.');
      return;
    }

    void importStudentsBatchDocs(user.uid, newStudents).catch(reportError);
    const act = appendActivity(
      user.uid,
      'siswa',
      `Impor CSV: ${addedCount} siswa ditambahkan`,
      skippedCount > 0 ? `${skippedCount} duplikat NISN dilewati` : 'Seluruh baris valid berhasil dimuat'
    );

    setState((prev) => ({
      ...prev,
      students: [...prev.students, ...newStudents],
      activities: [act, ...prev.activities],
    }));
    if (skippedCount > 0) {
      showToast(`${addedCount} siswa berhasil diimpor (${skippedCount} duplikat dilewati).`);
    } else {
      showToast(`${addedCount} siswa berhasil diimpor dari CSV.`);
    }
  };

  // CRUD: Attendance
  const handleSaveAttendance = (
    date: string,
    className: string,
    statuses: Record<string, AttendanceStatus>
  ) => {
    if (!user) return;
    const classStudents = stateRef.current.students.filter((s) => s.className === className);
    const existingIds = new Set(stateRef.current.attendance.map((a) => a.id));
    const added = classStudents.map((s) => ({
      id: `att-${date}-${s.id}`,
      date,
      className,
      studentId: s.id,
      status: statuses[s.id] ?? 'Hadir',
    }));

    void saveAttendanceBatchDocs(user.uid, added, existingIds).catch(reportError);

    const hadirCount = added.filter((r) => r.status === 'Hadir').length;
    const izinCount = added.filter((r) => r.status === 'Izin').length;
    const sakitCount = added.filter((r) => r.status === 'Sakit').length;
    const alpaCount = added.filter((r) => r.status === 'Alpa').length;
    const summaryParts = [`${hadirCount} hadir`];
    if (izinCount > 0) summaryParts.push(`${izinCount} izin`);
    if (sakitCount > 0) summaryParts.push(`${sakitCount} sakit`);
    if (alpaCount > 0) summaryParts.push(`${alpaCount} alpa`);

    const act = appendActivity(
      user.uid,
      'presensi',
      `Presensi kelas ${className} disimpan`,
      `${summaryParts.join(', ')} · ${formatShortDate(date)}`
    );

    setState((prev) => {
      const retained = prev.attendance.filter((a) => !(a.date === date && a.className === className));
      return {
        ...prev,
        attendance: [...retained, ...added],
        activities: [act, ...prev.activities],
      };
    });
    showToast(`Presensi ${className} (${formatShortDate(date)}) tersimpan.`);
  };

  // CRUD: Grades
  const handleSaveGrade = (payload: Omit<GradeEntry, 'id'>, existingId?: string) => {
    if (!user) return;
    const grade: GradeEntry = existingId
      ? { ...payload, id: existingId }
      : { ...payload, id: generateId('g') };
    const isUpdate = Boolean(existingId);
    const studentName = stateRef.current.students.find((s) => s.id === payload.studentId)?.name ?? 'Siswa';

    void saveGradeDoc(user.uid, grade, isUpdate).catch(reportError);
    const act = appendActivity(
      user.uid,
      'nilai',
      isUpdate ? `Nilai diperbarui: ${studentName}` : `Nilai baru dicatat: ${studentName}`,
      `${payload.title} (${isUpdate ? payload.className : payload.category}) · Skor ${payload.score}`
    );

    setState((prev) => ({
      ...prev,
      grades: isUpdate
        ? prev.grades.map((g) => (g.id === grade.id ? grade : g))
        : [grade, ...prev.grades],
      activities: [act, ...prev.activities],
    }));
    showToast(isUpdate ? 'Nilai berhasil diperbarui.' : 'Nilai baru berhasil disimpan.');
  };

  const handleDeleteGrade = (id: string) => {
    if (!user) return;
    const target = stateRef.current.grades.find((g) => g.id === id);
    void deleteGradeDoc(user.uid, id).catch(reportError);
    const act = target
      ? appendActivity(user.uid, 'nilai', `Catatan nilai dihapus: ${target.title}`, `Kelas ${target.className}`)
      : null;

    setState((prev) => ({
      ...prev,
      grades: prev.grades.filter((g) => g.id !== id),
      activities: act ? [act, ...prev.activities] : prev.activities,
    }));
    showToast('Catatan nilai telah dihapus.');
  };

  // CRUD: Calendar Events
  const handleAddEvent = (payload: Omit<AcademicEvent, 'id'>) => {
    if (!user) return;
    const created: AcademicEvent = { ...payload, id: generateId('ev') };
    void saveEventDoc(user.uid, created).catch(reportError);
    const act = appendActivity(
      user.uid,
      'agenda',
      `Agenda ditambahkan: ${payload.title}`,
      `${payload.category} · ${formatShortDate(payload.date)}${payload.time ? ` pukul ${payload.time}` : ''}`
    );

    setState((prev) => ({
      ...prev,
      events: [...prev.events, created],
      activities: [act, ...prev.activities],
    }));
    showToast('Agenda akademik berhasil ditambahkan.');
  };

  const handleDeleteEvent = (id: string) => {
    if (!user) return;
    const target = stateRef.current.events.find((e) => e.id === id);
    void deleteEventDoc(user.uid, id).catch(reportError);
    const nextReadIds = stateRef.current.readEventIds.filter((r) => r !== id);
    if (nextReadIds.length !== stateRef.current.readEventIds.length) {
      void updateReadEventIdsDoc(user.uid, nextReadIds).catch(reportError);
    }
    const act = target
      ? appendActivity(user.uid, 'agenda', `Agenda dihapus: ${target.title}`, formatShortDate(target.date))
      : null;

    setState((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== id),
      readEventIds: nextReadIds,
      activities: act ? [act, ...prev.activities] : prev.activities,
    }));
    showToast('Agenda akademik telah dihapus.');
  };

  // CRUD: Teaching schedule
  const handleAddSession = (payload: Omit<TeachingSession, 'id'>) => {
    if (!user) return;
    const created: TeachingSession = { ...payload, id: generateId('sch') };
    void saveSessionDoc(user.uid, created).catch(reportError);
    const act = appendActivity(
      user.uid,
      'agenda',
      `Jadwal mengajar ditambahkan: ${payload.className}`,
      `${payload.day}, ${payload.startTime}–${payload.endTime} · ${payload.room}`
    );

    setState((prev) => ({
      ...prev,
      schedule: [...prev.schedule, created],
      activities: [act, ...prev.activities],
    }));
    showToast('Jadwal mengajar baru berhasil ditambahkan.');
  };

  const handleDeleteSession = (id: string) => {
    if (!user) return;
    void deleteSessionDoc(user.uid, id).catch(reportError);
    setState((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((s) => s.id !== id),
    }));
    showToast('Jadwal mengajar telah dihapus.');
  };

  // CRUD: CP, ATP & RPM
  const handleSaveCp = (cp: CpItem) => {
    if (!user) return;
    const exists = stateRef.current.cps.some((c) => c.id === cp.id);
    void saveCpDoc(user.uid, cp, exists).catch(reportError);
    const act = appendActivity(
      user.uid,
      'rpm',
      exists ? `CP diperbarui: ${cp.code}` : `CP baru disimpan: ${cp.code}`,
      `${cp.element} · ${cp.phase}`
    );

    setState((prev) => ({
      ...prev,
      cps: exists ? prev.cps.map((c) => (c.id === cp.id ? cp : c)) : [cp, ...prev.cps],
      activities: [act, ...prev.activities],
    }));
    showToast(`Capaian Pembelajaran ${cp.code} tersimpan.`);
  };

  const handleDeleteCp = (id: string) => {
    if (!user) return;
    const linkedAtpIds = stateRef.current.atps.filter((a) => a.cpId === id).map((a) => a.id);
    void deleteCpCascadeDocs(user.uid, id, linkedAtpIds).catch(reportError);
    setState((prev) => ({
      ...prev,
      cps: prev.cps.filter((c) => c.id !== id),
      atps: prev.atps.filter((a) => a.cpId !== id),
    }));
    showToast('CP beserta ATP terkait telah dihapus.');
  };

  const handleSaveAtp = (atp: AtpItem) => {
    if (!user) return;
    const exists = stateRef.current.atps.some((a) => a.id === atp.id);
    void saveAtpDoc(user.uid, atp, exists).catch(reportError);
    setState((prev) => ({
      ...prev,
      atps: exists ? prev.atps.map((a) => (a.id === atp.id ? atp : a)) : [...prev.atps, atp],
    }));
    showToast(`ATP ${atp.code} tersimpan.`);
  };

  const handleDeleteAtp = (id: string) => {
    if (!user) return;
    void deleteAtpDoc(user.uid, id).catch(reportError);
    setState((prev) => ({
      ...prev,
      atps: prev.atps.filter((a) => a.id !== id),
    }));
    showToast('ATP telah dihapus.');
  };

  const persistRpmSerialized = useCallback(
    (uid: string, docItem: RpmDocument) => {
      const docId = docItem.id;
      const prevTask = rpmWriteQueueRef.current[docId] ?? Promise.resolve();
      const nextTask = prevTask
        .catch(() => {})
        .then(async () => {
          const isUpdate = knownRpmIdsRef.current.has(docId);
          await saveRpmDoc(uid, docItem, isUpdate);
          knownRpmIdsRef.current.add(docId);
        })
        .catch((err) => {
          console.error('Gagal menyimpan RPM ke cloud:', err);
          showToast('Gagal menyimpan perubahan RPM ke cloud. Periksa koneksi lalu coba Simpan Revisi.');
        });
      rpmWriteQueueRef.current[docId] = nextTask;
    },
    [showToast]
  );

  const handleSaveRpm = useCallback(
    (docItem: RpmDocument, logActivity = true) => {
      if (!user) return;
      const exists = stateRef.current.rpms.some((r) => r.id === docItem.id);

      setState((prev) => ({
        ...prev,
        rpms: exists
          ? prev.rpms.map((r) => (r.id === docItem.id ? docItem : r))
          : [docItem, ...prev.rpms],
      }));

      if (logActivity) {
        if (rpmSaveTimersRef.current[docItem.id]) {
          window.clearTimeout(rpmSaveTimersRef.current[docItem.id]);
          delete rpmSaveTimersRef.current[docItem.id];
        }
        persistRpmSerialized(user.uid, docItem);
        const act = appendActivity(
          user.uid,
          'rpm',
          exists ? `RPM diperbarui: ${docItem.title}` : `RPM baru dibuat: ${docItem.title}`,
          `${docItem.input.className} · ${docItem.input.cpCode} · ${docItem.status}`
        );
        setState((prev) => ({
          ...prev,
          activities: [act, ...prev.activities],
        }));
      } else {
        // Debounce autosave edits to protect Firestore write quota
        if (rpmSaveTimersRef.current[docItem.id]) {
          window.clearTimeout(rpmSaveTimersRef.current[docItem.id]);
        }
        rpmSaveTimersRef.current[docItem.id] = window.setTimeout(() => {
          delete rpmSaveTimersRef.current[docItem.id];
          persistRpmSerialized(user.uid, docItem);
        }, 1500);
      }
    },
    [user, appendActivity, persistRpmSerialized]
  );

  const handleDeleteRpm = (id: string) => {
    if (!user) return;
    if (rpmSaveTimersRef.current[id]) {
      window.clearTimeout(rpmSaveTimersRef.current[id]);
      delete rpmSaveTimersRef.current[id];
    }
    knownRpmIdsRef.current.delete(id);
    delete rpmWriteQueueRef.current[id];
    void deleteRpmDoc(user.uid, id).catch(reportError);
    setState((prev) => ({
      ...prev,
      rpms: prev.rpms.filter((r) => r.id !== id),
    }));
    showToast('Dokumen RPM telah dihapus.');
  };

  // Profile & notifications
  const handleSaveProfile = (next: TeacherProfile) => {
    if (!user) return;
    // Strip data URLs before persisting to Firestore; local avatar override handles display
    const cloudProfile: TeacherProfile = {
      ...next,
      avatarUrl: next.avatarUrl.startsWith('https://') ? next.avatarUrl : '',
    };
    void updateUserProfileDoc(user.uid, cloudProfile).catch(reportError);
    const act = appendActivity(
      user.uid,
      'profil',
      'Profil guru diperbarui',
      `${cloudProfile.name} · ${cloudProfile.school}`
    );

    setState((prev) => ({
      ...prev,
      profile: cloudProfile,
      activities: [act, ...prev.activities],
    }));
    showToast('Profil guru berhasil diperbarui.');
  };

  const handleMarkAllRead = () => {
    if (!user) return;
    const upcomingIds = state.events.filter((ev) => ev.date >= TODAY_ISO).map((ev) => ev.id);
    const merged = Array.from(new Set([...state.readEventIds, ...upcomingIds])).slice(0, 100);
    void updateReadEventIdsDoc(user.uid, merged).catch(reportError);
    setState((prev) => ({
      ...prev,
      readEventIds: merged,
    }));
  };

  const handleResetAllData = async () => {
    if (!user || busyAction) return;
    setBusyAction(true);
    try {
      await clearAllUserDataDocs(user.uid, stateRef.current);
      knownRpmIdsRef.current.clear();
      rpmWriteQueueRef.current = {};
      setState((prev) => ({
        ...getEmptyState(),
        profile: prev.profile,
      }));
      setSeeded(false);
      showToast('Seluruh data cloud akun ini telah dikosongkan.');
    } catch (err) {
      reportError(err);
    } finally {
      setBusyAction(false);
    }
  };

  const openAddEventModal = (defaultDate?: string) => {
    setEventDefaultDate(defaultDate ?? TODAY_ISO);
    setEventModalOpen(true);
  };

  // Auth Gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-3 text-slate-600 text-sm font-medium">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" aria-hidden="true" />
            <span>Memeriksa sesi akun...</span>
          </div>
          <button
            type="button"
            onClick={() => setAuthReady(true)}
            className="text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Tampilkan halaman login
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate notice={authNotice} />;
  }

  if (!user.emailVerified) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-lg font-bold text-slate-900">
            Verifikasi Email Diperlukan
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Akun <span className="font-medium text-slate-800">{user.email}</span> belum terverifikasi. Demi keamanan data, verifikasi email terlebih dahulu sebelum membuka dasbor cloud.
          </p>
          {verificationMsg && (
            <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              {verificationMsg}
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              disabled={verificationBusy}
              onClick={() => void handleRecheckVerification()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0C192F] px-4 text-sm font-medium text-white hover:bg-[#1A2F54] transition-colors disabled:opacity-60"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Periksa Status Verifikasi
            </button>
            <button
              type="button"
              disabled={verificationBusy}
              onClick={() => void handleResendVerification()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
            >
              Kirim Ulang Email Verifikasi
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Keluar &amp; Ganti Akun Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (workspaceError) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-lg font-bold text-slate-900">
            Tidak Dapat Memuat Data Cloud
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {workspaceError.message}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Sesi aktif: <span className="font-medium text-slate-700">{user.email}</span>
          </p>
          {workspaceError.detail && (
            <p className="mt-1 font-mono text-[11px] text-slate-400 break-all">
              {workspaceError.detail}
            </p>
          )}
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setRetryToken((n) => n + 1)}
              className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0C192F] px-4 text-sm font-medium text-white hover:bg-[#1A2F54] transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Coba Lagi
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut('Silakan masuk kembali dengan akun Google Anda.')}
              className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Keluar &amp; Ganti Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (workspaceLoading) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-3 text-slate-600 text-sm font-medium">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" aria-hidden="true" />
            <span>Memuat data cloud GURU SMART...</span>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            Keluar / Ganti Akun
          </button>
        </div>
      </div>
    );
  }

  const isBrandNewWorkspace =
    !seeded &&
    state.students.length === 0 &&
    state.cps.length === 0 &&
    state.rpms.length === 0 &&
    state.events.length === 0;

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelect={handleSelectSection}
        profile={effectiveProfile}
        authEmail={user.email ?? undefined}
        onSignOut={() => void handleSignOut()}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-[256px] flex min-h-screen flex-col">
        <Topbar
          activeSection={activeSection}
          profile={effectiveProfile}
          students={state.students}
          events={state.events}
          readEventIds={state.readEventIds}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickAttendance={() => handleSelectSection('attendance')}
          onNavigate={handleSelectSection}
          onSelectSearchStudent={handleSearchJumpStudent}
          onMarkAllRead={handleMarkAllRead}
        />

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
          {isBrandNewWorkspace && activeSection === 'dashboard' && (
            <div className="rounded-xl border border-blue-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Ruang kerja cloud Anda siap digunakan
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Mulai tambah data siswa, CP/ATP, dan RPM baru, atau muat data contoh untuk mencoba seluruh fitur dasbor lebih cepat.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {legacyDataAvailable && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleMigrateLegacyLocalData()}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    {busyAction ? 'Memproses...' : 'Migrasikan Data Lokal'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleLoadStarterData()}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0C192F] px-4 text-[13px] font-medium text-white hover:bg-[#1A2F54] transition-colors disabled:opacity-60"
                >
                  <Database className="h-4 w-4" aria-hidden="true" />
                  {busyAction ? 'Memuat...' : 'Muat Data Contoh'}
                </button>
              </div>
            </div>
          )}

          {activeSection === 'dashboard' && (
            <DashboardView
              profile={effectiveProfile}
              students={state.students}
              attendance={state.attendance}
              grades={state.grades}
              schedule={state.schedule}
              events={state.events}
              activities={state.activities}
              onNavigate={handleSelectSection}
              onStartAttendanceForClass={handleStartAttendanceForClass}
              onOpenAddGrade={() => {
                setEditingGrade(null);
                setGradeModalOpen(true);
              }}
              onOpenAddEvent={openAddEventModal}
              onOpenAddStudent={() => {
                setEditingStudent(null);
                setStudentModalOpen(true);
              }}
              onDeleteEvent={handleDeleteEvent}
            />
          )}

          {activeSection === 'students' && (
            <StudentsView
              key={studentSearchTarget || 'students-all'}
              students={state.students}
              attendance={state.attendance}
              grades={state.grades}
              initialSearch={studentSearchTarget}
              onAddStudent={() => {
                setEditingStudent(null);
                setStudentModalOpen(true);
              }}
              onEditStudent={(student) => {
                setEditingStudent(student);
                setStudentModalOpen(true);
              }}
              onDeleteStudent={handleDeleteStudent}
              onImportStudents={handleImportStudents}
            />
          )}

          {activeSection === 'attendance' && (
            <AttendanceView
              students={state.students}
              attendance={state.attendance}
              initialClass={attendanceClassTarget}
              onSaveAttendance={handleSaveAttendance}
            />
          )}

          {activeSection === 'grades' && (
            <GradesView
              students={state.students}
              grades={state.grades}
              onAddGrade={() => {
                setEditingGrade(null);
                setGradeModalOpen(true);
              }}
              onEditGrade={(grade) => {
                setEditingGrade(grade);
                setGradeModalOpen(true);
              }}
              onDeleteGrade={handleDeleteGrade}
            />
          )}

          {activeSection === 'schedule' && (
            <ScheduleView
              schedule={state.schedule}
              events={state.events}
              onAddSession={() => setSessionModalOpen(true)}
              onDeleteSession={handleDeleteSession}
              onAddEvent={openAddEventModal}
              onDeleteEvent={handleDeleteEvent}
            />
          )}

          {activeSection === 'cp-atp' && (
            <CpAtpView
              profile={effectiveProfile}
              cps={state.cps}
              atps={state.atps}
              onSaveCp={handleSaveCp}
              onDeleteCp={handleDeleteCp}
              onSaveAtp={handleSaveAtp}
              onDeleteAtp={handleDeleteAtp}
              onUseInRpm={(cpId) => {
                setWizardCpTarget(cpId);
                setActiveSection('rpm');
              }}
            />
          )}

          {activeSection === 'rpm' && (
            <RpmWorkspace
              profile={effectiveProfile}
              cps={state.cps}
              atps={state.atps}
              rpms={state.rpms}
              initialWizardCpId={wizardCpTarget}
              onClearInitialWizardCpId={() => setWizardCpTarget(null)}
              onSaveRpm={handleSaveRpm}
              onDeleteRpm={handleDeleteRpm}
              onOpenCpAtp={() => handleSelectSection('cp-atp')}
              onToast={showToast}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsView
              profile={effectiveProfile}
              students={state.students}
              attendance={state.attendance}
              grades={state.grades}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              profile={effectiveProfile}
              authEmail={user.email ?? undefined}
              onSaveProfile={handleSaveProfile}
              onLocalAvatarChange={handleLocalAvatarChange}
              onResetAllData={() => void handleResetAllData()}
              onSignOut={() => void handleSignOut()}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {studentModalOpen && (
        <StudentModal
          initialStudent={editingStudent}
          onClose={() => {
            setStudentModalOpen(false);
            setEditingStudent(null);
          }}
          onSave={handleSaveStudent}
        />
      )}

      {gradeModalOpen && (
        <GradeModal
          students={state.students}
          defaultSubject={effectiveProfile.subject}
          initialGrade={editingGrade}
          onClose={() => {
            setGradeModalOpen(false);
            setEditingGrade(null);
          }}
          onSave={handleSaveGrade}
        />
      )}

      {eventModalOpen && (
        <EventModal
          defaultDate={eventDefaultDate}
          onClose={() => setEventModalOpen(false)}
          onSave={handleAddEvent}
        />
      )}

      {sessionModalOpen && (
        <SessionModal
          defaultSubject={effectiveProfile.subject}
          onClose={() => setSessionModalOpen(false)}
          onSave={handleAddSession}
        />
      )}

      {toast && <ToastBanner message={toast} onDismiss={() => setToast(null)} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GuruSmartShell />
    </ErrorBoundary>
  );
}
