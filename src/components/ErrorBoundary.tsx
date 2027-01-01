import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#111315] flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-5 shadow-sm">
            <h1 className="text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">Something went wrong</h1>
            <p className="mt-1.5 text-sm text-[#404040] dark:text-[#CBD5E1] leading-relaxed">
              The interface encountered an unexpected error. Reload the page to restore a clean state.
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-xs font-medium bg-[#111827] dark:bg-[#F4F4F5] text-white dark:text-[#111315] rounded-lg hover:bg-[#1F2937] dark:hover:bg-white transition-colors"
              >
                Reload page
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 text-xs font-medium border border-[#E5E5E5] dark:border-[#2C323B] text-[#0A0A0A] dark:text-[#F4F4F5] rounded-lg hover:bg-[#FAFAFA] dark:hover:bg-[#20242A] transition-colors"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
