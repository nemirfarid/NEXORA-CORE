import React, { useEffect, useState } from 'react';
import type { CoreRegistry, CoreRoleRecord } from '../contracts/kernelApi';
import type { TranslationDictionary } from '../i18n/translations';
import { kernelService } from '../services/kernelService';

interface Props {
  registry: CoreRegistry | null;
  registryError: string | null;
  t: TranslationDictionary;
}

export const CoreRolesSection: React.FC<Props> = ({ registry, registryError, t }) => {
  const [applicationSlug, setApplicationSlug] = useState('');
  const [roles, setRoles] = useState<CoreRoleRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!registry?.applications.some((app) => app.slug === applicationSlug)) {
      setApplicationSlug('');
      setRoles([]);
      setError(null);
    }
  }, [registry, applicationSlug]);

  useEffect(() => {
    let active = true;
    if (!applicationSlug) {
      setRoles([]);
      setError(null);
      setLoading(false);
      return () => { active = false; };
    }
    const load = kernelService.getCoreRoles;
    if (!load) {
      setError('NOT_IMPLEMENTED');
      setRoles([]);
      return () => { active = false; };
    }
    setLoading(true);
    setError(null);
    void load.call(kernelService, applicationSlug).then((result) => {
      if (!active) return;
      if (result.ok && result.data?.contract_version === 'nexora.core.roles.v1') {
        setRoles(result.data.roles);
        setError(null);
      } else {
        setRoles([]);
        setError(result.error?.code ?? 'SERVER_ERROR');
      }
    }).catch(() => {
      if (!active) return;
      setRoles([]);
      setError('NETWORK_ERROR');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [applicationSlug]);

  const message = (code: string) => code === 'PERMISSION_DENIED'
    ? t.roles.accessDenied
    : t.errors[code] ?? code;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#F5F3EE]">{t.roles.title}</h1>
        <p className="mt-1 text-sm text-[#A6A29A]">{t.roles.apiSubtitle}</p>
      </div>
      {registryError ? (
        <p role="alert" className="rounded-lg border border-amber-500/30 p-4 text-sm text-amber-300">{t.common.coreRegistryUnavailable}: {message(registryError)}</p>
      ) : !registry ? (
        <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.common.coreRegistryLoading}</p>
      ) : registry.applications.length === 0 ? (
        <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.roles.noApplications}</p>
      ) : (
        <>
          <label className="flex max-w-md flex-col gap-2 text-xs text-[#A6A29A]">
            {t.roles.selectApplication}
            <select value={applicationSlug} onChange={(event) => setApplicationSlug(event.target.value)}
              className="min-h-10 rounded-md border border-[#2B2B31] bg-[#18181B] px-3 py-2 text-sm text-[#F5F3EE]">
              <option value="">{t.roles.selectApplicationPlaceholder}</option>
              {registry.applications.map((app) => <option key={app.id} value={app.slug}>{app.name} ({app.slug})</option>)}
            </select>
          </label>
          {!applicationSlug ? (
            <p className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.roles.chooseApplication}</p>
          ) : loading ? (
            <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.roles.loading}</p>
          ) : error ? (
            <p role="alert" className="rounded-lg border border-amber-500/30 p-4 text-sm text-amber-300">{message(error)}</p>
          ) : roles.length === 0 ? (
            <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.roles.noRoles}</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {roles.map((role) => <article key={role.id} className="rounded-lg border border-[#2B2B31] bg-[#18181B] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-[#F5F3EE]">{role.code}</h2>
                  <span className="text-[11px] text-[#A6A29A]">{role.is_system ? t.roles.systemRole : t.roles.customRole}</span>
                </div>
                {role.description && <p className="mt-2 text-xs text-[#A6A29A]">{role.description}</p>}
                <h3 className="mt-4 text-xs font-semibold text-[#D4AF37]">{t.roles.permissionsList}</h3>
                {role.permissions.length ? (
                  <ul className="mt-2 flex flex-wrap gap-2">{role.permissions.map((permission) =>
                    <li key={permission} className="rounded border border-[#39332A] px-2 py-1 font-mono text-[11px] text-[#F5F3EE]">{permission}</li>
                  )}</ul>
                ) : <p className="mt-2 text-xs text-[#A6A29A]">—</p>}
              </article>)}
            </div>
          )}
        </>
      )}
    </div>
  );
};
