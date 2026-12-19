import { AttendanceStatus, EventCategory } from '../types';

export const TODAY_ISO = '2026-12-19';
export const TODAY_DAY_NAME = 'Jumat';
export const TEACHER_AVATAR_URL =
  '/src/assets/images/teacher_avatar_guru_smart_1797689626874.jpg';

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const DAYS_FULL_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function formatIndonesianDate(isoDate: string, includeDay = true): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  const monthName = MONTHS_ID[m - 1] || '';
  if (!includeDay) {
    return `${d} ${monthName} ${y}`;
  }
  const dayName = DAYS_FULL_ID[dateObj.getDay()] || '';
  return `${dayName}, ${d} ${monthName} ${y}`;
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${MONTHS_SHORT_ID[m - 1] || ''} ${y}`;
}

export function getMonthLabel(year: number, monthIndex: number): string {
  return `${MONTHS_ID[monthIndex] || ''} ${year}`;
}

export function formatRelativeTime(isoTimestamp: string): string {
  const ts = new Date(isoTimestamp).getTime();
  if (Number.isNaN(ts)) return '-';
  const refNow = Math.max(Date.now(), new Date('2026-12-19T08:45:00').getTime());
  const diffMin = Math.floor((refNow - ts) / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return 'Kemarin';
  if (diffDay < 7) return `${diffDay} hari lalu`;
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]}`;
}

export function getInitials(name: string): string {
  return name
    .replace(/,.*$/, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function getPredicate(score: number): { label: string; description: string } {
  if (score >= 90) return { label: 'A', description: 'Sangat Baik' };
  if (score >= 80) return { label: 'B', description: 'Baik' };
  if (score >= 70) return { label: 'C', description: 'Cukup' };
  return { label: 'D', description: 'Perlu Bimbingan' };
}

export function getAttendanceTone(status: AttendanceStatus): string {
  switch (status) {
    case 'Hadir':
      return 'text-emerald-700';
    case 'Izin':
      return 'text-amber-700';
    case 'Sakit':
      return 'text-sky-700';
    case 'Alpa':
      return 'text-red-700';
  }
}

export function getEventCategoryTone(category: EventCategory): {
  text: string;
  dot: string;
} {
  switch (category) {
    case 'Ujian':
      return { text: 'text-red-700', dot: 'bg-red-600' };
    case 'Rapat':
      return { text: 'text-amber-700', dot: 'bg-amber-600' };
    case 'Akademik':
      return { text: 'text-blue-700', dot: 'bg-blue-600' };
    case 'Libur':
      return { text: 'text-emerald-700', dot: 'bg-emerald-600' };
    case 'Pengingat':
      return { text: 'text-slate-700', dot: 'bg-slate-500' };
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n');
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
