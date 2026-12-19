import { useMemo, useState } from 'react';
import { Download, Plus, Trash2, Edit3 } from 'lucide-react';
import { GradeCategory, GradeEntry, Student } from '../types';
import { exportToCsv, formatShortDate, getPredicate } from '../utils/helpers';

interface GradesViewProps {
  students: Student[];
  grades: GradeEntry[];
  onAddGrade: () => void;
  onEditGrade: (grade: GradeEntry) => void;
  onDeleteGrade: (id: string) => void;
}

const CATEGORIES: ('Semua' | GradeCategory)[] = ['Semua', 'Tugas', 'UTS', 'UAS', 'Praktik'];

export function GradesView({
  students,
  grades,
  onAddGrade,
  onEditGrade,
  onDeleteGrade,
}: GradesViewProps) {
  const [classFilter, setClassFilter] = useState<string>('Semua');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | GradeCategory>('Semua');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const classes = useMemo(
    () => ['Semua', ...Array.from(new Set(students.map((s) => s.className))).sort()],
    [students]
  );

  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const filtered = useMemo(
    () =>
      grades
        .filter((g) => (classFilter === 'Semua' ? true : g.className === classFilter))
        .filter((g) => (categoryFilter === 'Semua' ? true : g.category === categoryFilter))
        .sort((a, b) => b.date.localeCompare(a.date) || b.score - a.score),
    [grades, classFilter, categoryFilter]
  );

  const stats = useMemo(() => {
    if (filtered.length === 0) return { avg: 0, highest: 0, lowest: 0, passed: 0 };
    const scores = filtered.map((g) => g.score);
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    const highest = Math.max(...scores);
    const lowest = Math.min(...scores);
    const passed = scores.filter((s) => s >= 75).length;
    return { avg, highest, lowest, passed };
  }, [filtered]);

  const handleExport = () => {
    exportToCsv(
      'rekap-nilai-guru-smart.csv',
      ['Tanggal', 'Kelas', 'Nama Siswa', 'Kategori', 'Judul Penilaian', 'Nilai', 'Predikat'],
      filtered.map((g) => [
        g.date,
        g.className,
        studentMap.get(g.studentId)?.name ?? '-',
        g.category,
        g.title,
        g.score,
        getPredicate(g.score).label,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Penilaian Siswa
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola nilai tugas, UTS, UAS, dan praktik dengan kalkulasi predikat otomatis.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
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
            onClick={onAddGrade}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Input Nilai
          </button>
        </div>
      </div>

      {/* Compact metric strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[12px] font-medium text-slate-500">Rata-rata</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.avg.toFixed(1).replace('.', ',')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[12px] font-medium text-slate-500">Nilai Tertinggi</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.highest}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[12px] font-medium text-slate-500">Nilai Terendah</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.lowest}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[12px] font-medium text-slate-500">Tuntas (KKM ≥ 75)</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-blue-700 tabular-nums">
            {stats.passed}/{filtered.length}
          </p>
        </div>
      </div>

      {/* Gradebook table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 sm:p-5 border-b border-slate-100">
          <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
            {classes.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setClassFilter(cls)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  classFilter === cls
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3">Siswa</th>
                <th className="py-3 px-3">Kelas</th>
                <th className="py-3 px-3">Judul Penilaian</th>
                <th className="py-3 px-3">Kategori</th>
                <th className="py-3 px-3">Tanggal</th>
                <th className="py-3 px-3 text-right">Nilai</th>
                <th className="py-3 px-3">Predikat</th>
                <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    Belum ada nilai untuk filter yang dipilih.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const student = studentMap.get(entry.studentId);
                  const pred = getPredicate(entry.score);
                  const scoreTone =
                    entry.score >= 85
                      ? 'text-emerald-700'
                      : entry.score >= 75
                      ? 'text-slate-900'
                      : 'text-red-700';

                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-5 pr-3 font-medium text-slate-900">
                        {student?.name ?? 'Siswa tidak ditemukan'}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{entry.className}</td>
                      <td className="py-3 px-3 text-slate-800">{entry.title}</td>
                      <td className="py-3 px-3 text-slate-600">{entry.category}</td>
                      <td className="py-3 px-3 text-slate-500 tabular-nums whitespace-nowrap">
                        {formatShortDate(entry.date)}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono font-semibold tabular-nums ${scoreTone}`}>
                        {entry.score}
                      </td>
                      <td className="py-3 px-3 text-[12px] text-slate-600">
                        <span className="font-semibold text-slate-800">{pred.label}</span>
                        <span aria-hidden="true"> · </span>
                        {pred.description}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        {confirmDeleteId === entry.id ? (
                          <span className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteGrade(entry.id);
                                setConfirmDeleteId(null);
                              }}
                              className="text-xs font-semibold text-red-600 hover:text-red-700"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs font-medium text-slate-500 hover:text-slate-700"
                            >
                              Batal
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditGrade(entry)}
                              aria-label={`Ubah nilai ${student?.name ?? ''}`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(entry.id)}
                              aria-label={`Hapus nilai ${student?.name ?? ''}`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
