import { useMemo, useState } from 'react';
import { ExternalLink, Mail, MessageCircle, Phone, ShieldAlert } from 'lucide-react';
import type { SupportEntry } from '../types';
import { SUPPORT_CATEGORIES, SUPPORT_COUNTRIES, SUPPORT_TEMPLATES } from '../data/content';
import { safeHttpsUrl, safeMailtoHref, safeTelHref, safeWhatsAppHref } from '../utils/url';

interface SupportPageProps {
  verifiedEntries?: SupportEntry[];
}

export function SupportPage({ verifiedEntries: liveVerified }: SupportPageProps) {
  const [country, setCountry] = useState<string>('Kenya');
  const [category, setCategory] = useState<string>('All');

  // Public display strictly shows ONLY verified entries from Firestore.
  const verifiedEntries = useMemo(
    () =>
      (liveVerified || []).filter(
        (entry) =>
          entry.verified === true &&
          entry.country === country &&
          (category === 'All' || entry.category === category)
      ),
    [liveVerified, country, category]
  );

  const pendingTemplates = useMemo(
    () =>
      SUPPORT_TEMPLATES.filter(
        (entry) =>
          !entry.verified &&
          entry.country === country &&
          (category === 'All' || entry.category === category)
      ),
    [country, category]
  );

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="max-w-3xl pb-10 border-b border-[#554B43]/15">
        <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
          Find Support
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#1F4020]">
          Verified support directory, starting with Kenya.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.75] text-[#4A423A]">
          We only publish organisations, telephone numbers, and operating hours after direct
          verification by an administrator. No invented or unverified contact details appear here.
        </p>
      </header>

      {/* Prominent Emergency Disclaimer */}
      <section
        role="note"
        aria-label="Emergency disclaimer"
        className="my-10 bg-white rounded-2xl border border-[#C59B42]/75 p-6 sm:p-8 flex items-start gap-4"
      >
        <ShieldAlert className="w-6 h-6 text-[#7D5D1E] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h2 className="font-serif text-2xl text-[#1F4020]">Emergency disclaimer</h2>
          <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#4A423A]">
            Vivina Reflections is a reflective digital platform, not a crisis service, medical
            provider, or clinical counselling practice. If you or someone near you is in immediate
            danger or acute emotional distress, please contact your local emergency services, visit
            the nearest hospital, or reach out immediately to a trusted friend, family member, or
            qualified local professional.
          </p>
        </div>
      </section>

      {/* Filters */}
      <div className="py-6 border-y border-[#C9AF7A]/40 flex flex-col sm:flex-row gap-4 sm:items-end">
        <div className="sm:w-56">
          <label htmlFor="support-country" className="block text-xs tracking-wide text-[#4A423A] mb-1.5">
            Country
          </label>
          <select
            id="support-country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] focus:outline-none focus:border-[#566B50]"
          >
            {SUPPORT_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:w-72">
          <label htmlFor="support-category" className="block text-xs tracking-wide text-[#4A423A] mb-1.5">
            Category
          </label>
          <select
            id="support-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] focus:outline-none focus:border-[#566B50]"
          >
            <option value="All">All categories</option>
            {SUPPORT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Verified Records Section — renders ALL 9 directory fields safely */}
      {verifiedEntries.length > 0 ? (
        <div className="mt-10 grid md:grid-cols-2 gap-6">
          {verifiedEntries.map((entry) => {
            const telHref = safeTelHref(entry.telephone);
            const waHref = safeWhatsAppHref(entry.whatsapp);
            const mailHref = safeMailtoHref(entry.email);
            const webHref = safeHttpsUrl(entry.website);

            return (
              <article
                key={entry.id}
                className="bg-white rounded-2xl border border-[#C9AF7A]/60 p-7"
              >
                <p className="text-xs text-[#566B50] font-bold">
                  Verified · {entry.country} · {entry.category}
                </p>
                <h3 className="mt-2 font-serif text-2xl text-[#1F4020]">{entry.organisation}</h3>

                <dl className="mt-5 space-y-3 divide-y divide-[#E6DDC9] text-sm">
                  {telHref && (
                    <div className="flex items-center justify-between gap-4 pt-2.5 first:pt-0">
                      <dt className="text-[#4A423A]/85">Telephone</dt>
                      <dd>
                        <a
                          href={telHref}
                          className="inline-flex items-center gap-1.5 text-[#1F4020] font-medium underline hover:text-[#566B50]"
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{entry.telephone}</span>
                        </a>
                      </dd>
                    </div>
                  )}

                  {waHref && (
                    <div className="flex items-center justify-between gap-4 pt-2.5">
                      <dt className="text-[#4A423A]/85">WhatsApp</dt>
                      <dd>
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#1F4020] font-medium underline hover:text-[#566B50]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{entry.whatsapp}</span>
                        </a>
                      </dd>
                    </div>
                  )}

                  {mailHref && (
                    <div className="flex items-center justify-between gap-4 pt-2.5">
                      <dt className="text-[#4A423A]/85">Email</dt>
                      <dd>
                        <a
                          href={mailHref}
                          className="inline-flex items-center gap-1.5 text-[#1F4020] underline hover:text-[#566B50] break-all"
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{entry.email}</span>
                        </a>
                      </dd>
                    </div>
                  )}

                  {webHref && (
                    <div className="flex items-center justify-between gap-4 pt-2.5">
                      <dt className="text-[#4A423A]/85">Website</dt>
                      <dd>
                        <a
                          href={webHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#1F4020] underline hover:text-[#566B50]"
                        >
                          <span>Visit official site</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </dd>
                    </div>
                  )}

                  <div className="flex justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85">Operating hours</dt>
                    <dd className="text-[#2B2621] text-right">{entry.operatingHours || 'Not listed'}</dd>
                  </div>

                  <div className="flex justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85">Eligibility</dt>
                    <dd className="text-[#2B2621] text-right">{entry.eligibility || 'Not listed'}</dd>
                  </div>

                  <div className="flex justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85">Toll-free status</dt>
                    <dd className="text-[#2B2621]">
                      {entry.tollFree === true ? 'Toll-free' : entry.tollFree === false ? 'Standard charges may apply' : 'Not confirmed'}
                    </dd>
                  </div>

                  <div className="flex justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85">Last verified</dt>
                    <dd className="text-[#2B2621] tabular-nums">{entry.lastVerifiedDate || '—'}</dd>
                  </div>
                </dl>

                {entry.notes && (
                  <p className="mt-4 pt-4 border-t border-[#E6DDC9] text-xs leading-relaxed text-[#4A423A]">
                    {entry.notes}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-12">
          <div className="max-w-2xl mb-8">
            <h2 className="font-serif text-3xl text-[#1F4020]">
              No verified {country} listings published yet.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#4A423A]">
              Below are the empty editable record schemas prepared for the administrator dashboard.
              Once verified against official sources, telephone links will become clickable on
              mobile and entries will be published automatically.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="bg-[#F7F2E7] rounded-2xl border border-[#C9AF7A]/60 p-6 text-sm"
              >
                <p className="text-xs text-[#7D5D1E] font-medium">
                  {tpl.country} · Pending verification
                </p>
                <h3 className="mt-2 font-serif text-2xl text-[#1F4020]">{tpl.category}</h3>
                <dl className="mt-5 space-y-2.5 divide-y divide-[#C9AF7A]/30 text-xs">
                  <div className="flex justify-between gap-3 pt-2 first:pt-0">
                    <dt className="text-[#4A423A]/85">Organisation</dt>
                    <dd className="text-[#2B2621]">Not yet verified</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#4A423A]/85">Telephone</dt>
                    <dd className="text-[#2B2621]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#4A423A]/85">WhatsApp</dt>
                    <dd className="text-[#2B2621]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#4A423A]/85">Email</dt>
                    <dd className="text-[#2B2621]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#4A423A]/85">Website</dt>
                    <dd className="text-[#2B2621]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#4A423A]/85">Operating hours</dt>
                    <dd className="text-[#2B2621]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#4A423A]/85">Eligibility</dt>
                    <dd className="text-[#2B2621]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#4A423A]/85">Toll-free status</dt>
                    <dd className="text-[#2B2621]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#4A423A]/85">Last verified</dt>
                    <dd className="text-[#2B2621]">Awaiting review</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
