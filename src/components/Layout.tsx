import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BookOpen, ChevronDown, Lock, Menu, X } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';
import { CENTRAL_MESSAGE, JOURNALS, PATHWAYS } from '../data/content';

interface LayoutProps {
  currentPage: PageId;
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
  onGetJournal: () => void;
  children: ReactNode;
  hasAudioBar?: boolean;
}

const ALL_PAGES: { id: PageId; label: string; hasDropdown?: 'start' | 'journey' }[] = [
  { id: 'home', label: 'Home' },
  { id: 'start-here', label: 'Start Here', hasDropdown: 'start' },
  { id: 'blog', label: 'The Blog' },
  { id: 'listen', label: 'Listen' },
  { id: 'watch', label: 'Watch' },
  { id: 'journey', label: 'Your Journey', hasDropdown: 'journey' },
  { id: 'support', label: 'Find Support' },
  { id: 'resources', label: 'Resources' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

function LotusEmblem() {
  return (
    <svg
      viewBox="0 0 64 44"
      className="w-11 h-8 sm:w-12 sm:h-9 shrink-0"
      aria-hidden="true"
    >
      {/* Outer wide olive leaves */}
      <path
        d="M32 39C20 39 9 32 5 20C14 19 24 25 32 39Z"
        fill="#5F7249"
      />
      <path
        d="M32 39C44 39 55 32 59 20C50 19 40 25 32 39Z"
        fill="#5F7249"
      />
      {/* Mid antique gold petals */}
      <path
        d="M32 38C21 34 14 23 15 11C23 14 29 24 32 38Z"
        fill="#C69C44"
      />
      <path
        d="M32 38C43 34 50 23 49 11C41 14 35 24 32 38Z"
        fill="#C69C44"
      />
      {/* Inner cream separators & olive petal rim */}
      <path
        d="M32 37C25 30 22 18 26 7C30 14 32 25 32 37Z"
        fill="#4B603A"
      />
      <path
        d="M32 37C39 30 42 18 38 7C34 14 32 25 32 37Z"
        fill="#4B603A"
      />
      {/* Center luminous gold bud */}
      <path
        d="M32 36C27 27 27 14 32 4C37 14 37 27 32 36Z"
        fill="#FBF7EE"
      />
      <path
        d="M32 33C28.5 25 28.5 16 32 8C35.5 16 35.5 25 32 33Z"
        fill="#C99F4A"
      />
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
  children,
  hasAudioBar = false,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'start' | 'journey' | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, []);

  const navigate = (page: PageId, options?: NavigateOptions) => {
    setMobileOpen(false);
    setOpenDropdown(null);
    onNavigate(page, options);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7EE] text-[#4A423A]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-[#566B50] focus:text-white focus:px-4 focus:py-2 focus:text-sm rounded-full"
      >
        Skip to main content
      </a>

      {/* Header matching attached reference pixel-for-pixel */}
      <header className="sticky top-0 z-30 bg-[#FBF7EE]/98 backdrop-blur-sm border-b-2 border-[#C59B42]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 xl:px-8 h-[72px] sm:h-[78px] flex items-center justify-between gap-4">
          {/* Brand Logo: Botanical lotus emblem + italic green/gold wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer group"
            aria-label="Vivina Reflections home"
          >
            <LotusEmblem />
            <span className="font-serif italic text-[27px] sm:text-[31px] leading-none tracking-[-0.01em] font-semibold">
              <span className="text-[#1F4020] group-hover:text-[#2E572F] transition-colors">
                Vivina
              </span>{' '}
              <span className="text-[#B98D3B]">Reflections</span>
            </span>
          </button>

          {/* Desktop Single-Row Navigation (all 10 items + dropdown chevrons) */}
          <nav
            ref={navRef}
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-3.5 text-[14px] text-[#2B2621]"
          >
            {ALL_PAGES.map((item) => {
              const active = currentPage === item.id;
              if (item.hasDropdown) {
                const isOpen = openDropdown === item.hasDropdown;
                return (
                  <div key={item.id} className="relative">
                    <button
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
                      <div
                        role="menu"
                        className="absolute left-0 mt-2.5 w-72 bg-[#FDFBF6] border border-[#C9AF7A]/70 rounded-xl py-2 shadow-lg z-50"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => navigate('start-here')}
                          className="w-full text-left px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#9E782C] hover:bg-[#F3EDE0] cursor-pointer"
                        >
                          All 8 Pathways
                        </button>
                        <div className="my-1 border-t border-[#E6DDC9]" />
                        {PATHWAYS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            role="menuitem"
                            onClick={() =>
                              navigate('start-here', { pathwayId: p.id })
                            }
                            className="w-full text-left px-4 py-2 text-sm text-[#362F2A] hover:bg-[#F3EDE0] hover:text-[#1F4020] cursor-pointer transition-colors"
                          >
                            {p.title}
                          </button>
                        ))}
                      </div>
                    )}

                    {isOpen && item.hasDropdown === 'journey' && (
                      <div
                        role="menu"
                        className="absolute left-0 mt-2.5 w-64 bg-[#FDFBF6] border border-[#C9AF7A]/70 rounded-xl py-2 shadow-lg z-50"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => navigate('journey')}
                          className="w-full text-left px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#9E782C] hover:bg-[#F3EDE0] cursor-pointer"
                        >
                          Overview
                        </button>
                        <div className="my-1 border-t border-[#E6DDC9]" />
                        {JOURNALS.map((j) => (
                          <button
                            key={j.id}
                            type="button"
                            role="menuitem"
                            onClick={() => navigate('journey')}
                            className="w-full text-left px-4 py-2 text-sm text-[#362F2A] hover:bg-[#F3EDE0] hover:text-[#1F4020] cursor-pointer transition-colors"
                          >
                            {j.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#566B50] text-white font-medium px-4'
                      : 'text-[#2B2621] hover:text-[#1E3E1F] hover:bg-[#EAE2D0]/60'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Action: Warm Gold Rounded Pill Button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGetJournal}
              className="hidden sm:inline-flex items-center gap-2 h-11 px-5 rounded-full bg-gradient-to-b from-[#CCA24D] to-[#AE8230] hover:from-[#BF9541] hover:to-[#9C7326] text-white text-[14px] font-medium tracking-[0.01em] border border-[#E5C474]/60 shadow-[0_3px_10px_rgba(158,120,44,0.28)] whitespace-nowrap shrink-0 transition-all cursor-pointer"
            >
              <BookOpen className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Get the Free Journal</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="xl:hidden w-10 h-10 flex items-center justify-center rounded-full text-[#1F4020] hover:bg-[#EAE2D0]/60 cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer listing all 10 pages */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex">
          <div
            className="fixed inset-0 bg-[#1F2D1B]/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <nav
            aria-label="Mobile navigation"
            className="relative ml-auto w-full max-w-xs h-full bg-[#FBF7EE] border-l-2 border-[#C59B42] flex flex-col overflow-y-auto"
          >
            <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#E6DDC9]">
              <span className="font-serif italic text-2xl font-semibold">
                <span className="text-[#1F4020]">Vivina</span>{' '}
                <span className="text-[#B98D3B]">Reflections</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="w-10 h-10 flex items-center justify-center text-[#1F4020] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 px-4 py-4 space-y-1">
              {ALL_PAGES.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full text-left px-4 py-3 rounded-full text-[15px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#566B50] text-white font-medium'
                        : 'text-[#2B2621] hover:bg-[#EFE7D5]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <div className="p-5 border-t border-[#E6DDC9] space-y-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onGetJournal();
                }}
                className="w-full h-11 rounded-full bg-gradient-to-b from-[#CCA24D] to-[#AE8230] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Get the Free Journal</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs text-[#4A423A]/80 hover:text-[#1F4020] cursor-pointer"
              >
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Administrator Access</span>
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main id="main-content" className={`flex-1 ${hasAudioBar ? 'pb-24' : ''}`}>
        {children}
      </main>

      {/* Editorial Footer */}
      <footer className="bg-[#F3EDE0] border-t-2 border-[#C59B42]/70 mt-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-16">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2">
                <LotusEmblem />
                <p className="font-serif italic text-3xl font-semibold">
                  <span className="text-[#1F4020]">Vivina</span>{' '}
                  <span className="text-[#B98D3B]">Reflections</span>
                </p>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#4A423A] max-w-sm">
                {CENTRAL_MESSAGE}
              </p>
              <button
                type="button"
                onClick={onGetJournal}
                className="mt-6 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-gradient-to-b from-[#CCA24D] to-[#AE8230] text-white text-xs font-medium tracking-wide shadow-sm cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Get the Free Journal</span>
              </button>
            </div>

            <div>
              <h2 className="font-sans text-xs tracking-[0.14em] uppercase text-[#9E782C] font-bold mb-4">
                Read &amp; Reflect
              </h2>
              <ul className="space-y-2.5 text-sm">
                {(['home', 'start-here', 'blog', 'journey'] as PageId[]).map((id) => {
                  const found = ALL_PAGES.find((p) => p.id === id)!;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => navigate(id)}
                        className="text-[#4A423A] hover:text-[#1F4020] transition-colors cursor-pointer"
                      >
                        {found.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs tracking-[0.14em] uppercase text-[#9E782C] font-bold mb-4">
                Listen &amp; Watch
              </h2>
              <ul className="space-y-2.5 text-sm">
                {(['listen', 'watch', 'resources', 'support'] as PageId[]).map((id) => {
                  const found = ALL_PAGES.find((p) => p.id === id)!;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => navigate(id)}
                        className="text-[#4A423A] hover:text-[#1F4020] transition-colors cursor-pointer"
                      >
                        {found.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs tracking-[0.14em] uppercase text-[#9E782C] font-bold mb-4">
                Connect
              </h2>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('about')}
                    className="text-[#4A423A] hover:text-[#1F4020] transition-colors cursor-pointer"
                  >
                    About
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('contact')}
                    className="text-[#4A423A] hover:text-[#1F4020] transition-colors cursor-pointer"
                  >
                    Contact
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('admin')}
                    className="inline-flex items-center gap-1.5 text-[#4A423A]/80 hover:text-[#1F4020] transition-colors cursor-pointer"
                  >
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>Administrator</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-[#C9AF7A]/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-[#4A423A]/85">
            <p>© {new Date().getFullYear()} Vivina Reflections. All rights reserved.</p>
            <p className="max-w-lg sm:text-right">
              Vivina Reflections offers reflective writing and encouragement—not emergency crisis or clinical medical services.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
