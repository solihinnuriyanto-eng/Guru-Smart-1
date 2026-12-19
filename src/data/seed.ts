import { AppState, AttendanceRecord, AttendanceStatus } from '../types';
import { TEACHER_AVATAR_URL, TODAY_ISO } from '../utils/helpers';
import { SEED_CPS, SEED_ATPS, SEED_RPMS } from './rpmSeed';

export const CLASS_LIST = ['X IPA 1', 'XI IPA 2', 'XII IPA 1'] as const;

const SEED_STUDENTS = [
  // X IPA 1
  { id: 's-01', nisn: '0094128301', name: 'Aulia Rahmadhani', className: 'X IPA 1', gender: 'P' as const, parentContact: '0812-8834-1021' },
  { id: 's-02', nisn: '0094128302', name: 'Bagas Pratama Putra', className: 'X IPA 1', gender: 'L' as const, parentContact: '0813-7721-9045' },
  { id: 's-03', nisn: '0094128303', name: 'Citra Lestari Wijaya', className: 'X IPA 1', gender: 'P' as const, parentContact: '0856-9120-3341' },
  { id: 's-04', nisn: '0094128304', name: 'Dimas Arya Saputra', className: 'X IPA 1', gender: 'L' as const, parentContact: '0812-4418-5509' },
  { id: 's-05', nisn: '0094128305', name: 'Eka Putri Ramadani', className: 'X IPA 1', gender: 'P' as const, parentContact: '0878-3340-8812' },
  { id: 's-06', nisn: '0094128306', name: 'Farhan Hakim Nugroho', className: 'X IPA 1', gender: 'L' as const, parentContact: '0815-6672-4190' },
  { id: 's-07', nisn: '0094128307', name: 'Gita Maharani', className: 'X IPA 1', gender: 'P' as const, parentContact: '0812-9012-7734' },
  { id: 's-08', nisn: '0094128308', name: 'Hendra Kurniawan', className: 'X IPA 1', gender: 'L' as const, parentContact: '0813-2259-1180' },
  // XI IPA 2
  { id: 's-09', nisn: '0083194201', name: 'Intan Permata Sari', className: 'XI IPA 2', gender: 'P' as const, parentContact: '0812-3109-4482' },
  { id: 's-10', nisn: '0083194202', name: 'Joko Santoso', className: 'XI IPA 2', gender: 'L' as const, parentContact: '0857-8801-2349' },
  { id: 's-11', nisn: '0083194203', name: 'Keisha Azahra', className: 'XI IPA 2', gender: 'P' as const, parentContact: '0811-2938-7712' },
  { id: 's-12', nisn: '0083194204', name: 'Lukman Fauzi', className: 'XI IPA 2', gender: 'L' as const, parentContact: '0813-5541-6620' },
  { id: 's-13', nisn: '0083194205', name: 'Mutia Khairunnisa', className: 'XI IPA 2', gender: 'P' as const, parentContact: '0812-7765-3091' },
  { id: 's-14', nisn: '0083194206', name: 'Naufal Rizky Ramadhan', className: 'XI IPA 2', gender: 'L' as const, parentContact: '0819-4420-8172' },
  { id: 's-15', nisn: '0083194207', name: 'Olivia Natasya', className: 'XI IPA 2', gender: 'P' as const, parentContact: '0852-6612-9034' },
  { id: 's-16', nisn: '0083194208', name: 'Pramudya Ananda', className: 'XI IPA 2', gender: 'L' as const, parentContact: '0813-9908-1256' },
  // XII IPA 1
  { id: 's-17', nisn: '0072081501', name: 'Qori Aisyah Putri', className: 'XII IPA 1', gender: 'P' as const, parentContact: '0812-5589-0231' },
  { id: 's-18', nisn: '0072081502', name: 'Raka Mahendra', className: 'XII IPA 1', gender: 'L' as const, parentContact: '0813-4120-8873' },
  { id: 's-19', nisn: '0072081503', name: 'Salma Nur Fadilah', className: 'XII IPA 1', gender: 'P' as const, parentContact: '0856-7712-4098' },
  { id: 's-20', nisn: '0072081504', name: 'Taufik Hidayat', className: 'XII IPA 1', gender: 'L' as const, parentContact: '0812-6640-9915' },
  { id: 's-21', nisn: '0072081505', name: 'Ulya Salsabila', className: 'XII IPA 1', gender: 'P' as const, parentContact: '0877-2231-5640' },
  { id: 's-22', nisn: '0072081506', name: 'Vino Alfarizi', className: 'XII IPA 1', gender: 'L' as const, parentContact: '0813-8890-3321' },
  { id: 's-23', nisn: '0072081507', name: 'Wulan Dari Setiawati', className: 'XII IPA 1', gender: 'P' as const, parentContact: '0812-1129-7845' },
  { id: 's-24', nisn: '0072081508', name: 'Yoga Pratama', className: 'XII IPA 1', gender: 'L' as const, parentContact: '0815-9943-2208' },
];

