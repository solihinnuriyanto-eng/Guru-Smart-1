import { FormEvent, useEffect, useRef, useState } from 'react';
import { Check, LogOut, RotateCcw, Upload } from 'lucide-react';
import { TeacherProfile } from '../types';
import { getInitials } from '../utils/helpers';

interface SettingsViewProps {
  profile: TeacherProfile;
  authEmail?: string;
  onSaveProfile: (next: TeacherProfile) => void;
  onLocalAvatarChange?: (dataUrl: string | null) => void;
  onResetAllData: () => void;
  onSignOut?: () => void;
}

export function SettingsView({
  profile,
  authEmail,
  onSaveProfile,
  onLocalAvatarChange,
  onResetAllData,
  onSignOut,
}: SettingsViewProps) {
  const [form, setForm] = useState<TeacherProfile>(profile);
  const [confirmReset, setConfirmReset] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(profile);
    setAvatarError(false);
  }, [profile]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Gunakan berkas gambar JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setUploadError('Ukuran foto maksimal 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setAvatarError(false);
        setForm((prev) => ({ ...prev, avatarUrl: dataUrl }));
        onLocalAvatarChange?.(dataUrl);
      };
      img.onerror = () => setUploadError('Gagal memproses berkas gambar.');
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSaveProfile({ ...form, name: form.name.trim() });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Pengaturan Profil &amp; Sekolah
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Perubahan nama guru akan langsung diperbarui pada sapaan &ldquo;Selamat Datang&rdquo; di Beranda.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
          {!avatarError && form.avatarUrl ? (
            <img
              src={form.avatarUrl}
              alt={`Foto profil ${form.name}`}
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-16 w-16 rounded-full object-cover ring-1 ring-slate-200"
            />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0C192F] font-display text-xl font-semibold text-white">
              {getInitials(form.name)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-semibold text-slate-900 truncate">{form.name}</p>
            <p className="text-[13px] text-slate-500 truncate">
              {form.subject} · {form.school}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
                aria-label="Unggah foto profil guru"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Unggah Foto
              </button>
              {form.avatarUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatarError(false);
                    setForm((prev) => ({ ...prev, avatarUrl: '' }));
                    onLocalAvatarChange?.(null);
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Hapus Foto Lokal
                </button>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Foto unggahan disimpan lokal di peramban ini agar sinkronisasi cloud tetap cepat.
            </p>
            {uploadError && (
              <p role="alert" className="mt-1.5 text-xs text-red-600">{uploadError}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="teacher-name" className="text-[13px] font-medium text-slate-700">
              Nama Guru (ditampilkan pada sapaan)
            </label>
            <input
              id="teacher-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="teacher-nip" className="text-[13px] font-medium text-slate-700">
              NIP
            </label>
            <input
              id="teacher-nip"
              type="text"
              value={form.nip}
              onChange={(e) => setForm((f) => ({ ...f, nip: e.target.value }))}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-mono text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="teacher-subject" className="text-[13px] font-medium text-slate-700">
              Mata Pelajaran Utama
            </label>
            <input
              id="teacher-subject"
              type="text"
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="teacher-school" className="text-[13px] font-medium text-slate-700">
              Nama Sekolah
            </label>
            <input
              id="teacher-school"
              type="text"
              value={form.school}
              onChange={(e) => setForm((f) => ({ ...f, school: e.target.value }))}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="teacher-semester" className="text-[13px] font-medium text-slate-700">
              Semester Aktif
            </label>
            <input
              id="teacher-semester"
              type="text"
              value={form.semester}
              onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="teacher-email" className="text-[13px] font-medium text-slate-700">
              Email Sekolah
            </label>
            <input
              id="teacher-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end">
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-medium text-white hover:bg-[#1D4ED8] transition-colors"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Simpan Perubahan
          </button>
        </div>
      </form>

      {/* Account & Reset blocks */}
      {onSignOut && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Sesi Akun Cloud
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500 truncate">
              Masuk sebagai <span className="font-medium text-slate-700">{authEmail || profile.email}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="self-start sm:self-center inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors shrink-0 whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Keluar Akun
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Hapus &amp; Kosongkan Data Cloud
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Menghapus seluruh data siswa, presensi, nilai, agenda, CP/ATP, dan RPM milik akun ini dari database cloud.
          </p>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onResetAllData();
                setConfirmReset(false);
              }}
              className="h-9 rounded-lg bg-red-600 px-3.5 text-[13px] font-medium text-white hover:bg-red-700 transition-colors"
            >
              Ya, Kosongkan
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="h-9 rounded-lg border border-slate-200 px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="self-start sm:self-center inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors shrink-0 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Kosongkan Data
          </button>
        )}
      </div>
    </div>
  );
}
