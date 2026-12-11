import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Globe,
  Lock,
  RotateCcw,
} from 'lucide-react';
import { SectionHeader } from '../components/ui/FeedbackBlocks';
import { getDirection, type TranslationDictionary } from '../i18n/translations';
import type { KernelSettings, KernelSnapshot, LanguageCode } from '../types/kernel';

interface SettingsSectionProps {
  snapshot: KernelSnapshot;
  language: LanguageCode;
  t: TranslationDictionary;
  onChangeLanguage: (lang: LanguageCode) => void;
  onUpdateSettings: (patch: Partial<KernelSettings>) => Promise<{ ok: boolean; errorMessage?: string }>;
  onResetDemoData: () => Promise<void>;
  onPreviewLoading: () => void;
  onSimulateError: () => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  snapshot,
  language,
  t,
  onChangeLanguage,
  onUpdateSettings,
  onResetDemoData,
  onPreviewLoading,
  onSimulateError,
}) => {
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState(false);

  const handleIsolationClick = async () => {
    setPolicyError(null);
    const res = await onUpdateSettings({ enforceStrictIsolation: false });
    if (!res.ok) {
      setPolicyError(res.errorMessage ?? t.errors.STRICT_ISOLATION_LOCKED_V01);
    }
  };

  const handleExportSnapshot = () => {
    const payload: KernelSnapshot = {
      ...snapshot,
      metadata: {
        ...snapshot.metadata,
        exportedAt: new Date().toISOString(),
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-core-v0.1.0-snapshot.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = async () => {
    await onResetDemoData();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 3500);
  };

  return (
    <div className="space-y-6">
      <SectionHeader title={t.settings.title} subtitle={t.settings.subtitle} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Language & RTL/LTR */}
        <section className="rounded-lg border border-[#2B2B31] bg-[#18181B] p-6">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                {t.settings.languageTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A6A29A]">
                {t.settings.languageDesc}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {(
              [
                { code: 'fr', label: 'Français (LTR)' },
                { code: 'ar', label: 'العربية (RTL)' },
                { code: 'en', label: 'English (LTR)' },
              ] as { code: LanguageCode; label: string }[]
            ).map((opt) => {
              const active = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onChangeLanguage(opt.code)}
                  className={`min-h-10 rounded-md border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                      : 'border-[#2B2B31] bg-[#121212] text-[#A6A29A] hover:text-[#F5F3EE]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-[#2B2B31] pt-3 text-xs text-[#A6A29A]">
            <span>{t.settings.directionLabel}: </span>
            <span className="font-mono uppercase text-[#F5F3EE]">
              {getDirection(language)}
            </span>
          </div>
        </section>

        {/* Strict Isolation Policy */}
        <section className="rounded-lg border border-[#2B2B31] bg-[#18181B] p-6">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                {t.settings.isolationTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A6A29A]">
                {t.settings.isolationDesc}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4 rounded-md border border-[#2B2B31] bg-[#121212] px-4 py-3">
            <span className="text-xs font-medium text-[#F5F3EE]">
              {t.settings.isolationToggleLabel}
            </span>
            <button
              type="button"
              onClick={handleIsolationClick}
              aria-pressed={true}
              className="rounded border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3 py-1 font-mono text-xs text-[#D4AF37] whitespace-nowrap shrink-0"
            >
              ON · v0.1
            </button>
          </div>

          <p className="mt-3 text-xs text-[#A6A29A]">{t.settings.isolationLockedHint}</p>

          {policyError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{policyError}</span>
            </div>
          )}
        </section>

        {/* Export Snapshot */}
        <section className="rounded-lg border border-[#2B2B31] bg-[#18181B] p-6">
          <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
            {t.settings.exportTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#A6A29A]">
            {t.settings.exportDesc}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportSnapshot}
              className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#121212] transition-colors hover:bg-[#e1be4d] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{t.common.exportJson}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  contractValidationMode:
                    snapshot.settings.contractValidationMode === 'strict'
                      ? 'advisory'
                      : 'strict',
                })
              }
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#2B2B31] bg-[#121212] px-4 py-2 text-xs font-medium text-[#F5F3EE] hover:border-[#D4AF37]/60 whitespace-nowrap"
            >
              <span>{t.settings.contractModeTitle}: </span>
              <span className="font-mono text-[#D4AF37]">
                {snapshot.settings.contractValidationMode}
              </span>
            </button>
          </div>
        </section>

        {/* Reset & Resilience Controls */}
        <section className="rounded-lg border border-[#2B2B31] bg-[#18181B] p-6">
          <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
            {t.settings.resetTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#A6A29A]">
            {t.settings.resetDesc}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#2B2B31] bg-[#121212] px-4 py-2 text-xs font-medium text-[#F5F3EE] hover:border-[#D4AF37]/60 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.settings.resetConfirm}</span>
            </button>

            <button
              type="button"
              onClick={onPreviewLoading}
              className="min-h-10 rounded-md border border-[#2B2B31] bg-[#121212] px-3.5 py-2 text-xs font-medium text-[#A6A29A] hover:text-[#F5F3EE] whitespace-nowrap"
            >
              {t.common.loadingPreview}
            </button>

            <button
              type="button"
              onClick={onSimulateError}
              className="min-h-10 rounded-md border border-[#2B2B31] bg-[#121212] px-3.5 py-2 text-xs font-medium text-[#A6A29A] hover:text-[#F5F3EE] whitespace-nowrap"
            >
              {t.common.simulateError}
            </button>
          </div>

          {resetNotice && (
            <div className="mt-3 flex items-center gap-2 text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.settings.resetSuccess}</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
