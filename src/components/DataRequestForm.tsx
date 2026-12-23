import { useState, type FormEvent } from 'react';
import { Check, MailX, ShieldCheck } from 'lucide-react';
import { isValidEmail } from '../utils/url';
import { submitEnquiry } from '../firebase/contentService';
import { isQuotaError } from '../firebase/config';

type RequestType = 'unsubscribe' | 'delete' | 'access';

const REQUEST_OPTIONS: { value: RequestType; label: string; summary: string; subject: string }[] = [
  {
    value: 'unsubscribe',
    label: 'Unsubscribe from newsletter',
    summary: 'Remove my email address from A Letter from Vivina.',
    subject: '[Privacy/Subscription] Newsletter unsubscribe request',
  },
  {
    value: 'delete',
    label: 'Delete my stored record',
    summary: 'Remove my email address and any past enquiry records held privately.',
    subject: '[Privacy/Subscription] Data deletion request',
  },
  {
    value: 'access',
    label: 'Request a copy of my data',
    summary: 'Receive a summary of any personal details I previously submitted.',
    subject: '[Privacy/Subscription] Data copy request',
  },
];

export function DataRequestForm() {
  const [requestType, setRequestType] = useState<RequestType>('unsubscribe');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot bot filter
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedOption =
    REQUEST_OPTIONS.find((opt) => opt.value === requestType) || REQUEST_OPTIONS[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address so we can process your request.');
      return;
    }

    const safeName = name.trim().length >= 2 ? name.trim() : 'Visitor Request';
    const messageBody = [
      `Request type: ${selectedOption.label}`,
      `Email to update: ${email.trim()}`,
      note.trim() ? `Optional note: ${note.trim()}` : 'No additional note provided.',
    ].join('\n');

    setSubmitting(true);
    try {
      const result = await submitEnquiry({
        name: safeName,
        email: email.trim(),
        subject: selectedOption.subject,
        message: messageBody,
        consent: true,
        website,
      });
      if (!result.ok) {
        setError(result.error || 'Could not submit your request right now. Please try again.');
        return;
      }
      setSuccess(
        'Your private request has been recorded for administrator action. To protect privacy, newsletter and enquiry records are never looked up publicly.'
      );
      setEmail('');
      setName('');
      setNote('');
      setWebsite('');
    } catch (err) {
      if (isQuotaError(err)) {
        setError('Daily database quota has been reached. Please try again tomorrow.');
      } else {
        setError('Unable to submit your request right now. Please try again shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white rounded-2xl border border-[#C9AF7A]/60 p-6 sm:p-8 space-y-5 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-[#F3EDE0] flex items-center justify-center shrink-0">
          <MailX className="w-5 h-5 text-[#1F4020]" aria-hidden="true" />
        </div>
        <div>
          <h3 className="font-serif text-2xl sm:text-3xl text-[#1F4020]">
            Newsletter &amp; stored data requests
          </h3>
          <p className="mt-1 text-sm text-[#4A423A] leading-relaxed">
            Because subscriber emails and enquiries are strictly private and never searchable by the
            public, requests submitted here go directly to the administrator&apos;s private inbox
            so your record can be updated safely.
          </p>
        </div>
      </div>

      {/* Hidden honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="privacy-req-website">Leave this field empty</label>
        <input
          id="privacy-req-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <fieldset className="space-y-2.5">
        <legend className="text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold">
          What would you like to request?
        </legend>
        <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
          {REQUEST_OPTIONS.map((opt) => {
            const active = requestType === opt.value;
            return (
              <label
                key={opt.value}
                className={`block rounded-xl border p-3.5 cursor-pointer transition-colors ${
                  active
                    ? 'border-[#1F4020] bg-[#EBF2E8]/60'
                    : 'border-[#E6DDC9] bg-[#FBF7EE] hover:bg-[#F3EDE0]/70'
                }`}
              >
                <input
                  type="radio"
                  name="privacy-request-type"
                  value={opt.value}
                  checked={active}
                  onChange={() => setRequestType(opt.value)}
                  className="sr-only"
                />
                <span className="block text-sm font-medium text-[#1F4020]">{opt.label}</span>
                <span className="block mt-1 text-xs text-[#4A423A] leading-snug">
                  {opt.summary}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="privacy-req-email" className="block text-xs tracking-wide text-[#4A423A] mb-1.5">
            Email address <span className="text-[#7D5D1E]">*</span>
          </label>
          <input
            id="privacy-req-email"
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-11 px-4 rounded-lg bg-[#FBF7EE] border border-[#C9BFA9] text-sm text-[#2B2621] placeholder:text-[#6B6256] focus:outline-none focus:border-[#1F4020] focus:ring-1 focus:ring-[#1F4020]"
          />
        </div>
        <div>
          <label htmlFor="privacy-req-name" className="block text-xs tracking-wide text-[#4A423A] mb-1.5">
            First name (optional)
          </label>
          <input
            id="privacy-req-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Only if helpful"
            className="w-full h-11 px-4 rounded-lg bg-[#FBF7EE] border border-[#C9BFA9] text-sm text-[#2B2621] placeholder:text-[#6B6256] focus:outline-none focus:border-[#1F4020] focus:ring-1 focus:ring-[#1F4020]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="privacy-req-note" className="block text-xs tracking-wide text-[#4A423A] mb-1.5">
          Optional note (do not include sensitive personal or medical reflections)
        </label>
        <input
          id="privacy-req-note"
          type="text"
          maxLength={400}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="For example: please unsubscribe both newsletter updates and confirm."
          className="w-full h-11 px-4 rounded-lg bg-[#FBF7EE] border border-[#C9BFA9] text-sm text-[#2B2621] placeholder:text-[#6B6256] focus:outline-none focus:border-[#1F4020] focus:ring-1 focus:ring-[#1F4020]"
        />
      </div>

      <p className="flex items-start gap-2 text-xs text-[#4A423A] leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-[#566B50] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          This form is rate-limited, bot-protected, and writes strictly to our private
          administrator queue. No personal details are shown publicly.
        </span>
      </p>

      {error && (
        <p role="alert" className="text-sm text-[#8B3A2B]">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="flex items-start gap-2 text-sm text-[#1F4020] bg-[#EBF2E8] border border-[#566B50]/30 rounded-lg px-3.5 py-2.5">
          <Check className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="h-11 px-7 rounded-full bg-[#1F4020] hover:bg-[#173218] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
      >
        {submitting ? 'Submitting...' : 'Submit Private Request'}
      </button>
    </form>
  );
}
