import { useCallback, useEffect, useState } from 'react';
import { LayoutShell } from './components/LayoutShell';
import { ErrorBanner, LoadingSkeleton } from './components/ui/FeedbackBlocks';
import type {
  CreateApplicationInput,
  CreateDemoUserInput,
  CreateIntegrationInput,
  CreateModuleInput,
} from './contracts/kernelApi';
import { getDirection, TRANSLATIONS } from './i18n/translations';
import { ApplicationsSection } from './sections/ApplicationsSection';
import { AuditSection } from './sections/AuditSection';
import { DashboardSection } from './sections/DashboardSection';
import { IntegrationsSection } from './sections/IntegrationsSection';
import { ModulesSection } from './sections/ModulesSection';
import { RolesSection } from './sections/RolesSection';
import { SettingsSection } from './sections/SettingsSection';
import { UsersSection } from './sections/UsersSection';
import { kernelService } from './services/kernelService';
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
      showDemoBanner={snapshot?.settings.showDemoWatermarkNotice ?? true}
      t={t}
    >
      {simulatedError ? (
        <ErrorBanner
          title={t.common.simulatedErrorTitle}
          message={t.common.simulatedErrorBody}
          retryLabel={t.common.clearError}
          onRetry={() => setSimulatedError(false)}
        />
      ) : loadError ? (
        <ErrorBanner
          title={t.common.apiConnectionErrorTitle}
          message={translateApiError(loadError, loadError)}
          retryLabel={t.common.retry}
          onRetry={() => void loadSnapshot()}
        />
      ) : loading || !snapshot ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <>
          {activeSection === 'dashboard' && (
            <DashboardSection
              snapshot={snapshot}
              language={language}
              t={t}
              onNavigate={setActiveSection}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onInspectApp={handleInspectFromDashboard}
            />
          )}

          {activeSection === 'applications' && (
            <ApplicationsSection
              applications={snapshot.applications}
              modules={snapshot.modules}
              integrations={snapshot.integrations}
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

          {activeSection === 'modules' && (
            <ModulesSection
              modules={snapshot.modules}
              applications={snapshot.applications}
              language={language}
              t={t}
              onRegisterModule={handleRegisterModule}
            />
          )}

          {activeSection === 'integrations' && (
            <IntegrationsSection
              integrations={snapshot.integrations}
              applications={snapshot.applications}
              language={language}
              t={t}
              onRegisterIntegration={handleRegisterIntegration}
            />
          )}

          {activeSection === 'users' && (
            <UsersSection
              users={snapshot.users}
              applications={snapshot.applications}
              roles={snapshot.roles}
              language={language}
              t={t}
              onCreateDemoUser={handleCreateDemoUser}
            />
          )}

          {activeSection === 'roles' && (
            <RolesSection
              roles={snapshot.roles}
              language={language}
              t={t}
            />
          )}

          {activeSection === 'audit' && (
            <AuditSection
              events={snapshot.auditLog}
              applications={snapshot.applications}
              language={language}
              t={t}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsSection
              snapshot={snapshot}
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
