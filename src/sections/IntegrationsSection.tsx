import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock3, Code2, Plus, Search, ShieldCheck } from 'lucide-react';
import {
  FUTURE_API_CONTRACT_SPEC,
  type CreateIntegrationInput,
} from '../contracts/kernelApi';
import { EmptyState, SectionHeader } from '../components/ui/FeedbackBlocks';
import { ModalDialog } from '../components/ui/ModalDialog';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  IntegrationContract,
  IntegrationProtocol,
  LanguageCode,
  RegisteredApplication,
} from '../types/kernel';

interface IntegrationsSectionProps {
  integrations: IntegrationContract[];
  applications: RegisteredApplication[];
  language: LanguageCode;
  t: TranslationDictionary;
  onRegisterIntegration: (
    input: CreateIntegrationInput
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
}

const PROTOCOLS: IntegrationProtocol[] = ['REST_CONTRACT', 'EVENT_BUS', 'WEBHOOK_SPEC'];

export const IntegrationsSection: React.FC<IntegrationsSectionProps> = ({
  integrations,
  applications,
  language,
  t,
  onRegisterIntegration,
}) => {
  const [search, setSearch] = useState('');
  const [appFilter, setAppFilter] = useState('all');
  const [inspected, setInspected] = useState<IntegrationContract | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [appId, setAppId] = useState(applications[0]?.id ?? '');
  const [protocol, setProtocol] = useState<IntegrationProtocol>('REST_CONTRACT');
  const [targetScope, setTargetScope] = useState('');
  const [endpointPattern, setEndpointPattern] = useState('');
  const [desc, setDesc] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const getAppCode = (id: string) =>
    applications.find((a) => a.id === id)?.code ?? id;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return integrations.filter((item) => {
      const matchesApp = appFilter === 'all' || item.appId === appFilter;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.targetScope.toLowerCase().includes(q) ||
        item.endpointPattern.toLowerCase().includes(q);
      return matchesApp && matchesQuery;
    });
  }, [integrations, appFilter, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const res = await onRegisterIntegration({
      name,
      appId,
      protocol,
      targetScope,
      endpointPattern,
      descriptionFr: desc,
      descriptionEn: desc,
      descriptionAr: desc,
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.errorMessage ?? 'Validation failed');
      return;
    }
    setName('');
    setTargetScope('');
    setEndpointPattern('');
    setDesc('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title={t.integrations.title}
        subtitle={t.integrations.subtitle}
        action={
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setModalOpen(true);
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#121212] transition-colors hover:bg-[#e1be4d] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{t.integrations.registerBtn}</span>
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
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
          <button
            type="button"
            onClick={() => setAppFilter('all')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              appFilter === 'all'
                ? 'bg-[#26262B] text-[#D4AF37]'
                : 'text-[#A6A29A] hover:text-[#F5F3EE]'
            }`}
          >
            {t.common.all}
          </button>
          {applications.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => setAppFilter(app.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                appFilter === app.id
                  ? 'bg-[#26262B] text-[#D4AF37]'
                  : 'text-[#A6A29A] hover:text-[#F5F3EE]'
              }`}
            >
              {app.code}
            </button>
          ))}
        </div>
      </div>

      {/* Integration Contracts Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title={t.common.emptyTitle}
          actionLabel={t.common.emptyAction}
          onReset={() => {
            setSearch('');
            setAppFilter('all');
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#2B2B31] bg-[#18181B]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-[#2B2B31] bg-[#151518] text-[#A6A29A]">
                  <th className="px-5 py-3 text-start font-medium">{t.integrations.scope}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.common.application}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.integrations.protocol}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.integrations.endpointPattern}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.common.status}</th>
                  <th className="px-5 py-3 text-end font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2B31]">
                {filtered.map((item) => {
                  const Icon =
                    item.status === 'verified'
                      ? ShieldCheck
                      : item.status === 'configured'
                      ? CheckCircle2
                      : Clock3;
                  const iconColor =
                    item.status === 'verified'
                      ? 'text-emerald-400'
                      : item.status === 'configured'
                      ? 'text-[#D4AF37]'
                      : 'text-[#A6A29A]';

                  return (
                    <tr key={item.id} className="transition-colors hover:bg-[#202024]">
                      <td className="px-5 py-3.5 align-top">
                        <div className="font-medium text-[#F5F3EE]">{item.name}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#D4AF37]">
                          {item.targetScope}
                        </div>
                        <p className="mt-1 max-w-md text-[11px] text-[#A6A29A]">
                          {item.description[language]}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap font-medium text-[#F5F3EE]">
                        {getAppCode(item.appId)}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap font-mono text-[#A6A29A]">
                        {item.protocol}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap font-mono text-[11px] text-[#F5F3EE]">
                        {item.endpointPattern}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 capitalize text-[#F5F3EE]">
                          <Icon className={`h-3.5 w-3.5 ${iconColor}`} aria-hidden="true" />
                          <span>{item.status}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3.5 align-top text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setInspected(item)}
                          className="inline-flex items-center gap-1.5 font-medium text-[#D4AF37] hover:underline"
                        >
                          <Code2 className="h-3.5 w-3.5" />
                          <span>{t.integrations.inspectContract}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Future Independent API Contract Registry */}
      <section className="rounded-lg border border-[#2B2B31] bg-[#18181B]">
        <div className="border-b border-[#2B2B31] px-5 py-4">
          <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
            {t.integrations.futureEndpointsTitle}
          </h2>
          <p className="mt-1 text-xs text-[#A6A29A]">
            {t.integrations.futureEndpointsSubtitle}
          </p>
        </div>
        <div className="divide-y divide-[#2B2B31]">
          {FUTURE_API_CONTRACT_SPEC.map((ep) => (
            <div
              key={ep.id}
              className="flex flex-col gap-2 px-5 py-3.5 text-xs md:flex-row md:items-center md:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <span className="font-semibold text-[#D4AF37]">{ep.method}</span>
                  <span className="text-[#F5F3EE]">{ep.path}</span>
                  <span className="text-[#52525B]" aria-hidden="true">·</span>
                  <span className="text-[#A6A29A]">{ep.scope}</span>
                </div>
                <p className="mt-1 text-[#A6A29A]">{ep.summary}</p>
              </div>
              <div className="shrink-0 font-mono text-[11px] text-[#A6A29A] md:text-end">
                {ep.isolationGuarantee}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Contract Preview Modal */}
      <ModalDialog
        open={Boolean(inspected)}
        onClose={() => setInspected(null)}
        title={t.integrations.contractPreviewTitle}
        subtitle={inspected ? `${inspected.name} · ${inspected.authMode}` : undefined}
        maxWidthClass="max-w-xl"
      >
        {inspected && (
          <div className="space-y-4 text-xs">
            <div className="text-[#A6A29A]">{t.common.noCredentialsNotice}</div>
            <pre className="overflow-x-auto rounded-md border border-[#2B2B31] bg-[#121212] p-4 font-mono text-[11px] leading-relaxed text-[#F5F3EE]">
              {inspected.payloadExample}
            </pre>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setInspected(null)}
                className="min-h-10 rounded-md border border-[#2B2B31] px-4 py-2 text-xs font-medium text-[#F5F3EE] hover:border-[#D4AF37]/60"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Create Contract Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.integrations.formTitle}
        subtitle={t.common.noCredentialsNotice}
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
              {t.applications.nameField}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ilmizy Certificate Spec"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#F5F3EE]">
                {t.common.application}
              </label>
              <select
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
              >
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F5F3EE]">
                {t.integrations.protocol}
              </label>
              <select
                value={protocol}
                onChange={(e) => setProtocol(e.target.value as IntegrationProtocol)}
                className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 font-mono text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
              >
                {PROTOCOLS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F5F3EE]">
              {t.integrations.scope}
            </label>
            <input
              type="text"
              required
              value={targetScope}
              onChange={(e) => setTargetScope(e.target.value.toLowerCase())}
              placeholder="ilmizy.certificates.issue"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 font-mono text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F5F3EE]">
              {t.integrations.endpointPattern}
            </label>
            <input
              type="text"
              required
              value={endpointPattern}
              onChange={(e) => setEndpointPattern(e.target.value)}
              placeholder="POST /api/v1/apps/ilmizy/contracts/certificates"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 font-mono text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F5F3EE]">
              {t.applications.descField}
            </label>
            <textarea
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#2B2B31] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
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
    </div>
  );
};
