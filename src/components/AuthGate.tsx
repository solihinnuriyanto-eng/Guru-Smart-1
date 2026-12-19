import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { GraduationCap, ShieldCheck, BookOpen, FileText, Loader2 } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

export function AuthGate({ notice }: { notice?: string | null }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Proses masuk dibatalkan. Klik tombol di bawah untuk mencoba lagi.');
      } else if (code === 'auth/popup-blocked') {
        setError('Jendela login diblokir peramban. Izinkan pop-up untuk situs ini lalu coba kembali.');
      } else if (code === 'auth/network-request-failed') {
        setError('Koneksi jaringan bermasalah. Pastikan internet stabil lalu coba lagi.');
      } else {
        setError('Gagal masuk dengan Google. Pastikan pop-up diizinkan lalu coba beberapa saat lagi.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Navy Brand Panel */}
        <div className="md:col-span-6 bg-[#0C192F] p-8 sm:p-10 text-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/90 text-white">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-lg font-bold tracking-tight">GURU SMART</p>
                <p className="text-[12px] text-slate-300">Ruang Kerja Pendidik Modern</p>
              </div>
            </div>

            <h1 className="mt-8 font-display text-2xl sm:text-3xl font-bold leading-tight tracking-tight">
              Administrasi kelas dan penyusunan RPM dalam satu tempat yang aman.
            </h1>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Setiap akun guru memiliki ruang data terpisah yang tersimpan di cloud sehingga presensi, nilai, CP/ATP, dan dokumen RPM tidak tercampur antarpengguna.
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-white/10 pt-6 text-[13px] text-slate-200">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
              <span>Data terisolasi ketat per akun Google terverifikasi</span>
            </div>
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
              <span>Bank CP &amp; ATP terhubung langsung ke AI RPM Generator</span>
            </div>
            <div className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
              <span>Ekspor PDF &amp; DOCX ukuran A4/F4 siap cetak</span>
            </div>
          </div>
        </div>

        {/* Sign-in Action Panel */}
        <div className="md:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Autentikasi Guru
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
            Masuk ke Dasbor
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Gunakan akun Google Anda untuk mengakses dan menyinkronkan data pembelajaran secara aman lintas perangkat.
          </p>

          {notice && (
            <div
              role="status"
              className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-800"
            >
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="mt-6 flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-xs hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
            ) : (
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            <span>{loading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
          </button>

          <p className="mt-5 text-[12px] text-slate-500 leading-relaxed">
            Dengan masuk, seluruh catatan siswa, presensi, nilai, jadwal, CP/ATP, dan RPM Anda hanya dapat diakses oleh akun Google ini.
          </p>
        </div>
      </div>
    </div>
  );
}
