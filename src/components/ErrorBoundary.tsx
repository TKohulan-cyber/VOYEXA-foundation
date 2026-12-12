import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed?.error) {
        readable = `Cloud data operation (${parsed.operationType ?? 'sync'}) could not be completed: ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('VOYEXA ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-6 text-[#0B1F3B]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-display text-lg font-bold text-[#0B1F3B]">
                  VOYEXA Recovery Mode
                </h1>
                <p className="text-xs text-slate-500">
                  Your local offline data remains safely stored on this device.
                </p>
              </div>
            </div>
            <p className="mt-4 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3 text-xs leading-relaxed text-slate-700">
              {this.state.message}
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#143058]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#00D4FF]" />
                Resume Workspace
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0B1F3B] hover:bg-slate-50"
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