function buildWeeklyAttendance(): AttendanceRecord[] {
  const dates = [
    '2026-12-14', // Senin
    '2026-12-15', // Selasa
    '2026-12-16', // Rabu
    '2026-12-17', // Kamis
    TODAY_ISO,    // Jumat
  ];
  const exceptions: Record<string, AttendanceStatus> = {
    '2026-12-14:s-08': 'Izin',
    '2026-12-14:s-14': 'Sakit',
    '2026-12-15:s-04': 'Sakit',
    '2026-12-15:s-22': 'Alpa',
    '2026-12-16:s-12': 'Izin',
    '2026-12-17:s-04': 'Izin',
    '2026-12-17:s-19': 'Sakit',
    '2026-12-17:s-22': 'Izin',
    '2026-12-19:s-06': 'Izin',
    '2026-12-19:s-16': 'Sakit',
  };

  const records: AttendanceRecord[] = [];
  for (const date of dates) {
    for (const student of SEED_STUDENTS) {
      const key = `${date}:${student.id}`;
      records.push({
        id: `att-${date}-${student.id}`,
        date,
        className: student.className,
        studentId: student.id,
        status: exceptions[key] ?? 'Hadir',
      });
    }
  }
  return records;
}

export const INITIAL_STATE: AppState = {
  profile: {
    name: 'Budi Santoso, S.Pd.',
    nip: '19870412 201402 1 003',
    subject: 'Matematika',
    school: 'SMA Negeri 1 Nusantara',
    semester: 'Semester Ganjil 2026/2027',
    email: 'budi.santoso@sman1nusantara.sch.id',
    avatarUrl: TEACHER_AVATAR_URL,
  },
  students: SEED_STUDENTS,
  attendance: buildWeeklyAttendance(),
  grades: [
    // X IPA 1
    { id: 'g-01', studentId: 's-01', className: 'X IPA 1', subject: 'Matematika', category: 'UAS', title: 'UAS Persamaan Kuadrat', score: 92, date: '2026-12-11' },
    { id: 'g-02', studentId: 's-02', className: 'X IPA 1', subject: 'Matematika', category: 'UAS', title: 'UAS Persamaan Kuadrat', score: 84, date: '2026-12-11' },
    { id: 'g-03', studentId: 's-03', className: 'X IPA 1', subject: 'Matematika', category: 'UAS', title: 'UAS Persamaan Kuadrat', score: 89, date: '2026-12-11' },
    { id: 'g-04', studentId: 's-04', className: 'X IPA 1', subject: 'Matematika', category: 'UAS', title: 'UAS Persamaan Kuadrat', score: 71, date: '2026-12-11' },
    { id: 'g-05', studentId: 's-05', className: 'X IPA 1', subject: 'Matematika', category: 'UAS', title: 'UAS Persamaan Kuadrat', score: 95, date: '2026-12-11' },
    { id: 'g-06', studentId: 's-06', className: 'X IPA 1', subject: 'Matematika', category: 'UAS', title: 'UAS Persamaan Kuadrat', score: 78, date: '2026-12-11' },
    { id: 'g-07', studentId: 's-07', className: 'X IPA 1', subject: 'Matematika', category: 'UAS', title: 'UAS Persamaan Kuadrat', score: 86, date: '2026-12-11' },
    { id: 'g-08', studentId: 's-08', className: 'X IPA 1', subject: 'Matematika', category: 'UAS', title: 'UAS Persamaan Kuadrat', score: 69, date: '2026-12-11' },
    // XI IPA 2
    { id: 'g-09', studentId: 's-09', className: 'XI IPA 2', subject: 'Matematika', category: 'UTS', title: 'UTS Matriks & Vektor', score: 90, date: '2026-12-08' },
    { id: 'g-10', studentId: 's-10', className: 'XI IPA 2', subject: 'Matematika', category: 'UTS', title: 'UTS Matriks & Vektor', score: 81, date: '2026-12-08' },
    { id: 'g-11', studentId: 's-11', className: 'XI IPA 2', subject: 'Matematika', category: 'UTS', title: 'UTS Matriks & Vektor', score: 93, date: '2026-12-08' },
    { id: 'g-12', studentId: 's-12', className: 'XI IPA 2', subject: 'Matematika', category: 'UTS', title: 'UTS Matriks & Vektor', score: 76, date: '2026-12-08' },
    { id: 'g-13', studentId: 's-13', className: 'XI IPA 2', subject: 'Matematika', category: 'UTS', title: 'UTS Matriks & Vektor', score: 88, date: '2026-12-08' },
    { id: 'g-14', studentId: 's-14', className: 'XI IPA 2', subject: 'Matematika', category: 'UTS', title: 'UTS Matriks & Vektor', score: 72, date: '2026-12-08' },
    { id: 'g-15', studentId: 's-15', className: 'XI IPA 2', subject: 'Matematika', category: 'UTS', title: 'UTS Matriks & Vektor', score: 85, date: '2026-12-08' },
    { id: 'g-16', studentId: 's-16', className: 'XI IPA 2', subject: 'Matematika', category: 'UTS', title: 'UTS Matriks & Vektor', score: 79, date: '2026-12-08' },
    // XII IPA 1
    { id: 'g-17', studentId: 's-17', className: 'XII IPA 1', subject: 'Matematika', category: 'Tugas', title: 'Tugas Turunan Fungsi', score: 94, date: '2026-12-16' },
    { id: 'g-18', studentId: 's-18', className: 'XII IPA 1', subject: 'Matematika', category: 'Tugas', title: 'Tugas Turunan Fungsi', score: 87, date: '2026-12-16' },
    { id: 'g-19', studentId: 's-19', className: 'XII IPA 1', subject: 'Matematika', category: 'Tugas', title: 'Tugas Turunan Fungsi', score: 91, date: '2026-12-16' },
    { id: 'g-20', studentId: 's-20', className: 'XII IPA 1', subject: 'Matematika', category: 'Tugas', title: 'Tugas Turunan Fungsi', score: 82, date: '2026-12-16' },
    { id: 'g-21', studentId: 's-21', className: 'XII IPA 1', subject: 'Matematika', category: 'Tugas', title: 'Tugas Turunan Fungsi', score: 88, date: '2026-12-16' },
    { id: 'g-22', studentId: 's-22', className: 'XII IPA 1', subject: 'Matematika', category: 'Tugas', title: 'Tugas Turunan Fungsi', score: 66, date: '2026-12-16' },
    { id: 'g-23', studentId: 's-23', className: 'XII IPA 1', subject: 'Matematika', category: 'Tugas', title: 'Tugas Turunan Fungsi', score: 90, date: '2026-12-16' },
    { id: 'g-24', studentId: 's-24', className: 'XII IPA 1', subject: 'Matematika', category: 'Tugas', title: 'Tugas Turunan Fungsi', score: 80, date: '2026-12-16' },
  ],
  schedule: [
    { id: 'sch-01', day: 'Senin', startTime: '07:30', endTime: '09:00', subject: 'Matematika Wajib', className: 'X IPA 1', room: 'Ruang 102', topic: 'Fungsi & Persamaan Kuadrat' },
    { id: 'sch-02', day: 'Senin', startTime: '10:15', endTime: '11:45', subject: 'Matematika Peminatan', className: 'XII IPA 1', room: 'Ruang 301', topic: 'Aplikasi Turunan Trigonometri' },
    { id: 'sch-03', day: 'Selasa', startTime: '08:15', endTime: '09:45', subject: 'Matematika Wajib', className: 'XI IPA 2', room: 'Ruang 204', topic: 'Transformasi Geometri' },
    { id: 'sch-04', day: 'Rabu', startTime: '07:30', endTime: '09:00', subject: 'Matematika Peminatan', className: 'XII IPA 1', room: 'Ruang 301', topic: 'Integral Tak Tentu & Substitusi' },
    { id: 'sch-05', day: 'Rabu', startTime: '13:00', endTime: '14:30', subject: 'Matematika Wajib', className: 'X IPA 1', room: 'Lab MIPA 1', topic: 'Latihan Soal Berbasis Proyek' },
    { id: 'sch-06', day: 'Kamis', startTime: '09:15', endTime: '10:45', subject: 'Matematika Wajib', className: 'XI IPA 2', room: 'Ruang 204', topic: 'Determinan & Invers Matriks' },
    { id: 'sch-07', day: 'Jumat', startTime: '07:30', endTime: '09:00', subject: 'Matematika Wajib', className: 'X IPA 1', room: 'Ruang 102', topic: 'Evaluasi Remedial & Pengayaan' },
    { id: 'sch-08', day: 'Jumat', startTime: '09:30', endTime: '11:00', subject: 'Matematika Wajib', className: 'XI IPA 2', room: 'Ruang 204', topic: 'Review Materi Akhir Semester' },
    { id: 'sch-09', day: 'Jumat', startTime: '13:15', endTime: '14:30', subject: 'Matematika Peminatan', className: 'XII IPA 1', room: 'Ruang 301', topic: 'Pembahasan Tryout UTBK' },
  ],
  events: [
    {
      id: 'ev-01',
      date: '2026-12-19',
      time: '14:45',
      title: 'Batas Akhir Verifikasi Nilai Rapor',
      category: 'Akademik',
      description: 'Finalisasi nilai UAS, UTS, dan tugas seluruh kelas sebelum diserahkan ke wali kelas.',
    },
    {
      id: 'ev-02',
      date: '2026-12-21',
      time: '09:00',
      title: 'Rapat Pleno Kenaikan & Evaluasi Semester',
      category: 'Rapat',
      description: 'Rapat bersama kepala sekolah dan seluruh guru di Aula Utama lantai 2.',
    },
    {
      id: 'ev-03',
      date: '2026-12-23',
      time: '08:00',
      title: 'Pembagian Rapor Semester Ganjil',
      category: 'Akademik',
      description: 'Penyerahan laporan hasil belajar siswa bersama orang tua/wali murid.',
    },
    {
      id: 'ev-04',
      date: '2026-12-25',
      title: 'Libur Hari Raya Natal',
      category: 'Libur',
      description: 'Hari libur nasional, kegiatan belajar mengajar diliburkan.',
    },
    {
      id: 'ev-05',
      date: '2026-12-28',
      title: 'Awal Libur Semester Ganjil',
      category: 'Libur',
      description: 'Masa jeda semester ganjil hingga 3 Januari 2027.',
    },
    {
      id: 'ev-06',
      date: '2026-12-11',
      time: '07:30',
      title: 'Pelaksanaan UAS Matematika Kelas X',
      category: 'Ujian',
      description: 'Ujian akhir semester berbasis ruang di gedung selatan.',
    },
    {
      id: 'ev-07',
      date: '2027-01-04',
      time: '07:00',
      title: 'Hari Pertama Semester Genap 2026/2027',
      category: 'Akademik',
      description: 'Apel pembukaan semester genap dan distribusi jadwal mengajar terbaru.',
    },
  ],
  activities: [
    {
      id: 'act-01',
      timestamp: '2026-12-19T08:15:00',
      category: 'presensi',
      title: 'Presensi kelas X IPA 1 disimpan',
      detail: '7 hadir, 1 izin · Materi Evaluasi Remedial & Pengayaan',
    },
    {
      id: 'act-02',
      timestamp: '2026-12-18T16:40:00',
      category: 'nilai',
      title: 'Memperbarui nilai Tugas Turunan Fungsi (XII IPA 1)',
      detail: '8 nilai siswa berhasil dicatat dengan rata-rata kelas 84,8',
    },
    {
      id: 'act-03',
      timestamp: '2026-12-18T11:20:00',
      category: 'agenda',
      title: 'Menambahkan agenda Rapat Pleno Semester',
      detail: 'Dijadwalkan Senin, 21 Desember 2026 pukul 09:00 di Aula Utama',
    },
    {
      id: 'act-04',
      timestamp: '2026-12-17T14:05:00',
      category: 'presensi',
      title: 'Presensi kelas XI IPA 2 disimpan',
      detail: '8 hadir lengkap · Materi Determinan & Invers Matriks',
    },
    {
      id: 'act-05',
      timestamp: '2026-12-16T09:50:00',
      category: 'siswa',
      title: 'Catatan bimbingan untuk Vino Alfarizi (XII IPA 1)',
      detail: 'Direkomendasikan mengikuti sesi pengayaan sebelum pembagian rapor',
    },
    {
      id: 'act-06',
      timestamp: '2026-12-15T15:10:00',
      category: 'nilai',
      title: 'Rekap nilai UTS Matriks & Vektor (XI IPA 2)',
      detail: 'Rata-rata kelas 83,0 · Seluruh siswa telah mengikuti ujian',
    },
  ],
  readEventIds: [],
  cps: SEED_CPS,
  atps: SEED_ATPS,
  rpms: SEED_RPMS,
};
