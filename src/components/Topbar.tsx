import { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Search,
  Bell,
  ClipboardCheck,
  X,
  Calendar,
  User,
} from 'lucide-react';
import { AcademicEvent, NavSection, Student, TeacherProfile } from '../types';
import { TODAY_ISO, formatShortDate, getEventCategoryTone } from '../utils/helpers';

interface TopbarProps {
  activeSection: NavSection;
  profile: TeacherProfile;
  students: Student[];
  events: AcademicEvent[];
  readEventIds: string[];
  onOpenMobileMenu: () => void;
  onQuickAttendance: () => void;
  onNavigate: (section: NavSection) => void;
  onSelectSearchStudent: (studentName: string) => void;
  onMarkAllRead: () => void;
}

const SECTION_LABELS: Record<NavSection, string> = {
  dashboard: 'Beranda',
  students: 'Data Siswa',
  attendance: 'Presensi',
  grades: 'Penilaian',
  schedule: 'Jadwal & Kalender',
  'cp-atp': 'Bank CP & ATP',
  rpm: 'AI RPM Generator',
  reports: 'Laporan',
  settings: 'Pengaturan',
};

export function Topbar({
  activeSection,
  students,
  events,
  readEventIds,
  onOpenMobileMenu,
  onQuickAttendance,
  onNavigate,
  onSelectSearchStudent,
  onMarkAllRead,
}: TopbarProps) {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const trimmed = query.trim().toLowerCase();
  const matchedStudents = trimmed
    ? students
        .filter(
          (s) =>
            s.name.toLowerCase().includes(trimmed) ||
            s.nisn.includes(trimmed) ||
            s.className.toLowerCase().includes(trimmed)
        )
        .slice(0, 5)
    : [];
  const matchedEvents = trimmed
    ? events
        .filter(
          (ev) =>
            ev.title.toLowerCase().includes(trimmed) ||
            ev.category.toLowerCase().includes(trimmed)
        )
        .slice(0, 4)
    : [];

  const upcomingEvents = [...events]
    .filter((ev) => ev.date >= TODAY_ISO)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  const unreadCount = upcomingEvents.filter((ev) => !readEventIds.includes(ev.id)).length;

  return (
    <header className="sticky top-0 z-20 flex h-14 lg:h-16 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/95 px-4 sm:px-6 lg:px-8 backdrop-blur-sm no-print">
      {/* Zone 1: Menu button (mobile) + breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm whitespace-nowrap">
          <span className="hidden sm:inline text-slate-400">GURU SMART</span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="font-display font-semibold text-slate-900 truncate">
            {SECTION_LABELS[activeSection]}
          </span>
        </div>
      </div>

      {/* Zone 2: Live global search (desktop & tablet) */}
      <div ref={searchRef} className="relative hidden md:block w-full max-w-sm">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari siswa, NISN, atau agenda..."
            aria-label="Cari siswa, NISN, atau agenda"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {searchFocused && trimmed.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-2 rounded-xl border border-slate-200 bg-white py-2 shadow-lg z-40">
            {matchedStudents.length === 0 && matchedEvents.length === 0 ? (
              <p className="px-4 py-3 text-[13px] text-slate-500">
                Tidak ada hasil untuk &ldquo;{query}&rdquo;.
              </p>
            ) : (
              <>
                {matchedStudents.length > 0 && (
                  <div className="pb-1">
                    <p className="px-4 py-1 text-[11px] font-medium text-slate-400">
                      Siswa
                    </p>
                    {matchedStudents.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onSelectSearchStudent(s.name);
                          setSearchFocused(false);
                          setQuery('');
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-slate-50 transition-colors"
                      >
                        <User className="h-4 w-4 shrink-0 text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-slate-900">
                            {s.name}
                          </p>
                          <p className="text-[12px] text-slate-500 font-mono tabular-nums">
                            {s.nisn} · {s.className}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {matchedEvents.length > 0 && (
                  <div className={matchedStudents.length > 0 ? 'border-t border-slate-100 pt-1' : ''}>
                    <p className="px-4 py-1 text-[11px] font-medium text-slate-400">
                      Agenda Akademik
                    </p>
                    {matchedEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          onNavigate('schedule');
                          setSearchFocused(false);
                          setQuery('');
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-slate-50 transition-colors"
                      >
                        <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-slate-900">
                            {ev.title}
                          </p>
                          <p className="text-[12px] text-slate-500 tabular-nums">
                            {formatShortDate(ev.date)} · {ev.category}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Zone 3: Upcoming reminder trigger + 1 primary CTA */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label={`Pengingat agenda (${unreadCount} belum dibaca)`}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-lg z-40">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <p className="font-display text-sm font-semibold text-slate-900">
                  Pengingat Agenda
                </p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                  >
                    Tandai dibaca
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {upcomingEvents.length === 0 ? (
                  <p className="px-4 py-5 text-center text-[13px] text-slate-500">
                    Tidak ada agenda mendatang.
                  </p>
                ) : (
                  upcomingEvents.map((ev) => {
                    const isRead = readEventIds.includes(ev.id);
                    const tone = getEventCategoryTone(ev.category);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          onNavigate('schedule');
                          setNotifOpen(false);
                        }}
                        className={`block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                          isRead ? 'opacity-70' : ''
                        }`}
                      >
                        <p className="text-[13px] font-medium text-slate-900 leading-snug">
                          {ev.title}
                        </p>
                        <p className="mt-1 text-[12px] text-slate-500 tabular-nums">
                          <span className={tone.text}>{ev.category}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{formatShortDate(ev.date)}</span>
                          {ev.time ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{ev.time} WIB</span>
                            </>
                          ) : null}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
              <div className="border-t border-slate-100 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('schedule');
                    setNotifOpen(false);
                  }}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Lihat kalender akademik lengkap
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onQuickAttendance}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-3 sm:px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Catat Presensi</span>
          <span className="sm:hidden">Presensi</span>
        </button>
      </div>
    </header>
  );
}
