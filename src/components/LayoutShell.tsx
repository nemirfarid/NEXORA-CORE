import React, { useState } from 'react';
import {
  Boxes,
  Cable,
  LayoutGrid,
  Menu,
  Plus,
  Puzzle,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';
import type { LanguageCode, SectionId } from '../types/kernel';

interface LayoutShellProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onQuickRegisterApp: () => void;
  showDemoBanner: boolean;
  t: TranslationDictionary;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: SectionId; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', icon: LayoutGrid },
  { id: 'applications', icon: Boxes },
  { id: 'modules', icon: Puzzle },
  { id: 'integrations', icon: Cable },
  { id: 'users', icon: Users },
  { id: 'roles', icon: ShieldCheck },
  { id: 'audit', icon: ScrollText },
  { id: 'settings', icon: SlidersHorizontal },
];

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'fr', label: 'FR' },
  { code: 'ar', label: 'AR' },
  { code: 'en', label: 'EN' },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeSection,
  onSelectSection,
  language,
  onChangeLanguage,
  onQuickRegisterApp,
  showDemoBanner,
  t,
  children,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleNavClick = (section: SectionId) => {
    onSelectSection(section);
    setMobileDrawerOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#151518] text-[#F5F3EE]">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[#2B2B31] px-5">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-3 text-start focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="2"
                y="2"
                width="20"
                height="20"
                rx="4"
                stroke="#D4AF37"
                strokeWidth="1.5"
              />
              <path
                d="M7.5 16.5V7.5L16.5 16.5V7.5"
                stroke="#F5F3EE"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-display text-sm font-bold tracking-wider text-[#F5F3EE] whitespace-nowrap shrink-0">
              {t.brand.title}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label={t.common.close}
            className="flex h-10 w-10 items-center justify-center rounded-md text-[#A6A29A] hover:text-[#F5F3EE] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-4" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-10 w-full items-center gap-3 rounded-md px-3 py-2 text-start text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D4AF37] ${
                  isActive
                    ? 'bg-[#D4AF37]/14 text-[#D4AF37]'
                    : 'text-[#A6A29A] hover:bg-[#202024] hover:text-[#F5F3EE]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#D4AF37]' : 'text-[#A6A29A]'
                  }`}
                />
                <span className="truncate">{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#2B2B31] px-5 py-4">
        <div className="text-xs font-medium text-[#F5F3EE] tabular-nums">
          {t.brand.title} · {t.brand.version}
        </div>
        <div className="mt-1 text-xs text-[#A6A29A]">{t.brand.demoShort}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#121212] text-[#F5F3EE] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-e border-[#2B2B31] lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-e border-[#2B2B31] bg-[#151518] shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb on start, language segmented switch + 1 primary CTA on end */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#2B2B31] bg-[#121212]/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#2B2B31] bg-[#18181B] text-[#F5F3EE] hover:border-[#D4AF37]/50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-xs sm:text-sm">
              <span className="font-medium text-[#A6A29A] whitespace-nowrap shrink-0 hidden sm:inline">
                {t.brand.title}
              </span>
              <span className="text-[#52525B] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-[#F5F3EE] truncate">
                {t.nav[activeSection]}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {/* Segmented Language Control */}
            <div
              role="group"
              aria-label="Language"
              className="flex items-center rounded-md border border-[#2B2B31] bg-[#18181B] p-0.5"
            >
              {LANGUAGES.map(({ code, label }) => {
                const active = language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLanguage(code)}
                    aria-pressed={active}
                    className={`min-h-8 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D4AF37] ${
                      active
                        ? 'bg-[#D4AF37] text-[#121212]'
                        : 'text-[#A6A29A] hover:text-[#F5F3EE]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onQuickRegisterApp}
              className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#121212] transition-colors hover:bg-[#e1be4d] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F5F3EE]"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t.applications.registerBtn}</span>
            </button>
          </div>
        </header>

        {/* Explicit Prototype / Fictitious Data Notice */}
        {showDemoBanner && (
          <div className="border-b border-[#2B2B31] bg-[#18181B] px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 text-xs text-[#A6A29A]">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                <span className="truncate sm:whitespace-normal">{t.brand.demoBanner}</span>
              </div>
              <span className="hidden shrink-0 font-mono text-[11px] text-[#D4AF37] md:inline">
                {t.common.strictIsolationBadge}
              </span>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};
