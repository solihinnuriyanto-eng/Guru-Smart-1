import { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Award,
  CalendarDays,
  BarChart3,
  Settings,
  X,
  GraduationCap,
  BookOpen,
  FileText,
  LogOut,
} from 'lucide-react';
import { NavSection, TeacherProfile } from '../types';
import { getInitials } from '../utils/helpers';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  profile: TeacherProfile;
  authEmail?: string;
  onSignOut?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PRIMARY_NAV: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
  { id: 'students', label: 'Data Siswa', icon: Users },
  { id: 'attendance', label: 'Presensi', icon: ClipboardCheck },
  { id: 'grades', label: 'Penilaian', icon: Award },
  { id: 'schedule', label: 'Jadwal & Kalender', icon: CalendarDays },
  { id: 'cp-atp', label: 'Bank CP & ATP', icon: BookOpen },
  { id: 'rpm', label: 'AI RPM Generator', icon: FileText },
];

const SECONDARY_NAV: { id: NavSection; label: string; icon: typeof BarChart3 }[] = [
  { id: 'reports', label: 'Laporan', icon: BarChart3 },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelect,
  profile,
  authEmail,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [imgError, setImgError] = useState(false);

  const handleNavigate = (section: NavSection) => {
    onSelect(section);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0C192F] text-slate-200 select-none">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between px-5 border-b border-white/10">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            GURU SMART
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav aria-label="Menu utama" className="sidebar-scroll flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div className="space-y-1">
          <p className="px-3 pb-2 text-[11px] font-medium tracking-wide text-slate-400">
            Ruang Mengajar
          </p>
          {PRIMARY_NAV.map(({ id, label, icon: Icon }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-[#1A2F54] text-white'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1 pt-4 border-t border-white/10">
          <p className="px-3 pb-2 text-[11px] font-medium tracking-wide text-slate-400">
            Administrasi
          </p>
          {SECONDARY_NAV.map(({ id, label, icon: Icon }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-[#1A2F54] text-white'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom teacher identity block */}
      <div className="shrink-0 border-t border-white/10 p-3 space-y-1.5">
        <button
          type="button"
          onClick={() => handleNavigate('settings')}
          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          {!imgError && profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={`Foto profil ${profile.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/20"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
              {getInitials(profile.name)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-white">
              {profile.name}
            </p>
            <p className="truncate text-[12px] text-slate-400">
              {authEmail || `${profile.subject} · ${profile.school}`}
            </p>
          </div>
        </button>
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>Keluar Akun</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed navy sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[256px] no-print">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="absolute inset-0 bg-[#081121]/60 backdrop-blur-[2px]"
          onClick={onCloseMobile}
        />
        <aside
          className={`relative z-10 h-full w-[272px] max-w-[82vw] transition-transform duration-200 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {navContent}
        </aside>
      </div>
    </>
  );
}
