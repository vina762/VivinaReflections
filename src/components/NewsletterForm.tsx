import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';

interface NewsletterFormProps {
  idPrefix: string;
  variant?: 'band' | 'card';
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

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!consent) {
      setError('Please confirm that you agree to receive quiet reflections by email.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          consent,
          website,
        }),
      });
      const data = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) {
        setError(data.error || 'Could not complete your sign-up right now. Please try again.');
        return;
      }
      setSuccess(
        data.message ||
          'Thank you — your subscription request has been received. You may unsubscribe at any time.'
      );
      setName('');
      setEmail('');
      setConsent(false);
      setWebsite('');
    } catch {
      setError('Unable to reach the server right now. Please try again shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  const wrapperClass =
    variant === 'card'
      ? 'bg-[#FAF6EE] border border-[#8E9B7F]/80 rounded-2xl p-6 sm:p-8 shadow-sm'
      : 'w-full';

  return (
    <form onSubmit={handleSubmit} noValidate className={wrapperClass}>
      {/* Hidden honeypot field */}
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
            className="w-full h-11 px-4 rounded-lg bg-white border border-[#C9BFA9] text-[#2B2621] placeholder:text-[#756C60] focus:outline-none focus:border-[#1F4020] focus:ring-1 focus:ring-[#1F4020] transition-colors text-sm"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-email`} className="block text-xs tracking-wide text-[#4A423A] mb-1.5">
            Email address <span className="text-[#9E782C]">*</span>
          </label>
          <input
            id={`${idPrefix}-email`}
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-11 px-4 rounded-lg bg-white border border-[#C9BFA9] text-[#2B2621] placeholder:text-[#756C60] focus:outline-none focus:border-[#1F4020] focus:ring-1 focus:ring-[#1F4020] transition-colors text-sm"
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
        className="mt-4 flex items-start gap-3 text-xs leading-relaxed text-[#554B43] cursor-pointer select-none"
      >
        <input
          id={`${idPrefix}-consent`}
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#596B55] shrink-0"
        />
        <span>
          I consent to receiving occasional reflections, journal updates, and audio releases from Vivina
          Reflections. Your email is never sold, shared, or made publicly visible.
        </span>
      </label>

      {error && (
        <p role="alert" className="mt-3 text-sm text-[#8B3A2B]">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="mt-3 flex items-start gap-2 text-sm text-[#465543]">
          <Check className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </p>
      )}
    </form>
  );
}
