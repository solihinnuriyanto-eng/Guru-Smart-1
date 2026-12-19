import { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import { AttendanceRecord, GradeEntry, Student, TeacherProfile } from '../types';
import { exportToCsv, getPredicate } from '../utils/helpers';

interface ReportsViewProps {
  profile: TeacherProfile;
  students: Student[];
  attendance: AttendanceRecord[];
  grades: GradeEntry[];
}

export function ReportsView({ profile, students, attendance, grades }: ReportsViewProps) {
  const classSummary = useMemo(() => {
    const classes = Array.from(new Set(students.map((s) => s.className))).sort();
    return classes.map((cls) => {
      const clsStudents = students.filter((s) => s.className === cls);
      const clsAttendance = attendance.filter((a) => a.className === cls);
      const present = clsAttendance.filter((a) => a.status === 'Hadir').length;
      const attRate = clsAttendance.length > 0 ? (present / clsAttendance.length) * 100 : 100;

      const clsGrades = grades.filter((g) => g.className === cls);
      const avgGrade =
        clsGrades.length > 0
          ? clsGrades.reduce((sum, g) => sum + g.score, 0) / clsGrades.length
          : 0;
      const passedCount = clsGrades.filter((g) => g.score >= 75).length;

      return {
        className: cls,
        studentCount: clsStudents.length,
        attendanceRate: attRate,
        avgGrade,
        passedRatio: clsGrades.length > 0 ? (passedCount / clsGrades.length) * 100 : 0,
        gradeCount: clsGrades.length,
      };
    });
  }, [students, attendance, grades]);

  const attentionStudents = useMemo(() => {
    return students
      .map((s) => {
        const gr = grades.filter((g) => g.studentId === s.id);
        const avg =
          gr.length > 0 ? gr.reduce((sum, g) => sum + g.score, 0) / gr.length : null;
        return { student: s, avg };
      })
      .filter((item): item is { student: Student; avg: number } => item.avg !== null && item.avg < 75)
      .sort((a, b) => a.avg - b.avg);
  }, [students, grades]);

  const distribution = useMemo(() => {
    const buckets = [
      { label: 'Sangat Baik (90–100)', count: 0, bar: 'bg-emerald-600' },
      { label: 'Baik (80–89)', count: 0, bar: 'bg-blue-600' },
      { label: 'Cukup (70–79)', count: 0, bar: 'bg-amber-500' },
      { label: 'Perlu Bimbingan (< 70)', count: 0, bar: 'bg-red-600' },
    ];
    for (const g of grades) {
      if (g.score >= 90) buckets[0].count += 1;
      else if (g.score >= 80) buckets[1].count += 1;
      else if (g.score >= 70) buckets[2].count += 1;
      else buckets[3].count += 1;
    }
    return buckets;
  }, [grades]);

  const handleExportReport = () => {
    exportToCsv(
      'laporan-ringkasan-guru-smart.csv',
      ['Kelas', 'Jumlah Siswa', 'Kehadiran (%)', 'Rata-rata Nilai', 'Ketuntasan KKM (%)'],
      classSummary.map((row) => [
        row.className,
        row.studentCount,
        row.attendanceRate.toFixed(1),
        row.avgGrade.toFixed(1),
        row.passedRatio.toFixed(1),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Laporan &amp; Ringkasan Kelas
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {profile.semester} · {profile.school} · Guru Pengampu {profile.name}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak Ringkasan
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Unduh Laporan
          </button>
        </div>
      </div>

      {/* Summary table by class */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Performa per Kelas
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3">Kelas</th>
                <th className="py-3 px-3 text-right">Siswa</th>
                <th className="py-3 px-3 text-right">Rata-rata Kehadiran</th>
                <th className="py-3 px-3 text-right">Rata-rata Nilai</th>
                <th className="py-3 pl-3 pr-5 text-right">Ketuntasan KKM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {classSummary.map((row) => (
                <tr key={row.className} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 pl-5 pr-3 font-semibold text-slate-900">
                    {row.className}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {row.studentCount}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-medium">
                    {row.attendanceRate.toFixed(1).replace('.', ',')}%
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-900 font-semibold">
                    {row.avgGrade.toFixed(1).replace('.', ',')}
                  </td>
                  <td className="py-3.5 pl-3 pr-5 text-right font-mono tabular-nums text-slate-700">
                    {row.passedRatio.toFixed(0)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Distribution & attention list */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 pb-4 mb-4 border-b border-slate-100">
            Distribusi Capaian Nilai
          </h2>
          <div className="space-y-4">
            {distribution.map((bucket) => {
              const pct = grades.length > 0 ? (bucket.count / grades.length) * 100 : 0;
              return (
                <div key={bucket.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-slate-700">{bucket.label}</span>
                    <span className="font-mono text-[12px] text-slate-500 tabular-nums">
                      {bucket.count} siswa ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${bucket.bar}`}
                      style={{ width: `${Math.max(pct, bucket.count > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 pb-4 mb-4 border-b border-slate-100">
            Siswa Perlu Pendampingan (&lt; 75)
          </h2>
          {attentionStudents.length === 0 ? (
            <p className="py-6 text-sm text-emerald-700">
              Seluruh siswa telah mencapai nilai ketuntasan minimal.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {attentionStudents.map(({ student, avg }) => {
                const pred = getPredicate(avg);
                return (
                  <div key={student.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-slate-900">
                        {student.name}
                      </p>
                      <p className="text-[12px] text-slate-500">
                        {student.className} · Predikat {pred.label} ({pred.description})
                      </p>
                    </div>
                    <span className="font-mono text-[15px] font-semibold text-red-700 tabular-nums shrink-0">
                      {avg.toFixed(1).replace('.', ',')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
