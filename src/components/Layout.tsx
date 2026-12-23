import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { BookOpen, Bookmark, ChevronDown, Globe, Lock, Menu, Search, ShieldCheck, X } from 'lucide-react';
import type { NavigateOptions, PageId, SiteSettings } from '../types';
import { CENTRAL_MESSAGE, JOURNALS, PATHWAYS } from '../data/content';
import { useReader } from '../context/ReaderContext';
import { LANGUAGE_OPTIONS } from '../utils/i18n';

interface LayoutProps {
  currentPage: PageId;
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
  onGetJournal: () => void;
  onOpenSearch?: () => void;
  onOpenPrivacy?: () => void;
  children: ReactNode;
  hasAudioBar?: boolean;
  siteSettings?: SiteSettings | null;
}

const PAGE_HREFS: Record<PageId, string> = {
  home: '/',
  'start-here': '/start-here',
  compass: '/reflection-compass',
  'seven-days': '/seven-days',
  shelf: '/my-quiet-shelf',
  blog: '/blog',
  listen: '/listen',
  watch: '/watch',
  journey: '/your-journey',
  support: '/find-support',
  resources: '/resources',
  about: '/about',
  contact: '/contact',
  privacy: '/privacy',
  terms: '/terms',
  disclaimer: '/disclaimer',
  'affiliate-disclosure': '/affiliate-disclosure',
  admin: '/admin',
  'not-found': '/',
};

function LotusEmblem() {
  return (
    <svg
      viewBox="0 0 64 44"
      className="w-11 h-8 sm:w-12 sm:h-9 shrink-0"
      aria-hidden="true"
    >
      <path d="M32 39C20 39 9 32 5 20C14 19 24 25 32 39Z" fill="#5F7249" />
      <path d="M32 39C44 39 55 32 59 20C50 19 40 25 32 39Z" fill="#5F7249" />
      <path d="M32 38C21 34 14 23 15 11C23 14 29 24 32 38Z" fill="#C69C44" />
      <path d="M32 38C43 34 50 23 49 11C41 14 35 24 32 38Z" fill="#C69C44" />
      <path d="M32 37C25 30 22 18 26 7C30 14 32 25 32 37Z" fill="#4B603A" />
      <path d="M32 37C39 30 42 18 38 7C34 14 32 25 32 37Z" fill="#4B603A" />
      <path d="M32 36C27 27 27 14 32 4C37 14 37 27 32 36Z" fill="#FBF7EE" />
      <path d="M32 33C28.5 25 28.5 16 32 8C35.5 16 35.5 25 32 33Z" fill="#C99F4A" />
      <path
        d="M32 39C26 39 20 38 15 35.5C21 36.2 26.5 36.8 32 36.8C37.5 36.8 43 36.2 49 35.5C44 38 38 39 32 39Z"
        fill="#C69C44"
      />
    </svg>
  );
}

