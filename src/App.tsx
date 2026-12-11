import { useCallback, useEffect, useState } from 'react';
import { LayoutShell } from './components/LayoutShell';
import { ErrorBanner, LoadingSkeleton } from './components/ui/FeedbackBlocks';
import type {
  CreateApplicationInput,
  CreateDemoUserInput,
  CreateIntegrationInput,
  CreateModuleInput,
  CoreContext,
  CoreRegistry,
} from './contracts/kernelApi';
import { getDirection, TRANSLATIONS } from './i18n/translations';
import { ApplicationsSection } from './sections/ApplicationsSection';
import { AuditSection } from './sections/AuditSection';
import { CoreAuditSection } from './sections/CoreAuditSection';
import { CoreUsersSection } from './sections/CoreUsersSection';
import { CoreRolesSection } from './sections/CoreRolesSection';
import { DashboardSection } from './sections/DashboardSection';
import { IntegrationsSection } from './sections/IntegrationsSection';
import { ModulesSection } from './sections/ModulesSection';
import { RolesSection } from './sections/RolesSection';
import { SettingsSection } from './sections/SettingsSection';
import { UsersSection } from './sections/UsersSection';
import { kernelBackendMode, kernelService } from './services/kernelService';
import type {
  KernelSettings,
  KernelSnapshot,
  LanguageCode,
  RegisteredApplication,
  SectionId,
} from './types/kernel';

