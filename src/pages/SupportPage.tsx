import { useMemo, useState } from 'react';
import { Phone, ShieldAlert } from 'lucide-react';
import { SUPPORT_CATEGORIES, SUPPORT_COUNTRIES, SUPPORT_TEMPLATES } from '../data/content';

export function SupportPage() {
  const [country, setCountry] = useState<string>('Kenya');
  const [category, setCategory] = useState<string>('All');

  // Public display strictly shows ONLY verified entries.
  // While records are awaiting verification, we display transparent empty-field template cards labeled "Unverified template".
  const verifiedEntries = useMemo(
    () =>
      SUPPORT_TEMPLATES.filter(
        (entry) =>
          entry.verified &&
          entry.country === country &&
          (category === 'All' || entry.category === category)
      ),
    [country, category]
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
        <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">Find Support</p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
          Verified support directory, starting with Kenya.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.75] text-[#554B43]">
          We only publish organisations, telephone numbers, and operating hours after direct
          verification by an administrator. No invented or unverified contact details appear here.
        </p>
      </header>

      {/* Prominent Emergency Disclaimer */}
      <section
        role="note"
        aria-label="Emergency disclaimer"
        className="my-10 bg-white border border-[#A68A5B]/60 p-6 sm:p-8 flex items-start gap-4"
      >
        <ShieldAlert className="w-6 h-6 text-[#876E44] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h2 className="font-serif text-2xl text-[#362F2A]">Emergency disclaimer</h2>
          <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#554B43]">
            Vivina Reflections is a reflective digital platform, not a crisis service, medical
            provider, or clinical counselling practice. If you or someone near you is in immediate
            danger or acute emotional distress, please contact your local emergency services, visit
            the nearest hospital, or reach out immediately to a trusted friend, family member, or
            qualified local professional.
          </p>
        </div>
      </section>

      {/* Filters */}
      <div className="py-6 border-y border-[#554B43]/12 flex flex-col sm:flex-row gap-4 sm:items-end">
        <div className="sm:w-56">
          <label htmlFor="support-country" className="block text-xs tracking-wide text-[#554B43] mb-1.5">
            Country
          </label>
          <select
            id="support-country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="w-full h-11 px-3.5 bg-white border border-[#554B43]/20 text-sm text-[#362F2A] focus:outline-none focus:border-[#596B55]"
          >
            {SUPPORT_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:w-72">
          <label htmlFor="support-category" className="block text-xs tracking-wide text-[#554B43] mb-1.5">
            Category
          </label>
          <select
            id="support-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-11 px-3.5 bg-white border border-[#554B43]/20 text-sm text-[#362F2A] focus:outline-none focus:border-[#596B55]"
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

      {/* Verified Records Section */}
      {verifiedEntries.length > 0 ? (
        <div className="mt-10 grid md:grid-cols-2 gap-6">
          {verifiedEntries.map((entry) => (
            <article key={entry.id} className="bg-white border border-[#554B43]/15 p-7">
              <p className="text-xs text-[#596B55] font-medium">
                Verified · {entry.country} · {entry.category}
              </p>
              <h3 className="mt-2 font-serif text-2xl text-[#362F2A]">{entry.organisation}</h3>
              {entry.telephone && (
                <a
                  href={`tel:${entry.telephone.replace(/[^+\d]/g, '')}`}
                  className="mt-3 inline-flex items-center gap-2 text-sm text-[#596B55] underline"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>{entry.telephone}</span>
                </a>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-12">
          <div className="max-w-2xl mb-8">
            <h2 className="font-serif text-3xl text-[#362F2A]">
              No verified {country} listings published yet.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#554B43]">
              Below are the empty editable record schemas prepared for the administrator dashboard.
              Once verified against official sources, telephone links will become clickable on
              mobile and entries will be published automatically.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="bg-[#FAF7F2] border border-[#554B43]/15 p-6 text-sm"
              >
                <p className="text-xs text-[#876E44]">
                  {tpl.country} · Pending verification
                </p>
                <h3 className="mt-2 font-serif text-2xl text-[#362F2A]">{tpl.category}</h3>
                <dl className="mt-5 space-y-2.5 divide-y divide-[#554B43]/10 text-xs">
                  <div className="flex justify-between gap-3 pt-2 first:pt-0">
                    <dt className="text-[#554B43]/80">Organisation</dt>
                    <dd className="text-[#362F2A]">Not yet verified</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#554B43]/80">Telephone</dt>
                    <dd className="text-[#362F2A]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#554B43]/80">WhatsApp</dt>
                    <dd className="text-[#362F2A]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#554B43]/80">Email</dt>
                    <dd className="text-[#362F2A]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#554B43]/80">Website</dt>
                    <dd className="text-[#362F2A]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#554B43]/80">Operating hours</dt>
                    <dd className="text-[#362F2A]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#554B43]/80">Eligibility</dt>
                    <dd className="text-[#362F2A]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#554B43]/80">Toll-free status</dt>
                    <dd className="text-[#362F2A]">—</dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-2">
                    <dt className="text-[#554B43]/80">Last verified</dt>
                    <dd className="text-[#362F2A]">Awaiting review</dd>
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
