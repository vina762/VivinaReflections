import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled interface error:', error.message, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF7EE] text-[#4A423A] flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-white border border-[#C9AF7A]/70 rounded-2xl p-8 sm:p-10 text-center">
            <h1 className="font-serif text-3xl text-[#1F4020]">
              Something interrupted this page.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#4A423A]">
              We&apos;re sorry for the pause. Please reload the page to return to Vivina Reflections.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 h-11 px-7 rounded-full bg-[#566B50] hover:bg-[#43553D] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
