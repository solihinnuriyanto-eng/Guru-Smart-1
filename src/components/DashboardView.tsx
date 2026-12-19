import { useMemo, useState } from 'react';
import {
  Users,
  ClipboardCheck,
  CalendarClock,
  Award,
  Plus,
  UserPlus,
  CalendarPlus,
  ArrowRight,
  Clock,
  BookOpen,
  FileCheck2,
  UserCog,
  FileText,
} from 'lucide-react';
import {
  AcademicEvent,
  ActivityCategory,
  ActivityLog,
  AttendanceRecord,
  GradeEntry,
  NavSection,
  Student,
  TeacherProfile,
  TeachingSession,
} from '../types';
import {
  TODAY_DAY_NAME,
  TODAY_ISO,
  formatIndonesianDate,
  formatRelativeTime,
  getInitials,
} from '../utils/helpers';
import { AcademicCalendar } from './AcademicCalendar';
import { AttendanceChart } from './AttendanceChart';

interface DashboardViewProps {
  profile: TeacherProfile;
  students: Student[];
  attendance: AttendanceRecord[];
  grades: GradeEntry[];
  schedule: TeachingSession[];
  events: AcademicEvent[];
  activities: ActivityLog[];
  onNavigate: (section: NavSection) => void;
  onStartAttendanceForClass: (className: string) => void;
  onOpenAddGrade: () => void;
  onOpenAddEvent: (defaultDate?: string) => void;
  onOpenAddStudent: () => void;
  onDeleteEvent: (id: string) => void;
}

const ACTIVITY_FILTERS: { id: 'all' | ActivityCategory; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'presensi', label: 'Presensi' },
  { id: 'nilai', label: 'Nilai' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'siswa', label: 'Siswa' },
  { id: 'rpm', label: 'RPM' },
];

const ACTIVITY_LABEL: Record<ActivityCategory, { label: string; color: string }> = {
  presensi: { label: 'Presensi', color: 'text-emerald-700' },
  nilai: { label: 'Penilaian', color: 'text-blue-700' },
  agenda: { label: 'Agenda', color: 'text-amber-700' },
  siswa: { label: 'Data Siswa', color: 'text-slate-700' },
  profil: { label: 'Profil', color: 'text-slate-600' },
  rpm: { label: 'RPM', color: 'text-blue-700' },
};

const CHART_DAYS = [
  { label: 'Sen', date: '2026-12-14' },
  { label: 'Sel', date: '2026-12-15' },
  { label: 'Rab', date: '2026-12-16' },
  { label: 'Kam', date: '2026-12-17' },
  { label: 'Jum', date: TODAY_ISO },
];

