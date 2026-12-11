import React, { useEffect, useState } from 'react';
import type { CoreRegistry, CoreUserRecord } from '../contracts/kernelApi';
import type { TranslationDictionary } from '../i18n/translations';
import { kernelService } from '../services/kernelService';

interface Props {
  registry: CoreRegistry | null;
  registryError: string | null;
  t: TranslationDictionary;
}

export const CoreUsersSection: React.FC<Props> = ({ registry, registryError, t }) => {
  const [applicationSlug, setApplicationSlug] = useState('');
  const [users, setUsers] = useState<CoreUserRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!registry?.applications.some((app) => app.slug === applicationSlug)) {
      setApplicationSlug('');
      setUsers([]);
      setError(null);
    }
  }, [registry, applicationSlug]);

  useEffect(() => {
    let active = true;
    if (!applicationSlug) {
      setUsers([]);
      setError(null);
      setLoading(false);
      return () => { active = false; };
    }
    const load = kernelService.getCoreUsers;
    if (!load) {
      setError('NOT_IMPLEMENTED');
      setUsers([]);
      return () => { active = false; };
    }
    setLoading(true);
    setError(null);
    void load.call(kernelService, applicationSlug).then((result) => {
      if (!active) return;
      if (result.ok && result.data?.contract_version === 'nexora.core.users.v1') {
        setUsers(result.data.users);
        setError(null);
      } else {
        setUsers([]);
        setError(result.error?.code ?? 'SERVER_ERROR');
      }
    }).catch(() => {
      if (!active) return;
      setUsers([]);
      setError('NETWORK_ERROR');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [applicationSlug]);

  const message = (code: string) => code === 'PERMISSION_DENIED'
    ? t.users.accessDenied
    : t.errors[code] ?? code;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#F5F3EE]">{t.users.title}</h1>
        <p className="mt-1 text-sm text-[#A6A29A]">{t.users.apiSubtitle}</p>
      </div>
      {registryError ? (
        <p role="alert" className="rounded-lg border border-amber-500/30 p-4 text-sm text-amber-300">{t.common.coreRegistryUnavailable}: {message(registryError)}</p>
      ) : !registry ? (
        <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.common.coreRegistryLoading}</p>
      ) : registry.applications.length === 0 ? (
        <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.users.noApplications}</p>
      ) : (
        <>
          <label className="flex max-w-md flex-col gap-2 text-xs text-[#A6A29A]">
            {t.users.selectApplication}
            <select value={applicationSlug} onChange={(event) => setApplicationSlug(event.target.value)}
              className="min-h-10 rounded-md border border-[#2B2B31] bg-[#18181B] px-3 py-2 text-sm text-[#F5F3EE]">
              <option value="">{t.users.selectApplicationPlaceholder}</option>
              {registry.applications.map((app) => <option key={app.id} value={app.slug}>{app.name} ({app.slug})</option>)}
            </select>
          </label>
          {!applicationSlug ? (
            <p className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.users.chooseApplication}</p>
          ) : loading ? (
            <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.users.loading}</p>
          ) : error ? (
            <p role="alert" className="rounded-lg border border-amber-500/30 p-4 text-sm text-amber-300">{message(error)}</p>
          ) : users.length === 0 ? (
            <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.users.noUsers}</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#2B2B31] bg-[#18181B]">
              <table className="w-full border-collapse text-start text-xs">
                <thead><tr className="border-b border-[#2B2B31] text-[#A6A29A]">
                  <th className="px-4 py-3 text-start">{t.users.subject}</th>
                  <th className="px-4 py-3 text-start">{t.users.identityStatus}</th>
                  <th className="px-4 py-3 text-start">{t.users.membershipStatus}</th>
                  <th className="px-4 py-3 text-start">{t.users.assignedRoles}</th>
                </tr></thead>
                <tbody className="divide-y divide-[#2B2B31]">
                  {users.map((user) => <tr key={user.membership_id} className="text-[#F5F3EE]">
                    <td className="px-4 py-3 font-mono">{user.subject}</td>
                    <td className="px-4 py-3">{user.identity_active ? t.common.active : t.common.inactive}</td>
                    <td className="px-4 py-3">{user.membership_active ? t.common.active : t.common.inactive}</td>
                    <td className="px-4 py-3">{user.role_codes.length ? user.role_codes.join(', ') : '—'}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};
