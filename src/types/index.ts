export type NavSection =
  | 'dashboard'
  | 'students'
  | 'attendance'
  | 'grades'
  | 'schedule'
  | 'cp-atp'
  | 'rpm'
  | 'reports'
  | 'settings';

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';

export type GradeCategory = 'Tugas' | 'UTS' | 'UAS' | 'Praktik';

export type EventCategory = 'Ujian' | 'Rapat' | 'Akademik' | 'Libur' | 'Pengingat';

export type ActivityCategory = 'presensi' | 'nilai' | 'agenda' | 'siswa' | 'profil' | 'rpm';

export type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat';

export interface TeacherProfile {
  name: string;
  nip: string;
  subject: string;
  school: string;
  semester: string;
  email: string;
  avatarUrl: string;
}

export interface Student {
  id: string;
  nisn: string;
  name: string;
  className: string;
  gender: 'L' | 'P';
  parentContact: string;
  notes?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  className: string;
  studentId: string;
  status: AttendanceStatus;
}

export interface GradeEntry {
  id: string;
  studentId: string;
  className: string;
  subject: string;
  category: GradeCategory;
  title: string;
  score: number;
  date: string; // YYYY-MM-DD
}

export interface TeachingSession {
  id: string;
  day: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  subject: string;
  className: string;
  room: string;
  topic: string;
}

export interface AcademicEvent {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string;
  title: string;
  category: EventCategory;
  description: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string; // ISO string
  category: ActivityCategory;
  title: string;
  detail: string;
}

// --- CP, ATP & AI RPM Generator Types ---

export interface CpItem {
  id: string;
  code: string;
  phase: string;
  subject: string;
  element: string;
  description: string;
  updatedAt: string;
}

export interface AtpItem {
  id: string;
  cpId: string;
  code: string;
  className: string;
  objective: string;
  indicator: string;
  durationJP: string;
}

export interface RpmStepRow {
  stage: string;
  duration: string;
  principle: string;
  teacherActivity: string;
  studentActivity: string;
}

export interface RpmAssessmentRow {
  assessmentType: string;
  technique: string;
  indicator: string;
  proficient: string;
  developing: string;
  needsGuidance: string;
}

export interface RpmResourceRow {
  category: string;
  title: string;
  usage: string;
  notes: string;
}

export interface RpmContent {
  studentReadinessHtml: string;
  materialContextHtml: string;
  crossDisciplineHtml: string;
  learningDesignSummaryHtml: string;
  understandingHtml: string;
  applyingHtml: string;
  reflectingHtml: string;
  differentiationHtml: string;
  worksheetHtml: string;
  stepsTable: RpmStepRow[];
  assessmentTable: RpmAssessmentRow[];
  resourcesTable: RpmResourceRow[];
}

export interface RpmInputSnapshot {
  teacherName: string;
  teacherNip: string;
  school: string;
  subject: string;
  semester: string;
  title: string;
  topic: string;
  className: string;
  phase: string;
  durationJP: string;
  meetingCount: number;
  lessonDate: string;
  cpId: string;
  cpCode: string;
  cpElement: string;
  cpDescription: string;
  atpIds: string[];
  atpSnapshots: Array<{
    code: string;
    objective: string;
    indicator: string;
  }>;
  model: string;
  graduateDimensions: string[];
  studentCharacteristics: string;
  facilities: string;
  partnership: string;
  digitalIntegration: string;
  differentiationNotes: string;
  extraNotes: string;
}

export interface RpmRevision {
  id: string;
  version: number;
  label: string;
  savedAt: string;
  content: RpmContent;
}

export interface RpmDocument {
  id: string;
  title: string;
  status: 'Draft' | 'Siap Cetak';
  createdAt: string;
  updatedAt: string;
  source: 'ai' | 'manual';
  input: RpmInputSnapshot;
  content: RpmContent;
  revisions: RpmRevision[];
}

export interface AppState {
  profile: TeacherProfile;
  students: Student[];
  attendance: AttendanceRecord[];
  grades: GradeEntry[];
  schedule: TeachingSession[];
  events: AcademicEvent[];
  activities: ActivityLog[];
  readEventIds: string[];
  cps: CpItem[];
  atps: AtpItem[];
  rpms: RpmDocument[];
}
