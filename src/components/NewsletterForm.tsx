import { useState, type FormEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { ArrowRight, Check, Mail } from 'lucide-react';
import { isValidEmail } from '../utils/url';
import { submitNewsletterSignup } from '../firebase/contentService';
import { isQuotaError } from '../firebase/config';

interface NewsletterFormProps {
  idPrefix: string;
  variant?: 'band' | 'card' | 'compact';
}

function goToPrivacy(e: ReactMouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  window.history.pushState({}, '', '/privacy');
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function NewsletterForm({ idPrefix, variant = 'band' }: NewsletterFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // Honeypot field for bot filtering
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!consent) {
      setError('Please tick the consent box to receive quiet reflections by email.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitNewsletterSignup({
        name: variant === 'compact' ? '' : name.trim(),
        email: email.trim(),
        consent,
        website,
        source: idPrefix,
      });
      if (!result.ok) {
        setError(result.error || 'Could not complete your sign-up right now. Please try again.');
        return;
      }
      setSuccess(
        result.message ||
          'Thank you — you have been added to our private letter list. You may unsubscribe at any time.'
      );
      setName('');
      setEmail('');
      setConsent(false);
      setWebsite('');
    } catch (err) {
      if (isQuotaError(err)) {
        setError('Daily database quota has been reached. Please try again tomorrow.');
      } else {
        setError('Unable to save your subscription right now. Please try again shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (variant === 'compact') {
    return (
      <div className="bg-[#FAF6EE]/95 backdrop-blur-sm rounded-2xl border border-[#7C8C6B]/85 p-6 sm:p-7 shadow-[0_10px_30px_rgba(43,38,33,0.12)] max-w-[440px] w-full ml-auto">
        <div className="flex items-center gap-2.5">
          <Mail className="w-5 h-5 text-[#1F4020] shrink-0" strokeWidth={2} aria-hidden="true" />
          <h3 className="font-serif text-[23px] font-bold text-[#1F4020] leading-tight">
            Join A Letter from Vivina
          </h3>
        </div>
        <p className="mt-2 text-[14px] leading-snug text-[#2B2621]">
          Get a thoughtful reflection, a practical tip and a question to inspire your journey.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-4">
          <div className="sr-only" aria-hidden="true">
            <label htmlFor={`${idPrefix}-website`}>Leave this field empty</label>
            <input
              id={`${idPrefix}-website`}
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor={`${idPrefix}-email`} className="sr-only">
              Your email address
            </label>
            <input
              id={`${idPrefix}-email`}
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 h-11 px-4 rounded-lg bg-white border border-[#C9BFA9] text-[14px] text-[#2B2621] placeholder:text-[#6B6256] focus:outline-none focus:border-[#1F4020] focus:ring-1 focus:ring-[#1F4020]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-5 rounded-lg bg-[#1F4020] hover:bg-[#173218] disabled:opacity-60 text-white text-[14px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>{submitting ? 'Sending...' : 'Subscribe'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <label
            htmlFor={`${idPrefix}-consent`}
            className="mt-3 flex items-start gap-2 text-xs leading-snug text-[#3F3831] cursor-pointer select-none"
          >
            <input
              id={`${idPrefix}-consent`}
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 accent-[#1F4020] shrink-0"
            />
            <span>
              I agree to receive occasional reflections by email. Never shared.{' '}
              <a
                href="/privacy"
                onClick={goToPrivacy}
                className="underline text-[#1F4020] hover:text-[#7D5D1E]"
              >
                Privacy &amp; unsubscribe
              </a>
              .
            </span>
          </label>

          {error && (
            <p role="alert" className="mt-2 text-xs text-[#8B3A2B]">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="mt-2 flex items-start gap-1.5 text-xs text-[#1F4020]">
              <Check className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{success}</span>
            </p>
          )}
        </form>
      </div>
    );
  }

  const wrapperClass =
    variant === 'card'
      ? 'bg-[#FAF6EE] border border-[#8E9B7F]/80 rounded-2xl p-6 sm:p-8 shadow-sm'
      : 'w-full';

  return (
    <form onSubmit={handleSubmit} noValidate className={wrapperClass}>
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`${idPrefix}-website`}>Leave this field empty</label>
        <input
          id={`${idPrefix}-website`}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className={`grid gap-4 ${variant === 'band' ? 'sm:grid-cols-2 lg:grid-cols-[1fr_1.3fr_auto]' : 'grid-cols-1'}`}>
        <div>
          <label htmlFor={`${idPrefix}-name`} className="block text-xs tracking-wide text-[#4A423A] mb-1.5">
            First name (optional)
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your first name"
            className="w-full h-11 px-4 rounded-lg bg-white border border-[#C9BFA9] text-[#2B2621] placeholder:text-[#6B6256] focus:outline-none focus:border-[#1F4020] focus:ring-1 focus:ring-[#1F4020] transition-colors text-sm"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-email`} className="block text-xs tracking-wide text-[#4A423A] mb-1.5">
            Email address <span className="text-[#7D5D1E]">*</span>
          </label>
          <input
            id={`${idPrefix}-email`}
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-11 px-4 rounded-lg bg-white border border-[#C9BFA9] text-[#2B2621] placeholder:text-[#6B6256] focus:outline-none focus:border-[#1F4020] focus:ring-1 focus:ring-[#1F4020] transition-colors text-sm"
          />
        </div>

        <div className={variant === 'band' ? 'sm:col-span-2 lg:col-span-1 flex items-end' : 'pt-1'}>
          <button
            type="submit"
            disabled={submitting}
            className={`${
              variant === 'band' ? 'w-full lg:w-auto' : 'w-full'
            } h-11 px-7 rounded-lg bg-[#1F4020] hover:bg-[#173218] disabled:opacity-60 text-white text-sm font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            {submitting ? 'Sending...' : 'Subscribe'}
          </button>
        </div>
      </div>

      <label
        htmlFor={`${idPrefix}-consent`}
        className="mt-4 flex items-start gap-3 text-xs leading-relaxed text-[#4A423A] cursor-pointer select-none"
      >
        <input
          id={`${idPrefix}-consent`}
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#1F4020] shrink-0"
        />
        <span>
          I consent to receiving occasional reflections, journal updates, and audio releases from Vivina
          Reflections. Your email is never sold, shared, or made publicly visible.{' '}
          <a
            href="/privacy"
            onClick={goToPrivacy}
            className="underline text-[#1F4020] hover:text-[#7D5D1E]"
          >
            Privacy &amp; unsubscribe
          </a>
          .
        </span>
      </label>

      {error && (
        <p role="alert" className="mt-3 text-sm text-[#8B3A2B]">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="mt-3 flex items-start gap-2 text-sm text-[#1F4020]">
          <Check className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </p>
      )}
    </form>
  );
}
