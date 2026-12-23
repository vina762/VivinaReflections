import { useState } from 'react';
import { Download, Globe, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';
import { useReader } from '../context/ReaderContext';
import { LANGUAGE_OPTIONS } from '../utils/i18n';
import { DataRequestForm } from '../components/DataRequestForm';

interface PrivacyPageProps {
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function PrivacyPage({ onNavigate }: PrivacyPageProps) {
  const {
    prefs,
    bookmarks,
    sevenDays,
    setAllowLocalStorage,
    setLanguage,
    exportMyData,
    clearMyData,
  } = useReader();
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const noteCount = Object.values(sevenDays.notes).filter((n) => n.trim().length > 0).length;

  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-12">
      <header className="pb-10 border-b border-[#E6DDC9]">
        <p className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
          <ShieldCheck className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
          <span>Privacy Policy &amp; Data Controls</span>
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#1F4020]">
          Calm, minimal data collection. Clear visitor control.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.8] text-[#4A423A]">
          Vivina Reflections is built so you can read, listen, watch, use the Reflection Compass,
          and practise guided reflection without creating an account or handing over personal
          details. We do not collect sensitive reflections unnecessarily, and we do not sell or
          share your information with advertisers.
        </p>
        <p className="mt-3 text-xs text-[#6B6256]">Last updated: December 2026</p>
      </header>

      {/* Immediate device-local controls */}
      <section aria-labelledby="device-controls-heading" className="space-y-5">
        <div className="bg-[#F3EDE0] rounded-2xl border border-[#C9AF7A]/70 p-6 sm:p-8 space-y-5">
          <div>
            <h2 id="device-controls-heading" className="font-serif text-3xl text-[#1F4020]">
              Your device-local data controls
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4A423A]">
              My Quiet Shelf bookmarks, Seven Days of Reflection progress, private reflection notes,
              and language preferences stay strictly inside this browser. They are never sent to our
              servers and can be paused, exported, or erased immediately below.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-[#E6DDC9] p-4 sm:p-5">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.allowLocalStorage}
                onChange={(e) => {
                  setAllowLocalStorage(e.target.checked);
                  setNotice(
                    e.target.checked
                      ? 'Device-local saving is enabled for My Quiet Shelf and Seven Days.'
                      : 'Device-local saving is paused and previously stored browser items were cleared.'
                  );
                }}
                className="mt-1 h-4 w-4 accent-[#1F4020] shrink-0"
              />
              <span>
                <span className="block text-sm font-medium text-[#1F4020]">
                  Allow local saving on this device
                </span>
                <span className="block text-xs text-[#4A423A] mt-0.5 leading-relaxed">
                  Currently stored locally: {bookmarks.length} bookmark
                  {bookmarks.length === 1 ? '' : 's'}, {sevenDays.completedDays.length}/7 days
                  completed, and {noteCount} private browser note{noteCount === 1 ? '' : 's'}.
                  Turning this off clears them immediately.
                </span>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-[#7D5D1E] font-bold mr-1">
              <Globe className="w-3.5 h-3.5 text-[#566B50]" aria-hidden="true" />
              <span>Language:</span>
            </span>
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={prefs.language === opt.value}
                onClick={() => {
                  setLanguage(opt.value);
                  setNotice(
                    opt.value === 'sw'
                      ? 'Kiswahili interface labels selected. Editorial articles remain in English until Kiswahili editions are published.'
                      : 'English interface selected.'
                  );
                }}
                className={`h-9 px-4 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                  prefs.language === opt.value
                    ? 'bg-[#1F4020] text-white border-[#1F4020]'
                    : 'bg-white text-[#2B2621] border-[#C9AF7A]/70 hover:bg-[#FAF6EE]'
                }`}
              >
                {opt.nativeLabel}
              </button>
            ))}
          </div>

          <div className="pt-4 border-t border-[#C9AF7A]/40 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                exportMyData();
                setNotice('A JSON copy of your device-local shelf and notes was downloaded.');
              }}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full border border-[#C9AF7A]/80 bg-white text-xs font-medium text-[#1F4020] hover:bg-[#FAF6EE] cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export my device data (JSON)</span>
            </button>

            {confirmClear ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    clearMyData();
                    setConfirmClear(false);
                    setNotice('All locally stored bookmarks, progress, and notes were cleared.');
                  }}
                  className="h-10 px-4 rounded-full bg-[#8B3A2B] hover:bg-[#722E21] text-white text-xs font-medium cursor-pointer"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-10 px-4 rounded-full border border-[#C9AF7A]/80 bg-white text-xs text-[#2B2621] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-[#8B3A2B]/40 bg-white text-xs font-medium text-[#8B3A2B] hover:bg-[#FDF2F0] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Clear all device data</span>
              </button>
            )}
          </div>

          {notice && (
            <p
              role="status"
              className="text-xs text-[#1F4020] bg-[#EBF2E8] border border-[#566B50]/30 rounded-lg px-3.5 py-2.5"
            >
              {notice}
            </p>
          )}
        </div>
      </section>

      {/* Policy body */}
      <div className="space-y-10 text-[15px] leading-[1.85] text-[#4A423A]">
        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">1. What stays on your device</h2>
          <p>
            When you save articles, audio notes, videos, or worksheets to{' '}
            <strong>My Quiet Shelf</strong>, mark progress in <strong>Seven Days of Reflection</strong>,
            type personal reflections into the browser prompts, or choose between English and
            Kiswahili interface labels, that information is stored solely in your browser&apos;s{' '}
            <code className="text-xs bg-[#F3EDE0] px-1.5 py-0.5 rounded">localStorage</code>.
            Clearing your browser storage or clicking <em>Clear all device data</em> above removes
            it right away.
          </p>
          <p>
            We recommend not typing sensitive medical, legal, or identifying secrets on a shared or
            public computer, because anyone with access to the same browser profile can read locally
            saved notes.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">2. Information you choose to send us</h2>
          <p>
            Vivina Reflections only stores personal details in our private database when you
            actively submit one of two forms:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong>Newsletter subscription (A Letter from Vivina):</strong> your email address,
              optional first name, consent confirmation, and the signup location on the site. Used
              solely to send occasional reflections and updates you asked to receive.
            </li>
            <li>
              <strong>Private enquiry or data request form:</strong> your name, email address,
              subject, and message. Used strictly by authorised administrators to respond to your
              enquiry or process your unsubscribe/removal request.
            </li>
          </ul>
          <p>
            Please <strong>do not submit</strong> sensitive medical histories, psychiatric
            diagnoses, crisis disclosures, or deeply private personal reflections through our
            Contact or Privacy Request forms.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">3. How your records are protected</h2>
          <p className="flex items-start gap-2.5 bg-[#FBF7EE] border border-[#E6DDC9] rounded-xl p-4 text-sm">
            <Lock className="w-4 h-4 text-[#566B50] shrink-0 mt-1" aria-hidden="true" />
            <span>
              Enquiries and newsletter subscriber lists are write-only for public visitors and
              protected by server-side validation, rate limiting, spam filtering, and strict
              Firestore security rules. Public visitors can never list, read, modify, or delete
              other people&apos;s records. Only explicitly authorised administrators can view these
              records.
            </span>
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">4. No advertising trackers or selling data</h2>
          <p>
            We do not sell, rent, or trade visitor email addresses or enquiries. We do not run
            third-party advertising pixels, cross-site behavioural profiling, or commercial pop-ups.
            Where you choose to play an embedded YouTube video, we use YouTube&apos;s privacy-enhanced
            embed mode (<code className="text-xs bg-[#F3EDE0] px-1.5 py-0.5 rounded">youtube-nocookie.com</code>),
            which still interacts with YouTube once you load or play the video under YouTube&apos;s
            own policies.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">5. Your choices and retention</h2>
          <p>
            You may stop receiving newsletter emails, request a copy of information you submitted,
            or ask for your enquiry or subscriber record to be permanently deleted at any time using
            the form below. We retain enquiries and newsletter records only while they are needed to
            respond to you, honour your subscription, or maintain a record of your opt-out request.
          </p>
        </section>
      </div>

      {/* Private unsubscribe / data request form */}
      <section id="data-requests" aria-label="Newsletter and stored data requests">
        <DataRequestForm />
      </section>

      {/* Cross-links */}
      <nav
        aria-label="Related legal and trust pages"
        className="pt-8 border-t border-[#E6DDC9] flex flex-wrap gap-x-6 gap-y-2 text-sm"
      >
        <button
          type="button"
          onClick={() => onNavigate('terms')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Terms of Use
        </button>
        <button
          type="button"
          onClick={() => onNavigate('disclaimer')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Non-Clinical Disclaimer
        </button>
        <button
          type="button"
          onClick={() => onNavigate('affiliate-disclosure')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Affiliate Disclosure
        </button>
        <button
          type="button"
          onClick={() => onNavigate('support')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Find Support
        </button>
      </nav>
    </div>
  );
}
