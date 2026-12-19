import { useEffect, useMemo, useState } from 'react';
import { Check, CheckCheck, Download } from 'lucide-react';
import { AttendanceRecord, AttendanceStatus, Student } from '../types';
import { TODAY_ISO, exportToCsv, formatIndonesianDate } from '../utils/helpers';

interface AttendanceViewProps {
  students: Student[];
  attendance: AttendanceRecord[];
  initialClass?: string;
  onSaveAttendance: (
    date: string,
    className: string,
    statuses: Record<string, AttendanceStatus>
  ) => void;
}

const STATUS_OPTIONS: AttendanceStatus[] = ['Hadir', 'Izin', 'Sakit', 'Alpa'];

const ACTIVE_BUTTON_STYLES: Record<AttendanceStatus, string> = {
  Hadir: 'bg-emerald-600 text-white border-emerald-600',
  Izin: 'bg-amber-500 text-white border-amber-500',
  Sakit: 'bg-sky-600 text-white border-sky-600',
  Alpa: 'bg-red-600 text-white border-red-600',
};

export function AttendanceView({
  students,
  attendance,
  initialClass,
  onSaveAttendance,
}: AttendanceViewProps) {
  const classes = useMemo(
    () => Array.from(new Set(students.map((s) => s.className))).sort(),
    [students]
  );

  const [selectedClass, setSelectedClass] = useState(
    initialClass && classes.includes(initialClass) ? initialClass : classes[0] ?? 'X IPA 1'
  );
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});

  useEffect(() => {
    if (initialClass && classes.includes(initialClass)) {
      setSelectedClass(initialClass);
    }
  }, [initialClass, classes]);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.className === selectedClass)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [students, selectedClass]
  );

  useEffect(() => {
    const nextDraft: Record<string, AttendanceStatus> = {};
    for (const s of classStudents) {
      const existing = attendance.find(
        (a) => a.date === selectedDate && a.className === selectedClass && a.studentId === s.id
      );
      nextDraft[s.id] = existing?.status ?? 'Hadir';
    }
    setDraft(nextDraft);
  }, [classStudents, attendance, selectedDate, selectedClass]);

  const summary = useMemo(() => {
    const counts = { Hadir: 0, Izin: 0, Sakit: 0, Alpa: 0 };
    for (const s of classStudents) {
      const st = draft[s.id] ?? 'Hadir';
      counts[st] += 1;
    }
    return counts;
  }, [classStudents, draft]);

  const handleMarkAllPresent = () => {
    const allPresent: Record<string, AttendanceStatus> = {};
    for (const s of classStudents) {
      allPresent[s.id] = 'Hadir';
    }
    setDraft(allPresent);
  };

  const handleExport = () => {
    exportToCsv(
      `presensi-${selectedClass.replace(/\s+/g, '-')}-${selectedDate}.csv`,
      ['Tanggal', 'Kelas', 'NISN', 'Nama Siswa', 'Status'],
      classStudents.map((s) => [
        selectedDate,
        selectedClass,
        s.nisn,
        s.name,
        draft[s.id] ?? 'Hadir',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Presensi Kelas
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {formatIndonesianDate(selectedDate)} · Tandai kehadiran lalu simpan perubahan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkAllPresent}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <CheckCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Tandai Semua Hadir
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => onSaveAttendance(selectedDate, selectedClass, draft)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Simpan Presensi
          </button>
        </div>
      </div>

      {/* Controls & live summary */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {classes.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setSelectedClass(cls)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedClass === cls
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Pilih tanggal presensi"
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-[13px] font-mono text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-600 tabular-nums">
            <span>
              Hadir <strong className="text-emerald-700 font-semibold">{summary.Hadir}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Izin <strong className="text-amber-700 font-semibold">{summary.Izin}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Sakit <strong className="text-sky-700 font-semibold">{summary.Sakit}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Alpa <strong className="text-red-700 font-semibold">{summary.Alpa}</strong>
            </span>
          </div>
        </div>

        {/* Attendance list */}
        <div className="divide-y divide-slate-100">
          {classStudents.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Belum ada siswa terdaftar di kelas ini.
            </p>
          ) : (
            classStudents.map((student, index) => {
              const current = draft[student.id] ?? 'Hadir';
              return (
                <div
                  key={student.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-3.5 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-6 shrink-0 font-mono text-[12px] text-slate-400 tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-slate-900">
                        {student.name}
                      </p>
                      <p className="font-mono text-[12px] text-slate-500 tabular-nums">
                        {student.nisn}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pl-9 sm:pl-0 shrink-0" role="group" aria-label={`Status kehadiran ${student.name}`}>
                    {STATUS_OPTIONS.map((status) => {
                      const active = current === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              [student.id]: status,
                            }))
                          }
                          aria-pressed={active}
                          className={`h-9 min-w-[58px] rounded-lg border px-2.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                            active
                              ? ACTIVE_BUTTON_STYLES[status]
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
