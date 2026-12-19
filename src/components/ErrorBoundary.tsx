import { Component, ErrorInfo, ReactNode } from 'react';
import { signOut } from 'firebase/auth';
import { AlertTriangle, LogOut, RotateCcw } from 'lucide-react';
import { auth } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  detail: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '', detail: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let displayMessage = 'Terjadi gangguan tak terduga saat memuat aplikasi.';
    let detail = '';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error && parsed.operationType) {
        detail = `${parsed.operationType.toUpperCase()}${parsed.path ? ` · ${parsed.path}` : ''}`;
        if (parsed.error.includes('Missing or insufficient permissions')) {
          displayMessage =
            'Akses database ditolak. Anda dapat mencoba memuat ulang atau keluar lalu masuk kembali dengan akun Google terverifikasi.';
        } else if (parsed.error.toLowerCase().includes('quota exceeded')) {
          displayMessage =
            'Kuota harian database sementara tercapai. Silakan coba kembali setelah kuota direset.';
        } else {
          displayMessage = `Gangguan sinkronisasi data (${parsed.operationType}): ${parsed.error}`;
        }
      }
    } catch {
      if (error.message) {
        displayMessage = error.message;
      }
    }
    return { hasError: true, message: displayMessage, detail };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught error:', error, info.componentStack);
  }

  handleSwitchAccount = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out errors and proceed with reload
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-lg font-bold text-slate-900">
              Gagal Memproses Data
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {this.state.message}
            </p>
            {this.state.detail && (
              <p className="mt-2 font-mono text-[11px] text-slate-400 break-all">
                {this.state.detail}
              </p>
            )}
            <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0C192F] px-4 text-sm font-medium text-white hover:bg-[#1A2F54] transition-colors"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Muat Ulang Halaman
              </button>
              <button
                type="button"
                onClick={() => void this.handleSwitchAccount()}
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Keluar &amp; Ganti Akun
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
