import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock3, FileCode2, Plus, Search } from 'lucide-react';
import type { CreateModuleInput } from '../contracts/kernelApi';
import { EmptyState, SectionHeader } from '../components/ui/FeedbackBlocks';
import { ModalDialog } from '../components/ui/ModalDialog';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  LanguageCode,
  RegisteredApplication,
  RegisteredModule,
} from '../types/kernel';

interface ModulesSectionProps {
  modules: RegisteredModule[];
  applications: RegisteredApplication[];
  language: LanguageCode;
  t: TranslationDictionary;
  onRegisterModule: (input: CreateModuleInput) => Promise<{ ok: boolean; errorMessage?: string }>;
}

const CATEGORIES: RegisteredModule['category'][] = [
  'identity',
  'catalog',
  'scheduling',
  'messaging',
  'compliance',
  'ledger',
];

export const ModulesSection: React.FC<ModulesSectionProps> = ({
  modules,
  applications,
  language,
  t,
  onRegisterModule,
}) => {
  const [search, setSearch] = useState('');
  const [appFilter, setAppFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [key, setKey] = useState('');
  const [name, setName] = useState('');
  const [appId, setAppId] = useState(applications[0]?.id ?? 'CORE');
  const [version, setVersion] = useState('0.1.0');
  const [category, setCategory] = useState<RegisteredModule['category']>('catalog');
  const [desc, setDesc] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const getAppLabel = (id: string) => {
    if (id === 'CORE') return t.common.core;
    return applications.find((a) => a.id === id)?.code ?? id;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modules.filter((mod) => {
      const matchesApp = appFilter === 'all' || mod.appId === appFilter;
      const matchesQuery =
        !q ||
        mod.key.toLowerCase().includes(q) ||
        mod.name.toLowerCase().includes(q) ||
        mod.isolationBoundary.toLowerCase().includes(q);
      return matchesApp && matchesQuery;
    });
  }, [modules, appFilter, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const res = await onRegisterModule({
      key,
      name,
      appId,
      version,
      category,
      descriptionFr: desc,
      descriptionEn: desc,
      descriptionAr: desc,
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.errorMessage ?? 'Validation failed');
      return;
    }
    setKey('');
    setName('');
    setVersion('0.1.0');
    setDesc('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.modules.title}
        subtitle={t.modules.subtitle}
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
            <span>{t.modules.registerBtn}</span>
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
          <button
            type="button"
            onClick={() => setAppFilter('CORE')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              appFilter === 'CORE'
                ? 'bg-[#26262B] text-[#D4AF37]'
                : 'text-[#A6A29A] hover:text-[#F5F3EE]'
            }`}
          >
            {t.common.core}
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

      {/* Modules Table */}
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
                  <th className="px-5 py-3 text-start font-medium">{t.modules.moduleKey}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.common.application}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.modules.category}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.modules.version}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.modules.endpoint}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2B31]">
                {filtered.map((mod) => {
                  const StatusIcon =
                    mod.status === 'active'
                      ? CheckCircle2
                      : mod.status === 'ready'
                      ? FileCode2
                      : Clock3;
                  const statusTone =
                    mod.status === 'active'
                      ? 'text-emerald-400'
                      : mod.status === 'ready'
                      ? 'text-[#D4AF37]'
                      : 'text-[#A6A29A]';

                  return (
                    <tr key={mod.id} className="transition-colors hover:bg-[#202024]">
                      <td className="px-5 py-3.5 align-top">
                        <div className="font-medium text-[#F5F3EE]">{mod.name}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#D4AF37]">
                          {mod.key}
                        </div>
                        <p className="mt-1 max-w-md text-[11px] leading-relaxed text-[#A6A29A]">
                          {mod.description[language]}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap font-medium text-[#F5F3EE]">
                        {getAppLabel(mod.appId)}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap capitalize text-[#A6A29A]">
                        {mod.category}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap font-mono tabular-nums text-[#F5F3EE]">
                        {mod.version}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap font-mono text-[11px] text-[#A6A29A]">
                        {mod.contractEndpoint}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 capitalize text-[#F5F3EE]">
                          <StatusIcon className={`h-3.5 w-3.5 ${statusTone}`} aria-hidden="true" />
                          <span>{mod.status}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Register Module Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.modules.formTitle}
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
              {t.modules.moduleKey}
            </label>
            <input
              type="text"
              required
              value={key}
              onChange={(e) => setKey(e.target.value.toLowerCase())}
              placeholder="beautizy.loyalty.core"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 font-mono text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#A6A29A]">{t.modules.keyHint}</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F5F3EE]">
              {t.applications.nameField}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Loyalty Contract Adapter"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#F5F3EE]">
                {t.common.application}
              </label>
              <select
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="CORE">{t.common.core}</option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F5F3EE]">
                {t.modules.category}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RegisteredModule['category'])}
                className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F5F3EE]">
                {t.modules.version}
              </label>
              <input
                type="text"
                required
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="0.1.0"
                className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 font-mono text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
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
