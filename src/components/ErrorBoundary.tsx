import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown): void {
    if (import.meta.env.DEV) {
      console.error('[TensiCare] Runtime render error:', error);
    }
  }

  handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F6F3] dark:bg-[#0E1420] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/14 dark:border-[#8DA5D1]/20 p-7 shadow-[0_18px_40px_-15px_rgba(47,58,85,0.18)] text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#E7E2DE] dark:bg-[#1E293D] flex items-center justify-center text-[#2F3A55] dark:text-[#EBF0F7]">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-xl font-bold">
                Terjadi Gangguan Tampilan
              </h1>
              <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
                Halaman mengalami kendala tak terduga. Muat ulang halaman untuk melanjutkan sesi Anda dengan aman.
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#4F6694] dark:hover:bg-[#647FB2] text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              <span>Muat Ulang Halaman</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
