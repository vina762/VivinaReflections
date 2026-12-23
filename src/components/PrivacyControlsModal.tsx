import { useEffect, useState } from 'react';
import { Download, Globe, ShieldCheck, Trash2, X } from 'lucide-react';
import { useReader } from '../context/ReaderContext';
import { LANGUAGE_OPTIONS } from '../utils/i18n';
import type { PageId } from '../types';

interface PrivacyControlsModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate?: (page: PageId) => void;
}

export function PrivacyControlsModal({ open, onClose, onNavigate }: PrivacyControlsModalProps) {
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

  useEffect(() => {
    if (!open) return;
    setConfirmClear(false);
    setNotice(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const noteCount = Object.values(sevenDays.notes).filter((n) => n.trim().length > 0).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1B]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy and language controls"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FBF7EE] rounded-2xl border border-[#C59B42]/70 shadow-xl p-6 sm:p-8 space-y-6 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6DDC9] pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#7D5D1E] font-bold">
              <ShieldCheck className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
              <span>Your Privacy &amp; Preferences</span>
            </p>
            <h2 className="mt-1 font-serif text-3xl text-[#1F4020]">Clear, local-first control.</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy controls"
            className="w-9 h-9 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center text-[#2B2621] hover:bg-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[#4A423A]">
          No account or registration is required to read, listen, watch, use the Reflection Compass,
          download worksheets, or keep bookmarks on this device. Vivina Reflections does not run
          advertising trackers or send your reflection notes to any server.
        </p>

        {/* Local Storage Toggle */}
        <div className="bg-white rounded-xl border border-[#E6DDC9] p-4 space-y-2">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.allowLocalStorage}
              onChange={(e) => {
                setAllowLocalStorage(e.target.checked);
                setNotice(
                  e.target.checked
                    ? 'Device-local saving is enabled for My Quiet Shelf and Seven Days.'
                    : 'Device-local saving is paused and previously stored shelf items were cleared.'
                );
              }}
              className="mt-1 accent-[#1F4020]"
            />
            <span>
              <span className="block text-sm font-medium text-[#1F4020]">
                Allow local saving on this device
              </span>
              <span className="block text-xs text-[#4A423A] mt-0.5 leading-relaxed">
                Stores only My Quiet Shelf bookmarks ({bookmarks.length}), Seven Days progress (
                {sevenDays.completedDays.length}/7 days), and private notes ({noteCount}) inside this
                browser. Turning this off clears them immediately.
              </span>
            </span>
          </label>
        </div>

        {/* Language Preference (English / Kiswahili foundation) */}
        <div className="space-y-2.5">
          <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold">
            <Globe className="w-3.5 h-3.5 text-[#566B50]" aria-hidden="true" />
            <span>Interface Language</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={prefs.language === opt.value}
                onClick={() => {
                  setLanguage(opt.value);
                  setNotice(
                    opt.value === 'sw'
                      ? 'Kiswahili interface labels selected. Full articles are currently in English.'
                      : 'English interface selected.'
                  );
                }}
                className={`h-9 px-4 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                  prefs.language === opt.value
                    ? 'bg-[#1F4020] text-white border-[#1F4020]'
                    : 'bg-white text-[#2B2621] border-[#C9AF7A]/70 hover:bg-[#F7F2E7]'
                }`}
              >
                {opt.nativeLabel}
              </button>
            ))}
          </div>
          {prefs.language === 'sw' && (
            <p className="text-xs text-[#4A423A] leading-relaxed">
              Basic navigation, shelf, and reflection controls are shown in Kiswahili. Editorial
              articles and guides remain in English until Kiswahili editions are published.
            </p>
          )}
        </div>

        {/* Export & Clear Actions */}
        <div className="pt-4 border-t border-[#E6DDC9] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              exportMyData();
              setNotice('A JSON copy of your device-local shelf and notes was downloaded.');
            }}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[#C9AF7A]/70 bg-white text-xs font-medium text-[#2B2621] hover:bg-[#F7F2E7] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export my device data</span>
          </button>

          {confirmClear ? (
            <span className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearMyData();
                  setConfirmClear(false);
                  setNotice('All locally stored bookmarks, progress, and notes were cleared.');
                }}
                className="h-9 px-3.5 rounded-full bg-[#8B3A2B] hover:bg-[#722E21] text-white text-xs font-medium cursor-pointer"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-9 px-3 rounded-full border border-[#C9AF7A]/70 text-xs text-[#2B2621] cursor-pointer"
              >
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#8B3A2B]/35 text-xs font-medium text-[#8B3A2B] hover:bg-[#FDF2F0] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear saved data</span>
            </button>
          )}
        </div>

        {notice && (
          <p role="status" className="text-xs text-[#1F4020] bg-[#EBF2E8] border border-[#566B50]/30 rounded-lg px-3 py-2">
            {notice}
          </p>
        )}

        {onNavigate && (
          <div className="pt-4 border-t border-[#E6DDC9] space-y-2">
            <p className="text-xs text-[#4A423A]">
              Need to unsubscribe from email letters or request deletion of a past enquiry?
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('privacy');
                }}
                className="font-medium text-[#1F4020] hover:underline cursor-pointer"
              >
                Privacy Policy &amp; Unsubscribe
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('terms');
                }}
                className="text-[#4A423A] hover:text-[#1F4020] hover:underline cursor-pointer"
              >
                Terms of Use
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('disclaimer');
                }}
                className="text-[#4A423A] hover:text-[#1F4020] hover:underline cursor-pointer"
              >
                Disclaimer
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('affiliate-disclosure');
                }}
                className="text-[#4A423A] hover:text-[#1F4020] hover:underline cursor-pointer"
              >
                Affiliate Disclosure
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
