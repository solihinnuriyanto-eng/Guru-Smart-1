import { useMemo, useRef, useState } from 'react';
import { Download, Upload, Plus, Search, Trash2, Edit3 } from 'lucide-react';
import { AttendanceRecord, GradeEntry, Student } from '../types';
import { exportToCsv, getPredicate } from '../utils/helpers';

interface StudentsViewProps {
  students: Student[];
  attendance: AttendanceRecord[];
  grades: GradeEntry[];
  initialSearch?: string;
  onAddStudent: () => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
  onImportStudents?: (rows: Omit<Student, 'id'>[]) => void;
}

export function StudentsView({
  students,
  attendance,
  grades,
  initialSearch = '',
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onImportStudents,
}: StudentsViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [classFilter, setClassFilter] = useState<string>('Semua');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportStudents) return;
    setImportError(null);

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setImportError('Format berkas harus CSV (.csv).');
      return;
    }
    if (file.size > 1_000_000) {
      setImportError('Ukuran berkas CSV maksimal 1 MB.');
      return;
    }

    try {
      const text = (await file.text()).replace(/^\uFEFF/, '');
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        setImportError('Berkas CSV kosong atau hanya berisi header.');
        return;
      }
      const parsed: Omit<Student, 'id'>[] = [];
      for (const line of lines.slice(1).slice(0, 200)) {
        const cols = parseCsvLine(line);
        const nisn = (cols[0] ?? '').slice(0, 30);
        const name = (cols[1] ?? '').slice(0, 120);
        const className = (cols[2] ?? 'X IPA 1').slice(0, 40) || 'X IPA 1';
        const genderRaw = (cols[3] ?? 'L').toLowerCase();
        const gender: 'L' | 'P' = genderRaw.startsWith('p') ? 'P' : 'L';
        const parentContact = (cols[4] ?? '-').slice(0, 40) || '-';
        if (nisn && name) {
          parsed.push({ nisn, name, className, gender, parentContact });
        }
      }
      if (parsed.length === 0) {
        setImportError('Tidak ditemukan baris valid. Gunakan urutan kolom: NISN, Nama Lengkap, Kelas, L/P, Kontak Wali.');
        return;
      }
      onImportStudents(parsed);
    } catch {
      setImportError('Gagal membaca berkas CSV. Pastikan file berformat UTF-8.');
    }
  };

  const classes = useMemo(
    () => ['Semua', ...Array.from(new Set(students.map((s) => s.className))).sort()],
    [students]
  );

  const studentStats = useMemo(() => {
    const map = new Map<string, { attendanceRate: number; avgScore: number | null }>();
    for (const s of students) {
      const att = attendance.filter((a) => a.studentId === s.id);
      const presentCount = att.filter((a) => a.status === 'Hadir').length;
      const attendanceRate = att.length > 0 ? (presentCount / att.length) * 100 : 100;

      const gr = grades.filter((g) => g.studentId === s.id);
      const avgScore =
        gr.length > 0 ? gr.reduce((acc, item) => acc + item.score, 0) / gr.length : null;
      map.set(s.id, { attendanceRate, avgScore });
    }
    return map;
  }, [students, attendance, grades]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => (classFilter === 'Semua' ? true : s.className === classFilter))
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.nisn.includes(q) ||
          s.className.toLowerCase().includes(q)
      )
      .sort((a, b) => a.className.localeCompare(b.className) || a.name.localeCompare(b.name));
  }, [students, classFilter, search]);

  const handleExport = () => {
    const rows = filtered.map((s) => {
      const stat = studentStats.get(s.id);
      return [
        s.nisn,
        s.name,
        s.className,
        s.gender === 'L' ? 'Laki-laki' : 'Perempuan',
        s.parentContact,
        `${(stat?.attendanceRate ?? 100).toFixed(1)}%`,
        stat?.avgScore != null ? stat.avgScore.toFixed(1) : '-',
      ];
    });
    exportToCsv(
      'data-siswa-guru-smart.csv',
      ['NISN', 'Nama Lengkap', 'Kelas', 'Jenis Kelamin', 'Kontak Wali', 'Kehadiran', 'Rata-rata Nilai'],
      rows
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Data Siswa
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola daftar peserta didik, ringkasan kehadiran, dan capaian nilai tiap kelas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onImportStudents && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleImportFile}
                aria-label="Pilih berkas CSV siswa"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Impor CSV
              </button>
            </>
          )}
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
            onClick={onAddStudent}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Siswa
          </button>
        </div>
      </div>

      {importError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">
          {importError}
        </div>
      )}

      {/* Filter toolbar & table card */}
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

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NISN..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3">NISN</th>
                <th className="py-3 px-3">Nama Siswa</th>
                <th className="py-3 px-3">Kelas</th>
                <th className="py-3 px-3">Kontak Wali</th>
                <th className="py-3 px-3 text-right">Kehadiran</th>
                <th className="py-3 px-3 text-right">Rata-rata Nilai</th>
                <th className="py-3 px-3">Keterangan</th>
                <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    Tidak ada siswa yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filtered.map((student) => {
                  const stat = studentStats.get(student.id) ?? {
                    attendanceRate: 100,
                    avgScore: null,
                  };
                  const predicate = stat.avgScore != null ? getPredicate(stat.avgScore) : null;
                  const statusColor =
                    stat.avgScore == null
                      ? 'text-slate-500'
                      : stat.avgScore >= 80
                      ? 'text-emerald-700'
                      : stat.avgScore >= 70
                      ? 'text-amber-700'
                      : 'text-red-700';

                  return (
                    <tr
                      key={student.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3 pl-5 pr-3 font-mono text-[12px] text-slate-500 tabular-nums">
                        {student.nisn}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900">
                        {student.name}
                        <span className="ml-2 text-[11px] font-normal text-slate-400">
                          {student.gender === 'L' ? 'L' : 'P'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{student.className}</td>
                      <td className="py-3 px-3 font-mono text-[12px] text-slate-500 tabular-nums">
                        {student.parentContact}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                        {stat.attendanceRate.toFixed(0)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-medium tabular-nums text-slate-900">
                        {stat.avgScore != null
                          ? stat.avgScore.toFixed(1).replace('.', ',')
                          : '—'}
                      </td>
                      <td className={`py-3 px-3 text-[12px] font-medium ${statusColor}`}>
                        {predicate ? `${predicate.label} · ${predicate.description}` : 'Belum dinilai'}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        {confirmDeleteId === student.id ? (
                          <span className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteStudent(student.id);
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
                              onClick={() => onEditStudent(student)}
                              aria-label={`Ubah data ${student.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(student.id)}
                              aria-label={`Hapus data ${student.name}`}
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

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-[12px] text-slate-500 tabular-nums">
          <span>
            Menampilkan {filtered.length} dari {students.length} siswa
          </span>
        </div>
      </div>
    </div>
  );
}
