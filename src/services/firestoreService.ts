import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AcademicEvent,
  ActivityLog,
  AppState,
  AtpItem,
  AttendanceRecord,
  CpItem,
  GradeEntry,
  RpmDocument,
  Student,
  TeacherProfile,
  TeachingSession,
} from '../types';
import { INITIAL_STATE } from '../data/seed';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK_TIME_REGEX = /^\d{2}:\d{2}$/;

function cleanStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function cleanId(val: string, prefix = 'doc'): string {
  const sanitized = val.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return sanitized && SAFE_ID_REGEX.test(sanitized)
    ? sanitized
    : `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function cleanHttpsUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (trimmed.startsWith('https://') && trimmed.length <= 500) {
    return trimmed;
  }
  return '';
}

function cleanIsoDate(val: unknown): string {
  if (typeof val === 'string' && ISO_DATE_REGEX.test(val.trim())) {
    return val.trim();
  }
  return new Date().toISOString().slice(0, 10);
}

function cleanClockTime(val: unknown, fallback = '07:30'): string {
  if (typeof val === 'string' && CLOCK_TIME_REGEX.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function clampScore(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, num));
}

function userDocRef(uid: string) {
  return doc(db, 'users', uid);
}

function subCol(uid: string, name: string) {
  return collection(db, 'users', uid, name);
}

function subDoc(uid: string, name: string, id: string) {
  return doc(db, 'users', uid, name, cleanId(id));
}

export interface LoadedWorkspace {
  state: AppState;
  seeded: boolean;
  isNewProfile: boolean;
}

function buildDefaultProfile(user: User): TeacherProfile {
  return {
    name: cleanStr(user.displayName, 160, 'Guru Hebat') || 'Guru Hebat',
    nip: '-',
    subject: 'Matematika',
    school: 'SMA Negeri',
    semester: 'Ganjil 2026/2027',
    email: cleanStr(user.email, 254, ''),
    avatarUrl: cleanHttpsUrl(user.photoURL),
  };
}

function toStudentPayload(uid: string, s: Student, isCreate: boolean) {
  return {
    ownerId: uid,
    nisn: cleanStr(s.nisn, 40),
    name: cleanStr(s.name, 160, 'Tanpa Nama') || 'Tanpa Nama',
    className: cleanStr(s.className, 80, 'Umum') || 'Umum',
    gender: s.gender === 'P' ? 'P' : 'L',
    parentContact: cleanStr(s.parentContact, 80),
    notes: cleanStr(s.notes, 500),
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

function toAttendancePayload(uid: string, a: AttendanceRecord, isCreate: boolean) {
  const validStatuses = ['Hadir', 'Izin', 'Sakit', 'Alpa'];
  return {
    ownerId: uid,
    date: cleanIsoDate(a.date),
    className: cleanStr(a.className, 80, 'Umum') || 'Umum',
    studentId: cleanId(a.studentId, 's'),
    status: validStatuses.includes(a.status) ? a.status : 'Hadir',
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

function toGradePayload(uid: string, g: GradeEntry, isCreate: boolean) {
  const validCategories = ['Tugas', 'UTS', 'UAS', 'Praktik'];
  return {
    ownerId: uid,
    studentId: cleanId(g.studentId, 's'),
    className: cleanStr(g.className, 80, 'Umum') || 'Umum',
    subject: cleanStr(g.subject, 120, 'Umum') || 'Umum',
    category: validCategories.includes(g.category) ? g.category : 'Tugas',
    title: cleanStr(g.title, 200, 'Penilaian') || 'Penilaian',
    score: clampScore(g.score),
    date: cleanIsoDate(g.date),
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

function toSessionPayload(uid: string, s: TeachingSession, isCreate: boolean) {
  const validDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  return {
    ownerId: uid,
    day: validDays.includes(s.day) ? s.day : 'Senin',
    startTime: cleanClockTime(s.startTime, '07:30'),
    endTime: cleanClockTime(s.endTime, '09:00'),
    subject: cleanStr(s.subject, 120, 'Umum') || 'Umum',
    className: cleanStr(s.className, 80, 'Umum') || 'Umum',
    room: cleanStr(s.room, 80),
    topic: cleanStr(s.topic, 240),
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

function toEventPayload(uid: string, ev: AcademicEvent, isCreate: boolean) {
  const validCategories = ['Ujian', 'Rapat', 'Akademik', 'Libur', 'Pengingat'];
  return {
    ownerId: uid,
    date: cleanIsoDate(ev.date),
    time: cleanStr(ev.time, 16),
    title: cleanStr(ev.title, 200, 'Agenda') || 'Agenda',
    category: validCategories.includes(ev.category) ? ev.category : 'Akademik',
    description: cleanStr(ev.description, 1000),
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

function toActivityPayload(uid: string, act: ActivityLog) {
  const validCategories = ['presensi', 'nilai', 'agenda', 'siswa', 'profil', 'rpm'];
  return {
    ownerId: uid,
    timestamp: cleanStr(act.timestamp, 40, new Date().toISOString()) || new Date().toISOString(),
    category: validCategories.includes(act.category) ? act.category : 'profil',
    title: cleanStr(act.title, 240, 'Aktivitas') || 'Aktivitas',
    detail: cleanStr(act.detail, 500),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function toCpPayload(uid: string, cp: CpItem, isCreate: boolean) {
  return {
    ownerId: uid,
    code: cleanStr(cp.code, 60, 'CP') || 'CP',
    phase: cleanStr(cp.phase, 80, 'Fase E') || 'Fase E',
    subject: cleanStr(cp.subject, 120, 'Umum') || 'Umum',
    element: cleanStr(cp.element, 160, 'Elemen') || 'Elemen',
    description: cleanStr(cp.description, 4000, '-') || '-',
    updatedAtIso: cleanStr(cp.updatedAt, 40, new Date().toISOString()),
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

function toAtpPayload(uid: string, atp: AtpItem, isCreate: boolean) {
  return {
    ownerId: uid,
    cpId: cleanId(atp.cpId, 'cp'),
    code: cleanStr(atp.code, 60, 'ATP') || 'ATP',
    className: cleanStr(atp.className, 80, 'Umum') || 'Umum',
    objective: cleanStr(atp.objective, 1000, '-') || '-',
    indicator: cleanStr(atp.indicator, 1000),
    durationJP: cleanStr(atp.durationJP, 100),
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function toRpmPayload(uid: string, rpm: RpmDocument, isCreate: boolean) {
  return {
    ownerId: uid,
    title: cleanStr(rpm.title, 240, 'RPM Tanpa Judul') || 'RPM Tanpa Judul',
    status: rpm.status === 'Siap Cetak' ? 'Siap Cetak' : 'Draft',
    source: rpm.source === 'ai' ? 'ai' : 'manual',
    createdAtIso: cleanStr(rpm.createdAt, 40, new Date().toISOString()),
    updatedAtIso: cleanStr(rpm.updatedAt, 40, new Date().toISOString()),
    input: stripUndefined(rpm.input),
    content: stripUndefined(rpm.content),
    revisions: Array.isArray(rpm.revisions) ? stripUndefined(rpm.revisions.slice(0, 10)) : [],
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

async function fetchOwnedSubcollection<T>(
  uid: string,
  subName: string,
  maxDocs: number
): Promise<Array<T & { id: string }>> {
  const path = `users/${uid}/${subName}`;
  try {
    const q = query(subCol(uid, subName), where('ownerId', '==', uid), limit(maxDocs));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as T),
      id: d.id,
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function loadOrCreateUserWorkspace(user: User): Promise<LoadedWorkspace> {
  const uid = user.uid;
  const profilePath = `users/${uid}`;

  // Ensure a valid Auth ID token is loaded before querying Firestore
  try {
    await user.getIdToken(false);
  } catch {
    // Proceed; Firestore will surface the error cleanly if unauthenticated
  }

  let isNewProfile = false;
  let profile = buildDefaultProfile(user);
  let readEventIds: string[] = [];
  let seeded = false;

  const readOrInitProfile = async () => {
    const snap = await getDoc(userDocRef(uid));
    if (!snap.exists()) {
      isNewProfile = true;
      await setDoc(userDocRef(uid), {
        ownerId: uid,
        name: profile.name,
        nip: profile.nip,
        subject: profile.subject,
        school: profile.school,
        semester: profile.semester,
        email: profile.email,
        avatarUrl: profile.avatarUrl,
        readEventIds: [],
        seeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      profile = {
        name: cleanStr(data.name, 160, profile.name),
        nip: cleanStr(data.nip, 80, '-'),
        subject: cleanStr(data.subject, 120, 'Matematika'),
        school: cleanStr(data.school, 200, 'SMA Negeri'),
        semester: cleanStr(data.semester, 100, 'Ganjil 2026/2027'),
        email: cleanStr(data.email, 254, profile.email),
        avatarUrl: cleanHttpsUrl(data.avatarUrl),
      };
      readEventIds = Array.isArray(data.readEventIds)
        ? data.readEventIds.filter((x): x is string => typeof x === 'string').slice(0, 100)
        : [];
      seeded = Boolean(data.seeded);
    }
  };

  try {
    await readOrInitProfile();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
      try {
        await user.getIdToken(true);
        await readOrInitProfile();
      } catch (retryErr) {
        handleFirestoreError(
          retryErr,
          isNewProfile ? OperationType.CREATE : OperationType.GET,
          profilePath
        );
      }
    } else {
      handleFirestoreError(err, isNewProfile ? OperationType.CREATE : OperationType.GET, profilePath);
    }
  }

  const [students, attendance, grades, schedule, events, activities, cps, atps, rpms] =
    await Promise.all([
      fetchOwnedSubcollection<Omit<Student, 'id'>>(uid, 'students', 300),
      fetchOwnedSubcollection<Omit<AttendanceRecord, 'id'>>(uid, 'attendance', 500),
      fetchOwnedSubcollection<Omit<GradeEntry, 'id'>>(uid, 'grades', 500),
      fetchOwnedSubcollection<Omit<TeachingSession, 'id'>>(uid, 'schedule', 100),
      fetchOwnedSubcollection<Omit<AcademicEvent, 'id'>>(uid, 'events', 200),
      fetchOwnedSubcollection<Omit<ActivityLog, 'id'>>(uid, 'activities', 100),
      fetchOwnedSubcollection<Omit<CpItem, 'id'> & { updatedAtIso?: string }>(uid, 'cps', 100),
      fetchOwnedSubcollection<Omit<AtpItem, 'id'>>(uid, 'atps', 200),
      fetchOwnedSubcollection<
        Omit<RpmDocument, 'id' | 'createdAt' | 'updatedAt'> & {
          createdAtIso?: string;
          updatedAtIso?: string;
        }
      >(uid, 'rpms', 50),
    ]);

  const normalizedActivities: ActivityLog[] = activities
    .map((a) => ({
      id: a.id,
      timestamp: cleanStr(a.timestamp, 40, new Date().toISOString()),
      category: a.category,
      title: a.title,
      detail: a.detail ?? '',
    }))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const normalizedCps: CpItem[] = cps.map((c) => ({
    id: c.id,
    code: c.code,
    phase: c.phase,
    subject: c.subject,
    element: c.element,
    description: c.description,
    updatedAt: cleanStr(c.updatedAtIso, 40, new Date().toISOString()),
  }));

  const normalizedRpms: RpmDocument[] = rpms
    .map((r) => ({
      id: r.id,
      title: r.title,
      status: r.status,
      source: r.source,
      createdAt: cleanStr(r.createdAtIso, 40, new Date().toISOString()),
      updatedAt: cleanStr(r.updatedAtIso, 40, new Date().toISOString()),
      input: r.input,
      content: r.content,
      revisions: Array.isArray(r.revisions) ? r.revisions.slice(0, 10) : [],
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return {
    isNewProfile,
    seeded,
    state: {
      profile,
      students: students.sort((a, b) => a.name.localeCompare(b.name)),
      attendance,
      grades: grades.sort((a, b) => b.date.localeCompare(a.date)),
      schedule,
      events: events.sort((a, b) => a.date.localeCompare(b.date)),
      activities: normalizedActivities,
      readEventIds,
      cps: normalizedCps,
      atps,
      rpms: normalizedRpms,
    },
  };
}

export async function updateUserProfileDoc(uid: string, profile: TeacherProfile): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(userDocRef(uid), {
      name: cleanStr(profile.name, 160, 'Guru Hebat') || 'Guru Hebat',
      nip: cleanStr(profile.nip, 80),
      subject: cleanStr(profile.subject, 120),
      school: cleanStr(profile.school, 200),
      semester: cleanStr(profile.semester, 100),
      email: cleanStr(profile.email, 254),
      avatarUrl: cleanHttpsUrl(profile.avatarUrl),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateReadEventIdsDoc(uid: string, ids: string[]): Promise<void> {
  const path = `users/${uid}`;
  try {
    const cleanIds = Array.from(new Set(ids.map((id) => cleanId(id)))).slice(0, 100);
    await updateDoc(userDocRef(uid), {
      readEventIds: cleanIds,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function logActivityDoc(uid: string, activity: ActivityLog): Promise<void> {
  const path = `users/${uid}/activities/${cleanId(activity.id, 'act')}`;
  try {
    await setDoc(subDoc(uid, 'activities', activity.id), toActivityPayload(uid, activity));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveStudentDoc(
  uid: string,
  student: Student,
  isUpdate: boolean
): Promise<void> {
  const path = `users/${uid}/students/${cleanId(student.id, 's')}`;
  try {
    if (isUpdate) {
      await updateDoc(subDoc(uid, 'students', student.id), {
        nisn: cleanStr(student.nisn, 40),
        name: cleanStr(student.name, 160, 'Tanpa Nama') || 'Tanpa Nama',
        className: cleanStr(student.className, 80, 'Umum') || 'Umum',
        gender: student.gender === 'P' ? 'P' : 'L',
        parentContact: cleanStr(student.parentContact, 80),
        notes: cleanStr(student.notes, 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(subDoc(uid, 'students', student.id), toStudentPayload(uid, student, true));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function importStudentsBatchDocs(uid: string, students: Student[]): Promise<void> {
  if (students.length === 0) return;
  const path = `users/${uid}/students`;
  try {
    // Keep batch size small to stay well below Firestore rules lookup limits per batch
    const chunkSize = 15;
    for (let i = 0; i < students.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const s of students.slice(i, i + chunkSize)) {
        batch.set(subDoc(uid, 'students', s.id), toStudentPayload(uid, s, true));
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStudentCascadeDocs(
  uid: string,
  studentId: string,
  attendanceIds: string[],
  gradeIds: string[]
): Promise<void> {
  const path = `users/${uid}/students/${cleanId(studentId)}`;
  try {
    const batch = writeBatch(db);
    batch.delete(subDoc(uid, 'students', studentId));
    for (const attId of attendanceIds.slice(0, 200)) {
      batch.delete(subDoc(uid, 'attendance', attId));
    }
    for (const gId of gradeIds.slice(0, 200)) {
      batch.delete(subDoc(uid, 'grades', gId));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveAttendanceBatchDocs(
  uid: string,
  records: AttendanceRecord[],
  existingIds: Set<string>
): Promise<void> {
  if (records.length === 0) return;
  const path = `users/${uid}/attendance`;
  try {
    // Keep <= 8 docs per batch because each attendance write verifies parent user + student in rules
    const chunkSize = 8;
    for (let i = 0; i < records.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const r of records.slice(i, i + chunkSize)) {
        const ref = subDoc(uid, 'attendance', r.id);
        if (existingIds.has(r.id)) {
          batch.update(ref, {
            date: cleanIsoDate(r.date),
            className: cleanStr(r.className, 80, 'Umum') || 'Umum',
            studentId: cleanId(r.studentId, 's'),
            status: ['Hadir', 'Izin', 'Sakit', 'Alpa'].includes(r.status) ? r.status : 'Hadir',
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, toAttendancePayload(uid, r, true));
        }
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveGradeDoc(
  uid: string,
  grade: GradeEntry,
  isUpdate: boolean
): Promise<void> {
  const path = `users/${uid}/grades/${cleanId(grade.id, 'g')}`;
  try {
    if (isUpdate) {
      await updateDoc(subDoc(uid, 'grades', grade.id), {
        studentId: cleanId(grade.studentId, 's'),
        className: cleanStr(grade.className, 80, 'Umum') || 'Umum',
        subject: cleanStr(grade.subject, 120, 'Umum') || 'Umum',
        category: ['Tugas', 'UTS', 'UAS', 'Praktik'].includes(grade.category) ? grade.category : 'Tugas',
        title: cleanStr(grade.title, 200, 'Penilaian') || 'Penilaian',
        score: clampScore(grade.score),
        date: cleanIsoDate(grade.date),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(subDoc(uid, 'grades', grade.id), toGradePayload(uid, grade, true));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteGradeDoc(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/grades/${cleanId(id)}`;
  try {
    await deleteDoc(subDoc(uid, 'grades', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveSessionDoc(uid: string, session: TeachingSession): Promise<void> {
  const path = `users/${uid}/schedule/${cleanId(session.id, 'sch')}`;
  try {
    await setDoc(subDoc(uid, 'schedule', session.id), toSessionPayload(uid, session, true));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteSessionDoc(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/schedule/${cleanId(id)}`;
  try {
    await deleteDoc(subDoc(uid, 'schedule', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveEventDoc(uid: string, ev: AcademicEvent): Promise<void> {
  const path = `users/${uid}/events/${cleanId(ev.id, 'ev')}`;
  try {
    await setDoc(subDoc(uid, 'events', ev.id), toEventPayload(uid, ev, true));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteEventDoc(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/events/${cleanId(id)}`;
  try {
    await deleteDoc(subDoc(uid, 'events', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCpDoc(uid: string, cp: CpItem, isUpdate: boolean): Promise<void> {
  const path = `users/${uid}/cps/${cleanId(cp.id, 'cp')}`;
  try {
    if (isUpdate) {
      await updateDoc(subDoc(uid, 'cps', cp.id), {
        code: cleanStr(cp.code, 60, 'CP') || 'CP',
        phase: cleanStr(cp.phase, 80, 'Fase E') || 'Fase E',
        subject: cleanStr(cp.subject, 120, 'Umum') || 'Umum',
        element: cleanStr(cp.element, 160, 'Elemen') || 'Elemen',
        description: cleanStr(cp.description, 4000, '-') || '-',
        updatedAtIso: cleanStr(cp.updatedAt, 40, new Date().toISOString()),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(subDoc(uid, 'cps', cp.id), toCpPayload(uid, cp, true));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCpCascadeDocs(
  uid: string,
  cpId: string,
  atpIds: string[]
): Promise<void> {
  const path = `users/${uid}/cps/${cleanId(cpId)}`;
  try {
    const batch = writeBatch(db);
    batch.delete(subDoc(uid, 'cps', cpId));
    for (const atpId of atpIds.slice(0, 200)) {
      batch.delete(subDoc(uid, 'atps', atpId));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveAtpDoc(uid: string, atp: AtpItem, isUpdate: boolean): Promise<void> {
  const path = `users/${uid}/atps/${cleanId(atp.id, 'atp')}`;
  try {
    if (isUpdate) {
      await updateDoc(subDoc(uid, 'atps', atp.id), {
        cpId: cleanId(atp.cpId, 'cp'),
        code: cleanStr(atp.code, 60, 'ATP') || 'ATP',
        className: cleanStr(atp.className, 80, 'Umum') || 'Umum',
        objective: cleanStr(atp.objective, 1000, '-') || '-',
        indicator: cleanStr(atp.indicator, 1000),
        durationJP: cleanStr(atp.durationJP, 100),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(subDoc(uid, 'atps', atp.id), toAtpPayload(uid, atp, true));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAtpDoc(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/atps/${cleanId(id)}`;
  try {
    await deleteDoc(subDoc(uid, 'atps', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveRpmDoc(
  uid: string,
  rpm: RpmDocument,
  isUpdate: boolean
): Promise<void> {
  const safeId = cleanId(rpm.id, 'rpm');
  const path = `users/${uid}/rpms/${safeId}`;
  const ref = doc(db, 'users', uid, 'rpms', safeId);
  try {
    if (isUpdate) {
      await updateDoc(ref, {
        title: cleanStr(rpm.title, 240, 'RPM Tanpa Judul') || 'RPM Tanpa Judul',
        status: rpm.status === 'Siap Cetak' ? 'Siap Cetak' : 'Draft',
        source: rpm.source === 'ai' ? 'ai' : 'manual',
        createdAtIso: cleanStr(rpm.createdAt, 40, new Date().toISOString()),
        updatedAtIso: cleanStr(rpm.updatedAt, 40, new Date().toISOString()),
        input: stripUndefined(rpm.input),
        content: stripUndefined(rpm.content),
        revisions: Array.isArray(rpm.revisions) ? stripUndefined(rpm.revisions.slice(0, 10)) : [],
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, toRpmPayload(uid, rpm, true));
    }
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (isUpdate && code === 'not-found') {
      try {
        await setDoc(ref, toRpmPayload(uid, rpm, true));
        return;
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.CREATE, path);
      }
    }
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteRpmDoc(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/rpms/${cleanId(id)}`;
  try {
    await deleteDoc(subDoc(uid, 'rpms', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface ExistingIdsMap {
  students?: Set<string>;
  attendance?: Set<string>;
  grades?: Set<string>;
  schedule?: Set<string>;
  events?: Set<string>;
  activities?: Set<string>;
  cps?: Set<string>;
  atps?: Set<string>;
  rpms?: Set<string>;
}

export async function seedStateBatchToFirestore(
  uid: string,
  sourceState: AppState,
  markSeeded = true,
  existingIds: ExistingIdsMap = {}
): Promise<void> {
  const commitChunks = async (
    items: Array<{ name: string; id: string; data: Record<string, unknown> }>,
    chunkSize: number
  ) => {
    for (let i = 0; i < items.length; i += chunkSize) {
      const slice = items.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const item of slice) {
        batch.set(subDoc(uid, item.name, item.id), item.data);
      }
      try {
        await batch.commit();
      } catch (err) {
        const names = Array.from(new Set(slice.map((x) => x.name))).join(',');
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/[${names}]`);
      }
    }
  };

  // Phase 1: Write parent collections in small batches (<= 12 docs per batch), skipping existing IDs
  const parentRecords: Array<{ name: string; id: string; data: Record<string, unknown> }> = [];
  const validStudentIds = new Set<string>(existingIds.students ?? []);
  const validCpIds = new Set<string>(existingIds.cps ?? []);

  for (const s of sourceState.students.slice(0, 100)) {
    if (!s || typeof s !== 'object' || typeof s.id !== 'string') continue;
    const sid = cleanId(s.id, 's');
    validStudentIds.add(sid);
    if (!existingIds.students?.has(sid)) {
      parentRecords.push({ name: 'students', id: sid, data: toStudentPayload(uid, s, true) });
    }
  }
  for (const cp of sourceState.cps.slice(0, 50)) {
    if (!cp || typeof cp !== 'object' || typeof cp.id !== 'string') continue;
    const cid = cleanId(cp.id, 'cp');
    validCpIds.add(cid);
    if (!existingIds.cps?.has(cid)) {
      parentRecords.push({ name: 'cps', id: cid, data: toCpPayload(uid, cp, true) });
    }
  }
  for (const sch of sourceState.schedule.slice(0, 50)) {
    if (!sch || typeof sch !== 'object' || typeof sch.id !== 'string') continue;
    const id = cleanId(sch.id, 'sch');
    if (!existingIds.schedule?.has(id)) {
      parentRecords.push({ name: 'schedule', id, data: toSessionPayload(uid, sch, true) });
    }
  }
  for (const ev of sourceState.events.slice(0, 50)) {
    if (!ev || typeof ev !== 'object' || typeof ev.id !== 'string') continue;
    const id = cleanId(ev.id, 'ev');
    if (!existingIds.events?.has(id)) {
      parentRecords.push({ name: 'events', id, data: toEventPayload(uid, ev, true) });
    }
  }
  for (const act of sourceState.activities.slice(0, 30)) {
    if (!act || typeof act !== 'object' || typeof act.id !== 'string') continue;
    const id = cleanId(act.id, 'act');
    if (!existingIds.activities?.has(id)) {
      parentRecords.push({ name: 'activities', id, data: toActivityPayload(uid, act) });
    }
  }

  await commitChunks(parentRecords, 12);

  // Phase 2: Write dependent records in small batches (<= 8 docs per batch to respect existsAfter rule limit)
  const depRecords: Array<{ name: string; id: string; data: Record<string, unknown> }> = [];
  for (const a of sourceState.attendance.slice(0, 200)) {
    if (!a || typeof a !== 'object' || typeof a.id !== 'string' || typeof a.studentId !== 'string') continue;
    const sid = cleanId(a.studentId, 's');
    const id = cleanId(a.id, 'att');
    if (validStudentIds.has(sid) && !existingIds.attendance?.has(id)) {
      depRecords.push({
        name: 'attendance',
        id,
        data: toAttendancePayload(uid, { ...a, studentId: sid }, true),
      });
    }
  }
  for (const g of sourceState.grades.slice(0, 200)) {
    if (!g || typeof g !== 'object' || typeof g.id !== 'string' || typeof g.studentId !== 'string') continue;
    const sid = cleanId(g.studentId, 's');
    const id = cleanId(g.id, 'g');
    if (validStudentIds.has(sid) && !existingIds.grades?.has(id)) {
      depRecords.push({
        name: 'grades',
        id,
        data: toGradePayload(uid, { ...g, studentId: sid }, true),
      });
    }
  }
  for (const atp of sourceState.atps.slice(0, 100)) {
    if (!atp || typeof atp !== 'object' || typeof atp.id !== 'string' || typeof atp.cpId !== 'string') continue;
    const cid = cleanId(atp.cpId, 'cp');
    const id = cleanId(atp.id, 'atp');
    if (validCpIds.has(cid) && !existingIds.atps?.has(id)) {
      depRecords.push({
        name: 'atps',
        id,
        data: toAtpPayload(uid, { ...atp, cpId: cid }, true),
      });
    }
  }
  for (const rpm of sourceState.rpms.slice(0, 20)) {
    if (!rpm || typeof rpm !== 'object' || typeof rpm.id !== 'string') continue;
    const id = cleanId(rpm.id, 'rpm');
    if (!existingIds.rpms?.has(id)) {
      depRecords.push({
        name: 'rpms',
        id,
        data: toRpmPayload(uid, rpm, true),
      });
    }
  }

  await commitChunks(depRecords, 8);

  // Phase 3: Mark profile seeded after all batches complete
  if (markSeeded) {
    try {
      await updateDoc(userDocRef(uid), {
        seeded: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  }
}

export async function clearAllUserDataDocs(uid: string, currentState: AppState): Promise<void> {
  const path = `users/${uid}`;
  try {
    const refs = [
      ...currentState.attendance.map((a) => subDoc(uid, 'attendance', a.id)),
      ...currentState.grades.map((g) => subDoc(uid, 'grades', g.id)),
      ...currentState.students.map((s) => subDoc(uid, 'students', s.id)),
      ...currentState.schedule.map((s) => subDoc(uid, 'schedule', s.id)),
      ...currentState.events.map((e) => subDoc(uid, 'events', e.id)),
      ...currentState.activities.map((a) => subDoc(uid, 'activities', a.id)),
      ...currentState.atps.map((a) => subDoc(uid, 'atps', a.id)),
      ...currentState.cps.map((c) => subDoc(uid, 'cps', c.id)),
      ...currentState.rpms.map((r) => subDoc(uid, 'rpms', r.id)),
    ];
    const chunkSize = 400;
    for (let i = 0; i < refs.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const ref of refs.slice(i, i + chunkSize)) {
        batch.delete(ref);
      }
      await batch.commit();
    }
    await updateDoc(userDocRef(uid), {
      seeded: false,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function createStarterDatasetForProfile(profile: TeacherProfile): AppState {
  return {
    ...INITIAL_STATE,
    profile,
    readEventIds: [],
  };
}
