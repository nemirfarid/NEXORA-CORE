import React, { useEffect, useState } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import type { CoreAuditEvent, CoreRegistry } from '../contracts/kernelApi';
import type { TranslationDictionary } from '../i18n/translations';
import type { LanguageCode } from '../types/kernel';
import { kernelService } from '../services/kernelService';

interface CoreAuditSectionProps {
  registry: CoreRegistry | null;
  registryError: string | null;
  language: LanguageCode;
  t: TranslationDictionary;
}

export const CoreAuditSection: React.FC<CoreAuditSectionProps> = ({
  registry, registryError, language, t,
}) => {
  const [applicationSlug, setApplicationSlug] = useState('');
  const [events, setEvents] = useState<CoreAuditEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!registry?.applications.length) {
      setApplicationSlug('');
      setEvents([]);
      setError(null);
      return;
    }
    if (!registry.applications.some((app) => app.slug === applicationSlug)) {
      setApplicationSlug('');
      setEvents([]);
    }
  }, [registry, applicationSlug]);

  useEffect(() => {
    let active = true;
    if (!applicationSlug) {
      setEvents([]);
      setError(null);
      setLoading(false);
      return () => { active = false; };
    }
    const load = kernelService.getCoreAuditEvents;
    if (!load) {
      setError('NOT_IMPLEMENTED');
      setEvents([]);
      return () => { active = false; };
    }
    setLoading(true);
    setError(null);
    void load.call(kernelService, applicationSlug, 50).then((result) => {
      if (!active) return;
      if (result.ok && result.data?.contract_version === 'nexora.core.audit.v1') {
        setEvents(result.data.events);
        setError(null);
      } else {
        setEvents([]);
        setError(result.error?.code ?? 'SERVER_ERROR');
      }
    }).catch(() => {
      if (!active) return;
      setEvents([]);
      setError('NETWORK_ERROR');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [applicationSlug]);

  const downloadCsv = () => {
    const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const rows = [
      ['id', 'occurred_at', 'action', 'resource_type', 'resource_id', 'outcome', 'actor_subject', 'request_id'],
      ...events.map((event) => [event.id, event.occurred_at ?? '', event.action, event.resource_type,
        event.resource_id ?? '', event.outcome, event.actor_subject, event.request_id ?? '']),
    ];
    const blob = new Blob([rows.map((row) => row.map(quote).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexora-core-audit-${applicationSlug}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const message = (code: string) => {
    if (code === 'PERMISSION_DENIED') return t.audit.accessDenied;
    return t.errors[code] ?? code;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#F5F3EE]">{t.audit.title}</h1>
        <p className="mt-1 text-sm text-[#A6A29A]">{t.audit.apiSubtitle}</p>
      </div>
      {registryError ? (
        <p role="alert" className="rounded-lg border border-amber-500/30 p-4 text-sm text-amber-300">{t.common.coreRegistryUnavailable}: {message(registryError)}</p>
      ) : !registry ? (
        <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.common.coreRegistryLoading}</p>
      ) : registry.applications.length === 0 ? (
        <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.audit.noApplications}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="flex min-w-64 flex-col gap-2 text-xs text-[#A6A29A]">
              {t.audit.selectApplication}
              <select value={applicationSlug} onChange={(event) => setApplicationSlug(event.target.value)}
                className="min-h-10 rounded-md border border-[#2B2B31] bg-[#18181B] px-3 py-2 text-sm text-[#F5F3EE]">
                <option value="">{t.audit.selectApplicationPlaceholder}</option>
                {registry.applications.map((app) => <option key={app.id} value={app.slug}>{app.name} ({app.slug})</option>)}
              </select>
            </label>
            <button type="button" disabled={!applicationSlug || loading || events.length === 0} onClick={downloadCsv}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#2B2B31] px-4 py-2 text-xs text-[#F5F3EE] disabled:opacity-40">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />{t.common.exportCsv}
            </button>
          </div>
          {!applicationSlug ? (
            <p className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.audit.chooseApplication}</p>
          ) : loading ? (
            <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.audit.loading}</p>
          ) : error ? (
            <p role="alert" className="rounded-lg border border-amber-500/30 p-4 text-sm text-amber-300">{message(error)}</p>
          ) : events.length === 0 ? (
            <p role="status" className="rounded-lg border border-[#2B2B31] p-4 text-sm text-[#A6A29A]">{t.audit.noEvents}</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#2B2B31] bg-[#18181B]">
              <table className="w-full border-collapse text-start text-xs">
                <thead><tr className="border-b border-[#2B2B31] text-[#A6A29A]">
                  <th className="px-4 py-3 text-start">{t.audit.timestamp}</th>
                  <th className="px-4 py-3 text-start">{t.audit.action}</th>
                  <th className="px-4 py-3 text-start">{t.audit.resource}</th>
                  <th className="px-4 py-3 text-start">{t.audit.outcome}</th>
                  <th className="px-4 py-3 text-start">{t.audit.actor}</th>
                  <th className="px-4 py-3 text-start">{t.audit.requestId}</th>
                </tr></thead>
                <tbody className="divide-y divide-[#2B2B31]">
                  {events.map((event) => <tr key={event.id} className="text-[#F5F3EE]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[#A6A29A]">{event.occurred_at ?? '—'}</td>
                    <td className="px-4 py-3 font-mono text-[#D4AF37]">{event.action}</td>
                    <td className="px-4 py-3">{event.resource_type}{event.resource_id ? ` · ${event.resource_id}` : ''}</td>
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" aria-hidden="true" />{event.outcome}</span></td>
                    <td className="px-4 py-3 font-mono text-[#A6A29A]">{event.actor_subject}</td>
                    <td className="px-4 py-3 font-mono text-[#A6A29A]">{event.request_id ?? '—'}</td>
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