export default function App() {
  const [snapshot, setSnapshot] = useState<KernelSnapshot | null>(null);
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [simulatedError, setSimulatedError] = useState(false);
  const [coreContext, setCoreContext] = useState<CoreContext | null>(null);
  const [coreContextError, setCoreContextError] = useState<string | null>(null);
  const [coreRegistry, setCoreRegistry] = useState<CoreRegistry | null>(null);
  const [coreRegistryError, setCoreRegistryError] = useState<string | null>(null);

  const [registerAppModalOpen, setRegisterAppModalOpen] = useState(false);
  const [inspectedApp, setInspectedApp] = useState<RegisteredApplication | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await kernelService.getSnapshot();
      if (res.ok && res.data) {
        setSnapshot(res.data);
      } else {
        setSnapshot(null);
        setLoadError(res.error?.code ?? 'SERVER_ERROR');
      }
    } catch {
      setSnapshot(null);
      setLoadError('NETWORK_ERROR');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
    const loadCoreContext = kernelService.getCoreContext;
    if (loadCoreContext) {
      void loadCoreContext.call(kernelService).then((result) => {
        if (result.ok && result.data) {
          setCoreContext(result.data);
          setCoreContextError(null);
        } else {
          setCoreContext(null);
          setCoreContextError(result.error?.code ?? 'SERVER_ERROR');
        }
      }).catch(() => {
        setCoreContext(null);
        setCoreContextError('NETWORK_ERROR');
      });
    }
    const loadCoreRegistry = kernelService.getCoreRegistry;
    if (loadCoreRegistry) {
      void loadCoreRegistry.call(kernelService).then((result) => {
        if (result.ok && result.data) {
          setCoreRegistry(result.data);
          setCoreRegistryError(null);
        } else {
          setCoreRegistry(null);
          setCoreRegistryError(result.error?.code ?? 'SERVER_ERROR');
        }
      }).catch(() => {
        setCoreRegistry(null);
        setCoreRegistryError('NETWORK_ERROR');
      });
    }
  }, [loadSnapshot]);

  const language: LanguageCode = snapshot?.settings.language ?? 'fr';
  const t = TRANSLATIONS[language];

  useEffect(() => {
    const dir = getDirection(language);
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language]);

  const handleLanguageChange = async (nextLang: LanguageCode) => {
    const res = await kernelService.updateSettings({ language: nextLang });
    if (res.ok) {
      await loadSnapshot();
    }
  };

  const translateApiError = (code?: string, fallback?: string): string => {
    if (code && t.errors[code]) return t.errors[code];
    return fallback ?? 'Operation error';
  };

  const handleRegisterApp = async (input: CreateApplicationInput) => {
    const res = await kernelService.registerApplication(input);
    if (!res.ok) {
      return {
        ok: false,
        errorMessage: translateApiError(res.error?.message, res.error?.code),
      };
    }
    await loadSnapshot();
    return { ok: true };
  };

  const handleRegisterModule = async (input: CreateModuleInput) => {
    const res = await kernelService.registerModule(input);
    if (!res.ok) {
      return {
        ok: false,
        errorMessage: translateApiError(res.error?.message, res.error?.code),
      };
    }
    await loadSnapshot();
    return { ok: true };
  };

  const handleRegisterIntegration = async (input: CreateIntegrationInput) => {
    const res = await kernelService.registerIntegration(input);
    if (!res.ok) {
      return {
        ok: false,
        errorMessage: translateApiError(res.error?.message, res.error?.code),
      };
    }
    await loadSnapshot();
    return { ok: true };
  };

  const handleCreateDemoUser = async (input: CreateDemoUserInput) => {
    const res = await kernelService.createDemoUser(input);
    if (!res.ok) {
      return {
        ok: false,
        errorMessage: translateApiError(res.error?.message, res.error?.code),
      };
    }
    await loadSnapshot();
    return { ok: true };
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    await kernelService.acknowledgeAlert(alertId);
    await loadSnapshot();
  };

  const handleUpdateSettings = async (patch: Partial<KernelSettings>) => {
    const res = await kernelService.updateSettings(patch);
    if (!res.ok) {
      return {
        ok: false,
        errorMessage: translateApiError(res.error?.message, res.error?.code),
      };
    }
    await loadSnapshot();
    return { ok: true };
  };

  const handleResetDemoData = async () => {
    await kernelService.resetDemoSnapshot();
    await loadSnapshot();
  };

  const handlePreviewLoading = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
    }, 900);
  };

  const handleQuickRegisterApp = () => {
    setActiveSection('applications');
    setRegisterAppModalOpen(true);
  };

  const handleInspectFromDashboard = (app: RegisteredApplication) => {
    setActiveSection('applications');
    setInspectedApp(app);
  };

  return (
    <LayoutShell
      activeSection={activeSection}
      onSelectSection={(sec) => {
        setSimulatedError(false);
        setActiveSection(sec);
      }}
      language={language}
      onChangeLanguage={handleLanguageChange}
      onQuickRegisterApp={handleQuickRegisterApp}
      showDemoBanner={kernelBackendMode === 'demo' && (snapshot?.settings.showDemoWatermarkNotice ?? true)}
      t={t}
    >
      {coreContext && (
        <section aria-label={t.common.coreContextTitle} className="mb-4 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-sm">
          <h2 className="font-semibold text-slate-900">{t.common.coreContextTitle}</h2>
          <p className="mt-1 text-slate-600">
            {t.common.coreContextContract}: {coreContext.contract_version}
          </p>
          <p className="mt-1 text-slate-700">
            {t.common.coreContextIdentity}: {coreContext.identity.registered
              ? coreContext.identity.active ? t.common.coreContextRegistered : t.common.coreContextInactive
              : t.common.coreContextUnregistered}
          </p>
          <p className="mt-1 text-slate-700">
            {t.common.coreContextApplications}: {coreContext.applications.length > 0
              ? coreContext.applications.map((application) => application.module_count === null
                ? application.name
                : `${application.name} (${application.module_count} ${t.common.coreContextModuleCount})`).join(', ')
              : t.common.coreContextNoApplications}
          </p>
        </section>
      )}

      {kernelBackendMode === 'api' && (
        <section aria-label={t.common.coreRegistryTitle} className="mb-4 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-sm">
          <h2 className="font-semibold text-slate-900">{t.common.coreRegistryTitle}</h2>
          {coreRegistryError ? (
            <p role="status" className="mt-2 text-amber-800">{t.common.coreRegistryUnavailable}: {translateApiError(coreRegistryError, coreRegistryError)}</p>
          ) : !coreRegistry ? (
            <p className="mt-2 text-slate-600">{t.common.coreRegistryLoading}</p>
          ) : coreRegistry.applications.length === 0 ? (
            <p className="mt-2 text-slate-600">{t.common.coreRegistryNoApplications}</p>
          ) : (
            <ul className="mt-2 space-y-3">
              {coreRegistry.applications.map((application) => (
                <li key={application.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="font-medium text-slate-800">{application.name} <span className="font-mono text-xs text-slate-500">({application.slug})</span></div>
                  <p className="mt-1 text-slate-600">{application.module_count} {t.common.coreRegistryModuleCount}</p>
                  {application.modules.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {application.modules.map((module) => (
                        <li key={module.id} className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
                          <span className="font-mono">{module.module_key}</span>
                          <span>{module.display_name}</span>
                          <span className={module.is_enabled ? 'text-emerald-700' : 'text-slate-500'}>{module.is_enabled ? t.common.active : t.common.inactive}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {coreContextError && (
        <p role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {t.common.coreContextUnavailable}: {translateApiError(coreContextError, coreContextError)}
        </p>
      )}
      {simulatedError ? (
        <ErrorBanner
          title={t.common.simulatedErrorTitle}
          message={t.common.simulatedErrorBody}
          retryLabel={t.common.clearError}
          onRetry={() => setSimulatedError(false)}
        />
      ) : kernelBackendMode === 'api' && !['applications', 'modules', 'users', 'roles', 'audit'].includes(activeSection) ? (
        <section role="status" className="rounded-xl border border-slate-200 bg-white p-5 text-sm shadow-sm">
          <h2 className="font-semibold text-slate-900">{t.common.apiSnapshotUnavailableTitle}</h2>
          <p className="mt-2 text-slate-600">{t.common.apiSnapshotUnavailable}</p>
        </section>
      ) : loadError && !(kernelBackendMode === 'api' && ['applications', 'modules', 'users', 'roles', 'audit'].includes(activeSection)) ? (
        <ErrorBanner
          title={t.common.apiConnectionErrorTitle}
          message={translateApiError(loadError, loadError)}
          retryLabel={t.common.retry}
          onRetry={() => void loadSnapshot()}
        />
      ) : loading || (!snapshot && !(kernelBackendMode === 'api' && ['applications', 'modules', 'users', 'roles', 'audit'].includes(activeSection))) ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <>
          {activeSection === 'dashboard' && (
            <DashboardSection
              snapshot={snapshot!}
              language={language}
              t={t}
              onNavigate={setActiveSection}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onInspectApp={handleInspectFromDashboard}
            />
          )}

          {activeSection === 'applications' && kernelBackendMode === 'api' && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">{t.applications.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{t.common.coreRegistryTitle}</p>
              {coreRegistryError ? (
                <p role="status" className="mt-4 text-sm text-amber-800">{t.common.coreRegistryUnavailable}: {translateApiError(coreRegistryError, coreRegistryError)}</p>
              ) : !coreRegistry ? (
                <p className="mt-4 text-sm text-slate-600">{t.common.coreRegistryLoading}</p>
              ) : coreRegistry.applications.length === 0 ? (
                <p className="mt-4 text-sm text-slate-600">{t.common.coreRegistryNoApplications}</p>
              ) : (
                <ul className="mt-4 grid gap-3 md:grid-cols-2">
                  {coreRegistry.applications.map((application) => (
                    <li key={application.id} className="rounded-lg border border-slate-200 p-4">
                      <h3 className="font-semibold text-slate-900">{application.name}</h3>
                      <p className="mt-1 font-mono text-xs text-slate-500">{application.slug}</p>
                      <p className="mt-3 text-sm text-slate-700">{application.module_count} {t.common.coreRegistryModuleCount}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {activeSection === 'applications' && kernelBackendMode !== 'api' && (
            <ApplicationsSection
              applications={snapshot!.applications}
              modules={snapshot!.modules}
              integrations={snapshot!.integrations}
              language={language}
              t={t}
              registerModalOpen={registerAppModalOpen}
              onOpenRegisterModal={() => setRegisterAppModalOpen(true)}
              onCloseRegisterModal={() => setRegisterAppModalOpen(false)}
              inspectedApp={inspectedApp}
              onInspectApp={setInspectedApp}
              onRegisterApp={handleRegisterApp}
            />
          )}

          {activeSection === 'modules' && kernelBackendMode === 'api' && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">{t.modules.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{t.common.coreRegistryTitle}</p>
              {coreRegistryError ? (
                <p role="status" className="mt-4 text-sm text-amber-800">{t.common.coreRegistryUnavailable}: {translateApiError(coreRegistryError, coreRegistryError)}</p>
              ) : !coreRegistry ? (
                <p className="mt-4 text-sm text-slate-600">{t.common.coreRegistryLoading}</p>
              ) : coreRegistry.applications.every((application) => application.modules.length === 0) ? (
                <p className="mt-4 text-sm text-slate-600">{t.common.coreRegistryNoApplications}</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {coreRegistry.applications.map((application) => (
                    <section key={application.id} className="rounded-lg border border-slate-200 p-4">
                      <h3 className="font-medium text-slate-900">{application.name} <span className="font-mono text-xs text-slate-500">({application.slug})</span></h3>
                      {application.modules.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-500">0 {t.common.coreRegistryModuleCount}</p>
                      ) : (
                        <ul className="mt-3 divide-y divide-slate-100">
                          {application.modules.map((module) => (
                            <li key={module.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                              <span><span className="font-mono text-xs text-slate-500">{module.module_key}</span> · {module.display_name}</span>
                              <span className={module.is_enabled ? 'text-emerald-700' : 'text-slate-500'}>{module.is_enabled ? t.common.active : t.common.inactive}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeSection === 'modules' && kernelBackendMode !== 'api' && (
            <ModulesSection
              modules={snapshot!.modules}
              applications={snapshot!.applications}
              language={language}
              t={t}
              onRegisterModule={handleRegisterModule}
            />
          )}

          {activeSection === 'integrations' && (
            <IntegrationsSection
              integrations={snapshot!.integrations}
              applications={snapshot!.applications}
              language={language}
              t={t}
              onRegisterIntegration={handleRegisterIntegration}
            />
          )}

          {activeSection === 'users' && kernelBackendMode === 'api' && (
            <CoreUsersSection registry={coreRegistry} registryError={coreRegistryError} t={t} />
          )}

          {activeSection === 'users' && kernelBackendMode !== 'api' && (
            <UsersSection
              users={snapshot!.users}
              applications={snapshot!.applications}
              roles={snapshot!.roles}
              language={language}
              t={t}
              onCreateDemoUser={handleCreateDemoUser}
            />
          )}

          {activeSection === 'roles' && kernelBackendMode === 'api' && (
            <CoreRolesSection registry={coreRegistry} registryError={coreRegistryError} t={t} />
          )}

          {activeSection === 'roles' && kernelBackendMode !== 'api' && (
            <RolesSection roles={snapshot!.roles} language={language} t={t} />
          )}

          {activeSection === 'audit' && kernelBackendMode === 'api' && (
            <CoreAuditSection registry={coreRegistry} registryError={coreRegistryError} language={language} t={t} />
          )}

          {activeSection === 'audit' && kernelBackendMode !== 'api' && (
            <AuditSection
              events={snapshot!.auditLog}
              applications={snapshot!.applications}
              language={language}
              t={t}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsSection
              snapshot={snapshot!}
              language={language}
              t={t}
              onChangeLanguage={handleLanguageChange}
              onUpdateSettings={handleUpdateSettings}
              onResetDemoData={handleResetDemoData}
              onPreviewLoading={handlePreviewLoading}
              onSimulateError={() => setSimulatedError(true)}
            />
          )}
        </>
      )}
    </LayoutShell>
  );
}
