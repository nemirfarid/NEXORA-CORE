import React, { useMemo, useState } from 'react';
import { AlertTriangle, Download, Info, Search, ShieldCheck } from 'lucide-react';
import { EmptyState, SectionHeader } from '../components/ui/FeedbackBlocks';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  AuditEvent,
  AuditSeverity,
  LanguageCode,
  RegisteredApplication,
} from '../types/kernel';

interface AuditSectionProps {
  events: AuditEvent[];
  applications: RegisteredApplication[];
  language: LanguageCode;
  t: TranslationDictionary;
}

export const AuditSection: React.FC<AuditSectionProps> = ({
  events,
  applications,
  language,
  t,
}) => {
  const [search, setSearch] = useState('');
  const [appFilter, setAppFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | AuditSeverity>('all');

  const getAppCode = (id: string) => {
    if (id === 'CORE') return t.common.core;
    return applications.find((a) => a.id === id)?.code ?? id;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const matchesApp = appFilter === 'all' || ev.appId === appFilter;
      const matchesSev = severityFilter === 'all' || ev.severity === severityFilter;
      const matchesQuery =
        !q ||
        ev.action.toLowerCase().includes(q) ||
        ev.actorLabel.toLowerCase().includes(q) ||
        ev.resource.toLowerCase().includes(q) ||
        ev.summary[language].toLowerCase().includes(q);
      return matchesApp && matchesSev && matchesQuery;
    });
  }, [events, appFilter, severityFilter, search, language]);

  const downloadCsv = () => {
    const header = ['id', 'timestamp', 'appId', 'actor', 'action', 'resource', 'severity', 'summary'];
    const rows = filtered.map((e) => [
      e.id,
      e.timestamp,
      e.appId,
      e.actorLabel,
      e.action,
      e.resource,
      e.severity,
      `"${e.summary[language].replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nexora-core-v0.1-audit-demo.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.audit.title}
        subtitle={t.audit.subtitle}
        action={
          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#2B2B31] bg-[#18181B] px-4 py-2 text-xs font-medium text-[#F5F3EE] transition-colors hover:border-[#D4AF37]/60 hover:text-[#D4AF37] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.common.exportCsv}</span>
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

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t.common.application}
            value={appFilter}
            onChange={(e) => setAppFilter(e.target.value)}
            className="min-h-10 rounded-md border border-[#2B2B31] bg-[#18181B] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
          >
            <option value="all">{t.common.all}</option>
            <option value="CORE">{t.common.core}</option>
            {applications.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code}
              </option>
            ))}
          </select>

          <select
            aria-label={t.audit.severity}
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'all' | AuditSeverity)}
            className="min-h-10 rounded-md border border-[#2B2B31] bg-[#18181B] px-3 py-2 text-xs text-[#F5F3EE] focus:border-[#D4AF37] focus:outline-none"
          >
            <option value="all">{t.audit.allSeverities}</option>
            <option value="info">info</option>
            <option value="notice">notice</option>
            <option value="warning">warning</option>
          </select>
        </div>
      </div>

      {/* Audit Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title={t.common.emptyTitle}
          actionLabel={t.common.emptyAction}
          onReset={() => {
            setSearch('');
            setAppFilter('all');
            setSeverityFilter('all');
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#2B2B31] bg-[#18181B]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-[#2B2B31] bg-[#151518] text-[#A6A29A]">
                  <th className="px-5 py-3 text-start font-medium">{t.audit.timestamp}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.common.application}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.audit.action}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.audit.actor}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.audit.severity}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.audit.summary}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2B31]">
                {filtered.map((ev) => {
                  const SevIcon =
                    ev.severity === 'warning'
                      ? AlertTriangle
                      : ev.severity === 'notice'
                      ? ShieldCheck
                      : Info;
                  const sevColor =
                    ev.severity === 'warning' ? 'text-amber-400' : 'text-[#D4AF37]';

                  return (
                    <tr key={ev.id} className="transition-colors hover:bg-[#202024]">
                      <td className="px-5 py-3.5 align-top whitespace-nowrap font-mono tabular-nums text-[#A6A29A]">
                        {ev.timestamp}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap font-medium text-[#F5F3EE]">
                        {getAppCode(ev.appId)}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap">
                        <div className="font-mono text-[#D4AF37]">{ev.action}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#71717A]">
                          {ev.resource}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap font-mono text-[#A6A29A]">
                        {ev.actorLabel}
                      </td>
                      <td className="px-5 py-3.5 align-top whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[#F5F3EE]">
                          <SevIcon className={`h-3.5 w-3.5 ${sevColor}`} aria-hidden="true" />
                          <span>{ev.severity}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3.5 align-top text-[#A6A29A]">
                        {ev.summary[language]}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