export function DashboardView({
  profile,
  students,
  attendance,
  grades,
  schedule,
  events,
  activities,
  onNavigate,
  onStartAttendanceForClass,
  onOpenAddGrade,
  onOpenAddEvent,
  onOpenAddStudent,
  onDeleteEvent,
}: DashboardViewProps) {
  const [activityFilter, setActivityFilter] = useState<'all' | ActivityCategory>('all');
  const [avatarFailed, setAvatarFailed] = useState(false);

  const uniqueClasses = useMemo(
    () => Array.from(new Set(students.map((s) => s.className))).sort(),
    [students]
  );

  // Today's attendance KPI
  const todayStats = useMemo(() => {
    const records = attendance.filter((a) => a.date === TODAY_ISO);
    const total = records.length || students.length;
    const present = records.filter((a) => a.status === 'Hadir').length;
    const percentage = total > 0 ? (present / total) * 100 : 0;
    return { present, total, percentage };
  }, [attendance, students.length]);

  // Average grade KPI
  const gradeStats = useMemo(() => {
    if (grades.length === 0) return { average: 0, count: 0 };
    const sum = grades.reduce((acc, g) => acc + g.score, 0);
    return { average: sum / grades.length, count: grades.length };
  }, [grades]);

  // Today's teaching sessions
  const todaySchedule = useMemo(
    () =>
      schedule
        .filter((s) => s.day === TODAY_DAY_NAME)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [schedule]
  );

  // Weekly attendance chart data
  const weeklyData = useMemo(() => {
    return CHART_DAYS.map((d) => {
      const recs = attendance.filter((a) => a.date === d.date);
      const total = recs.length || students.length || 1;
      const present = recs.filter((a) => a.status === 'Hadir').length;
      return {
        label: d.label,
        date: d.date,
        present,
        total,
        percentage: (present / total) * 100,
      };
    });
  }, [attendance, students.length]);

  // Filtered recent activities
  const visibleActivities = useMemo(() => {
    const list =
      activityFilter === 'all'
        ? activities
        : activities.filter((a) => a.category === activityFilter);
    return list.slice(0, 7);
  }, [activities, activityFilter]);

  const getActivityIcon = (category: ActivityCategory) => {
    switch (category) {
      case 'presensi':
        return FileCheck2;
      case 'nilai':
        return Award;
      case 'agenda':
        return CalendarPlus;
      case 'siswa':
        return Users;
      case 'profil':
        return UserCog;
      case 'rpm':
        return FileText;
    }
  };

  return (
    <div className="space-y-6 lg:space-y-7">
      {/* Welcome greeting section */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {!avatarFailed && profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={`Foto ${profile.name}`}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="hidden sm:block h-14 w-14 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
            />
          ) : (
            <span className="hidden sm:flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#0C192F] font-display text-lg font-semibold text-white">
              {getInitials(profile.name)}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Selamat Datang, {profile.name}
            </h1>
            <p className="mt-1 text-[13px] sm:text-sm text-slate-500">
              {formatIndonesianDate(TODAY_ISO)}
              <span aria-hidden="true"> · </span>
              {profile.semester}
              <span aria-hidden="true"> · </span>
              {profile.school}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="self-start sm:self-center inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
        >
          Ubah Profil
        </button>
      </section>

      {/* 4 KPI Stat Cards */}
      <section aria-label="Ringkasan statistik utama" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-medium text-slate-500">Total Siswa Aktif</p>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#0C192F]">
              <Users className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-tight text-slate-900 leading-none tabular-nums">
            {students.length}
          </p>
          <p className="mt-2.5 text-[12px] text-slate-500 tabular-nums">
            Tersebar di {uniqueClasses.length} kelas · {profile.subject}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-medium text-slate-500">Kehadiran Hari Ini</p>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <ClipboardCheck className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-tight text-slate-900 leading-none tabular-nums">
            {todayStats.percentage.toFixed(1).replace('.', ',')}%
          </p>
          <p className="mt-2.5 text-[12px] text-slate-500 tabular-nums">
            <span className="font-medium text-emerald-700">{todayStats.present} hadir</span> dari{' '}
            {todayStats.total} siswa
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-medium text-slate-500">Jadwal Hari Ini</p>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <CalendarClock className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-tight text-slate-900 leading-none tabular-nums">
            {todaySchedule.length}{' '}
            <span className="text-base font-medium text-slate-500">sesi</span>
          </p>
          <p className="mt-2.5 text-[12px] text-slate-500 tabular-nums truncate">
            {todaySchedule.length > 0
              ? `Mulai pukul ${todaySchedule[0].startTime} · ${todaySchedule[0].className}`
              : 'Tidak ada jam mengajar hari ini'}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-medium text-slate-500">Rata-rata Nilai</p>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Award className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-tight text-slate-900 leading-none tabular-nums">
            {gradeStats.average.toFixed(1).replace('.', ',')}
          </p>
          <p className="mt-2.5 text-[12px] text-slate-500 tabular-nums">
            Dari {gradeStats.count} catatan nilai semester ini
          </p>
        </article>
      </section>

      {/* Quick Actions */}
      <section aria-label="Aksi cepat" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] font-semibold text-slate-900">
            Aksi Cepat
          </h2>
          <button
            type="button"
            onClick={onOpenAddStudent}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Siswa
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="group flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors duration-150 hover:border-blue-300 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0C192F] text-white group-hover:bg-[#2563EB] transition-colors">
              <ClipboardCheck className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] sm:text-sm font-semibold text-slate-900">
                Presensi Kelas
              </p>
              <p className="truncate text-[12px] text-slate-500">
                Catat hadir hari ini
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenAddGrade}
            className="group flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors duration-150 hover:border-blue-300 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800 group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
              <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] sm:text-sm font-semibold text-slate-900">
                Input Nilai
              </p>
              <p className="truncate text-[12px] text-slate-500">
                Tugas, UTS, atau UAS
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenAddEvent(TODAY_ISO)}
            className="group flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors duration-150 hover:border-blue-300 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800 group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
              <CalendarPlus className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] sm:text-sm font-semibold text-slate-900">
                Tambah Agenda
              </p>
              <p className="truncate text-[12px] text-slate-500">
                Rapat &amp; tenggat rapor
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('rpm')}
            className="group flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors duration-150 hover:border-blue-300 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
              <FileText className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] sm:text-sm font-semibold text-slate-900">
                AI RPM Generator
              </p>
              <p className="truncate text-[12px] text-slate-500">
                Susun modul mendalam
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Main 12-column balanced content grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left column: Today's teaching schedule + Weekly attendance trend */}
        <div className="xl:col-span-7 flex flex-col gap-5">
          {/* Schedule today */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Jadwal Mengajar Hari Ini
                </h2>
                <p className="mt-0.5 text-[12px] text-slate-500">
                  {TODAY_DAY_NAME}, 19 Desember 2026 · {todaySchedule.length} kelas terjadwal
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                Lihat Semua
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {todaySchedule.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-500">
                  Tidak ada jadwal mengajar untuk hari ini.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todaySchedule.map((session, idx) => {
                  const statusLabel =
                    idx === 0 ? 'Selesai' : idx === 1 ? 'Berikutnya' : 'Terjadwal';
                  const statusColor =
                    idx === 0
                      ? 'text-emerald-700'
                      : idx === 1
                      ? 'text-blue-700'
                      : 'text-slate-500';
                  return (
                    <div
                      key={session.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="shrink-0 w-[86px] font-mono text-[12px] text-slate-600 tabular-nums pt-0.5">
                          <div className="flex items-center gap-1.5 font-medium text-slate-900">
                            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            {session.startTime}
                          </div>
                          <div className="pl-5 text-slate-400">{session.endTime}</div>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-slate-900 leading-snug">
                            {session.className}
                            <span aria-hidden="true" className="mx-2 text-slate-300 font-normal">
                              ·
                            </span>
                            <span className="font-medium text-slate-700">{session.subject}</span>
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                              {session.topic}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{session.room}</span>
                            <span aria-hidden="true">·</span>
                            <span className={`font-medium ${statusColor}`}>{statusLabel}</span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartAttendanceForClass(session.className)}
                        className="self-start sm:self-center shrink-0 inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
                      >
                        Presensi
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Weekly attendance chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex-1">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Tren Kehadiran Mingguan
                </h2>
                <p className="mt-0.5 text-[12px] text-slate-500">
                  Persentase kehadiran seluruh kelas per hari
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                Laporan
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <AttendanceChart data={weeklyData} />
          </div>
        </div>

        {/* Right column: Academic Calendar */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Kalender Akademik
              </h2>
              <p className="mt-0.5 text-[12px] text-slate-500">
                Pilih tanggal untuk melihat atau menambah agenda
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="text-[13px] font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              Perluas
            </button>
          </div>
          <div className="flex-1">
            <AcademicCalendar
              events={events}
              onAddEvent={(date) => onOpenAddEvent(date)}
              onDeleteEvent={onDeleteEvent}
              compact
            />
          </div>
        </div>
      </section>

      {/* Recent Activities */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Aktivitas Terbaru
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Catatan perubahan presensi, nilai, agenda, dan data siswa Anda
            </p>
          </div>

          {/* Interactive segmented filter */}
          <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
            {ACTIVITY_FILTERS.map((tab) => {
              const active = activityFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivityFilter(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {visibleActivities.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Belum ada aktivitas untuk kategori ini.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleActivities.map((item) => {
              const Icon = getActivityIcon(item.category);
              const meta = ACTIVITY_LABEL[item.category];
              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 py-3.5"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-slate-900 leading-snug">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-slate-500">
                        <span className={`font-medium ${meta.color}`}>{meta.label}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.detail}</span>
                      </p>
                    </div>
                  </div>
                  <span className="pl-11 sm:pl-0 shrink-0 text-[12px] text-slate-400 tabular-nums whitespace-nowrap">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
