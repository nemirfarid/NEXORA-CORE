import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Info,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { SectionHeader } from '../components/ui/FeedbackBlocks';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  KernelSnapshot,
  LanguageCode,
  RegisteredApplication,
  SectionId,
} from '../types/kernel';

interface DashboardSectionProps {
  snapshot: KernelSnapshot;
  language: LanguageCode;
  t: TranslationDictionary;
  onNavigate: (section: SectionId) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onInspectApp: (app: RegisteredApplication) => void;
}

export const DashboardSection: React.FC<DashboardSectionProps> = ({
  snapshot,
  language,
  t,
  onNavigate,
  onAcknowledgeAlert,
  onInspectApp,
}) => {
  const activeAlertsCount = snapshot.alerts.filter((a) => !a.acknowledged).length;

  const kpis = [
    {
      label: t.dashboard.kpiApps,
      value: String(snapshot.applications.length).padStart(2, '0'),
      meta: t.dashboard.kpiAppsMeta,
      onClick: () => onNavigate('applications'),
    },
    {
      label: t.dashboard.kpiModules,
      value: String(snapshot.modules.length).padStart(2, '0'),
      meta: t.dashboard.kpiModulesMeta,
      onClick: () => onNavigate('modules'),
    },
    {
      label: t.dashboard.kpiIntegrations,
      value: String(snapshot.integrations.length).padStart(2, '0'),
      meta: t.dashboard.kpiIntegrationsMeta,
      onClick: () => onNavigate('integrations'),
    },
    {
      label: t.dashboard.kpiKernelHealth,
      value: t.dashboard.kpiKernelHealthValue,
      meta: t.dashboard.kpiKernelHealthMeta,
      accent: true,
      onClick: () => onNavigate('roles'),
    },
  ];

  const getAppCode = (appId: string) => {
    if (appId === 'CORE') return t.common.core;
    return snapshot.applications.find((a) => a.id === appId)?.code ?? appId;
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title={t.dashboard.title}
        subtitle={t.dashboard.subtitle}
        action={
          <button
            type="button"
            onClick={() => onNavigate('applications')}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#2B2B31] bg-[#18181B] px-4 py-2 text-xs font-medium text-[#F5F3EE] transition-colors hover:border-[#D4AF37]/60 hover:text-[#D4AF37] whitespace-nowrap shrink-0"
          >
            <span>{t.dashboard.registerAppCta}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        }
      />

      {/* 4-Column KPI Strip */}
      <section aria-label="Kernel metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className="group flex flex-col justify-between rounded-lg border border-[#2B2B31] bg-[#18181B] p-5 text-start transition-colors hover:border-[#D4AF37]/50 focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#A6A29A]">{kpi.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#52525B] transition-colors group-hover:text-[#D4AF37]" />
            </div>
            <div
              className={`mt-3 font-display text-2xl font-semibold tabular-nums ${
                kpi.accent ? 'text-[#D4AF37]' : 'text-[#F5F3EE]'
              }`}
            >
              {kpi.value}
            </div>
            <div className="mt-2 text-xs text-[#A6A29A]">{kpi.meta}</div>
          </button>
        ))}
      </section>

      {/* Application Isolation Matrix */}
      <section className="rounded-lg border border-[#2B2B31] bg-[#18181B]">
        <div className="flex flex-col gap-2 border-b border-[#2B2B31] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              {t.dashboard.isolationTitle}
            </h2>
            <p className="mt-1 text-xs text-[#A6A29A]">{t.dashboard.isolationSubtitle}</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37] shrink-0">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t.common.strictIsolationBadge}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-[#2B2B31] bg-[#151518] text-[#A6A29A]">
                <th className="px-5 py-3 text-start font-medium">{t.common.application}</th>
                <th className="px-5 py-3 text-start font-medium">{t.applications.appIdLabel}</th>
                <th className="px-5 py-3 text-start font-medium">{t.common.namespace}</th>
                <th className="px-5 py-3 text-end font-medium">{t.applications.modulesCountLabel}</th>
                <th className="px-5 py-3 text-end font-medium">{t.applications.integrationsCountLabel}</th>
                <th className="px-5 py-3 text-start font-medium">{t.applications.crossAppLabel}</th>
                <th className="px-5 py-3 text-end font-medium">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B2B31]">
              {snapshot.applications.map((app) => {
                const modCount = snapshot.modules.filter((m) => m.appId === app.id).length;
                const intCount = snapshot.integrations.filter((i) => i.appId === app.id).length;
                return (
                  <tr
                    key={app.id}
                    className="h-11 transition-colors hover:bg-[#202024]"
                  >
                    <td className="px-5 py-3 font-medium text-[#F5F3EE] whitespace-nowrap">
                      <span>{app.code}</span>
                      <span className="mx-2 text-[#52525B]" aria-hidden="true">·</span>
                      <span className="text-[#A6A29A] font-normal">{app.domain}</span>
                    </td>
                    <td className="px-5 py-3 font-mono text-[#D4AF37] whitespace-nowrap">
                      {app.id}
                    </td>
                    <td className="px-5 py-3 font-mono text-[#A6A29A] whitespace-nowrap">
                      {app.namespace}
                    </td>
                    <td className="px-5 py-3 text-end font-mono tabular-nums text-[#F5F3EE]">
                      {modCount}
                    </td>
                    <td className="px-5 py-3 text-end font-mono tabular-nums text-[#F5F3EE]">
                      {intCount}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-[#A6A29A]">
                        <Lock className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                        <span>{t.roles.denied}</span>
                      </span>
                    </td>
                    <td className="px-5 py-3 text-end whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectApp(app)}
                        className="text-xs font-medium text-[#D4AF37] hover:underline"
                      >
                        {t.common.inspect}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Activity + Mock Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <section className="rounded-lg border border-[#2B2B31] bg-[#18181B]">
          <div className="flex items-center justify-between gap-4 border-b border-[#2B2B31] px-5 py-4">
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              {t.dashboard.recentActivityTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="text-xs font-medium text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
            >
              {t.dashboard.viewAllAudit}
            </button>
          </div>
          <div className="divide-y divide-[#2B2B31]">
            {snapshot.auditLog.slice(0, 5).map((event) => (
              <div key={event.id} className="px-5 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-medium text-[#F5F3EE]">
                    <span className="font-mono text-[#D4AF37]">{event.action}</span>
                    <span className="text-[#52525B]" aria-hidden="true">·</span>
                    <span>{getAppCode(event.appId)}</span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[#A6A29A]">
                    {event.timestamp}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A6A29A]">
                  {event.summary[language]}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* System Alerts */}
        <section className="rounded-lg border border-[#2B2B31] bg-[#18181B]">
          <div className="flex items-center justify-between gap-4 border-b border-[#2B2B31] px-5 py-4">
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              {t.dashboard.alertsTitle}
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#A6A29A]">
              {activeAlertsCount} / {snapshot.alerts.length}
            </span>
          </div>
          <div className="divide-y divide-[#2B2B31]">
            {snapshot.alerts.map((alert) => {
              const Icon =
                alert.severity === 'warning'
                  ? AlertTriangle
                  : alert.severity === 'notice'
                  ? ShieldCheck
                  : Info;
              const iconColor =
                alert.severity === 'warning' ? 'text-amber-400' : 'text-[#D4AF37]';

              return (
                <div
                  key={alert.id}
                  className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between ${
                    alert.acknowledged ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-[#F5F3EE]">
                          {alert.title[language]}
                        </span>
                        <span className="text-[#52525B]" aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] text-[#A6A29A]">
                          {getAppCode(alert.appId)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#A6A29A]">
                        {alert.detail[language]}
                      </p>
                      <div className="mt-1.5 font-mono text-[11px] tabular-nums text-[#71717A]">
                        {alert.timestamp}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    {alert.acknowledged ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#A6A29A] whitespace-nowrap">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        <span>{t.dashboard.acknowledged}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeAlert(alert.id)}
                        className="min-h-8 rounded border border-[#2B2B31] bg-[#202024] px-3 py-1 text-xs font-medium text-[#F5F3EE] transition-colors hover:border-[#D4AF37]/60 hover:text-[#D4AF37] whitespace-nowrap"
                      >
                        {t.dashboard.acknowledge}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
