import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';

interface AdminGatePageProps {
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function AdminGatePage({ onNavigate }: AdminGatePageProps) {
  return (
    <div className="max-w-2xl mx-auto px-6 py-20 lg:py-28">
      <div className="bg-white border border-[#554B43]/15 p-8 sm:p-12">
        <div className="flex items-center gap-3 text-[#596B55] mb-5">
          <ShieldCheck className="w-6 h-6" strokeWidth={1.6} aria-hidden="true" />
          <p className="text-xs tracking-[0.18em] uppercase text-[#876E44]">
            Protected Area
          </p>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl text-[#362F2A]">
          Administrator access is locked in preview mode.
        </h1>

        <p className="mt-5 text-[15px] leading-[1.8] text-[#554B43]">
          No simulated login, bypass toggle, or client-side administrator password exists on this
          site. Content management (articles, audio, video, resources, verified support directory
          entries, journals, enquiries, and newsletter records) will unlock only after Firebase
          Authentication and restrictive Firestore security rules are approved and deployed.
        </p>

        <ul className="mt-6 space-y-2.5 text-sm text-[#362F2A] border-t border-[#554B43]/12 pt-6">
          <li>· Sign-in requires Google authentication with a verified email address.</li>
          <li>· Access is restricted strictly to explicitly allowlisted administrator accounts.</li>
          <li>· Every read and write is enforced by Firestore security rules—not hidden buttons.</li>
        </ul>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="mt-8 inline-flex items-center gap-2 h-11 px-6 bg-[#596B55] hover:bg-[#465543] text-white text-sm tracking-wide transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Return to Home</span>
        </button>
      </div>
    </div>
  );
}
