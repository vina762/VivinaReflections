import { useState, type FormEvent } from 'react';
import { Check, Lock } from 'lucide-react';
import { NewsletterForm } from '../components/NewsletterForm';
import { isValidEmail } from '../utils/url';
import { submitEnquiry } from '../firebase/contentService';
import { isQuotaError } from '../firebase/config';
import type { PageId } from '../types';

interface ContactPageProps {
  onNavigate?: (page: PageId) => void;
}

export function ContactPage({ onNavigate }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // Honeypot bot filter
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 2) {
      setError('Please enter a brief subject.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please share a brief message (at least 10 characters).');
      return;
    }
    if (!consent) {
      setError('Please agree to our privacy notice before submitting your enquiry.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitEnquiry({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        consent,
        website,
      });
      if (!result.ok) {
        setError(result.error || 'Could not send your enquiry right now. Please try again.');
        return;
      }
      setSuccess(
        result.message ||
          'Thank you — your enquiry has been saved securely for administrator review.'
      );
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setConsent(false);
      setWebsite('');
    } catch (err) {
      if (isQuotaError(err)) {
        setError('Daily database quota has been reached. Please try again tomorrow.');
      } else {
        setError('Unable to save your enquiry right now. Please try again shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="max-w-3xl pb-12 border-b border-[#554B43]/15">
        <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">Contact</p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
          Write to Vivina Reflections.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.75] text-[#554B43]">
          For general enquiries, editorial suggestions, or support directory corrections, please use
          the form below. If you need urgent emotional or crisis help, please visit Find Support or
          contact local emergency services instead.
        </p>
      </header>

      <div className="mt-12 grid lg:grid-cols-[1.25fr_0.95fr] gap-12 lg:gap-16 items-start">
        {/* Enquiry Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white border border-[#554B43]/15 p-7 sm:p-10 space-y-5"
        >
          <h2 className="font-serif text-3xl text-[#362F2A] mb-2">Send an enquiry</h2>

          {/* Hidden honeypot */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="contact-website">Leave this field empty</label>
            <input
              id="contact-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="contact-name" className="block text-xs tracking-wide text-[#554B43] mb-1.5">
                Name <span className="text-[#876E44]">*</span>
              </label>
              <input
                id="contact-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full h-11 px-4 bg-[#FAF7F2] border border-[#554B43]/20 text-sm text-[#362F2A] placeholder:text-[#554B43]/50 focus:outline-none focus:border-[#596B55]"
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs tracking-wide text-[#554B43] mb-1.5">
                Email address <span className="text-[#876E44]">*</span>
              </label>
              <input
                id="contact-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-4 bg-[#FAF7F2] border border-[#554B43]/20 text-sm text-[#362F2A] placeholder:text-[#554B43]/50 focus:outline-none focus:border-[#596B55]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-subject" className="block text-xs tracking-wide text-[#554B43] mb-1.5">
              Subject <span className="text-[#876E44]">*</span>
            </label>
            <input
              id="contact-subject"
              type="text"
              required
              maxLength={160}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="How can we help?"
              className="w-full h-11 px-4 bg-[#FAF7F2] border border-[#554B43]/20 text-sm text-[#362F2A] placeholder:text-[#554B43]/50 focus:outline-none focus:border-[#596B55]"
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs tracking-wide text-[#554B43] mb-1.5">
              Message <span className="text-[#876E44]">*</span>
            </label>
            <p className="text-xs text-[#6B6256] mb-2 leading-relaxed">
              Please do not include sensitive medical, psychiatric, or emergency crisis details in this form.
            </p>
            <textarea
              id="contact-message"
              required
              rows={6}
              maxLength={4000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message here..."
              className="w-full p-4 bg-[#FAF7F2] border border-[#554B43]/20 text-sm text-[#362F2A] placeholder:text-[#554B43]/50 focus:outline-none focus:border-[#596B55] resize-y"
            />
          </div>

          <label
            htmlFor="contact-consent"
            className="flex items-start gap-3 text-xs leading-relaxed text-[#554B43] cursor-pointer select-none"
          >
            <input
              id="contact-consent"
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#596B55] shrink-0"
            />
            <span>
              I understand that my enquiry is strictly private, validated securely, never displayed
              publicly, and will only be used by authorised administrators to respond to my message,
              as described in the{' '}
              {onNavigate ? (
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="underline text-[#1F4020] hover:text-[#7D5D1E] cursor-pointer"
                >
                  Privacy Policy
                </button>
              ) : (
                <a href="/privacy" className="underline text-[#1F4020] hover:text-[#7D5D1E]">
                  Privacy Policy
                </a>
              )}
              .
            </span>
          </label>

          {error && (
            <p role="alert" className="text-sm text-[#8B3A2B]">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="flex items-start gap-2 text-sm text-[#465543]">
              <Check className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{success}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-12 px-8 bg-[#596B55] hover:bg-[#465543] disabled:opacity-60 text-white text-sm tracking-wide transition-colors cursor-pointer"
          >
            {submitting ? 'Sending...' : 'Send Enquiry'}
          </button>
        </form>

        {/* Privacy Note + Newsletter */}
        <div className="space-y-8">
          <section className="bg-[#FAF7F2] border border-[#554B43]/15 p-7 sm:p-8">
            <div className="flex items-center gap-2 text-[#596B55] mb-3">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <h2 className="font-serif text-2xl text-[#362F2A]">Privacy &amp; confidentiality</h2>
            </div>
            <p className="text-sm leading-relaxed text-[#554B43]">
              Personal information submitted through enquiries or newsletter sign-ups is never
              publicly readable, sold, or shared in browser code. Rate limiting and bot filtering
              protect both forms automatically.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#554B43]/85">
              Enquiries are pre-checked for spam and rate limits, then stored in a write-only
              Firestore collection accessible strictly to verified, allowlisted administrators.
            </p>
            {onNavigate && (
              <div className="mt-4 pt-3 border-t border-[#554B43]/12 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="text-[#1F4020] hover:underline font-medium cursor-pointer"
                >
                  Unsubscribe or remove my data
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('disclaimer')}
                  className="text-[#554B43] hover:text-[#1F4020] hover:underline cursor-pointer"
                >
                  Non-Clinical Disclaimer
                </button>
              </div>
            )}
          </section>

          <section>
            <h2 className="font-serif text-2xl text-[#362F2A] mb-2">
              Subscribe to quiet letters
            </h2>
            <p className="text-sm text-[#554B43] mb-4 leading-relaxed">
              Receive occasional essays, audio notes, and free journal updates.
            </p>
            <NewsletterForm idPrefix="contact-newsletter" variant="card" />
          </section>
        </div>
      </div>
    </div>
  );
}