export function Layout({
  currentPage,
  onNavigate,
  onGetJournal,
  onOpenSearch,
  onOpenPrivacy,
  children,
  hasAudioBar = false,
  siteSettings = null,
}: LayoutProps) {
  const { copy, bookmarks, prefs, setLanguage } = useReader();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'start' | 'journey' | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const startTriggerRef = useRef<HTMLButtonElement>(null);
  const journeyTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);

  const navItems: { id: PageId; label: string; hasDropdown?: 'start' | 'journey' }[] = [
    { id: 'home', label: copy.nav.home },
    { id: 'start-here', label: copy.nav.startHere, hasDropdown: 'start' },
    { id: 'blog', label: copy.nav.blog },
    { id: 'listen', label: copy.nav.listen },
    { id: 'watch', label: copy.nav.watch },
    { id: 'journey', label: copy.nav.journey, hasDropdown: 'journey' },
    { id: 'support', label: copy.nav.support },
    { id: 'resources', label: copy.nav.resources },
    { id: 'about', label: copy.nav.about },
    { id: 'contact', label: copy.nav.contact },
  ];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Lock background scroll while mobile drawer is open and move focus into it
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    mobileCloseRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openDropdown === 'start') startTriggerRef.current?.focus();
        if (openDropdown === 'journey') journeyTriggerRef.current?.focus();
        setOpenDropdown(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [openDropdown]);

  const navigate = (page: PageId, options?: NavigateOptions) => {
    setMobileOpen(false);
    setOpenDropdown(null);
    onNavigate(page, options);
  };

  const handleLinkClick = (
    e: ReactMouseEvent<HTMLAnchorElement>,
    page: PageId,
    options?: NavigateOptions
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigate(page, options);
  };

  const shelfLabel =
    bookmarks.length > 0 ? `${copy.nav.quietShelf} (${bookmarks.length})` : copy.nav.quietShelf;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7EE] text-[#4A423A]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-[#566B50] focus:text-white focus:px-4 focus:py-2 focus:text-sm rounded-full"
      >
        Skip to main content
      </a>

      {siteSettings?.announcementEnabled &&
        siteSettings.announcementText.trim() &&
        currentPage !== 'support' && (
          <div
            role="status"
            className="no-print bg-[#1F4020] text-[#FBF7EE] text-xs text-center px-4 py-2 leading-relaxed"
          >
            {siteSettings.announcementText}
          </div>
        )}

      {copy.languageNotice && currentPage !== 'support' && (
        <div
          role="note"
          className="no-print bg-[#F3EDE0] border-b border-[#C9AF7A]/50 text-[#2B2621] text-xs text-center px-4 py-2 leading-relaxed"
        >
          {copy.languageNotice}
        </div>
      )}

      <header className="sticky top-0 z-30 bg-[#FBF7EE]/98 backdrop-blur-sm border-b-2 border-[#C59B42]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 xl:px-8 h-[72px] sm:h-[78px] flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, 'home')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 group"
            aria-label="Vivina Reflections home"
          >
            <LotusEmblem />
            <span className="font-serif italic text-[27px] sm:text-[31px] leading-none tracking-[-0.01em] font-semibold">
              <span className="text-[#1F4020] group-hover:text-[#2E572F] transition-colors">
                Vivina
              </span>{' '}
              <span className="text-[#7D5D1E]">Reflections</span>
            </span>
          </a>

          <nav
            ref={navRef}
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-2.5 text-[14px] text-[#2B2621]"
          >
            {navItems.map((item) => {
              const active =
                currentPage === item.id ||
                (item.id === 'journey' &&
                  (currentPage === 'seven-days' || currentPage === 'shelf')) ||
                (item.id === 'start-here' && currentPage === 'compass');
              if (item.hasDropdown) {
                const isOpen = openDropdown === item.hasDropdown;
                const triggerRef =
                  item.hasDropdown === 'start' ? startTriggerRef : journeyTriggerRef;
                return (
                  <div key={item.id} className="relative">
                    <button
                      ref={triggerRef}
                      type="button"
                      onClick={() =>
                        setOpenDropdown(isOpen ? null : item.hasDropdown!)
                      }
                      aria-expanded={isOpen}
                      aria-haspopup="true"
                      className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#566B50] text-white font-medium'
                          : 'text-[#2B2621] hover:text-[#1E3E1F] hover:bg-[#EAE2D0]/60'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {isOpen && item.hasDropdown === 'start' && (
                      <div className="absolute left-0 mt-2.5 w-72 bg-[#FDFBF6] border border-[#C9AF7A]/70 rounded-xl py-2 shadow-lg z-50">
                        <a
                          href="/reflection-compass"
                          onClick={(e) => handleLinkClick(e, 'compass')}
                          className="block w-full text-left px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#1F4020] font-bold bg-[#F3EDE0]/70 hover:bg-[#EAE2D0]"
                        >
                          {copy.nav.compass}
                        </a>
                        <a
                          href="/start-here"
                          onClick={(e) => handleLinkClick(e, 'start-here')}
                          className="block w-full text-left px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#7D5D1E] font-bold hover:bg-[#F3EDE0]"
                        >
                          All 8 Pathways
                        </a>
                        <div className="my-1 border-t border-[#E6DDC9]" />
                        {PATHWAYS.map((p) => (
                          <a
                            key={p.id}
                            href={`/start-here?pathway=${encodeURIComponent(p.id)}`}
                            onClick={(e) =>
                              handleLinkClick(e, 'start-here', { pathwayId: p.id })
                            }
                            className="block w-full text-left px-4 py-2 text-sm text-[#362F2A] hover:bg-[#F3EDE0] hover:text-[#1F4020] transition-colors"
                          >
                            {p.title}
                          </a>
                        ))}
                      </div>
                    )}

                    {isOpen && item.hasDropdown === 'journey' && (
                      <div className="absolute left-0 mt-2.5 w-68 bg-[#FDFBF6] border border-[#C9AF7A]/70 rounded-xl py-2 shadow-lg z-50">
                        <a
                          href="/seven-days"
                          onClick={(e) => handleLinkClick(e, 'seven-days')}
                          className="block w-full text-left px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#1F4020] font-bold bg-[#F3EDE0]/70 hover:bg-[#EAE2D0]"
                        >
                          {copy.nav.sevenDays}
                        </a>
                        <a
                          href="/my-quiet-shelf"
                          onClick={(e) => handleLinkClick(e, 'shelf')}
                          className="block w-full text-left px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#7D5D1E] font-bold hover:bg-[#F3EDE0]"
                        >
                          {shelfLabel}
                        </a>
                        <a
                          href="/your-journey"
                          onClick={(e) => handleLinkClick(e, 'journey')}
                          className="block w-full text-left px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#7D5D1E] font-bold hover:bg-[#F3EDE0]"
                        >
                          Overview &amp; Worksheets
                        </a>
                        <div className="my-1 border-t border-[#E6DDC9]" />
                        {JOURNALS.map((j) => (
                          <a
                            key={j.id}
                            href="/your-journey"
                            onClick={(e) => handleLinkClick(e, 'journey')}
                            className="block w-full text-left px-4 py-2 text-sm text-[#362F2A] hover:bg-[#F3EDE0] hover:text-[#1F4020] transition-colors"
                          >
                            {j.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <a
                  key={item.id}
                  href={PAGE_HREFS[item.id]}
                  onClick={(e) => handleLinkClick(e, item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full transition-colors ${
                    active
                      ? 'bg-[#566B50] text-white font-medium px-4'
                      : 'text-[#2B2621] hover:text-[#1E3E1F] hover:bg-[#EAE2D0]/60'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label={copy.nav.search}
                title={copy.nav.search}
                className="w-10 h-10 rounded-full border border-[#C9AF7A]/70 bg-[#FAF6EE] hover:bg-white text-[#1F4020] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            {currentPage !== 'support' && (
              <button
                type="button"
                onClick={onGetJournal}
                className="hidden sm:inline-flex items-center gap-2 h-11 px-5 rounded-full bg-gradient-to-b from-[#9E7524] to-[#7D5A16] hover:from-[#8C671E] hover:to-[#6C4D12] text-white text-[14px] font-medium tracking-[0.01em] border border-[#E5C474]/55 shadow-[0_3px_10px_rgba(125,90,22,0.28)] whitespace-nowrap shrink-0 transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{copy.nav.getFreeJournal}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="xl:hidden w-10 h-10 flex items-center justify-center rounded-full text-[#1F4020] hover:bg-[#EAE2D0]/60 cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex" role="dialog" aria-modal="true" aria-label="Site navigation">
          <div
            className="fixed inset-0 bg-[#1F2D1B]/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="relative ml-auto w-full max-w-xs h-full bg-[#FBF7EE] border-l-2 border-[#C59B42] flex flex-col overflow-y-auto"
          >
            <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#E6DDC9]">
              <span className="font-serif italic text-2xl font-semibold">
                <span className="text-[#1F4020]">Vivina</span>{' '}
                <span className="text-[#7D5D1E]">Reflections</span>
              </span>
              <button
                ref={mobileCloseRef}
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="w-10 h-10 flex items-center justify-center text-[#1F4020] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 px-4 py-4 space-y-1">
              {navItems.map((item) => {
                const active = currentPage === item.id;
                return (
                  <a
                    key={item.id}
                    href={PAGE_HREFS[item.id]}
                    onClick={(e) => handleLinkClick(e, item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`block w-full text-left px-4 py-3 rounded-full text-[15px] transition-colors ${
                      active
                        ? 'bg-[#566B50] text-white font-medium'
                        : 'text-[#2B2621] hover:bg-[#EFE7D5]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}

              <div className="my-2 border-t border-[#E6DDC9]" />

              <a
                href="/reflection-compass"
                onClick={(e) => handleLinkClick(e, 'compass')}
                aria-current={currentPage === 'compass' ? 'page' : undefined}
                className={`block w-full text-left px-4 py-3 rounded-full text-[15px] transition-colors ${
                  currentPage === 'compass'
                    ? 'bg-[#566B50] text-white font-medium'
                    : 'text-[#1F4020] font-medium bg-[#EFE7D5]/60 hover:bg-[#EFE7D5]'
                }`}
              >
                {copy.nav.compass}
              </a>
              <a
                href="/seven-days"
                onClick={(e) => handleLinkClick(e, 'seven-days')}
                aria-current={currentPage === 'seven-days' ? 'page' : undefined}
                className={`block w-full text-left px-4 py-3 rounded-full text-[15px] transition-colors ${
                  currentPage === 'seven-days'
                    ? 'bg-[#566B50] text-white font-medium'
                    : 'text-[#2B2621] hover:bg-[#EFE7D5]'
                }`}
              >
                {copy.nav.sevenDays}
              </a>
              <a
                href="/my-quiet-shelf"
                onClick={(e) => handleLinkClick(e, 'shelf')}
                aria-current={currentPage === 'shelf' ? 'page' : undefined}
                className={`flex items-center justify-between w-full text-left px-4 py-3 rounded-full text-[15px] transition-colors ${
                  currentPage === 'shelf'
                    ? 'bg-[#566B50] text-white font-medium'
                    : 'text-[#2B2621] hover:bg-[#EFE7D5]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  <span>{shelfLabel}</span>
                </span>
              </a>

              <div className="pt-3 px-2 flex flex-wrap items-center gap-2">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={prefs.language === opt.value}
                    onClick={() => setLanguage(opt.value)}
                    className={`h-8 px-3 rounded-full text-xs font-medium border cursor-pointer ${
                      prefs.language === opt.value
                        ? 'bg-[#1F4020] text-white border-[#1F4020]'
                        : 'bg-white text-[#2B2621] border-[#C9AF7A]/70'
                    }`}
                  >
                    {opt.nativeLabel}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-5 border-t border-[#E6DDC9] space-y-3">
              {currentPage !== 'support' && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onGetJournal();
                  }}
                  className="w-full h-11 rounded-full bg-gradient-to-b from-[#9E7524] to-[#7D5A16] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>{copy.nav.getFreeJournal}</span>
                </button>
              )}
              {onOpenPrivacy && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenPrivacy();
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs text-[#2B2621] hover:text-[#1F4020] cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#566B50]" aria-hidden="true" />
                  <span>{copy.nav.privacy}</span>
                </button>
              )}
              <a
                href="/admin"
                onClick={(e) => handleLinkClick(e, 'admin')}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs text-[#4A423A]/85 hover:text-[#1F4020]"
              >
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Administrator Access</span>
              </a>
            </div>
          </nav>
        </div>
      )}

      <main id="main-content" className={`flex-1 ${hasAudioBar ? 'pb-24' : ''}`}>
        {children}
      </main>

      <footer className="bg-[#F3EDE0] border-t-2 border-[#C59B42]/70 mt-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-16">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2">
                <LotusEmblem />
                <p className="font-serif italic text-3xl font-semibold">
                  <span className="text-[#1F4020]">Vivina</span>{' '}
                  <span className="text-[#7D5D1E]">Reflections</span>
                </p>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#4A423A] max-w-sm">
                {siteSettings?.centralMessage?.trim() || CENTRAL_MESSAGE}
              </p>
              {currentPage !== 'support' && (
                <button
                  type="button"
                  onClick={onGetJournal}
                  className="mt-6 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-gradient-to-b from-[#9E7524] to-[#7D5A16] text-white text-xs font-medium tracking-wide shadow-sm cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.nav.getFreeJournal}</span>
                </button>
              )}
              <div className="mt-5 flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-[#566B50]" aria-hidden="true" />
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={prefs.language === opt.value}
                    onClick={() => setLanguage(opt.value)}
                    className={`h-7 px-3 rounded-full text-xs border cursor-pointer transition-colors ${
                      prefs.language === opt.value
                        ? 'bg-[#1F4020] text-white border-[#1F4020] font-medium'
                        : 'bg-[#FBF7EE] text-[#2B2621] border-[#C9AF7A]/70 hover:bg-white'
                    }`}
                  >
                    {opt.nativeLabel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-sans text-xs tracking-[0.14em] uppercase text-[#7D5D1E] font-bold mb-4">
                Read &amp; Reflect
              </h2>
              <ul className="space-y-2.5 text-sm">
                {(['home', 'start-here', 'blog', 'journey'] as PageId[]).map((id) => {
                  const found = navItems.find((p) => p.id === id)!;
                  return (
                    <li key={id}>
                      <a
                        href={PAGE_HREFS[id]}
                        onClick={(e) => handleLinkClick(e, id)}
                        className="text-[#4A423A] hover:text-[#1F4020] transition-colors"
                      >
                        {found.label}
                      </a>
                    </li>
                  );
                })}
                <li>
                  <a
                    href="/reflection-compass"
                    onClick={(e) => handleLinkClick(e, 'compass')}
                    className="text-[#4A423A] hover:text-[#1F4020] transition-colors"
                  >
                    {copy.nav.compass}
                  </a>
                </li>
                <li>
                  <a
                    href="/seven-days"
                    onClick={(e) => handleLinkClick(e, 'seven-days')}
                    className="text-[#4A423A] hover:text-[#1F4020] transition-colors"
                  >
                    {copy.nav.sevenDays}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs tracking-[0.14em] uppercase text-[#7D5D1E] font-bold mb-4">
                Listen &amp; Watch
              </h2>
              <ul className="space-y-2.5 text-sm">
                {(['listen', 'watch', 'resources', 'support'] as PageId[]).map((id) => {
                  const found = navItems.find((p) => p.id === id)!;
                  return (
                    <li key={id}>
                      <a
                        href={PAGE_HREFS[id]}
                        onClick={(e) => handleLinkClick(e, id)}
                        className="text-[#4A423A] hover:text-[#1F4020] transition-colors"
                      >
                        {found.label}
                      </a>
                    </li>
                  );
                })}
                <li>
                  <a
                    href="/my-quiet-shelf"
                    onClick={(e) => handleLinkClick(e, 'shelf')}
                    className="text-[#4A423A] hover:text-[#1F4020] transition-colors"
                  >
                    {shelfLabel}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs tracking-[0.14em] uppercase text-[#7D5D1E] font-bold mb-4">
                Connect
              </h2>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <a
                    href="/about"
                    onClick={(e) => handleLinkClick(e, 'about')}
                    className="text-[#4A423A] hover:text-[#1F4020] transition-colors"
                  >
                    {copy.nav.about}
                  </a>
                </li>
                <li>
                  <a
                    href="/contact"
                    onClick={(e) => handleLinkClick(e, 'contact')}
                    className="text-[#4A423A] hover:text-[#1F4020] transition-colors"
                  >
                    {copy.nav.contact}
                  </a>
                </li>
                {onOpenSearch && (
                  <li>
                    <button
                      type="button"
                      onClick={onOpenSearch}
                      className="inline-flex items-center gap-1.5 text-[#4A423A] hover:text-[#1F4020] transition-colors cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.nav.search}</span>
                    </button>
                  </li>
                )}
                {onOpenPrivacy && (
                  <li>
                    <button
                      type="button"
                      onClick={onOpenPrivacy}
                      className="inline-flex items-center gap-1.5 text-[#4A423A] hover:text-[#1F4020] transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.nav.privacy}</span>
                    </button>
                  </li>
                )}
                <li>
                  <a
                    href="/admin"
                    onClick={(e) => handleLinkClick(e, 'admin')}
                    className="inline-flex items-center gap-1.5 text-[#4A423A]/85 hover:text-[#1F4020] transition-colors"
                  >
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>Administrator</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-[#C9AF7A]/40 space-y-4 text-xs text-[#4A423A]/85">
            <nav aria-label="Legal and trust pages" className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <a
                href="/privacy"
                onClick={(e) => handleLinkClick(e, 'privacy')}
                className="text-[#4A423A] hover:text-[#1F4020] hover:underline transition-colors"
              >
                Privacy Policy &amp; Data Controls
              </a>
              <a
                href="/terms"
                onClick={(e) => handleLinkClick(e, 'terms')}
                className="text-[#4A423A] hover:text-[#1F4020] hover:underline transition-colors"
              >
                Terms of Use
              </a>
              <a
                href="/disclaimer"
                onClick={(e) => handleLinkClick(e, 'disclaimer')}
                className="text-[#4A423A] hover:text-[#1F4020] hover:underline transition-colors"
              >
                Non-Clinical Disclaimer
              </a>
              <a
                href="/affiliate-disclosure"
                onClick={(e) => handleLinkClick(e, 'affiliate-disclosure')}
                className="text-[#4A423A] hover:text-[#1F4020] hover:underline transition-colors"
              >
                Affiliate Disclosure
              </a>
            </nav>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p>© {new Date().getFullYear()} Vivina Reflections. All rights reserved.</p>
              <p className="max-w-xl sm:text-right">
                Vivina Reflections is not a medical, psychiatric, clinical counselling, or emergency service, and does not diagnose, treat, or cure mental health conditions.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
