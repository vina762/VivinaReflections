import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { SupportEntry } from '../types';
import { SUPPORT_CATEGORIES, SUPPORT_COUNTRIES, SUPPORT_TEMPLATES } from '../data/content';
import {
  formatTollFreeLabel,
  isPubliclyCurrentSupportEntry,
} from '../utils/supportVerification';
import { safeHttpsUrl, safeMailtoHref, safeTelHref, safeWhatsAppHref } from '../utils/url';

interface SupportPageProps {
  verifiedEntries?: SupportEntry[];
}

export function SupportPage({ verifiedEntries: liveVerified }: SupportPageProps) {
  const [country, setCountry] = useState<string>('Kenya');
  const [category, setCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Public display strictly shows ONLY verified, published, non-expired entries from Firestore.
  const currentEntries = useMemo(
    () => (liveVerified || []).filter((entry) => isPubliclyCurrentSupportEntry(entry)),
    [liveVerified]
  );

  const countryOptions = useMemo(() => {
    const set = new Set<string>([...SUPPORT_COUNTRIES]);
    currentEntries.forEach((entry) => {
      if (entry.country.trim()) set.add(entry.country.trim());
    });
    return Array.from(set);
  }, [currentEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return currentEntries.filter((entry) => {
      if (entry.country !== country) return false;
      if (category !== 'All' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.organisation.toLowerCase().includes(q) ||
        entry.serviceDescription.toLowerCase().includes(q) ||
        entry.languages.toLowerCase().includes(q) ||
        entry.eligibility.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q)
      );
    });
  }, [currentEntries, country, category, searchTerm]);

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
          Every listing is published only after direct verification, recorded source review, and an
          active next review date. Expired or unverified entries are hidden from public view
          automatically.
        </p>
        <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#566B50]">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            This directory never displays advertisements, sponsored listings, or commercial
            recommendations.
          </span>
        </p>
      </header>

      {/* Prominent, Accessible Emergency Guidance */}
      <section
        role="region"
        aria-labelledby="emergency-guidance-heading"
        className="my-10 bg-white rounded-2xl border-2 border-[#8B3A2B]/45 p-6 sm:p-8"
      >
        <div className="flex items-start gap-4">
          <ShieldAlert className="w-6 h-6 text-[#8B3A2B] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-3">
            <h2
              id="emergency-guidance-heading"
              className="font-serif text-2xl sm:text-[28px] text-[#1F4020]"
            >
              Immediate safety &amp; emergency guidance
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#2B2621]">
              Vivina Reflections is a reflective reading platform, not an emergency service, crisis
              hotline, or clinical counselling provider. If you or someone beside you is in immediate
              danger or unable to stay safe right now:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-[15px] leading-relaxed text-[#4A423A]">
              <li>Contact your country&apos;s official local emergency services immediately.</li>
              <li>Go to the nearest hospital, emergency department, or community health clinic.</li>
              <li>
                Reach out right away to a trusted friend, family member, neighbour, or qualified
                local professional and let them know you need support.
              </li>
            </ul>
            <p className="text-xs leading-relaxed text-[#4A423A]">
              We intentionally do not list emergency numbers here unless they have been directly
              verified against official government or provider sources and remain within their
              review window.
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section aria-label="Filter support directory" className="py-6 border-y border-[#C9AF7A]/40">
        <div className="flex flex-col md:flex-row gap-4 md:items-end">
          <div className="md:w-48">
            <label
              htmlFor="support-country"
              className="block text-xs tracking-wide text-[#4A423A] mb-1.5"
            >
              Country
            </label>
            <select
              id="support-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] focus:outline-none focus:border-[#566B50]"
            >
              {countryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:w-64">
            <label
              htmlFor="support-category"
              className="block text-xs tracking-wide text-[#4A423A] mb-1.5"
            >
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

          <div className="flex-1">
            <label
              htmlFor="support-search"
              className="block text-xs tracking-wide text-[#4A423A] mb-1.5"
            >
              Search by service, language, or eligibility
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#4A423A]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="support-search"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search verified listings..."
                className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] focus:outline-none focus:border-[#566B50]"
              />
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-[#4A423A]" role="status" aria-live="polite">
          Showing {filteredEntries.length} verified and current{' '}
          {filteredEntries.length === 1 ? 'listing' : 'listings'} for {country}
          {category !== 'All' ? ` in ${category}` : ''}.
        </p>
      </section>

      {/* Verified & Current Records — renders ALL 17 fields safely */}
      {filteredEntries.length > 0 ? (
        <div className="mt-10 grid lg:grid-cols-2 gap-6">
          {filteredEntries.map((entry) => {
            const telHref = safeTelHref(entry.telephone);
            const waHref = safeWhatsAppHref(entry.whatsapp);
            const mailHref = safeMailtoHref(entry.email);
            const webHref = safeHttpsUrl(entry.website);
            const sourceUrl = safeHttpsUrl(entry.verificationSource);

            return (
              <article
                key={entry.id}
                className="bg-white rounded-2xl border border-[#C9AF7A]/65 p-7 flex flex-col"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#1F4020] font-bold">
                    <CheckCircle2 className="w-4 h-4 text-[#566B50] shrink-0" aria-hidden="true" />
                    <span>Published · Verified &amp; current</span>
                  </p>
                  <p className="text-xs text-[#7D5D1E] font-medium">
                    {entry.country} · {entry.category}
                  </p>
                </div>

                <h3 className="mt-3 font-serif text-2xl sm:text-[26px] text-[#1F4020]">
                  {entry.organisation}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-[#2B2621]">
                  {entry.serviceDescription}
                </p>

                <dl className="mt-6 space-y-2.5 divide-y divide-[#E6DDC9] text-sm">
                  <div className="flex items-start justify-between gap-4 pt-2.5 first:pt-0">
                    <dt className="text-[#4A423A]/85 shrink-0">Country</dt>
                    <dd className="text-[#2B2621] text-right">{entry.country}</dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Category</dt>
                    <dd className="text-[#2B2621] text-right">{entry.category}</dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Telephone</dt>
                    <dd className="text-right">
                      {telHref ? (
                        <a
                          href={telHref}
                          className="inline-flex items-center gap-1.5 text-[#1F4020] font-medium underline hover:text-[#566B50]"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{entry.telephone}</span>
                        </a>
                      ) : (
                        <span className="text-[#4A423A]">Not listed</span>
                      )}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">WhatsApp</dt>
                    <dd className="text-right">
                      {waHref ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#1F4020] font-medium underline hover:text-[#566B50]"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{entry.whatsapp}</span>
                        </a>
                      ) : (
                        <span className="text-[#4A423A]">Not listed</span>
                      )}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Email</dt>
                    <dd className="text-right">
                      {mailHref ? (
                        <a
                          href={mailHref}
                          className="inline-flex items-center gap-1.5 text-[#1F4020] underline hover:text-[#566B50] break-all"
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{entry.email}</span>
                        </a>
                      ) : (
                        <span className="text-[#4A423A]">Not listed</span>
                      )}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Website</dt>
                    <dd className="text-right">
                      {webHref ? (
                        <a
                          href={webHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#1F4020] underline hover:text-[#566B50]"
                        >
                          <span>Visit official site</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-[#4A423A]">Not listed</span>
                      )}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Opening hours</dt>
                    <dd className="text-[#2B2621] text-right">
                      {entry.operatingHours || 'Not confirmed'}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Eligibility</dt>
                    <dd className="text-[#2B2621] text-right">
                      {entry.eligibility || 'Not confirmed'}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Languages</dt>
                    <dd className="text-[#2B2621] text-right">
                      {entry.languages || 'Not confirmed'}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Cost</dt>
                    <dd className="text-[#2B2621] text-right">
                      {entry.cost || 'Not confirmed'}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Toll-free status</dt>
                    <dd className="text-[#2B2621] text-right">
                      {formatTollFreeLabel(entry.tollFree)}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Source of verification</dt>
                    <dd className="text-[#2B2621] text-right break-words">
                      {sourceUrl ? (
                        <a
                          href={sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#1F4020] underline hover:text-[#566B50]"
                        >
                          <span>Official verification source</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        entry.verificationSource
                      )}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Date last verified</dt>
                    <dd className="text-[#2B2621] tabular-nums">{entry.lastVerifiedDate}</dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Next review date</dt>
                    <dd className="text-[#2B2621] tabular-nums">{entry.nextReviewDate}</dd>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2.5">
                    <dt className="text-[#4A423A]/85 shrink-0">Publication status</dt>
                    <dd className="text-[#1F4020] font-medium">Published (verified &amp; current)</dd>
                  </div>
                </dl>

                {entry.notes && (
                  <p className="mt-5 pt-4 border-t border-[#E6DDC9] text-xs leading-relaxed text-[#4A423A]">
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
              {searchTerm.trim()
                ? `No verified ${country} listings match "${searchTerm.trim()}".`
                : `No verified and current ${country} listings published yet.`}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#4A423A]">
              {searchTerm.trim()
                ? 'Try clearing your search term or selecting all categories.'
                : 'Below are empty record templates showing every field required before an organisation can be published. No organisations, contact numbers, or emergency lines are invented or displayed before direct verification.'}
            </p>
            {searchTerm.trim() && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCategory('All');
                }}
                className="mt-4 h-9 px-4 rounded-lg border border-[#C9AF7A]/70 text-xs font-medium text-[#1F4020] hover:bg-[#F7F2E7] cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          {!searchTerm.trim() && pendingTemplates.length > 0 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pendingTemplates.map((tpl) => (
                <article
                  key={tpl.id}
                  className="bg-[#F7F2E7] rounded-2xl border border-[#C9AF7A]/60 p-6 text-sm"
                >
                  <p className="text-xs text-[#7D5D1E] font-medium">
                    {tpl.country} · Draft · Pending verification
                  </p>
                  <h3 className="mt-2 font-serif text-2xl text-[#1F4020]">{tpl.category}</h3>
                  <dl className="mt-5 space-y-2 divide-y divide-[#C9AF7A]/30 text-xs">
                    {[
                      ['Organisation', 'Not yet verified'],
                      ['Country', tpl.country],
                      ['Category', tpl.category],
                      ['Service description', '—'],
                      ['Telephone', '—'],
                      ['WhatsApp', '—'],
                      ['Email', '—'],
                      ['Website', '—'],
                      ['Opening hours', '—'],
                      ['Eligibility', '—'],
                      ['Languages', '—'],
                      ['Cost', '—'],
                      ['Toll-free status', 'Not confirmed'],
                      ['Source of verification', '—'],
                      ['Date last verified', 'Awaiting review'],
                      ['Next review date', 'Awaiting schedule'],
                      ['Publication status', 'Draft (hidden from public)'],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-3 pt-2 first:pt-0">
                        <dt className="text-[#4A423A]/85 shrink-0">{label}</dt>
                        <dd className="text-[#2B2621] text-right">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Accessible Bottom Emergency Reminder — zero ads or commercial recommendations */}
      <aside
        aria-label="Emergency support reminder"
        className="mt-14 pt-8 border-t border-[#C9AF7A]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm text-[#4A423A]"
      >
        <p className="max-w-3xl leading-relaxed">
          <strong className="text-[#1F4020]">Need urgent help?</strong> Please contact local
          emergency services, visit the nearest hospital, or reach out to a trusted person around
          you. Always confirm opening hours and toll-free status directly with the provider if you
          are unsure.
        </p>
        <p className="text-xs text-[#566B50] font-medium shrink-0">
          Ad-free crisis support directory
        </p>
      </aside>
    </div>
  );
}
