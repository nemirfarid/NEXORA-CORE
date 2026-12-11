import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { CreateApplicationInput } from '../contracts/kernelApi';
import { EmptyState, SectionHeader } from '../components/ui/FeedbackBlocks';
import { ModalDialog } from '../components/ui/ModalDialog';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  AppStatus,
  LanguageCode,
  RegisteredApplication,
  RegisteredModule,
  IntegrationContract,
} from '../types/kernel';

interface ApplicationsSectionProps {
  applications: RegisteredApplication[];
  modules: RegisteredModule[];
  integrations: IntegrationContract[];
  language: LanguageCode;
  t: TranslationDictionary;
  registerModalOpen: boolean;
  onOpenRegisterModal: () => void;
  onCloseRegisterModal: () => void;
  inspectedApp: RegisteredApplication | null;
  onInspectApp: (app: RegisteredApplication | null) => void;
  onRegisterApp: (input: CreateApplicationInput) => Promise<{ ok: boolean; errorMessage?: string }>;
}

export const ApplicationsSection: React.FC<ApplicationsSectionProps> = ({
  applications,
  modules,
  integrations,
  language,
  t,
  registerModalOpen,
  onOpenRegisterModal,
  onCloseRegisterModal,
  inspectedApp,
  onInspectApp,
  onRegisterApp,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AppStatus>('all');

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [ownerUnit, setOwnerUnit] = useState('');
  const [descriptionText, setDescriptionText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
      const matchesQuery =
        !q ||
        app.code.toLowerCase().includes(q) ||
        app.name.toLowerCase().includes(q) ||
        app.id.toLowerCase().includes(q) ||
        app.namespace.toLowerCase().includes(q) ||
        app.domain.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [applications, search, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const res = await onRegisterApp({
      code,
      name,
      domain,
      ownerUnit,
      descriptionFr: descriptionText,
      descriptionEn: descriptionText,
      descriptionAr: descriptionText,
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.errorMessage ?? 'Validation failed');
      return;
    }
    setCode('');
    setName('');
    setDomain('');
    setOwnerUnit('');
    setDescriptionText('');
    onCloseRegisterModal();
  };

  const statusFilters: ('all' | AppStatus)[] = ['all', 'operational', 'isolated', 'staging'];

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.applications.title}
        subtitle={t.applications.subtitle}
        action={
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              onOpenRegisterModal();
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#121212] transition-colors hover:bg-[#e1be4d] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{t.applications.registerBtn}</span>
          </button>
        }
      />

      {/* Search & Status Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A6A29A]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#18181B] ps-9 pe-3 py-2 text-xs text-[#F5F3EE] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#2B2B31] bg-[#18181B] p-1">
          {statusFilters.map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#26262B] text-[#D4AF37]'
                    : 'text-[#A6A29A] hover:text-[#F5F3EE]'
                }`}
              >
                {st === 'all' ? t.common.all : st}
              </button>
            );
          })}
        </div>
      </div>

      {/* Applications Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title={t.common.emptyTitle}
          actionLabel={t.common.emptyAction}
          onReset={() => {
            setSearch('');
            setStatusFilter('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((app) => {
            const appModules = modules.filter((m) => m.appId === app.id).length;
            const appIntegrations = integrations.filter((i) => i.appId === app.id).length;

            return (
              <article
                key={app.id}
                className="flex flex-col justify-between rounded-lg border border-[#2B2B31] bg-[#18181B] p-6 transition-colors hover:border-[#3A3A44]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                        {app.code}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A6A29A]">
                        <span>{app.domain}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{app.status}</span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37] whitespace-nowrap shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{app.apiContractVersion}</span>
                    </span>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-[#A6A29A]">
                    {app.description[language]}
                  </p>

                  <dl className="mt-5 space-y-2.5 border-t border-[#2B2B31] pt-4 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[#A6A29A]">{t.applications.appIdLabel}</dt>
                      <dd className="font-mono text-[#F5F3EE] truncate">{app.id}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[#A6A29A]">{t.common.namespace}</dt>
                      <dd className="font-mono text-[#D4AF37] truncate">{app.namespace}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[#A6A29A]">{t.applications.crossAppLabel}</dt>
                      <dd className="inline-flex items-center gap-1.5 text-[#F5F3EE]">
                        <Lock className="h-3 w-3 text-[#D4AF37]" aria-hidden="true" />
                        <span>{t.roles.denied}</span>
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#2B2B31] pt-4 text-xs">
                  <div className="flex items-center gap-3 font-mono tabular-nums text-[#A6A29A]">
                    <span>
                      {appModules} {t.applications.modulesCountLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {appIntegrations} {t.applications.integrationsCountLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectApp(app)}
                    className="font-medium text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
                  >
                    {t.common.inspect}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Register Application Modal */}
      <ModalDialog
        open={registerModalOpen}
        onClose={onCloseRegisterModal}
        title={t.applications.formTitle}
        subtitle={t.applications.isolationNote}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200"
            >
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#F5F3EE]">
              {t.applications.codeField}
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="FINIZY"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 font-mono text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#A6A29A]">{t.applications.codeHint}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#F5F3EE]">
                {t.applications.nameField}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Finizy"
                className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F5F3EE]">
                {t.applications.domainField}
              </label>
              <input
                type="text"
                required
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="Finance & Trésorerie"
                className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F5F3EE]">
              {t.applications.ownerField}
            </label>
            <input
              type="text"
              required
              value={ownerUnit}
              onChange={(e) => setOwnerUnit(e.target.value)}
              placeholder="Division Finance (Demo)"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F5F3EE]">
              {t.applications.descField}
            </label>
            <textarea
              rows={3}
              value={descriptionText}
              onChange={(e) => setDescriptionText(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#2B2B31] pt-4">
            <button
              type="button"
              onClick={onCloseRegisterModal}
              className="min-h-10 rounded-md border border-[#2B2B31] px-4 py-2 text-xs font-medium text-[#A6A29A] hover:text-[#F5F3EE]"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-10 rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#121212] hover:bg-[#e1be4d] disabled:opacity-50"
            >
              {t.common.create}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Inspect Application Modal */}
      <ModalDialog
        open={Boolean(inspectedApp)}
        onClose={() => onInspectApp(null)}
        title={inspectedApp ? `${inspectedApp.code} — ${inspectedApp.name}` : ''}
        subtitle={inspectedApp?.namespace}
        maxWidthClass="max-w-xl"
      >
        {inspectedApp && (
          <div className="space-y-4 text-xs">
            <p className="leading-relaxed text-[#A6A29A]">
              {inspectedApp.description[language]}
            </p>

            <div className="rounded-md border border-[#2B2B31] bg-[#121212] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#A6A29A]">{t.applications.appIdLabel}</span>
                <span className="font-mono text-[#F5F3EE]">{inspectedApp.id}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#A6A29A]">{t.applications.ownerLabel}</span>
                <span className="text-[#F5F3EE]">{inspectedApp.ownerUnit}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#A6A29A]">{t.applications.isolationLabel}</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[#D4AF37]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{inspectedApp.isolationPolicy}</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#A6A29A]">{t.applications.crossAppLabel}</span>
                <span className="font-mono text-[#F5F3EE]">
                  crossAppReadAllowed: false
                </span>
              </div>
            </div>

            <div>
              <div className="mb-2 font-medium text-[#F5F3EE]">
                {t.applications.modulesCountLabel}
              </div>
              <div className="divide-y divide-[#2B2B31] rounded-md border border-[#2B2B31] bg-[#121212]">
                {modules.filter((m) => m.appId === inspectedApp.id).length === 0 ? (
                  <div className="px-3.5 py-3 text-[#A6A29A]">0</div>
                ) : (
                  modules
                    .filter((m) => m.appId === inspectedApp.id)
                    .map((mod) => (
                      <div
                        key={mod.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                      >
                        <span className="font-mono text-[#F5F3EE]">{mod.key}</span>
                        <span className="font-mono text-[#A6A29A]">v{mod.version}</span>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => onInspectApp(null)}
                className="min-h-10 rounded-md border border-[#2B2B31] px-4 py-2 text-xs font-medium text-[#F5F3EE] hover:border-[#D4AF37]/60"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
