import React, { useMemo, useState } from 'react';
import { Info, PauseCircle, Plus, Search, UserCheck } from 'lucide-react';
import type { CreateDemoUserInput } from '../contracts/kernelApi';
import { EmptyState, SectionHeader } from '../components/ui/FeedbackBlocks';
import { ModalDialog } from '../components/ui/ModalDialog';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  DemoUser,
  LanguageCode,
  RegisteredApplication,
  RoleDefinition,
} from '../types/kernel';

interface UsersSectionProps {
  users: DemoUser[];
  applications: RegisteredApplication[];
  roles: RoleDefinition[];
  language: LanguageCode;
  t: TranslationDictionary;
  onCreateDemoUser: (
    input: CreateDemoUserInput
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
}

export const UsersSection: React.FC<UsersSectionProps> = ({
  users,
  applications,
  roles,
  language,
  t,
  onCreateDemoUser,
}) => {
  const [search, setSearch] = useState('');
  const [appFilter, setAppFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [appId, setAppId] = useState(applications[0]?.id ?? 'CORE');
  const [roleId, setRoleId] = useState(roles[1]?.id ?? roles[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const getAppCode = (id: string) => {
    if (id === 'CORE') return t.common.core;
    return applications.find((a) => a.id === id)?.code ?? id;
  };

  const getRoleName = (id: string) =>
    roles.find((r) => r.id === id)?.name[language] ?? id;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesApp = appFilter === 'all' || u.appId === appFilter;
      const matchesQuery =
        !q ||
        u.displayName.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q) ||
        u.note.toLowerCase().includes(q);
      return matchesApp && matchesQuery;
    });
  }, [users, appFilter, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const res = await onCreateDemoUser({
      displayName,
      handle,
      appId,
      roleId,
      note,
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.errorMessage ?? 'Validation failed');
      return;
    }
    setDisplayName('');
    setHandle('');
    setNote('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.users.title}
        subtitle={t.users.subtitle}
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
            <span>{t.users.addBtn}</span>
          </button>
        }
      />

      {/* Explicit Demo Security Banner */}
      <div className="flex items-start gap-3 rounded-lg border border-[#2B2B31] bg-[#18181B] px-4 py-3 text-xs text-[#A6A29A]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
        <span>{t.users.warningBanner}</span>
      </div>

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

      {/* Users Table */}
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
                  <th className="px-5 py-3 text-start font-medium">{t.users.displayName}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.users.handle}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.common.application}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.users.role}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.users.note}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2B31]">
                {filtered.map((user) => {
                  const active = user.status === 'demo-active';
                  return (
                    <tr key={user.id} className="h-11 transition-colors hover:bg-[#202024]">
                      <td className="px-5 py-3 font-medium text-[#F5F3EE] whitespace-nowrap">
                        {user.displayName}
                      </td>
                      <td className="px-5 py-3 font-mono text-[#D4AF37] whitespace-nowrap">
                        {user.handle}
                      </td>
                      <td className="px-5 py-3 font-medium text-[#F5F3EE] whitespace-nowrap">
                        {getAppCode(user.appId)}
                      </td>
                      <td className="px-5 py-3 text-[#A6A29A] whitespace-nowrap">
                        {getRoleName(user.roleId)}
                      </td>
                      <td className="px-5 py-3 text-[#A6A29A]">{user.note}</td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[#F5F3EE]">
                          {active ? (
                            <UserCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                          ) : (
                            <PauseCircle className="h-3.5 w-3.5 text-[#A6A29A]" aria-hidden="true" />
                          )}
                          <span>{user.status}</span>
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

      {/* Add Demo User Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.users.formTitle}
        subtitle={t.users.warningBanner}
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
              {t.users.displayName}
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Salma Idrissi (Démo)"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F5F3EE]">
              {t.users.handle}
            </label>
            <input
              type="text"
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value.toLowerCase())}
              placeholder="demo.beautizy.guest"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 font-mono text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#A6A29A]">{t.users.handleHint}</p>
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
                {t.users.role}
              </label>
              <select
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name[language]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F5F3EE]">
              {t.users.note}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Profil fictif — démonstration locale"
              className="mt-1.5 min-h-10 w-full rounded-md border border-[#2B2B31] bg-[#121212] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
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
