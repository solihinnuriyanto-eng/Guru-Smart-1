import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import {
  AcademicEvent,
  DayOfWeek,
  EventCategory,
  GradeCategory,
  GradeEntry,
  Student,
  TeachingSession,
} from '../types';
import { CLASS_LIST } from '../data/seed';
import { TODAY_ISO } from '../utils/helpers';

function ModalFrame({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081121]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

const inputCls =
  'h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15';

export function StudentModal({
  initialStudent,
  onClose,
  onSave,
}: {
  initialStudent?: Student | null;
  onClose: () => void;
  onSave: (payload: Omit<Student, 'id'>, existingId?: string) => void;
}) {
  const [name, setName] = useState(initialStudent?.name ?? '');
  const [nisn, setNisn] = useState(initialStudent?.nisn ?? '');
  const [className, setClassName] = useState(initialStudent?.className ?? CLASS_LIST[0]);
  const [gender, setGender] = useState<'L' | 'P'>(initialStudent?.gender ?? 'L');
  const [parentContact, setParentContact] = useState(initialStudent?.parentContact ?? '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !nisn.trim()) return;
    onSave(
      {
        name: name.trim(),
        nisn: nisn.trim(),
        className,
        gender,
        parentContact: parentContact.trim() || '-',
      },
      initialStudent?.id
    );
    onClose();
  };

  return (
    <ModalFrame title={initialStudent ? 'Ubah Data Siswa' : 'Tambah Siswa Baru'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-[13px] font-medium text-slate-700">Nama Lengkap</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Rizky Pratama"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">NISN</label>
            <input
              type="text"
              required
              value={nisn}
              onChange={(e) => setNisn(e.target.value)}
              placeholder="0094128399"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Kelas</label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className={inputCls}
            >
              {CLASS_LIST.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Jenis Kelamin</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'L' | 'P')}
              className={inputCls}
            >
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Kontak Wali</label>
            <input
              type="text"
              value={parentContact}
              onChange={(e) => setParentContact(e.target.value)}
              placeholder="0812-xxxx-xxxx"
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
          >
            {initialStudent ? 'Simpan Perubahan' : 'Tambahkan'}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

export function GradeModal({
  students,
  defaultSubject,
  initialGrade,
  onClose,
  onSave,
}: {
  students: Student[];
  defaultSubject: string;
  initialGrade?: GradeEntry | null;
  onClose: () => void;
  onSave: (payload: Omit<GradeEntry, 'id'>, existingId?: string) => void;
}) {
  const [studentId, setStudentId] = useState(initialGrade?.studentId ?? students[0]?.id ?? '');
  const [title, setTitle] = useState(initialGrade?.title ?? '');
  const [category, setCategory] = useState<GradeCategory>(initialGrade?.category ?? 'Tugas');
  const [score, setScore] = useState(String(initialGrade?.score ?? 85));
  const [date, setDate] = useState(initialGrade?.date ?? TODAY_ISO);

  const selectedStudent = students.find((s) => s.id === studentId);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericScore = Math.max(0, Math.min(100, Number(score) || 0));
    if (!selectedStudent || !title.trim()) return;
    onSave(
      {
        studentId: selectedStudent.id,
        className: selectedStudent.className,
        subject: defaultSubject,
        category,
        title: title.trim(),
        score: numericScore,
        date,
      },
      initialGrade?.id
    );
    onClose();
  };

  return (
    <ModalFrame title={initialGrade ? 'Ubah Nilai Siswa' : 'Input Nilai Baru'} onClose={onClose}>
      {students.length === 0 ? (
        <div className="space-y-4 py-2 text-center">
          <p className="text-sm text-slate-600">
            Belum ada data siswa terdaftar. Tambahkan siswa terlebih dahulu sebelum mencatat nilai.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg bg-[#0C192F] px-4 text-[13px] font-medium text-white hover:bg-[#1A2F54]"
          >
            Mengerti
          </button>
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-[13px] font-medium text-slate-700">Siswa</label>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className={inputCls}
            required
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.className})
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[13px] font-medium text-slate-700">Judul Penilaian</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Ulangan Harian Integral"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GradeCategory)}
              className={inputCls}
            >
              <option value="Tugas">Tugas</option>
              <option value="UTS">UTS</option>
              <option value="UAS">UAS</option>
              <option value="Praktik">Praktik</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Nilai (0–100)</label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Tanggal</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputCls} font-mono text-[12px]`}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
          >
            Simpan Nilai
          </button>
        </div>
      </form>
      )}
    </ModalFrame>
  );
}

export function EventModal({
  defaultDate,
  onClose,
  onSave,
}: {
  defaultDate: string;
  onClose: () => void;
  onSave: (payload: Omit<AcademicEvent, 'id'>) => void;
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(defaultDate || TODAY_ISO);
  const [time, setTime] = useState('09:00');
  const [category, setCategory] = useState<EventCategory>('Akademik');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      date,
      time: time.trim() || undefined,
      category,
      description: description.trim(),
    });
    onClose();
  };

  return (
    <ModalFrame title="Tambah Agenda Akademik" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-[13px] font-medium text-slate-700">Judul Agenda</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Rapat Evaluasi Kelas X"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Tanggal</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Waktu (opsional)</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-[13px] font-medium text-slate-700">Kategori</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as EventCategory)}
            className={inputCls}
          >
            <option value="Akademik">Akademik</option>
            <option value="Rapat">Rapat</option>
            <option value="Ujian">Ujian</option>
            <option value="Libur">Libur</option>
            <option value="Pengingat">Pengingat</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[13px] font-medium text-slate-700">Keterangan</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detail lokasi atau catatan persiapan..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
          >
            Simpan Agenda
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

export function SessionModal({
  defaultSubject,
  onClose,
  onSave,
}: {
  defaultSubject: string;
  onClose: () => void;
  onSave: (payload: Omit<TeachingSession, 'id'>) => void;
}) {
  const [day, setDay] = useState<DayOfWeek>('Senin');
  const [startTime, setStartTime] = useState('07:30');
  const [endTime, setEndTime] = useState('09:00');
  const [className, setClassName] = useState<string>(CLASS_LIST[0]);
  const [subject, setSubject] = useState(defaultSubject || 'Matematika Wajib');
  const [room, setRoom] = useState('Ruang 102');
  const [topic, setTopic] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    onSave({
      day,
      startTime,
      endTime,
      className,
      subject: subject.trim(),
      room: room.trim() || 'Ruang Kelas',
      topic: topic.trim() || 'Pertemuan reguler',
    });
    onClose();
  };

  return (
    <ModalFrame title="Tambah Jadwal Mengajar" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Hari</label>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value as DayOfWeek)}
              className={inputCls}
            >
              <option value="Senin">Senin</option>
              <option value="Selasa">Selasa</option>
              <option value="Rabu">Rabu</option>
              <option value="Kamis">Kamis</option>
              <option value="Jumat">Jumat</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Kelas</label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className={inputCls}
            >
              {CLASS_LIST.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Jam Mulai</label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Jam Selesai</label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Mata Pelajaran</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[13px] font-medium text-slate-700">Ruang</label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-[13px] font-medium text-slate-700">Topik / Materi</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Contoh: Pembahasan Latihan Soal"
            className={inputCls}
          />
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
          >
            Simpan Jadwal
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

export function ToastBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 3200);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg bg-[#0C192F] px-4 py-3 text-[13px] font-medium text-white shadow-lg"
    >
      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
