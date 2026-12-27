import { Component, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'অপ্রত্যাশিত ত্রুটি ঘটেছে।' };
  }

  componentDidCatch(error: Error) {
    console.error('Application error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F4F6FA] px-4 py-12">
          <div className="max-w-md w-full bg-white border border-[#DDE3EE] p-8 text-center">
            <h1 className="text-xl font-bold text-[#071B3A] mb-3">
              কিছু একটা সমস্যা হয়েছে
            </h1>
            <p className="text-sm text-[#4A5B75] mb-6 leading-relaxed">
              পেজটি লোড করার সময় একটি ত্রুটি দেখা দিয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#071B3A] text-white text-sm font-semibold hover:bg-[#0F2B56] transition-colors cursor-pointer"
            >
              পেজ রিলোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
