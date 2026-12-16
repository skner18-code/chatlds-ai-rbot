import {Component, type ErrorInfo, type ReactNode} from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {hasError: true, message: error.message || 'Error inesperado en la aplicación.'};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ChaTLDigital ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B111E] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#121A2B] border border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Algo salió mal</h2>
            <p className="text-sm text-slate-300 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#2AABEE] text-slate-950 rounded-lg hover:bg-[#3cb6f5] transition-colors"
            >
              Recargar ChaTLDigital
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
